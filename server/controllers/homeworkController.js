const prisma = require("../utils/prisma");

const createHomework = async (req, res) => {
  try {
    const { title, description, instructions, dueDate, classId, teacherId } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Homework title is required",
      });
    }

    if (!dueDate) {
      return res.status(400).json({
        success: false,
        message: "Due date is required",
      });
    }

    const parsedDueDate = new Date(dueDate);
    if (Number.isNaN(parsedDueDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid due date",
      });
    }

    let parsedClassId = null;
    if (classId !== undefined && classId !== null && classId !== "") {
      parsedClassId = Number(classId);
      if (!Number.isInteger(parsedClassId) || parsedClassId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid classId",
        });
      }

      const schoolClass = await prisma.schoolClass.findUnique({
        where: { id: parsedClassId },
      });

      if (!schoolClass) {
        return res.status(404).json({
          success: false,
          message: "Class not found",
        });
      }
    }

    let parsedTeacherId = null;
    if (teacherId !== undefined && teacherId !== null && teacherId !== "") {
      parsedTeacherId = Number(teacherId);
      if (!Number.isInteger(parsedTeacherId) || parsedTeacherId <= 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid teacherId",
        });
      }

      const teacher = await prisma.teacher.findUnique({
        where: { id: parsedTeacherId },
      });

      if (!teacher) {
        return res.status(404).json({
          success: false,
          message: "Teacher not found",
        });
      }
    }

    const homework = await prisma.homework.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        instructions: instructions?.trim() || null,
        dueDate: parsedDueDate,
        classId: parsedClassId,
        teacherId: parsedTeacherId,
      },
      include: {
        class: true,
        teacher: {
          include: {
            user: {
              select: { id: true, name: true, email: true },
            },
          },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: "Homework created successfully",
      homework,
    });
  } catch (error) {
    console.error("CREATE HOMEWORK ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while creating homework",
    });
  }
};

const getHomeworks = async (req, res) => {
  try {
    const homeworks = await prisma.homework.findMany({
      orderBy: { dueDate: "asc" },
      include: {
        class: true,
        teacher: {
          include: {
            user: {
              select: { id: true, name: true, email: true },
            },
          },
        },
        submissions: {
          include: {
            student: {
              include: {
                user: {
                  select: { id: true, name: true, email: true },
                },
              },
            },
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      count: homeworks.length,
      homeworks,
    });
  } catch (error) {
    console.error("GET HOMEWORKS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching homework",
    });
  }
};

const submitHomework = async (req, res) => {
  try {
    const homeworkId = Number(req.params.id);
    const { content, fileUrl, notes } = req.body;
    const uploadedFileUrl = req.file
      ? `/uploads/homework/${req.file.filename}`
      : fileUrl;

    if (!Number.isInteger(homeworkId) || homeworkId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid homework ID",
      });
    }

    const homework = await prisma.homework.findUnique({
      where: { id: homeworkId },
    });

    if (!homework) {
      return res.status(404).json({
        success: false,
        message: "Homework not found",
      });
    }

    const student = await prisma.student.findUnique({
      where: { userId: Number(req.user.id) },
    });

    if (!student) {
      return res.status(403).json({
        success: false,
        message: "Student profile not found",
      });
    }

    if (!content?.trim() && !uploadedFileUrl) {
      return res.status(400).json({
        success: false,
        message: "Submission content or file URL is required",
      });
    }

    const submission = await prisma.homeworkSubmission.upsert({
      where: {
        homeworkId_studentId: {
          homeworkId,
          studentId: student.id,
        },
      },
      update: {
        content: content?.trim() || null,
        fileUrl: uploadedFileUrl?.trim() || null,
        notes: notes?.trim() || null,
        status: "SUBMITTED",
        submittedAt: new Date(),
      },
      create: {
        homeworkId,
        studentId: student.id,
        content: content?.trim() || null,
        fileUrl: uploadedFileUrl?.trim() || null,
        notes: notes?.trim() || null,
        status: "SUBMITTED",
        submittedAt: new Date(),
      },
      include: {
        student: {
          include: {
            user: {
              select: { id: true, name: true, email: true },
            },
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: "Homework submitted successfully",
      submission,
    });
  } catch (error) {
    console.error("SUBMIT HOMEWORK ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while submitting homework",
    });
  }
};

module.exports = {
  createHomework,
  getHomeworks,
  submitHomework,
};
