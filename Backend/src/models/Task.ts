import mongoose, { Document, Schema } from "mongoose";

export const taskPriorities = ["High", "Medium", "Low"] as const;
export const taskStatuses = ["Pending", "In Progress", "Completed"] as const;

export type TaskPriority = typeof taskPriorities[number];
export type TaskStatus = typeof taskStatuses[number];

export interface ITask extends Document {
  user: mongoose.Types.ObjectId;
  title: string;
  description: string;
  dueDate?: Date;
  images: string[];
  completed: boolean;
  priority: TaskPriority;
  status?: TaskStatus;
}

const taskSchema = new Schema<ITask>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    },
    dueDate: {
      type: Date
    },
    images: {
      type: [String],
      default: []
    },
    completed: {
      type: Boolean,
      default: false
    },
    priority: {
      type: String,
      enum: taskPriorities,
      default: "Medium"
    },
    status: {
      type: String,
      enum: taskStatuses
    }
  },
  { timestamps: true }
);

export default mongoose.model<ITask>("Task", taskSchema);
