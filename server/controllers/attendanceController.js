const prisma = require("../utils/prisma");

// =====================================================
// CONSTANTS
// =====================================================

const ALLOWED_STATUSES = [
  "NOT_MARKED",
  "PRESENT",
  "ABSENT",
  "LATE",
  "EXCUSED",
];

// =====================================================
// HELPER: Normalize Attendance Date
// =====================================================

const normalizeDate = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  date.setHours(0, 0, 0, 0);

  return date;
};

const getToday = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
};

// =====================================================
// HELPER: Check Teacher Access To Student
//
// ADMIN -> true
//
// TEACHER -> true only if teacher teaches
//            a subject belonging to student's class
//
// STUDENT -> handled separately
// =====================================================

const teacherCanAccessStudent = async (
  userId,
  studentId
) => {
  const teacher =
    await prisma.teacher.findUnique({
      where: {
        userId,
      },
      select: {
        id: true,
      },
    });

  if (!teacher) {
    return false;
  }

  const student =
    await prisma.student.findUnique({
      where: {
        id: studentId,
      },
      select: {
        classId: true,
      },
    });

  if (!student) {
    return false;
  }

  // If student has no class,
  // teacher cannot manage attendance.
  if (!student.classId) {
    return false;
  }

  const subject =
    await prisma.subject.findFirst({
      where: {
        teacherId: teacher.id,
        classId: student.classId,
      },
      select: {
        id: true,
      },
    });

  return Boolean(subject);
};

// =====================================================
// HELPER: Check Attendance Access
// =====================================================

const canAccessAttendance = async (
  req,
  studentId,
  options = {}
) => {
  const {
    allowStudent = false,
    allowTeacher = true,
  } = options;

  if (!req.user) {
    return false;
  }

  // ADMIN
  if (req.user.role === "ADMIN") {
    return true;
  }

  // TEACHER
  if (
    req.user.role === "TEACHER" &&
    allowTeacher
  ) {
    return teacherCanAccessStudent(
      req.user.id,
      studentId
    );
  }

  // STUDENT
  if (
    req.user.role === "STUDENT" &&
    allowStudent
  ) {
    const student =
      await prisma.student.findUnique({
        where: {
          userId: req.user.id,
        },
        select: {
          id: true,
        },
      });

    return (
      student &&
      student.id === studentId
    );
  }

  return false;
};

// =====================================================
// CREATE ATTENDANCE
//
// ADMIN + TEACHER
// =====================================================

const createAttendance = async (
  req,
  res
) => {
  try {
    const {
      studentId,
      date,
      status,
      note,
    } = req.body;

    // -----------------------------------------------
    // Validation
    // -----------------------------------------------

    if (
      !studentId ||
      !date ||
      !status
    ) {
      return res.status(400).json({
        success: false,
        message:
          "studentId, date and status are required",
      });
    }

    const parsedStudentId =
      Number(studentId);

    if (
      !Number.isInteger(
        parsedStudentId
      ) ||
      parsedStudentId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid studentId",
      });
    }

    if (
      !ALLOWED_STATUSES.includes(
        status
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid attendance status",
      });
    }

    // -----------------------------------------------
    // Date
    // -----------------------------------------------

    const attendanceDate =
      normalizeDate(date);

    if (!attendanceDate) {
      return res.status(400).json({
        success: false,
        message: "Invalid date",
      });
    }

    if (attendanceDate > getToday()) {
      return res.status(400).json({
        success: false,
        message: "Attendance cannot be recorded for a future date",
      });
    }

    // -----------------------------------------------
    // Check Student
    // -----------------------------------------------

    const student =
      await prisma.student.findUnique({
        where: {
          id: parsedStudentId,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
          class: true,
          section: true,
        },
      });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    // -----------------------------------------------
    // Duplicate Check
    // -----------------------------------------------

    const existingAttendance =
      await prisma.attendance.findUnique({
        where: {
          studentId_date: {
            studentId:
              parsedStudentId,
            date: attendanceDate,
          },
        },
      });

    if (existingAttendance) {
      return res.status(409).json({
        success: false,
        message:
          "Attendance already exists for this student on this date",
      });
    }

    // -----------------------------------------------
    // Create Attendance
    // -----------------------------------------------

    const attendance =
      await prisma.attendance.create({
        data: {
          studentId:
            parsedStudentId,
          date: attendanceDate,
          status,
          note:
            note && typeof note === "string"
              ? note.trim()
              : null,
        },

        include: {
          student: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
              class: true,
              section: true,
            },
          },
        },
      });

    return res.status(201).json({
      success: true,
      message:
        "Attendance created successfully",
      attendance,
    });
  } catch (error) {
    console.error(
      "CREATE ATTENDANCE ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while creating attendance",
    });
  }
};

// =====================================================
// GET ALL ATTENDANCE
//
// ADMIN -> all
// TEACHER -> assigned classes
// STUDENT -> own records only
// =====================================================

const getAttendance = async (
  req,
  res
) => {
  try {
    const {
      studentId,
      date,
      status,
    } = req.query;

    const where = {};

    // -----------------------------------------------
    // STUDENT
    // -----------------------------------------------

    if (
      req.user.role === "STUDENT"
    ) {
      const student =
        await prisma.student.findUnique({
          where: {
            userId: req.user.id,
          },
          select: {
            id: true,
          },
        });

      if (!student) {
        return res.status(404).json({
          success: false,
          message:
            "Student profile not found",
        });
      }

      where.studentId =
        student.id;
    }

    // -----------------------------------------------
    // Specific Student Filter
    // -----------------------------------------------

    if (studentId) {
      const parsedStudentId =
        Number(studentId);

      if (
        !Number.isInteger(
          parsedStudentId
        ) ||
        parsedStudentId <= 0
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid studentId",
        });
      }

      // Student cannot request another student
      if (
        req.user.role ===
        "STUDENT" &&
        where.studentId !==
          parsedStudentId
      ) {
        return res.status(403).json({
          success: false,
          message:
            "Access denied. You can only view your own attendance.",
        });
      }

      where.studentId =
        parsedStudentId;
    }

    // -----------------------------------------------
    // Status Filter
    // -----------------------------------------------

    if (status) {
      if (
        !ALLOWED_STATUSES.includes(
          status
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid attendance status",
        });
      }

      where.status = status;
    }

    // -----------------------------------------------
    // Date Filter
    // -----------------------------------------------

    if (date) {
      const attendanceDate =
        normalizeDate(date);

      if (!attendanceDate) {
        return res.status(400).json({
          success: false,
          message: "Invalid date",
        });
      }

      const nextDate =
        new Date(
          attendanceDate
        );

      nextDate.setDate(
        nextDate.getDate() + 1
      );

      where.date = {
        gte: attendanceDate,
        lt: nextDate,
      };
    }

    // -----------------------------------------------
    // Fetch Attendance
    // -----------------------------------------------

    const attendance =
      await prisma.attendance.findMany({
        where,

        include: {
          student: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  phone: true,
                },
              },
              class: true,
              section: true,
            },
          },
        },

        orderBy: [
          {
            date: "desc",
          },
          {
            id: "desc",
          },
        ],
      });

    return res.status(200).json({
      success: true,
      count: attendance.length,
      attendance,
    });
  } catch (error) {
    console.error(
      "GET ATTENDANCE ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching attendance",
    });
  }
};

// =====================================================
// GET SINGLE ATTENDANCE
//
// ADMIN -> any
// TEACHER -> assigned class
// STUDENT -> own
// =====================================================

const getAttendanceById = async (
  req,
  res
) => {
  try {
    const attendanceId =
      Number(req.params.id);

    if (
      !Number.isInteger(
        attendanceId
      ) ||
      attendanceId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid attendance ID",
      });
    }

    const attendance =
      await prisma.attendance.findUnique({
        where: {
          id: attendanceId,
        },

        include: {
          student: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  phone: true,
                },
              },
              class: true,
              section: true,
            },
          },
        },
      });

    if (!attendance) {
      return res.status(404).json({
        success: false,
        message:
          "Attendance not found",
      });
    }

    const allowed =
      await canAccessAttendance(
        req,
        attendance.studentId,
        {
          allowStudent: true,
          allowTeacher: true,
        }
      );

    if (!allowed) {
      return res.status(403).json({
        success: false,
        message:
          "Access denied. You do not have permission to view this attendance record.",
      });
    }

    return res.status(200).json({
      success: true,
      attendance,
    });
  } catch (error) {
    console.error(
      "GET ATTENDANCE ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching attendance",
    });
  }
};

// =====================================================
// UPDATE ATTENDANCE
//
// ADMIN -> any
// TEACHER -> assigned class
// STUDENT -> no
// =====================================================

const updateAttendance = async (
  req,
  res
) => {
  try {
    const attendanceId =
      Number(req.params.id);

    if (
      !Number.isInteger(
        attendanceId
      ) ||
      attendanceId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid attendance ID",
      });
    }

    const {
      status,
      note,
      date,
    } = req.body;

    const existingAttendance =
      await prisma.attendance.findUnique({
        where: {
          id: attendanceId,
        },
      });

    if (!existingAttendance) {
      return res.status(404).json({
        success: false,
        message:
          "Attendance not found",
      });
    }

    const data = {};

    // -----------------------------------------------
    // Status
    // -----------------------------------------------

    if (
      status !== undefined
    ) {
      if (
        !ALLOWED_STATUSES.includes(
          status
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid attendance status",
        });
      }

      data.status = status;
    }

    // -----------------------------------------------
    // Note
    // -----------------------------------------------

    if (
      note !== undefined
    ) {
      data.note =
        note &&
        typeof note === "string"
          ? note.trim()
          : null;
    }

    // -----------------------------------------------
    // Date
    // -----------------------------------------------

    if (
      date !== undefined
    ) {
      const attendanceDate =
        normalizeDate(date);

      if (!attendanceDate) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid date",
        });
      }

      if (attendanceDate > getToday()) {
        return res.status(400).json({
          success: false,
          message: "Attendance cannot be recorded for a future date",
        });
      }

      const duplicate =
        await prisma.attendance.findFirst({
          where: {
            studentId:
              existingAttendance.studentId,

            date:
              attendanceDate,

            NOT: {
              id: attendanceId,
            },
          },
        });

      if (duplicate) {
        return res.status(409).json({
          success: false,
          message:
            "Attendance already exists for this date",
        });
      }

      data.date =
        attendanceDate;
    }

    // -----------------------------------------------
    // Prevent Empty Update
    // -----------------------------------------------

    if (
      Object.keys(data).length === 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "No valid fields provided for update",
      });
    }

    // -----------------------------------------------
    // Update
    // -----------------------------------------------

    const attendance =
      await prisma.attendance.update({
        where: {
          id: attendanceId,
        },

        data,

        include: {
          student: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
              class: true,
              section: true,
            },
          },
        },
      });

    return res.status(200).json({
      success: true,
      message:
        "Attendance updated successfully",
      attendance,
    });
  } catch (error) {
    console.error(
      "UPDATE ATTENDANCE ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while updating attendance",
    });
  }
};

// =====================================================
// DELETE ATTENDANCE
//
// ADMIN ONLY
// =====================================================

const deleteAttendance = async (
  req,
  res
) => {
  try {
    const attendanceId =
      Number(req.params.id);

    if (
      !Number.isInteger(
        attendanceId
      ) ||
      attendanceId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid attendance ID",
      });
    }

    const attendance =
      await prisma.attendance.findUnique({
        where: {
          id: attendanceId,
        },
      });

    if (!attendance) {
      return res.status(404).json({
        success: false,
        message:
          "Attendance not found",
      });
    }

    await prisma.attendance.delete({
      where: {
        id: attendanceId,
      },
    });

    return res.status(200).json({
      success: true,
      message:
        "Attendance deleted successfully",
    });
  } catch (error) {
    console.error(
      "DELETE ATTENDANCE ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while deleting attendance",
    });
  }
};

// =====================================================
// STUDENT ATTENDANCE PERCENTAGE
//
// ADMIN -> any student
// TEACHER -> assigned class
// STUDENT -> own student only
// =====================================================

const getStudentAttendancePercentage =
  async (req, res) => {
    try {
      const studentId =
        Number(
          req.params.studentId
        );

      if (
        !Number.isInteger(
          studentId
        ) ||
        studentId <= 0
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid student ID",
        });
      }

      // -----------------------------------------------
      // Check Access
      // -----------------------------------------------

      const allowed =
        await canAccessAttendance(
          req,
          studentId,
          {
            allowStudent: true,
            allowTeacher: true,
          }
        );

      if (!allowed) {
        return res.status(403).json({
          success: false,
          message:
            "Access denied. You do not have permission to view this student's attendance.",
        });
      }

      // -----------------------------------------------
      // Find Student
      // -----------------------------------------------

      const student =
        await prisma.student.findUnique({
          where: {
            id: studentId,
          },

          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },

            class: true,
            section: true,
          },
        });

      if (!student) {
        return res.status(404).json({
          success: false,
          message:
            "Student not found",
        });
      }

      // -----------------------------------------------
      // Attendance Records
      // -----------------------------------------------

      const records =
        await prisma.attendance.findMany({
          where: {
            studentId,
          },

          select: {
            status: true,
          },
        });

      const totalDays =
        records.length;

      const presentDays =
        records.filter(
          (record) =>
            record.status ===
              "PRESENT" ||
            record.status ===
              "LATE"
        ).length;

      const absentDays =
        records.filter(
          (record) =>
            record.status ===
            "ABSENT"
        ).length;

      const excusedDays =
        records.filter(
          (record) =>
            record.status ===
            "EXCUSED"
        ).length;

      const percentage =
        totalDays === 0
          ? 0
          : Number(
              (
                (presentDays /
                  totalDays) *
                100
              ).toFixed(2)
            );

      return res.status(200).json({
        success: true,

        student: {
          id: student.id,
          name: student.user.name,
          class: student.class,
          section: student.section,
        },

        statistics: {
          totalDays,
          presentDays,
          absentDays,
          excusedDays,
          percentage,
        },
      });
    } catch (error) {
      console.error(
        "ATTENDANCE PERCENTAGE ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Server error while calculating attendance percentage",
      });
    }
  };

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  createAttendance,
  getAttendance,
  getAttendanceById,
  updateAttendance,
  deleteAttendance,
  getStudentAttendancePercentage,
};