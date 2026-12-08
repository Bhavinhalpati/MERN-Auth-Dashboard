
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User";

interface JwtPayload {
  userId: string;
  role: "admin" | "user";
}

declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        role: "admin" | "user";
      };
    }
  }
}

export const protect = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.cookies.token;

    if (!token) {
      return res.status(401).json({
        message: "Not authorized. Please login."
      });
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET as string
    ) as JwtPayload;

    if (
      !mongoose.isValidObjectId(decoded.userId) ||
      !["admin", "user"].includes(decoded.role)
    ) {
      return res.status(401).json({
        message: "Invalid authentication token"
      });
    }

    req.user = {
      userId: decoded.userId,
      role: decoded.role
    };

    next();

  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
};



export const adminOnly = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const user = await User.findById(req.user?.userId);

    if (!user || user.role !== "admin") {
      return res.status(403).json({
        message: "Access denied. Admin only."
      });
    }

    next();
  } catch (error) {
    return res.status(500).json({
      message: "Authorization failed"
    });
  }
};
