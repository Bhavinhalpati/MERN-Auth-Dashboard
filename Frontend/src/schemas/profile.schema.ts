import { z } from "zod";

export const profileSchema = z.object({
  name: z.string().trim().min(3, "Name must contain at least 3 characters"),
  currentPassword: z.string().optional(),
  newPassword: z.string().optional(),
  confirmPassword: z.string().optional()
}).superRefine((data, context) => {
  if (data.newPassword || data.confirmPassword || data.currentPassword) {
    if (!data.currentPassword) {
      context.addIssue({
        code: "custom",
        path: ["currentPassword"],
        message: "Enter your current password"
      });
    }

    if (!data.newPassword || data.newPassword.length < 8) {
      context.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "New password must contain at least 8 characters"
      });
    }

    if (data.newPassword !== data.confirmPassword) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Passwords do not match"
      });
    }
  }
});

export type ProfileFormData = z.infer<typeof profileSchema>;
