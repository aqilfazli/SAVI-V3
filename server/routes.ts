import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { storage } from "./storage";
import { verifyIdToken } from "./firebase";
import { 
  loginSchema, 
  registerSchema, 
  insertProductSchema, 
  insertForumThreadSchema, 
  insertForumCommentSchema,
  insertMaintenanceTaskSchema,
  insertCartItemSchema,
  createAdminSchema,
  changePasswordSchema,
  type UserRole 
} from "@shared/schema";
import { z } from "zod";
import multer from "multer";
import path from "path";
import fs from "fs/promises";

const JWT_SECRET = process.env.JWT_SECRET || "savi-secret-key-2024";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || "savi-refresh-secret-key-2024";
const ACCESS_TOKEN_EXPIRY = process.env.ACCESS_TOKEN_EXPIRES_IN || "15m";
const REFRESH_TOKEN_EXPIRY = process.env.REFRESH_TOKEN_EXPIRES_IN || "7d";

interface AuthRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: UserRole;
  };
}

const loginAttempts = new Map<string, { count: number; lastAttempt: number }>();
const RATE_LIMIT_WINDOW = 15 * 60 * 1000;
const MAX_LOGIN_ATTEMPTS = 5;

function rateLimit(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || "unknown";
  const now = Date.now();
  const attempt = loginAttempts.get(ip);

  if (attempt) {
    if (now - attempt.lastAttempt > RATE_LIMIT_WINDOW) {
      loginAttempts.delete(ip);
    } else if (attempt.count >= MAX_LOGIN_ATTEMPTS) {
      return res.status(429).json({ message: "Too many login attempts. Please try again later." });
    }
  }
  next();
}

function generateTokens(user: { id: string; username: string; role: UserRole }) {
  const accessToken = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
  const refreshToken = jwt.sign(
    { id: user.id },
    JWT_REFRESH_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );
  return { accessToken, refreshToken };
}

function authenticateToken(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Access token required" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string; username: string; role: UserRole };
    req.user = decoded;
    next();
  } catch (error) {
    // Enhanced logging for debugging token verification failures in development
    try {
      // avoid logging whole token in production; show prefix only
      const tokenPreview = typeof token === "string" ? `${token.slice(0, 10)}...` : String(token);
      console.error("Token verification failed:", error instanceof Error ? error.message : error, "tokenPreview:", tokenPreview);
    } catch (e) {
      console.error("Token verification logging failed", e);
    }

    return res.status(403).json({ message: "Invalid or expired token" });
  }
}

function authorizeRoles(...roles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied" });
    }
    next();
  };
}

let wss: WebSocketServer;
const clients = new Set<WebSocket>();

function broadcastSensorData(data: any) {
  const message = JSON.stringify({ type: "sensor_update", data });
  clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

function broadcastRobotStatus(data: any) {
  const message = JSON.stringify({ type: "robot_update", data });
  clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (ws: WebSocket) => {
    clients.add(ws);
    console.log("WebSocket client connected");

    ws.on("close", () => {
      clients.delete(ws);
      console.log("WebSocket client disconnected");
    });

    ws.on("message", async (message: string) => {
      try {
        const data = JSON.parse(message.toString());
        if (data.type === "get_latest_sensors") {
          const sensorData = await storage.getLatestSensorData();
          ws.send(JSON.stringify({ type: "sensor_update", data: sensorData }));
        }
        if (data.type === "get_robots") {
          // Expect either { type: 'get_robots', userId } OR { type: 'get_robots', token }
          let userId: string | undefined = data.userId;

          if (!userId && data.token) {
            try {
              const decoded = jwt.verify(data.token, JWT_SECRET) as { id: string };
              userId = decoded.id;
            } catch (e) {
              ws.send(JSON.stringify({ type: "error", message: "Invalid token" }));
            }
          }

          if (!userId) {
            ws.send(JSON.stringify({ type: "error", message: "userId or valid token required" }));
          } else {
            const robots = await storage.getRobotsByUser(userId);
            ws.send(JSON.stringify({ type: "robot_update", data: robots }));
          }
        }
      } catch (e) {
        console.error("WebSocket message error:", e);
      }
    });
  });

  setInterval(async () => {
    const sensorTypes = [
      { type: "temperature", unit: "°C", min: 20, max: 35 },
      { type: "humidity", unit: "%", min: 40, max: 80 },
      { type: "soil_moisture", unit: "%", min: 30, max: 70 },
      { type: "light", unit: "lux", min: 5000, max: 15000 },
    ];

    const robots = await storage.getAllRobots();
    if (robots.length > 0) {
      for (const sensor of sensorTypes) {
        const value = (sensor.min + Math.random() * (sensor.max - sensor.min)).toFixed(2);
        await storage.createSensorData({
          robotId: robots[0].id,
          sensorType: sensor.type,
          value: value,
          unit: sensor.unit,
          location: "Greenhouse Zone A",
          isNormal: true,
        });
      }
      const latestData = await storage.getLatestSensorData();
      broadcastSensorData(latestData);
    }
  }, 30000);

  app.post("/api/auth/register", async (req, res) => {
    try {
      const result = registerSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }

      const { email, password, fullName, role } = result.data;

      const existingEmail = await storage.getUserByEmail(email);
      if (existingEmail) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const username = email.split("@")[0] + Math.random().toString(36).substring(7);
      
      const user = await storage.createUser({
        username,
        email,
        password: hashedPassword,
        fullName,
        role: role || "customer",
      });

      const tokens = generateTokens({ id: user.id, username: user.username, role: user.role });
      await storage.updateUserRefreshToken(user.id, tokens.refreshToken);

      await storage.createActivityLog({
        userId: user.id,
        action: "register",
        entity: "user",
        entityId: user.id,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      const { password: _, refreshToken: __, ...userData } = user;
      res.status(201).json({ user: userData, ...tokens });
    } catch (error) {
      console.error("Register error:", error);
      res.status(500).json({ message: "Registration failed" });
    }
  });

  app.post("/api/auth/login", rateLimit, async (req, res) => {
    try {
      const result = loginSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }

      const { email, password } = result.data;
      const user = await storage.getUserByEmail(email);

      if (!user || !user.isActive) {
        const ip = req.ip || "unknown";
        const attempt = loginAttempts.get(ip) || { count: 0, lastAttempt: Date.now() };
        loginAttempts.set(ip, { count: attempt.count + 1, lastAttempt: Date.now() });
        return res.status(401).json({ message: "Invalid credentials" });
      }

      if (user.status === "pending") {
        return res.status(403).json({ message: "Akun sedang menunggu verifikasi admin. Silakan hubungi administrator." });
      }

      if (user.status === "suspended") {
        return res.status(403).json({ message: "Akun Anda telah dinonaktifkan. Hubungi administrator untuk info lebih lanjut." });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        const ip = req.ip || "unknown";
        const attempt = loginAttempts.get(ip) || { count: 0, lastAttempt: Date.now() };
        loginAttempts.set(ip, { count: attempt.count + 1, lastAttempt: Date.now() });
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const tokens = generateTokens({ id: user.id, username: user.username, role: user.role });
      await storage.updateUserRefreshToken(user.id, tokens.refreshToken);

      await storage.createActivityLog({
        userId: user.id,
        action: "login",
        entity: "user",
        entityId: user.id,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      const { password: _, refreshToken: __, ...userData } = user;
      res.json({ user: userData, ...tokens });
    } catch (error) {
      console.error("Login error:", error);
      res.status(500).json({ message: "Login failed" });
    }
  });

  app.post("/api/auth/refresh", async (req, res) => {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        return res.status(401).json({ message: "Refresh token required" });
      }

      const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as { id: string };
      const user = await storage.getUser(decoded.id);

      if (!user || user.refreshToken !== refreshToken) {
        return res.status(403).json({ message: "Invalid refresh token" });
      }

      const tokens = generateTokens({ id: user.id, username: user.username, role: user.role });
      await storage.updateUserRefreshToken(user.id, tokens.refreshToken);

      res.json(tokens);
    } catch (error) {
      res.status(403).json({ message: "Invalid refresh token" });
    }
  });

  app.post("/api/auth/sync", async (req, res) => {
    try {
      const { uid, email, role, fullName } = req.body;

      if (!uid || !email) {
        return res.status(400).json({ message: "uid and email required" });
      }

      let user = await storage.getUserByEmail(email);

      if (user) {
        // Update existing user with uid if missing
        if (!user.uid || user.uid !== uid) {
          user = await storage.updateUser(user.id, { uid: uid as any });
        }
      } else {
        // Create new user from Firebase registration
        const username = email.split("@")[0] + Math.random().toString(36).substring(7);
        user = await storage.createUser({
          uid: uid as any,
          username,
          email,
          role: role || "customer",
          fullName,
        });
      }

      // If client provided a Firebase ID token, verify it and issue server JWTs
      const idToken = req.body.idToken as string | undefined;
      const { password: _, ...userData } = user;

      if (idToken) {
        try {
          const decoded = await verifyIdToken(idToken);
          // simple sanity check: ensure the token UID/email matches
          if (decoded.uid !== uid && decoded.email !== email) {
            return res.status(403).json({ message: "Invalid Firebase token" });
          }

          // generate server JWTs and persist refresh token
          const tokens = generateTokens({ id: user.id, username: user.username, role: user.role });
          await storage.updateUserRefreshToken(user.id, tokens.refreshToken);

          return res.status(200).json({ success: true, user: userData, ...tokens });
        } catch (err) {
          console.error("Firebase token verification failed:", err);
          return res.status(403).json({ message: "Invalid Firebase token" });
        }
      }

      res.status(200).json({ success: true, user: userData });
    } catch (error) {
      console.error("Auth sync error:", error);
      res.status(500).json({ message: "Sync failed" });
    }
  });

  app.post("/api/auth/logout", authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (req.user) {
        await storage.updateUserRefreshToken(req.user.id, null);
        await storage.createActivityLog({
          userId: req.user.id,
          action: "logout",
          entity: "user",
          entityId: req.user.id,
        });
      }
      res.json({ message: "Logged out successfully" });
    } catch (error) {
      res.status(500).json({ message: "Logout failed" });
    }
  });

  app.post("/api/auth/change-password", authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const result = changePasswordSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }

      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const validPassword = await bcrypt.compare(result.data.currentPassword, user.password);
      if (!validPassword) {
        return res.status(401).json({ message: "Current password is incorrect" });
      }

      const hashedPassword = await bcrypt.hash(result.data.newPassword, 10);
      await storage.updateUser(req.user.id, { password: hashedPassword });

      await storage.createActivityLog({
        userId: req.user.id,
        action: "change_password",
        entity: "user",
        entityId: req.user.id,
      });

      res.json({ message: "Password changed successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to change password" });
    }
  });

  app.post("/api/admin/create-user", authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.getUser(req.user.id);
      if (!user || user.role !== "superadmin") {
        return res.status(403).json({ message: "Only superadmin can create admin users" });
      }

      const result = createAdminSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }

      const existingEmail = await storage.getUserByEmail(result.data.email);
      if (existingEmail) {
        return res.status(400).json({ message: "Email already registered" });
      }

      const autoPassword = Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 10);
      const hashedPassword = await bcrypt.hash(autoPassword, 10);
      const username = result.data.email.split("@")[0] + Math.random().toString(36).substring(7);

      const newAdmin = await storage.createUser({
        username,
        email: result.data.email,
        password: hashedPassword,
        fullName: result.data.fullName,
        role: "admin",
      });

      await storage.updateUser(newAdmin.id, { status: "active" });

      await storage.createActivityLog({
        userId: req.user.id,
        action: "create_admin",
        entity: "user",
        entityId: newAdmin.id,
        details: { email: result.data.email },
      });

      const { password: _, refreshToken: __, ...adminData } = newAdmin;
      res.status(201).json({
        message: "Admin created successfully",
        admin: adminData,
        temporaryPassword: autoPassword,
        note: "Please share this password with the admin. They should change it after first login.",
      });
    } catch (error) {
      console.error("Create admin error:", error);
      res.status(500).json({ message: "Failed to create admin" });
    }
  });

  app.post("/api/admin/approve-teknisi/:id", authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.getUser(req.user.id);
      if (!user || (user.role !== "superadmin" && user.role !== "admin")) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      const teknisi = await storage.getUser(req.params.id);
      if (!teknisi) {
        return res.status(404).json({ message: "User not found" });
      }

      if (teknisi.role !== "teknisi") {
        return res.status(400).json({ message: "User is not a teknisi" });
      }

      await storage.updateUser(teknisi.id, { status: "active" });

      await storage.createActivityLog({
        userId: req.user.id,
        action: "approve_teknisi",
        entity: "user",
        entityId: teknisi.id,
      });

      res.json({ message: "Teknisi approved successfully" });
    } catch (error) {
      res.status(500).json({ message: "Failed to approve teknisi" });
    }
  });

  app.post("/api/admin/reject-teknisi/:id", authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.getUser(req.user.id);
      if (!user || (user.role !== "superadmin" && user.role !== "admin")) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      const teknisi = await storage.getUser(req.params.id);
      if (!teknisi) {
        return res.status(404).json({ message: "User not found" });
      }

      await storage.deleteUser(teknisi.id);

      await storage.createActivityLog({
        userId: req.user.id,
        action: "reject_teknisi",
        entity: "user",
        entityId: teknisi.id,
      });

      res.json({ message: "Teknisi rejected and deleted" });
    } catch (error) {
      res.status(500).json({ message: "Failed to reject teknisi" });
    }
  });

  app.get("/api/admin/pending-teknisi", authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }

      const user = await storage.getUser(req.user.id);
      if (!user || (user.role !== "superadmin" && user.role !== "admin")) {
        return res.status(403).json({ message: "Unauthorized" });
      }

      const pendingTeknisi = await storage.getUsersByStatus("pending");
      const teknisi = pendingTeknisi.filter(u => u.role === "teknisi");
      const safeTeknisi = teknisi.map(({ password, refreshToken, ...t }) => t);
      res.json(safeTeknisi);
    } catch (error) {
      res.status(500).json({ message: "Failed to get pending teknisi" });
    }
  });

  // Admin: manage robots (CRUD)
  app.get("/api/admin/robots", authenticateToken, authorizeRoles("superadmin", "admin"), async (req: AuthRequest, res) => {
    try {
      const robots = await storage.getAllRobots();
      res.json(robots);
    } catch (error) {
      res.status(500).json({ message: "Failed to get robots" });
    }
  });

  app.post("/api/admin/robots", authenticateToken, authorizeRoles("superadmin", "admin"), async (req: AuthRequest, res) => {
    try {
      const { serialNumber, name, model } = req.body;
      if (!serialNumber) return res.status(400).json({ message: "serialNumber is required" });
      const robot = await storage.createRobot({
        name: name || serialNumber,
        serialNumber,
        model: model || null,
        status: "idle",
        batteryLevel: 100,
        currentTask: null,
        location: null,
        lastMaintenance: null,
        nextMaintenance: null,
        plantHeight: null,
        leafColor: null,
        leafCount: null,
        basketFill: 0,
        isActive: true,
      } as any);
      await storage.createActivityLog({ userId: req.user!.id, action: "create_robot", entity: "robot", entityId: robot.id });
      broadcastRobotStatus(await storage.getAllRobots());
      res.status(201).json(robot);
    } catch (error) {
      console.error("Admin create robot error:", error);
      res.status(500).json({ message: "Failed to create robot" });
    }
  });

  app.put("/api/admin/robots/:id", authenticateToken, authorizeRoles("superadmin", "admin"), async (req: AuthRequest, res) => {
    try {
      const updated = await storage.updateRobot(req.params.id, req.body);
      if (!updated) return res.status(404).json({ message: "Robot not found" });
      await storage.createActivityLog({ userId: req.user!.id, action: "update_robot", entity: "robot", entityId: req.params.id });
      broadcastRobotStatus(await storage.getAllRobots());
      res.json(updated);
    } catch (error) {
      console.error("Admin update robot error:", error);
      res.status(500).json({ message: "Failed to update robot" });
    }
  });

  app.delete("/api/admin/robots/:id", authenticateToken, authorizeRoles("superadmin", "admin"), async (req: AuthRequest, res) => {
    try {
      const ok = await storage.deleteRobot(req.params.id);
      if (!ok) return res.status(404).json({ message: "Robot not found" });
      await storage.createActivityLog({ userId: req.user!.id, action: "delete_robot", entity: "robot", entityId: req.params.id });
      broadcastRobotStatus(await storage.getAllRobots());
      res.json({ message: "Robot deleted" });
    } catch (error) {
      console.error("Admin delete robot error:", error);
      res.status(500).json({ message: "Failed to delete robot" });
    }
  });

  app.get("/api/auth/me", authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      const { password, refreshToken, ...userData } = user;
      res.json(userData);
    } catch (error) {
      res.status(500).json({ message: "Failed to get user" });
    }
  });

  app.put("/api/users/me", authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const { password, role, ...updateData } = req.body;
      const user = await storage.updateUser(req.user.id, updateData);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      await storage.createActivityLog({
        userId: req.user.id,
        action: "update_profile",
        entity: "user",
        entityId: req.user.id,
      });
      const { password: _, refreshToken: __, ...userData } = user;
      res.json({ user: userData });
    } catch (error) {
      console.error("Update profile error:", error);
      res.status(500).json({ message: "Failed to update profile" });
    }
  });

  // Upload avatar and save to server/public/image/profile (served by server/static.ts)
  const storageDir = path.resolve(process.cwd(), "server", "public", "image", "profile");
  const diskStorage = multer.diskStorage({
    destination: async (_req, _file, cb) => {
      try {
        await fs.mkdir(storageDir, { recursive: true });
        cb(null as any, storageDir);
      } catch (err) {
        cb(err as any, storageDir);
      }
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname) || ".jpg";
      cb(null as any, `${Date.now()}-${Math.random().toString(36).slice(2,8)}${ext}`);
    },
  });

  const upload = multer({ storage: diskStorage });

  app.post("/api/users/me/avatar", authenticateToken, upload.single("avatar"), async (req: AuthRequest, res) => {
    try {
      if (!req.user) return res.status(401).json({ message: "Not authenticated" });
      const file = (req as any).file;
      if (!file) return res.status(400).json({ message: "No file uploaded" });

      const publicPath = `/image/profile/${path.basename(file.path)}`;
      await storage.updateUser(req.user.id, { avatar: publicPath } as any);

      const user = await storage.getUser(req.user.id);
      const { password: _, refreshToken: __, ...userData } = user || {};
      res.json({ user: userData });
    } catch (error) {
      console.error("Avatar upload error:", error);
      res.status(500).json({ message: "Failed to upload avatar" });
    }
  });

  app.get("/api/users/activity", authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const activities = await storage.getActivityLogsByUser(req.user.id);
      res.json({ activities: activities.slice(0, 20) });
    } catch (error) {
      res.status(500).json({ message: "Failed to get activity" });
    }
  });

  app.get("/api/users/stats", authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ message: "Not authenticated" });
      }
      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      let stats: Record<string, any> = {};

      if (user.role === "superadmin") {
        const allUsers = await storage.getAllUsers();
        const admins = allUsers.filter((u) => u.role === "admin");
        const techs = allUsers.filter((u) => u.role === "teknisi");
        const customers = allUsers.filter((u) => u.role === "customer");
        stats = {
          totalUsers: allUsers.length,
          totalAdmins: admins.length,
          pendingTechs: techs.filter((t) => t.status === "pending").length,
          activeCustomers: customers.filter((c) => c.status === "active").length,
        };
      } else if (user.role === "admin") {
        stats = {};
      } else if (user.role === "teknisi") {
        const userTasks = await storage.getMaintenanceTasksByTechnician(req.user.id);
        stats = {
          totalTasks: userTasks.length,
          completedTasks: userTasks.filter((t) => t.status === "completed").length,
          inProgressTasks: userTasks.filter((t) => t.status === "in_progress").length,
          pendingTasks: userTasks.filter((t) => t.status === "pending").length,
        };
      } else if (user.role === "customer") {
        const userOrders = await storage.getOrdersByUser(req.user.id);
        stats = {
          totalOrders: userOrders.length,
          activeOrders: userOrders.filter((o) => ["pending", "processing"].includes(o.status)).length,
          completedOrders: userOrders.filter((o) => o.status === "delivered").length,
          totalSpent: userOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0),
        };
      }

      res.json({ stats });
    } catch (error) {
      console.error("Get stats error:", error);
      res.status(500).json({ message: "Failed to get stats" });
    }
  });

  app.get("/api/users", authenticateToken, authorizeRoles("superadmin", "admin"), async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const safeUsers = users.map(({ password, refreshToken, ...user }) => user);
      res.json(safeUsers);
    } catch (error) {
      res.status(500).json({ message: "Failed to get users" });
    }
  });

  app.patch("/api/users/:id/role", authenticateToken, authorizeRoles("superadmin"), async (req: AuthRequest, res) => {
    try {
      const { role } = req.body;
      const user = await storage.updateUser(req.params.id, { role });
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      await storage.createActivityLog({
        userId: req.user?.id,
        action: "update_role",
        entity: "user",
        entityId: req.params.id,
        details: { newRole: role },
      });
      const { password, refreshToken, ...userData } = user;
      res.json(userData);
    } catch (error) {
      res.status(500).json({ message: "Failed to update role" });
    }
  });

  app.patch("/api/users/:id", authenticateToken, async (req: AuthRequest, res) => {
    try {
      if (req.user?.id !== req.params.id && !["superadmin", "admin"].includes(req.user?.role || "")) {
        return res.status(403).json({ message: "Access denied" });
      }
      const { password, role, ...updateData } = req.body;
      const user = await storage.updateUser(req.params.id, updateData);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      const { password: _, refreshToken, ...userData } = user;
      res.json(userData);
    } catch (error) {
      res.status(500).json({ message: "Failed to update user" });
    }
  });

  app.get("/api/products", async (req, res) => {
    try {
      const products = await storage.getActiveProducts();
      res.json(products);
    } catch (error) {
      res.status(500).json({ message: "Failed to get products" });
    }
  });

  app.get("/api/products/:id", async (req, res) => {
    try {
      const product = await storage.getProduct(req.params.id);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ message: "Failed to get product" });
    }
  });

  app.post("/api/products", authenticateToken, authorizeRoles("superadmin", "admin"), async (req: AuthRequest, res) => {
    try {
      const result = insertProductSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }
      const product = await storage.createProduct(result.data);
      await storage.createActivityLog({
        userId: req.user?.id,
        action: "create",
        entity: "product",
        entityId: product.id,
      });
      res.status(201).json(product);
    } catch (error) {
      res.status(500).json({ message: "Failed to create product" });
    }
  });

  app.patch("/api/products/:id", authenticateToken, authorizeRoles("superadmin", "admin"), async (req: AuthRequest, res) => {
    try {
      const product = await storage.updateProduct(req.params.id, req.body);
      if (!product) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json(product);
    } catch (error) {
      res.status(500).json({ message: "Failed to update product" });
    }
  });

  app.delete("/api/products/:id", authenticateToken, authorizeRoles("superadmin", "admin"), async (req: AuthRequest, res) => {
    try {
      const deleted = await storage.deleteProduct(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Product not found" });
      }
      res.json({ message: "Product deleted" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete product" });
    }
  });

  app.get("/api/cart", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const items = await storage.getCartItems(req.user!.id);
      const itemsWithProducts = await Promise.all(
        items.map(async (item) => {
          const product = await storage.getProduct(item.productId);
          return { ...item, product };
        })
      );
      res.json(itemsWithProducts);
    } catch (error) {
      res.status(500).json({ message: "Failed to get cart" });
    }
  });

  app.post("/api/cart", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const result = insertCartItemSchema.safeParse({ ...req.body, userId: req.user!.id });
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }
      const item = await storage.addToCart(result.data);
      res.status(201).json(item);
    } catch (error) {
      res.status(500).json({ message: "Failed to add to cart" });
    }
  });

  app.patch("/api/cart/:id", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const { quantity } = req.body;
      const item = await storage.updateCartItemQuantity(req.params.id, quantity);
      if (!item) {
        return res.status(404).json({ message: "Cart item not found" });
      }
      res.json(item);
    } catch (error) {
      res.status(500).json({ message: "Failed to update cart" });
    }
  });

  app.delete("/api/cart/:id", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const deleted = await storage.removeFromCart(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Cart item not found" });
      }
      res.json({ message: "Item removed from cart" });
    } catch (error) {
      res.status(500).json({ message: "Failed to remove from cart" });
    }
  });

  app.post("/api/orders", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const cartItems = await storage.getCartItems(req.user!.id);
      if (cartItems.length === 0) {
        return res.status(400).json({ message: "Cart is empty" });
      }

      let totalAmount = 0;
      for (const item of cartItems) {
        const product = await storage.getProduct(item.productId);
        if (product) {
          totalAmount += parseFloat(product.price) * item.quantity;
        }
      }

      const order = await storage.createOrder({
        userId: req.user!.id,
        totalAmount: totalAmount.toString(),
        shippingAddress: req.body.shippingAddress,
        notes: req.body.notes,
      });

      for (const item of cartItems) {
        const product = await storage.getProduct(item.productId);
        if (product) {
          await storage.createOrderItem({
            orderId: order.id,
            productId: item.productId,
            quantity: item.quantity,
            price: product.price,
          });
        }
      }

      await storage.clearCart(req.user!.id);

      res.status(201).json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  app.get("/api/orders", authenticateToken, async (req: AuthRequest, res) => {
    try {
      let orders;
      if (["superadmin", "admin"].includes(req.user?.role || "")) {
        orders = await storage.getAllOrders();
      } else {
        orders = await storage.getOrdersByUser(req.user!.id);
      }
      res.json(orders);
    } catch (error) {
      res.status(500).json({ message: "Failed to get orders" });
    }
  });

  app.get("/api/orders/:id", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      if (order.userId !== req.user?.id && !["superadmin", "admin"].includes(req.user?.role || "")) {
        return res.status(403).json({ message: "Access denied" });
      }
      const items = await storage.getOrderItems(order.id);
      res.json({ ...order, items });
    } catch (error) {
      res.status(500).json({ message: "Failed to get order" });
    }
  });

  app.patch("/api/orders/:id/status", authenticateToken, authorizeRoles("superadmin", "admin"), async (req: AuthRequest, res) => {
    try {
      const { status } = req.body;
      const order = await storage.updateOrderStatus(req.params.id, status);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ message: "Failed to update order" });
    }
  });

  app.get("/api/forum/threads", async (req, res) => {
    try {
      const threads = await storage.getAllForumThreads();
      try {
        console.log("[forum] storage implementation:", (storage as any).constructor?.name || typeof storage);
        console.log(`[forum] fetched threads count: ${Array.isArray(threads) ? threads.length : 0}`);
      } catch (e) {
        console.log("[forum] debug log failed", e);
      }
      res.json(threads);
    } catch (error) {
      res.status(500).json({ message: "Failed to get threads" });
    }
  });

  app.get("/api/forum/threads/:id", async (req, res) => {
    try {
      const thread = await storage.getForumThread(req.params.id);
      if (!thread) {
        return res.status(404).json({ message: "Thread not found" });
      }
      await storage.incrementThreadViewCount(req.params.id);
      const comments = await storage.getForumComments(req.params.id);

      const threadAuthor = await storage.getUser(thread.userId);
      const { password: _p1, refreshToken: _r1, ...threadAuthorSafe } = threadAuthor || {};

      const enrichedComments = await Promise.all(
        comments.map(async (c) => {
          const user = await storage.getUser(c.userId);
          const { password: _p, refreshToken: _r, ...userSafe } = user || {};
          return { ...c, user: userSafe };
        })
      );

      res.json({ ...thread, user: threadAuthorSafe, comments: enrichedComments });
    } catch (error) {
      res.status(500).json({ message: "Failed to get thread" });
    }
  });

  app.post("/api/forum/threads", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const result = insertForumThreadSchema.safeParse({ ...req.body, userId: req.user!.id });
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }
      const thread = await storage.createForumThread(result.data);
      res.status(201).json(thread);
    } catch (error) {
      res.status(500).json({ message: "Failed to create thread" });
    }
  });

  app.post("/api/forum/threads/:id/comments", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const result = insertForumCommentSchema.safeParse({
        ...req.body,
        threadId: req.params.id,
        userId: req.user!.id,
      });
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }
      const comment = await storage.createForumComment(result.data);
      res.status(201).json(comment);
    } catch (error) {
      res.status(500).json({ message: "Failed to create comment" });
    }
  });

  app.delete("/api/forum/threads/:id", authenticateToken, authorizeRoles("superadmin", "admin"), async (req: AuthRequest, res) => {
    try {
      const deleted = await storage.deleteForumThread(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Thread not found" });
      }
      res.json({ message: "Thread deleted" });
    } catch (error) {
      res.status(500).json({ message: "Failed to delete thread" });
    }
  });

  app.get("/api/robots", authenticateToken, async (req, res) => {
    try {
      if (!req.user) return res.status(401).json({ message: "Not authenticated" });
      if( req.user.role === "superadmin") {
        const robots = await storage.getAllRobots();
        return res.json(robots);
      }
      const robots = await storage.getRobotsByUser(req.user.id);
      res.json(robots);
    } catch (error) {
      res.status(500).json({ message: "Failed to get robots" });
    }
  });

  app.get("/api/robots/:id", authenticateToken, async (req, res) => {
    try {
      const robot = await storage.getRobot(req.params.id);
      if (!robot) {
        return res.status(404).json({ message: "Robot not found" });
      }
      res.json(robot);
    } catch (error) {
      res.status(500).json({ message: "Failed to get robot" });
    }
  });

  // Create robot and assign owner
  app.post("/api/robots", authenticateToken, async (req: AuthRequest, res) => {
    try {
      const { serialNumber, name } = req.body;
      if (!serialNumber) return res.status(400).json({ message: "serialNumber is required" });

      if (req.user?.role === "superadmin") {
        const robot = await storage.createRobot({
          name: name || serialNumber,
          serialNumber,
          status: "idle",
          batteryLevel: 100,
          currentTask: null,
          location: null,
          lastMaintenance: null,
          nextMaintenance: null,
          plantHeight: null,
          leafColor: null,
          leafCount: null,
          basketFill: 0,
          isActive: true,
        } as any);

        if (req.user) {
          await storage.createRobotOwner(req.user.id, robot.id as string);
        }

        // broadcast new robot list
        broadcastRobotStatus(await storage.getAllRobots());

        return res.status(201).json(robot);
      }

      const existing = await storage.getRobotBySerialNumber(serialNumber);
      if (!existing) {
        return res.status(404).json({ message: "Robot not found. Ask administrator to register the robot." });
      }

      console.log("Existing robot found:", existing);
      
      await storage.createRobotOwner(req.user!.id, existing.id as string);
      broadcastRobotStatus(await storage.getAllRobots());
      return res.status(201).json({ message: "Robot assigned", robot: existing });
    } catch (error) {
      console.error("Create robot error:", error);
      res.status(500).json({ message: "Failed to create robot" });
    }
  });

  app.patch("/api/robots/:id", authenticateToken, authorizeRoles("superadmin", "admin", "teknisi"), async (req: AuthRequest, res) => {
    try {
      const robot = await storage.updateRobot(req.params.id, req.body);
      if (!robot) {
        return res.status(404).json({ message: "Robot not found" });
      }
      broadcastRobotStatus(await storage.getAllRobots());
      res.json(robot);
    } catch (error) {
      res.status(500).json({ message: "Failed to update robot" });
    }
  });

  app.get("/api/sensors", authenticateToken, async (req, res) => {
    try {
      const latestData = await storage.getLatestSensorData();
      res.json(latestData);
    } catch (error) {
      res.status(500).json({ message: "Failed to get sensor data" });
    }
  });

  app.get("/api/sensors/:robotId", authenticateToken, async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 100;
      const data = await storage.getSensorData(req.params.robotId, limit);
      res.json(data);
    } catch (error) {
      res.status(500).json({ message: "Failed to get sensor data" });
    }
  });

  app.get("/api/maintenance", authenticateToken, authorizeRoles("superadmin", "admin", "teknisi"), async (req: AuthRequest, res) => {
    try {
      let tasks;
      if (req.user?.role === "teknisi") {
        tasks = await storage.getMaintenanceTasksByTechnician(req.user.id);
      } else {
        tasks = await storage.getAllMaintenanceTasks();
      }
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ message: "Failed to get maintenance tasks" });
    }
  });

  app.post("/api/maintenance", authenticateToken, authorizeRoles("superadmin", "admin", "teknisi"), async (req: AuthRequest, res) => {
    try {
      const result = insertMaintenanceTaskSchema.safeParse(req.body);
      if (!result.success) {
        return res.status(400).json({ message: result.error.errors[0].message });
      }
      const task = await storage.createMaintenanceTask(result.data);
      res.status(201).json(task);
    } catch (error) {
      res.status(500).json({ message: "Failed to create maintenance task" });
    }
  });

  app.patch("/api/maintenance/:id", authenticateToken, authorizeRoles("superadmin", "admin", "teknisi"), async (req: AuthRequest, res) => {
    try {
      const task = await storage.updateMaintenanceTask(req.params.id, req.body);
      if (!task) {
        return res.status(404).json({ message: "Task not found" });
      }
      res.json(task);
    } catch (error) {
      res.status(500).json({ message: "Failed to update maintenance task" });
    }
  });

  app.get("/api/logs", authenticateToken, authorizeRoles("superadmin"), async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 100;
      const logs = await storage.getActivityLogs(limit);
      res.json(logs);
    } catch (error) {
      res.status(500).json({ message: "Failed to get logs" });
    }
  });

  app.get("/api/stats", authenticateToken, authorizeRoles("superadmin", "admin"), async (req, res) => {
    try {
      const users = await storage.getAllUsers();
      const products = await storage.getAllProducts();
      const orders = await storage.getAllOrders();
      const robots = await storage.getAllRobots();

      res.json({
        totalUsers: users.length,
        usersByRole: {
          superadmin: users.filter(u => u.role === "superadmin").length,
          admin: users.filter(u => u.role === "admin").length,
          teknisi: users.filter(u => u.role === "teknisi").length,
          customer: users.filter(u => u.role === "customer").length,
        },
        totalProducts: products.length,
        activeProducts: products.filter(p => p.isActive).length,
        totalOrders: orders.length,
        ordersByStatus: {
          pending: orders.filter(o => o.status === "pending").length,
          processing: orders.filter(o => o.status === "processing").length,
          shipped: orders.filter(o => o.status === "shipped").length,
          delivered: orders.filter(o => o.status === "delivered").length,
        },
        totalRobots: robots.length,
        activeRobots: robots.filter(r => r.status === "active").length,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to get stats" });
    }
  });

  return httpServer;
}
