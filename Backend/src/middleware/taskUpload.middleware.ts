import fs from "node:fs";
import fsPromises from "node:fs/promises";
import path from "node:path";
import multer from "multer";
import { Request, Response, NextFunction } from "express";

export const taskUploadDirectory = path.resolve(process.cwd(), "uploads", "tasks");

const extensionsByMimeType: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif"
};

const upload = multer({
  storage: multer.diskStorage({
    destination(req, _file, callback) {
      const userDirectory = path.join(taskUploadDirectory, req.user!.userId);
      fs.mkdir(userDirectory, { recursive: true }, (error) => callback(error, userDirectory));
    },
    filename(_req, file, callback) {
      callback(null, `${crypto.randomUUID()}${extensionsByMimeType[file.mimetype]}`);
    }
  }),
  limits: {
    files: 5,
    fileSize: 5 * 1024 * 1024
  },
  fileFilter(_req, file, callback) {
    if (!extensionsByMimeType[file.mimetype]) {
      callback(new Error("Only JPG, PNG, GIF, and WebP images are allowed."));
      return;
    }

    callback(null, true);
  }
});

const removePartialUploads = async (req: Request) => {
  const files = Array.isArray(req.files) ? req.files : [];
  await Promise.all(files.map((file) => fsPromises.unlink(file.path).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") {
      console.error("Unable to remove incomplete task upload:", error);
    }
  })));
};

export const uploadTaskImages = (req: Request, res: Response, next: NextFunction) => {
  upload.array("images", 5)(req, res, async (error: unknown) => {
    if (error instanceof multer.MulterError) {
      await removePartialUploads(req);

      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      const message = error.code === "LIMIT_FILE_SIZE"
        ? "Each image must be 5 MB or smaller."
        : error.code === "LIMIT_FILE_COUNT"
          ? "You can attach up to 5 images."
          : "Unable to upload the selected images.";
      return res.status(status).json({ message });
    }

    if (error) {
      await removePartialUploads(req);

      return res.status(400).json({
        message: error instanceof Error ? error.message : "Unable to upload images."
      });
    }

    next();
  });
};
