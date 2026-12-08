
import express from "express";

import {
  register,
  login,
  logout,
  getMe,
  updateProfile
} from "../controllers/auth.controller";

import { protect } from "../middleware/auth.middleware";

const router = express.Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", logout);

router.get("/me", protect, getMe);
router.patch("/profile", protect, updateProfile);

export default router;
