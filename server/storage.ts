import { 
  type User, type InsertUser, 
  type Product, type InsertProduct,
  type Order, type InsertOrder,
  type OrderItem, type InsertOrderItem,
  type ForumThread, type InsertForumThread,
  type ForumComment, type InsertForumComment,
  type Robot, type InsertRobot,
  type SensorData, type InsertSensorData,
  type MaintenanceTask, type InsertMaintenanceTask,
  type ActivityLog, type InsertActivityLog,
  type CartItem, type InsertCartItem,
  type UserRole
} from "@shared/schema";
import { randomUUID } from "crypto";
import bcrypt from "bcryptjs";
import { PostgresStorage } from "./postgresStorage";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined>;
  updateUserRefreshToken(id: string, refreshToken: string | null): Promise<void>;
  getAllUsers(): Promise<User[]>;
  getUsersByRole(role: UserRole): Promise<User[]>;
  getUsersByStatus(status: string): Promise<User[]>;
  deleteUser(id: string): Promise<boolean>;

  getProduct(id: string): Promise<Product | undefined>;
  getAllProducts(): Promise<Product[]>;
  getActiveProducts(): Promise<Product[]>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<boolean>;

  getOrder(id: string): Promise<Order | undefined>;
  getOrdersByUser(userId: string): Promise<Order[]>;
  getAllOrders(): Promise<Order[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrderStatus(id: string, status: string): Promise<Order | undefined>;
  
  getOrderItems(orderId: string): Promise<OrderItem[]>;
  createOrderItem(item: InsertOrderItem): Promise<OrderItem>;

  getForumThread(id: string): Promise<ForumThread | undefined>;
  getAllForumThreads(): Promise<ForumThread[]>;
  createForumThread(thread: InsertForumThread): Promise<ForumThread>;
  updateForumThread(id: string, data: Partial<InsertForumThread>): Promise<ForumThread | undefined>;
  deleteForumThread(id: string): Promise<boolean>;
  incrementThreadViewCount(id: string): Promise<void>;

  getForumComments(threadId: string): Promise<ForumComment[]>;
  createForumComment(comment: InsertForumComment): Promise<ForumComment>;
  deleteForumComment(id: string): Promise<boolean>;

  getRobot(id: string): Promise<Robot | undefined>;
  getRobotBySerialNumber(serialNumber: string): Promise<Robot | undefined>;
  getAllRobots(): Promise<Robot[]>;
  createRobot(robot: InsertRobot): Promise<Robot>;
  updateRobot(id: string, data: Partial<InsertRobot>): Promise<Robot | undefined>;
  deleteRobot(id: string): Promise<boolean>;
  // Robot ownership
  createRobotOwner(userId: string, robotId: string): Promise<{ id: string; userId: string; robotId: string; createdAt: Date }>;
  getRobotsByUser(userId: string): Promise<Robot[]>;
  getOwnersByRobot(robotId: string): Promise<Array<{ id: string; userId: string; robotId: string; createdAt: Date }>>;
  // remove ownership link for a given user and robot
  deleteRobotOwner(userId: string, robotId: string): Promise<boolean>;

  getSensorData(robotId: string, limit?: number): Promise<SensorData[]>;
  getLatestSensorData(): Promise<SensorData[]>;
  createSensorData(data: InsertSensorData): Promise<SensorData>;

  getMaintenanceTask(id: string): Promise<MaintenanceTask | undefined>;
  getAllMaintenanceTasks(): Promise<MaintenanceTask[]>;
  getMaintenanceTasksByTechnician(technicianId: string): Promise<MaintenanceTask[]>;
  getMaintenanceTasksByRobot(robotId: string): Promise<MaintenanceTask[]>;
  createMaintenanceTask(task: InsertMaintenanceTask): Promise<MaintenanceTask>;
  updateMaintenanceTask(id: string, data: Partial<InsertMaintenanceTask>): Promise<MaintenanceTask | undefined>;

  createActivityLog(log: InsertActivityLog): Promise<ActivityLog>;
  getActivityLogs(limit?: number): Promise<ActivityLog[]>;
  getActivityLogsByUser(userId: string): Promise<ActivityLog[]>;

  getCartItems(userId: string): Promise<CartItem[]>;
  addToCart(item: InsertCartItem): Promise<CartItem>;
  updateCartItemQuantity(id: string, quantity: number): Promise<CartItem | undefined>;
  removeFromCart(id: string): Promise<boolean>;
  clearCart(userId: string): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private products: Map<string, Product>;
  private orders: Map<string, Order>;
  private orderItems: Map<string, OrderItem>;
  private forumThreads: Map<string, ForumThread>;
  private forumComments: Map<string, ForumComment>;
  private robots: Map<string, Robot>;
  private robotOwners: Map<string, { id: string; userId: string; robotId: string; createdAt: Date }>;
  private sensorData: Map<string, SensorData>;
  private maintenanceTasks: Map<string, MaintenanceTask>;
  private activityLogs: Map<string, ActivityLog>;
  private cartItems: Map<string, CartItem>;

  constructor() {
    this.users = new Map();
    this.products = new Map();
    this.orders = new Map();
    this.orderItems = new Map();
    this.forumThreads = new Map();
    this.forumComments = new Map();
    this.robots = new Map();
    this.robotOwners = new Map();
    this.sensorData = new Map();
    this.maintenanceTasks = new Map();
    this.activityLogs = new Map();
    this.cartItems = new Map();

    this.seedData();
  }

  private seedData() {
    // Seed Superadmin
    const superadminPassword = bcrypt.hashSync("SuperAdmin@2024!", 10);
    const superadmin: User = {
      id: randomUUID(),
      username: "superadmin",
      email: "muhammadaqilfazli@gmail.com",
      password: superadminPassword,
      role: "superadmin",
      status: "active",
      fullName: "Super Administrator",
      avatar: null,
      phone: null,
      address: null,
      isActive: true,
      refreshToken: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(superadmin.id, superadmin);

    // Seed Initial Admin
    const adminPassword = bcrypt.hashSync("Admin@2024!", 10);
    const admin: User = {
      id: randomUUID(),
      username: "admin",
      email: "farisalfajri17@gmail.com",
      password: adminPassword,
      role: "admin",
      status: "active",
      fullName: "Administrator",
      avatar: null,
      phone: null,
      address: null,
      isActive: true,
      refreshToken: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(admin.id, admin);

    // Seed robots
    const robot1: Robot = {
      id: randomUUID(),
      name: "SAVI-01",
      serialNumber: "SV-2024-001",
      status: "active",
      batteryLevel: 85,
      currentTask: "Harvesting Zone A",
      location: "Greenhouse Zone A",
      lastMaintenance: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      nextMaintenance: new Date(Date.now() + 23 * 24 * 60 * 60 * 1000),
      plantHeight: "25.5",
      leafColor: "green",
      leafCount: 12,
      basketFill: 45,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.robots.set(robot1.id, robot1);

    const robot2: Robot = {
      id: randomUUID(),
      name: "SAVI-02",
      serialNumber: "SV-2024-002",
      status: "charging",
      batteryLevel: 35,
      currentTask: null,
      location: "Charging Station",
      lastMaintenance: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
      nextMaintenance: new Date(Date.now() + 27 * 24 * 60 * 60 * 1000),
      plantHeight: null,
      leafColor: null,
      leafCount: null,
      basketFill: 0,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.robots.set(robot2.id, robot2);

    // no robotOwner seeded by default

    // Seed sensor data
    // Seed flattened sensor rows: one row per timestamp containing all sensor readings
    for (let i = 0; i < 24; i++) {
      const t = (20 + Math.random() * 15).toFixed(2);
      const h = (40 + Math.random() * 40).toFixed(2);
      const s = (30 + Math.random() * 40).toFixed(2);
      const l = (5000 + Math.random() * 10000).toFixed(2);
      const sensorEntry: SensorData = {
        id: randomUUID(),
        robotId: robot1.id,
        temperature: t as any,
        humidity: h as any,
        soilMoisture: s as any,
        light: l as any,
        location: "Greenhouse Zone A",
        createdAt: new Date(Date.now() - i * 60 * 60 * 1000),
      } as any;
      this.sensorData.set(sensorEntry.id, sensorEntry as any);
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    for (const user of this.users.values()) {
      if (user.username === username) return user;
    }
    return undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    for (const user of this.users.values()) {
      if (user.email === email) return user;
    }
    return undefined;
  }

  async createUser(data: InsertUser): Promise<User> {
    const user: User = {
      id: randomUUID(),
      username: data.username,
      email: data.email,
      password: data.password,
      role: data.role || "customer",
      status: data.role === "teknisi" ? "pending" : "active",
      fullName: data.fullName,
      avatar: null,
      phone: null,
      address: null,
      isActive: true,
      refreshToken: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.users.set(user.id, user);
    return user;
  }

  async updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updated = { ...user, ...data, updatedAt: new Date() };
    this.users.set(id, updated);
    return updated;
  }

  async updateUserRefreshToken(id: string, refreshToken: string | null): Promise<void> {
    const user = this.users.get(id);
    if (user) {
      user.refreshToken = refreshToken;
      user.updatedAt = new Date();
      this.users.set(id, user);
    }
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  async getUsersByRole(role: UserRole): Promise<User[]> {
    return Array.from(this.users.values()).filter(u => u.role === role);
  }

  async getUsersByStatus(status: string): Promise<User[]> {
    return Array.from(this.users.values()).filter(u => u.status === status);
  }

  async deleteUser(id: string): Promise<boolean> {
    return this.users.delete(id);
  }

  async getProduct(id: string): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async getAllProducts(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  async getActiveProducts(): Promise<Product[]> {
    return Array.from(this.products.values()).filter(p => p.isActive);
  }

  async createProduct(data: InsertProduct): Promise<Product> {
    const product: Product = {
      id: randomUUID(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.products.set(product.id, product);
    return product;
  }

  async updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | undefined> {
    const product = this.products.get(id);
    if (!product) return undefined;
    const updated = { ...product, ...data, updatedAt: new Date() };
    this.products.set(id, updated);
    return updated;
  }

  async deleteProduct(id: string): Promise<boolean> {
    return this.products.delete(id);
  }

  async getOrder(id: string): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async getOrdersByUser(userId: string): Promise<Order[]> {
    return Array.from(this.orders.values()).filter(o => o.userId === userId);
  }

  async getAllOrders(): Promise<Order[]> {
    return Array.from(this.orders.values());
  }

  async createOrder(data: InsertOrder): Promise<Order> {
    const order: Order = {
      id: randomUUID(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.orders.set(order.id, order);
    return order;
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    const order = this.orders.get(id);
    if (!order) return undefined;
    const updated = { ...order, status: status as any, updatedAt: new Date() };
    this.orders.set(id, updated);
    return updated;
  }

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    return Array.from(this.orderItems.values()).filter(oi => oi.orderId === orderId);
  }

  async createOrderItem(data: InsertOrderItem): Promise<OrderItem> {
    const item: OrderItem = {
      id: randomUUID(),
      ...data,
    };
    this.orderItems.set(item.id, item);
    return item;
  }

  async getForumThread(id: string): Promise<ForumThread | undefined> {
    return this.forumThreads.get(id);
  }

  async getAllForumThreads(): Promise<ForumThread[]> {
    return Array.from(this.forumThreads.values());
  }

  async createForumThread(data: InsertForumThread): Promise<ForumThread> {
    const thread: ForumThread = {
      id: randomUUID(),
      ...data,
      viewCount: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.forumThreads.set(thread.id, thread);
    return thread;
  }

  async updateForumThread(id: string, data: Partial<InsertForumThread>): Promise<ForumThread | undefined> {
    const thread = this.forumThreads.get(id);
    if (!thread) return undefined;
    const updated = { ...thread, ...data, updatedAt: new Date() };
    this.forumThreads.set(id, updated);
    return updated;
  }

  async deleteForumThread(id: string): Promise<boolean> {
    return this.forumThreads.delete(id);
  }

  async incrementThreadViewCount(id: string): Promise<void> {
    const thread = this.forumThreads.get(id);
    if (thread) {
      thread.viewCount = (thread.viewCount || 0) + 1;
      thread.updatedAt = new Date();
      this.forumThreads.set(id, thread);
    }
  }

  async getForumComments(threadId: string): Promise<ForumComment[]> {
    return Array.from(this.forumComments.values()).filter(c => c.threadId === threadId);
  }

  async createForumComment(data: InsertForumComment): Promise<ForumComment> {
    const comment: ForumComment = {
      id: randomUUID(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.forumComments.set(comment.id, comment);
    return comment;
  }

  async deleteForumComment(id: string): Promise<boolean> {
    return this.forumComments.delete(id);
  }

  async getRobot(id: string): Promise<Robot | undefined> {
    return this.robots.get(id);
  }

  async getRobotBySerialNumber(serialNumber: string): Promise<Robot | undefined> {
    for (const robot of this.robots.values()) {
      if (robot.serialNumber === serialNumber) return robot;
    }
    return undefined;
  }

  async getAllRobots(): Promise<Robot[]> {
    return Array.from(this.robots.values());
  }

  async createRobot(data: InsertRobot): Promise<Robot> {
    const robot: Robot = {
      id: randomUUID(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.robots.set(robot.id, robot);
    return robot;
  }

  async updateRobot(id: string, data: Partial<InsertRobot>): Promise<Robot | undefined> {
    const robot = this.robots.get(id);
    if (!robot) return undefined;
    const updated = { ...robot, ...data, updatedAt: new Date() };
    this.robots.set(id, updated);
    return updated;
  }

  async deleteRobot(id: string): Promise<boolean> {
    return this.robots.delete(id);
  }

  // Robot ownership
  async createRobotOwner(userId: string, robotId: string): Promise<{ id: string; userId: string; robotId: string; createdAt: Date }> {
    const id = randomUUID();
    const entry = { id, userId, robotId, createdAt: new Date() };
    this.robotOwners.set(id, entry);
    return entry;
  }

  async deleteRobotOwner(userId: string, robotId: string): Promise<boolean> {
    for (const [k, v] of this.robotOwners.entries()) {
      if (v.userId === userId && v.robotId === robotId) {
        this.robotOwners.delete(k);
        return true;
      }
    }
    return false;
  }

  async getRobotsByUser(userId: string): Promise<Robot[]> {
    const ids = Array.from(this.robotOwners.values()).filter(r => r.userId === userId).map(r => r.robotId);
    return Array.from(this.robots.values()).filter(robot => ids.includes(robot.id));
  }

  async getOwnersByRobot(robotId: string): Promise<Array<{ id: string; userId: string; robotId: string; createdAt: Date }>> {
    return Array.from(this.robotOwners.values()).filter(r => r.robotId === robotId);
  }

  async getSensorData(robotId: string, limit: number = 100): Promise<SensorData[]> {
    return Array.from(this.sensorData.values())
      .filter(s => s.robotId === robotId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, limit);
  }

  async getLatestSensorData(): Promise<SensorData[]> {
    // Return the latest row per robot
    const latest = new Map<string, SensorData>();
    Array.from(this.sensorData.values()).forEach((sensor) => {
      const key = sensor.robotId || "unknown";
      const current = latest.get(key);
      if (!current || (sensor.createdAt && current.createdAt && sensor.createdAt > current.createdAt)) {
        latest.set(key, sensor);
      }
    });
    return Array.from(latest.values());
  }

  async createSensorData(data: InsertSensorData): Promise<SensorData> {
    const sensor: SensorData = {
      id: randomUUID(),
      robotId: data.robotId,
      temperature: data.temperature ?? null,
      humidity: data.humidity ?? null,
      soilMoisture: data.soilMoisture ?? null,
      light: data.light ?? null,
      location: data.location || null,
      createdAt: new Date(),
    } as any;
    this.sensorData.set(sensor.id, sensor as any);
    return sensor as any;
  }

  async getMaintenanceTask(id: string): Promise<MaintenanceTask | undefined> {
    return this.maintenanceTasks.get(id);
  }

  async getAllMaintenanceTasks(): Promise<MaintenanceTask[]> {
    return Array.from(this.maintenanceTasks.values());
  }

  async getMaintenanceTasksByTechnician(technicianId: string): Promise<MaintenanceTask[]> {
    return Array.from(this.maintenanceTasks.values()).filter(t => t.technicianId === technicianId);
  }

  async getMaintenanceTasksByRobot(robotId: string): Promise<MaintenanceTask[]> {
    return Array.from(this.maintenanceTasks.values()).filter(t => t.robotId === robotId);
  }

  async createMaintenanceTask(data: InsertMaintenanceTask): Promise<MaintenanceTask> {
    const task: MaintenanceTask = {
      id: randomUUID(),
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.maintenanceTasks.set(task.id, task);
    return task;
  }

  async updateMaintenanceTask(id: string, data: Partial<InsertMaintenanceTask>): Promise<MaintenanceTask | undefined> {
    const task = this.maintenanceTasks.get(id);
    if (!task) return undefined;
    const updated = { ...task, ...data, updatedAt: new Date() };
    this.maintenanceTasks.set(id, updated);
    return updated;
  }

  async createActivityLog(data: InsertActivityLog): Promise<ActivityLog> {
    const log: ActivityLog = {
      id: randomUUID(),
      ...data,
      createdAt: new Date(),
    };
    this.activityLogs.set(log.id, log);
    return log;
  }

  async getActivityLogs(limit: number = 100): Promise<ActivityLog[]> {
    return Array.from(this.activityLogs.values())
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0))
      .slice(0, limit);
  }

  async getActivityLogsByUser(userId: string): Promise<ActivityLog[]> {
    return Array.from(this.activityLogs.values()).filter(l => l.userId === userId);
  }

  async getCartItems(userId: string): Promise<CartItem[]> {
    return Array.from(this.cartItems.values()).filter(c => c.userId === userId);
  }

  async addToCart(data: InsertCartItem): Promise<CartItem> {
    // If a cart item for the same user/product exists, increment its quantity
    for (const [id, existing] of this.cartItems) {
      if (existing.userId === data.userId && existing.productId === data.productId) {
        existing.quantity = (existing.quantity || 0) + (data.quantity || 0);
        this.cartItems.set(id, existing);
        return existing;
      }
    }

    const item: CartItem = {
      id: randomUUID(),
      ...data,
      createdAt: new Date(),
    };
    this.cartItems.set(item.id, item);
    return item;
  }

  async updateCartItemQuantity(id: string, quantity: number): Promise<CartItem | undefined> {
    const item = this.cartItems.get(id);
    if (!item) return undefined;
    item.quantity = quantity;
    this.cartItems.set(id, item);
    return item;
  }

  async removeFromCart(id: string): Promise<boolean> {
    return this.cartItems.delete(id);
  }

  async clearCart(userId: string): Promise<void> {
    for (const [id, item] of this.cartItems) {
      if (item.userId === userId) {
        this.cartItems.delete(id);
      }
    }
  }
}

// Force Postgres-only storage. If DATABASE_URL is not set, throw a clear error
// so the developer knows to configure Postgres rather than silently falling
// back to the in-memory `MemStorage` implementation.
if (!process.env.DATABASE_URL || process.env.DATABASE_URL.length === 0) {
  console.error("DATABASE_URL is not set. Postgres storage is required. Set DATABASE_URL to continue.");
  throw new Error("DATABASE_URL required: Postgres storage must be configured.");
}

export const storage = new PostgresStorage();
