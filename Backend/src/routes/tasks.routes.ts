import express from "express";
import {
  createTask,
  deleteTask,
  getTaskImage,
  getTasks,
  updateTask
} from "../controllers/tasks.controller";
import { protect } from "../middleware/auth.middleware";
import { uploadTaskImages } from "../middleware/taskUpload.middleware";

const router = express.Router();

router.use(protect);
router.get("/", getTasks);
router.post("/", uploadTaskImages, createTask);
router.get("/:id/images/:filename", getTaskImage);
router.patch("/:id", updateTask);
router.delete("/:id", deleteTask);

export default router;
