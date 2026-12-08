
import express from "express";
import { protect, adminOnly } from "../middleware/auth.middleware";

const router = express.Router();

router.get(
  "/dashboard",
  protect,
  adminOnly,
  (req, res) => {
    res.status(200).json({
      message: "Welcome to Admin Dashboard!",
      adminId: req.user?.userId
    });
  }
);

export default router;
