import type { Request, Response, NextFunction } from "express";
import { verifyIdToken } from "../firebase";
import { storage } from "../storage";

export interface FirebaseAuthRequest extends Request {
  user?: {
    uid: string;
    email: string;
    role: string;
    status: string;
    id: string;
  };
}

export async function verifyFirebaseToken(
  req: FirebaseAuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split("Bearer ")[1];

    if (!token) {
      return res.status(401).json({ message: "Access token required" });
    }

    const decodedToken = await verifyIdToken(token);
    const email = decodedToken.email;

    if (!email) {
      return res.status(401).json({ message: "Invalid token: no email" });
    }

    // Find user in database by Firebase UID
    const users = await storage.getAllUsers();
    const dbUser = users.find((u) => u.uid === decodedToken.uid);

    if (!dbUser) {
      return res.status(404).json({ message: "User not found in database" });
    }

    // Check status
    if (dbUser.status === "pending") {
      return res.status(403).json({ message: "Akun sedang menunggu verifikasi admin" });
    }

    if (dbUser.status === "suspended") {
      return res.status(403).json({ message: "Akun Anda telah dinonaktifkan" });
    }

    req.user = {
      uid: decodedToken.uid,
      email: email,
      role: dbUser.role,
      status: dbUser.status,
      id: dbUser.id,
    };

    next();
  } catch (error: any) {
    console.error("Firebase token verification error:", error);
    return res.status(403).json({ message: "Invalid or expired token" });
  }
}

export function authorizeRoles(...roles: string[]) {
  return (req: FirebaseAuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "Access denied" });
    }
    next();
  };
}
