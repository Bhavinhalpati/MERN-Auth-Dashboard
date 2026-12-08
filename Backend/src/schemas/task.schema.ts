import { z } from "zod";
import { taskPriorities, taskStatuses } from "../models/Task";

const taskPrioritySchema = z.enum(taskPriorities);
const taskStatusSchema = z.enum(taskStatuses);

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

const dateSchema = z.string().refine(isValidDate, "Enter a valid due date");

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Task title is required").max(120, "Task title must be 120 characters or fewer"),
  description: z.string().trim().max(2000, "Description must be 2000 characters or fewer").optional().default(""),
  dueDate: dateSchema.optional(),
  priority: taskPrioritySchema.optional().default("Medium"),
  status: taskStatusSchema.optional().default("Pending")
});

export const updateTaskSchema = z.object({
  title: z.string().trim().min(1, "Task title is required").max(120, "Task title must be 120 characters or fewer").optional(),
  description: z.string().trim().max(2000, "Description must be 2000 characters or fewer").optional(),
  dueDate: z.union([dateSchema, z.null()]).optional(),
  priority: taskPrioritySchema.optional(),
  status: taskStatusSchema.optional(),
  completed: z.boolean().optional()
}).refine(
  (data) => Object.values(data).some((value) => value !== undefined),
  "Provide at least one task field to update"
);
