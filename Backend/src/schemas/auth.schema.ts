
import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(3, "Name must contain at least 3 characters"),

  email: z.string().email("Invalid email address"),

  password: z.string().min(8, "Password must contain at least 8 characters")
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),

  password: z.string().min(1, "Password is required")
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(3, "Name must contain at least 3 characters").optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8, "Password must contain at least 8 characters").optional()
}).refine(
  (data) => data.name !== undefined || data.newPassword !== undefined,
  { message: "Provide a name or new password to update" }
).refine(
  (data) => !data.newPassword || Boolean(data.currentPassword),
  { message: "Current password is required to change your password", path: ["currentPassword"] }
).refine(
  (data) => !data.currentPassword || Boolean(data.newPassword),
  { message: "New password is required when providing your current password", path: ["newPassword"] }
);

export type RegisterInput = z.infer<typeof registerSchema>;

export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
