const prisma = require("../utils/prisma");

// =====================================================
// CREATE EXAM
// =====================================================

const createExam = async (req, res) => {
  try {
    const {
      name,
      description,
      examDate,
      totalMarks,
      classId,
    } = req.body;

    // -------------------------------------------------
    // Validation
    // -------------------------------------------------

    if (
      typeof name !== "string" ||
      !name.trim() ||
      !examDate ||
      classId === undefined ||
      classId === null ||
      classId === ""
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Exam name, exam date and class are required",
      });
    }

    const parsedClassId = Number(classId);

    if (
      !Number.isInteger(parsedClassId) ||
      parsedClassId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid class ID",
      });
    }

    // -------------------------------------------------
    // Check Class
    // -------------------------------------------------

    const schoolClass =
      await prisma.schoolClass.findUnique({
        where: {
          id: parsedClassId,
        },
      });

    if (!schoolClass) {
      return res.status(404).json({
        success: false,
        message: "Class not found",
      });
    }

    // -------------------------------------------------
    // Validate Date
    // -------------------------------------------------

    const parsedExamDate = new Date(examDate);

    if (Number.isNaN(parsedExamDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam date",
      });
    }

    // -------------------------------------------------
    // Validate Total Marks
    // -------------------------------------------------

    const parsedTotalMarks =
      totalMarks === undefined ||
      totalMarks === null ||
      totalMarks === ""
        ? 100
        : Number(totalMarks);

    if (
      !Number.isFinite(parsedTotalMarks) ||
      parsedTotalMarks <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Total marks must be greater than 0",
      });
    }

    // -------------------------------------------------
    // Create Exam
    // -------------------------------------------------

    const exam = await prisma.exam.create({
      data: {
        name: name.trim(),

        description:
          typeof description === "string" &&
          description.trim()
            ? description.trim()
            : null,

        examDate: parsedExamDate,

        totalMarks: Math.round(parsedTotalMarks),

        class: {
          connect: {
            id: parsedClassId,
          },
        },
      },

      include: {
        class: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },

        _count: {
          select: {
            results: true,
          },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: "Examination created successfully",
      exam,
    });
  } catch (error) {
    console.error("CREATE EXAM ERROR:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while creating examination",
    });
  }
};

// =====================================================
// GET ALL EXAMS
// =====================================================

const getExams = async (req, res) => {
  try {
    const {
      classId,
      fromDate,
      toDate,
    } = req.query;

    const where = {};

    // -------------------------------------------------
    // Filter by Class
    // -------------------------------------------------

    if (classId !== undefined) {
      const parsedClassId = Number(classId);

      if (
        !Number.isInteger(parsedClassId) ||
        parsedClassId <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid class ID",
        });
      }

      where.classId = parsedClassId;
    }

    // -------------------------------------------------
    // Filter by Date Range
    // -------------------------------------------------

    if (fromDate || toDate) {
      where.examDate = {};

      if (fromDate) {
        const startDate = new Date(fromDate);

        if (Number.isNaN(startDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid fromDate",
          });
        }

        startDate.setHours(0, 0, 0, 0);

        where.examDate.gte = startDate;
      }

      if (toDate) {
        const endDate = new Date(toDate);

        if (Number.isNaN(endDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid toDate",
          });
        }

        endDate.setHours(23, 59, 59, 999);

        where.examDate.lte = endDate;
      }
    }

    // -------------------------------------------------
    // Get Exams
    // -------------------------------------------------

    const exams = await prisma.exam.findMany({
      where,

      include: {
        class: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },

        _count: {
          select: {
            results: true,
          },
        },
      },

      orderBy: [
        {
          examDate: "desc",
        },
        {
          id: "desc",
        },
      ],
    });

    return res.status(200).json({
      success: true,
      count: exams.length,
      exams,
    });
  } catch (error) {
    console.error("GET EXAMS ERROR:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching examinations",
    });
  }
};

// =====================================================
// GET SINGLE EXAM
// =====================================================

const getExam = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid examination ID",
      });
    }

    const exam = await prisma.exam.findUnique({
      where: {
        id,
      },

      include: {
        class: {
          select: {
            id: true,
            name: true,
            description: true,
          },
        },

        results: {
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

                class: {
                  select: {
                    id: true,
                    name: true,
                  },
                },

                section: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            },

            subject: {
              select: {
                id: true,
                name: true,
                code: true,
                classId: true,
              },
            },
          },

          orderBy: {
            createdAt: "desc",
          },
        },

        _count: {
          select: {
            results: true,
          },
        },
      },
    });

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Examination not found",
      });
    }

    return res.status(200).json({
      success: true,
      exam,
    });
  } catch (error) {
    console.error("GET EXAM ERROR:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching examination",
    });
  }
};

// =====================================================
// UPDATE EXAM
// =====================================================

const updateExam = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid examination ID",
      });
    }

    const {
      name,
      description,
      examDate,
      totalMarks,
      classId,
    } = req.body;

    // -------------------------------------------------
    // Find Existing Exam
    // -------------------------------------------------

    const existingExam =
      await prisma.exam.findUnique({
        where: {
          id,
        },
      });

    if (!existingExam) {
      return res.status(404).json({
        success: false,
        message: "Examination not found",
      });
    }

    const examData = {};

    // -------------------------------------------------
    // Name
    // -------------------------------------------------

    if (name !== undefined) {
      if (
        typeof name !== "string" ||
        !name.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Exam name is required",
        });
      }

      examData.name = name.trim();
    }

    // -------------------------------------------------
    // Description
    // -------------------------------------------------

    if (description !== undefined) {
      if (
        description !== null &&
        typeof description !== "string"
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid description",
        });
      }

      examData.description =
        typeof description === "string" &&
        description.trim()
          ? description.trim()
          : null;
    }

    // -------------------------------------------------
    // Exam Date
    // -------------------------------------------------

    if (examDate !== undefined) {
      const parsedDate = new Date(examDate);

      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid exam date",
        });
      }

      examData.examDate = parsedDate;
    }

    // -------------------------------------------------
    // Total Marks
    // -------------------------------------------------

    if (totalMarks !== undefined) {
      const parsedTotalMarks =
        Number(totalMarks);

      if (
        !Number.isFinite(parsedTotalMarks) ||
        parsedTotalMarks <= 0
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Total marks must be greater than 0",
        });
      }

      examData.totalMarks =
        Math.round(parsedTotalMarks);
    }

    // -------------------------------------------------
    // Class
    // -------------------------------------------------

    if (classId !== undefined) {
      const parsedClassId = Number(classId);

      if (
        !Number.isInteger(parsedClassId) ||
        parsedClassId <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid class ID",
        });
      }

      const schoolClass =
        await prisma.schoolClass.findUnique({
          where: {
            id: parsedClassId,
          },
        });

      if (!schoolClass) {
        return res.status(404).json({
          success: false,
          message: "Class not found",
        });
      }

      examData.class = {
        connect: {
          id: parsedClassId,
        },
      };
    }

    // -------------------------------------------------
    // Update Exam
    // -------------------------------------------------

    const updatedExam =
      await prisma.exam.update({
        where: {
          id,
        },

        data: examData,

        include: {
          class: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },

          _count: {
            select: {
              results: true,
            },
          },
        },
      });

    return res.status(200).json({
      success: true,
      message:
        "Examination updated successfully",
      exam: updatedExam,
    });
  } catch (error) {
    console.error("UPDATE EXAM ERROR:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while updating examination",
    });
  }
};

// =====================================================
// DELETE EXAM
// =====================================================

const deleteExam = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (
      !Number.isInteger(id) ||
      id <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid examination ID",
      });
    }

    // -------------------------------------------------
    // Find Exam
    // -------------------------------------------------

    const exam = await prisma.exam.findUnique({
      where: {
        id,
      },

      include: {
        _count: {
          select: {
            results: true,
          },
        },
      },
    });

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Examination not found",
      });
    }

    // -------------------------------------------------
    // Protect Existing Results
    // -------------------------------------------------

    if (exam._count.results > 0) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete examination because it has results. Delete the results first.",
      });
    }

    // -------------------------------------------------
    // Delete
    // -------------------------------------------------

    await prisma.exam.delete({
      where: {
        id,
      },
    });

    return res.status(200).json({
      success: true,
      message:
        "Examination deleted successfully",
    });
  } catch (error) {
    console.error("DELETE EXAM ERROR:", error);

    return res.status(500).json({
      success: false,
      message:
        "Server error while deleting examination",
    });
  }
};

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  createExam,
  getExams,
  getExam,
  updateExam,
  deleteExam,
};