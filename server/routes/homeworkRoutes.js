const express = require("express");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const {
  createHomework,
  getHomeworks,
  submitHomework,
} = require("../controllers/homeworkController");

const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

const uploadDirectory = path.join(__dirname, "../uploads/homework");
fs.mkdirSync(uploadDirectory, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      callback(null, uploadDirectory);
    },
    filename: (_req, file, callback) => {
      const extension = path.extname(file.originalname).toLowerCase();
      const baseName = path
        .basename(file.originalname, extension)
        .replace(/[^a-z0-9-_]/gi, "-")
        .slice(0, 60);

      callback(
        null,
        `${Date.now()}-${baseName || "homework"}${extension}`
      );
    },
  }),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = [
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "text/plain",
      "image/jpeg",
      "image/png",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      return callback(
        new Error("Only PDF, Office, text, JPG, and PNG files are allowed")
      );
    }

    return callback(null, true);
  },
});

router.get(
  "/",
  protect,
  authorize("ADMIN", "TEACHER", "STUDENT"),
  getHomeworks
);

router.post(
  "/",
  protect,
  authorize("ADMIN", "TEACHER"),
  createHomework
);

router.post(
  "/:id/submit",
  protect,
  authorize("STUDENT"),
  upload.single("file"),
  submitHomework
);

module.exports = router;
