const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();
const { seed } = require("./seed");

// =====================================================
// ROUTES
// =====================================================

const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const classRoutes = require("./routes/classRoutes");
const teacherRoutes = require("./routes/teacherRoutes");
const subjectRoutes = require("./routes/subjectRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const examRoutes = require("./routes/examRoutes");
const resultRoutes = require("./routes/resultRoutes");
const feeRoutes = require("./routes/feeRoutes");
const reportRoutes = require("./routes/reportRoutes");
const onlineClassRoutes = require("./routes/onlineClassRoutes");
const homeworkRoutes = require("./routes/homeworkRoutes");
const chatRoutes = require("./routes/chatRoutes");
const calendarRoutes = require("./routes/calendarRoutes");
const announcementRoutes = require("./routes/announcementRoutes");

// =====================================================
// APP
// =====================================================

const app = express();

const PORT = process.env.PORT || 5000;

// =====================================================
// MIDDLEWARE
// =====================================================

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// =====================================================
// HOME
// =====================================================

app.get("/", (req, res) => {
  return res.status(200).json({
    success: true,
    message:
      "School Management System API is running",
  });
});

// =====================================================
// HEALTH CHECK
// =====================================================

app.get("/api/health", (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Server is healthy",
    timestamp: new Date().toISOString(),
  });
});

// =====================================================
// API ROUTES
// =====================================================

app.use("/api/auth", authRoutes);

app.use("/api/students", studentRoutes);

app.use("/api/classes", classRoutes);

app.use("/api/teachers", teacherRoutes);

app.use("/api/subjects", subjectRoutes);

app.use("/api/attendance", attendanceRoutes);

app.use("/api/exams", examRoutes);

app.use("/api/results", resultRoutes);

app.use("/api/fees", feeRoutes);

app.use("/api/reports", reportRoutes);

app.use("/api/online-classes", onlineClassRoutes);

app.use("/api/homework", homeworkRoutes);

app.use("/api/chat", chatRoutes);

app.use("/api/calendar", calendarRoutes);

app.use("/api/announcements", announcementRoutes);

// =====================================================
// 404 HANDLER
// =====================================================

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.originalUrl,
  });
});

// =====================================================
// GLOBAL ERROR HANDLER
// =====================================================

app.use((err, req, res, next) => {
  console.error("SERVER ERROR:", err);

  return res.status(err.status || 500).json({
    success: false,
    message:
      err.message || "Internal server error",
  });
});

// =====================================================
// START SERVER
// =====================================================

app.listen(PORT, () => {
  console.log(
    `Server running on http://localhost:${PORT}`
  );

  console.log(
    `Health check: http://localhost:${PORT}/api/health`
  );
});