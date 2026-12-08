import fs from "node:fs/promises";
import path from "node:path";
import { Request, Response } from "express";
import mongoose from "mongoose";
import Task from "../models/Task";
import { createTaskSchema, updateTaskSchema } from "../schemas/task.schema";
import { taskUploadDirectory } from "../middleware/taskUpload.middleware";

const uploadedFiles = (req: Request): Express.Multer.File[] =>
  Array.isArray(req.files) ? req.files : [];

const removeUploadedFiles = async (files: Express.Multer.File[]) => {
  await Promise.all(files.map((file) => fs.unlink(file.path)));
};

const getRouteParam = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

export const getTasks = async (req: Request, res: Response) => {
  try {
    const tasks = await Task.find({ user: req.user!.userId }).sort({ createdAt: -1 });
    const normalizedTasks = tasks.map((task) => {
      const value = task.toObject();
      return {
        ...value,
        priority: value.priority ?? "Medium",
        status: value.status ?? (value.completed ? "Completed" : "Pending")
      };
    });

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const stats = normalizedTasks.reduce(
      (totals, task) => {
        totals.total += 1;
        if (task.status === "Completed") {
          totals.completed += 1;
        } else if (task.status === "Pending") {
          totals.pending += 1;
        }
        if (task.status !== "Completed" && task.dueDate && new Date(task.dueDate) < today) {
          totals.overdue += 1;
        }
        return totals;
      },
      { total: 0, pending: 0, completed: 0, overdue: 0 }
    );

    return res.status(200).json({ tasks: normalizedTasks, stats });
  } catch (error) {
    console.error("Unable to load tasks:", error);
    return res.status(500).json({ message: "Unable to load tasks." });
  }
};

export const createTask = async (req: Request, res: Response) => {
  const files = uploadedFiles(req);
  const result = createTaskSchema.safeParse(req.body);

  if (!result.success) {
    try {
      await removeUploadedFiles(files);
    } catch (error) {
      console.error("Unable to remove rejected task uploads:", error);
    }

    return res.status(400).json({
      message: "Validation failed",
      errors: result.error.flatten()
    });
  }

  try {
    const task = await Task.create({
      user: req.user!.userId,
      title: result.data.title,
      description: result.data.description,
      ...(result.data.dueDate ? { dueDate: new Date(`${result.data.dueDate}T00:00:00.000Z`) } : {}),
      images: files.map((file) => path.basename(file.filename)),
      priority: result.data.priority,
      status: result.data.status,
      completed: result.data.status === "Completed"
    });

    return res.status(201).json({ task });
  } catch (error) {
    try {
      await removeUploadedFiles(files);
    } catch (cleanupError) {
      console.error("Unable to remove task uploads after save failure:", cleanupError);
    }

    console.error("Unable to create task:", error);
    return res.status(500).json({ message: "Unable to create task." });
  }
};

export const updateTask = async (req: Request, res: Response) => {
  const taskId = getRouteParam(req.params.id);
  if (!taskId || !mongoose.isValidObjectId(taskId)) {
    return res.status(400).json({ message: "Invalid task ID." });
  }

  const result = updateTaskSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      message: "Validation failed",
      errors: result.error.flatten()
    });
  }

  try {
    const { completed, status, dueDate, ...fields } = result.data;
    const setUpdates: Record<string, unknown> = { ...fields };
    const unsetUpdates: Record<string, 1> = {};
    if (dueDate !== undefined) {
      if (dueDate === null) {
        unsetUpdates.dueDate = 1;
      } else {
        setUpdates.dueDate = new Date(`${dueDate}T00:00:00.000Z`);
      }
    }

    if (status !== undefined) {
      setUpdates.status = status;
      setUpdates.completed = status === "Completed";
    } else if (completed !== undefined) {
      setUpdates.status = completed ? "Completed" : "Pending";
      setUpdates.completed = completed;
    }

    const update: {
      $set?: Record<string, unknown>;
      $unset?: Record<string, 1>;
    } = {};
    if (Object.keys(setUpdates).length) update.$set = setUpdates;
    if (Object.keys(unsetUpdates).length) update.$unset = unsetUpdates;

    const task = await Task.findOneAndUpdate(
      { _id: taskId, user: req.user!.userId },
      update,
      { new: true, runValidators: true }
    );

    if (!task) {
      return res.status(404).json({ message: "Task not found." });
    }

    const value = task.toObject();
    return res.status(200).json({
      task: {
        ...value,
        priority: value.priority ?? "Medium",
        status: value.status ?? (value.completed ? "Completed" : "Pending")
      }
    });
  } catch (error) {
    console.error("Unable to update task:", error);
    return res.status(500).json({ message: "Unable to update task." });
  }
};

export const deleteTask = async (req: Request, res: Response) => {
  const taskId = getRouteParam(req.params.id);
  if (!taskId || !mongoose.isValidObjectId(taskId)) {
    return res.status(400).json({ message: "Invalid task ID." });
  }

  try {
    const task = await Task.findOneAndDelete({
      _id: taskId,
      user: req.user!.userId
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found." });
    }

    const userDirectory = path.join(taskUploadDirectory, req.user!.userId);
    await Promise.all(task.images.map(async (filename) => {
      const imagePath = path.join(userDirectory, path.basename(filename));
      try {
        await fs.unlink(imagePath);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
          throw error;
        }
      }
    }));

    return res.status(200).json({ message: "Task deleted." });
  } catch (error) {
    console.error("Unable to delete task:", error);
    return res.status(500).json({ message: "Unable to delete task." });
  }
};

export const getTaskImage = async (req: Request, res: Response) => {
  const taskId = getRouteParam(req.params.id);
  const requestedFilename = getRouteParam(req.params.filename);
  if (!taskId || !mongoose.isValidObjectId(taskId) || !requestedFilename) {
    return res.status(400).json({ message: "Invalid task ID." });
  }

  const filename = path.basename(requestedFilename);

  try {
    const task = await Task.findOne({
      _id: taskId,
      user: req.user!.userId,
      images: filename
    });

    if (!task) {
      return res.status(404).json({ message: "Image not found." });
    }

    const imagePath = path.join(taskUploadDirectory, req.user!.userId, filename);
    return res.sendFile(imagePath, {
      headers: {
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff"
      }
    }, (error) => {
      if (error && !res.headersSent) {
        res.status(404).json({ message: "Image not found." });
      }
    });
  } catch (error) {
    console.error("Unable to load task image:", error);
    return res.status(500).json({ message: "Unable to load image." });
  }
};
