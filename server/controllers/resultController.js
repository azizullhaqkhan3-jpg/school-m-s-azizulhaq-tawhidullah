const prisma = require("../utils/prisma");

// =====================================================
// CALCULATE GRADE
// =====================================================

const calculateGrade = (percentage) => {
  if (percentage >= 90) return "A+";
  if (percentage >= 80) return "A";
  if (percentage >= 70) return "B";
  if (percentage >= 60) return "C";
  if (percentage >= 50) return "D";
  return "F";
};

// =====================================================
// CREATE RESULT
// ADMIN + TEACHER
// =====================================================

const createResult = async (req, res) => {
  try {
    const {
      studentId,
      examId,
      subjectId,
      marks,
      status = "PRESENT",
    } = req.body;

    // -------------------------------------------------
    // Validation
    // -------------------------------------------------

    if (
      studentId === undefined ||
      examId === undefined ||
      subjectId === undefined ||
      (marks === undefined && status !== "NOT_TAKEN")
    ) {
      return res.status(400).json({
        success: false,
        message:
          "studentId, examId, subjectId and marks are required unless the result is marked NOT_TAKEN",
      });
    }

    const parsedStudentId = Number(studentId);
    const parsedExamId = Number(examId);
    const parsedSubjectId = Number(subjectId);
    const parsedMarks = status === "NOT_TAKEN" ? 0 : Number(marks);

    if (
      !Number.isInteger(parsedStudentId) ||
      parsedStudentId <= 0 ||
      !Number.isInteger(parsedExamId) ||
      parsedExamId <= 0 ||
      !Number.isInteger(parsedSubjectId) ||
      parsedSubjectId <= 0 ||
      !["PRESENT", "NOT_TAKEN"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid studentId, examId or subjectId",
      });
    }

    if (
      !Number.isFinite(parsedMarks) ||
      parsedMarks < 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Marks must be a valid non-negative number",
      });
    }

    // -------------------------------------------------
    // Find Student
    // -------------------------------------------------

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
        },
      });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    // -------------------------------------------------
    // Student must belong to a class
    // -------------------------------------------------

    if (!student.classId) {
      return res.status(400).json({
        success: false,
        message:
          "Student is not assigned to a class",
      });
    }

    // -------------------------------------------------
    // Find Exam
    // -------------------------------------------------

    const exam = await prisma.exam.findUnique({
      where: {
        id: parsedExamId,
      },
      include: {
        class: true,
      },
    });

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found",
      });
    }

    // -------------------------------------------------
    // Find Subject
    // -------------------------------------------------

    const subject =
      await prisma.subject.findUnique({
        where: {
          id: parsedSubjectId,
        },
        include: {
          class: true,
        },
      });

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    // -------------------------------------------------
    // Student Class = Exam Class
    // -------------------------------------------------

    if (student.classId !== exam.classId) {
      return res.status(400).json({
        success: false,
        message:
          "Student does not belong to the exam class",
      });
    }

    // -------------------------------------------------
    // Marks Validation
    // -------------------------------------------------

    if (parsedMarks > exam.totalMarks) {
      return res.status(400).json({
        success: false,
        message:
          `Marks cannot exceed total marks (${exam.totalMarks})`,
      });
    }

    // -------------------------------------------------
    // Check Duplicate Result
    // -------------------------------------------------

    const existingResult =
      await prisma.result.findUnique({
        where: {
          studentId_examId_subjectId: {
            studentId: parsedStudentId,
            examId: parsedExamId,
            subjectId: parsedSubjectId,
          },
        },
      });

    if (existingResult) {
      return res.status(409).json({
        success: false,
        message:
          "Result already exists for this student, exam and subject",
      });
    }

    // -------------------------------------------------
    // Calculate Percentage + Grade
    // -------------------------------------------------

    const percentage =
      status === "NOT_TAKEN"
        ? 0
        : (parsedMarks / exam.totalMarks) * 100;

    const grade =
      status === "NOT_TAKEN"
        ? null
        : calculateGrade(percentage);

    // -------------------------------------------------
    // Create Result
    // -------------------------------------------------

    const result =
      await prisma.result.create({
        data: {
          studentId: parsedStudentId,
          examId: parsedExamId,
          subjectId: parsedSubjectId,
          marks: parsedMarks,
          grade,
          status,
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
            },
          },

          exam: {
            include: {
              class: true,
            },
          },

          subject: {
            include: {
              class: true,
            },
          },
        },
      });

    return res.status(201).json({
      success: true,
      message: "Result created successfully",

      result: {
        ...result,
        percentage: Number(
          percentage.toFixed(2)
        ),
      },
    });
  } catch (error) {
    console.error(
      "CREATE RESULT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while creating result",
    });
  }
};

// =====================================================
// GET ALL RESULTS
// ADMIN + TEACHER
// =====================================================

const getResults = async (req, res) => {
  try {
    const {
      studentId,
      examId,
      subjectId,
    } = req.query;

    const where = {};

    if (req.user.role === "STUDENT") {
      const student = await prisma.student.findUnique({
        where: { userId: req.user.id },
        select: { id: true },
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: "Student profile not found",
        });
      }

      where.studentId = student.id;
    }

    // -------------------------------------------------
    // Student Filter
    // -------------------------------------------------

    if (studentId !== undefined) {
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
          message: "Invalid student ID",
        });
      }

      where.studentId = parsedStudentId;
    }

    // -------------------------------------------------
    // Exam Filter
    // -------------------------------------------------

    if (examId !== undefined) {
      const parsedExamId =
        Number(examId);

      if (
        !Number.isInteger(
          parsedExamId
        ) ||
        parsedExamId <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid exam ID",
        });
      }

      where.examId = parsedExamId;
    }

    // -------------------------------------------------
    // Subject Filter
    // -------------------------------------------------

    if (subjectId !== undefined) {
      const parsedSubjectId =
        Number(subjectId);

      if (
        !Number.isInteger(
          parsedSubjectId
        ) ||
        parsedSubjectId <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid subject ID",
        });
      }

      where.subjectId = parsedSubjectId;
    }

    // -------------------------------------------------
    // Get Results
    // -------------------------------------------------

    const results =
      await prisma.result.findMany({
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

          exam: {
            select: {
              id: true,
              name: true,
              totalMarks: true,
              examDate: true,
              classId: true,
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
      });

    // -------------------------------------------------
    // Format Results
    // -------------------------------------------------

    const formattedResults =
      results.map((result) => {
        const percentage =
          result.exam.totalMarks > 0
            ? (result.marks /
                result.exam.totalMarks) *
              100
            : 0;

        return {
          ...result,

          percentage: Number(
            percentage.toFixed(2)
          ),
        };
      });

    return res.status(200).json({
      success: true,
      count: formattedResults.length,
      results: formattedResults,
    });
  } catch (error) {
    console.error(
      "GET RESULTS ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching results",
    });
  }
};

// =====================================================
// GET STUDENT RESULTS
// =====================================================

const getStudentResults = async (
  req,
  res
) => {
  try {
    const studentId =
      Number(req.params.studentId);

    if (
      !Number.isInteger(studentId) ||
      studentId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    // -------------------------------------------------
    // Check Student
    // -------------------------------------------------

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

    // -------------------------------------------------
    // Get Results
    // -------------------------------------------------

    const results =
      await prisma.result.findMany({
        where: {
          studentId,
        },

        include: {
          exam: {
            select: {
              id: true,
              name: true,
              totalMarks: true,
              examDate: true,
              classId: true,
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
          exam: {
            examDate: "desc",
          },
        },
      });

    const formattedResults =
      results.map((result) => {
        const percentage =
          result.exam.totalMarks > 0
            ? (result.marks /
                result.exam.totalMarks) *
              100
            : 0;

        return {
          ...result,

          percentage: Number(
            percentage.toFixed(2)
          ),
        };
      });

    // -------------------------------------------------
    // Statistics
    // -------------------------------------------------

    const totalResults =
      formattedResults.length;

    const totalMarks =
      formattedResults.reduce(
        (sum, result) =>
          sum + Number(result.marks),
        0
      );

    const totalPossibleMarks =
      formattedResults.reduce(
        (sum, result) =>
          sum +
          Number(
            result.exam.totalMarks
          ),
        0
      );

    const averagePercentage =
      totalPossibleMarks > 0
        ? (totalMarks /
            totalPossibleMarks) *
          100
        : 0;

    const passedResults =
      formattedResults.filter(
        (result) =>
          result.grade !== "F"
      ).length;

    const failedResults =
      formattedResults.filter(
        (result) =>
          result.grade === "F"
      ).length;

    return res.status(200).json({
      success: true,

      student: {
        id: student.id,
        name: student.user.name,
        email: student.user.email,
        rollNumber:
          student.rollNumber,
        class: student.class,
        section: student.section,
      },

      statistics: {
        totalResults,
        passedResults,
        failedResults,
        averagePercentage: Number(
          averagePercentage.toFixed(2)
        ),
      },

      count: formattedResults.length,
      results: formattedResults,
    });
  } catch (error) {
    console.error(
      "GET STUDENT RESULTS ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching student results",
    });
  }
};

// =====================================================
// GET EXAM RESULTS
// =====================================================

const getExamResults = async (
  req,
  res
) => {
  try {
    const examId =
      Number(req.params.examId);

    if (
      !Number.isInteger(examId) ||
      examId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid exam ID",
      });
    }

    // -------------------------------------------------
    // Check Exam
    // -------------------------------------------------

    const exam =
      await prisma.exam.findUnique({
        where: {
          id: examId,
        },

        include: {
          class: true,
        },
      });

    if (!exam) {
      return res.status(404).json({
        success: false,
        message: "Exam not found",
      });
    }

    // -------------------------------------------------
    // Get Results
    // -------------------------------------------------

    const results =
      await prisma.result.findMany({
        where: {
          examId,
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

          subject: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },

          exam: {
            select: {
              id: true,
              name: true,
              totalMarks: true,
              examDate: true,
              classId: true,
            },
          },
        },

        orderBy: {
          studentId: "asc",
        },
      });

    const formattedResults =
      results.map((result) => {
        const percentage =
          result.exam.totalMarks > 0
            ? (result.marks /
                result.exam.totalMarks) *
              100
            : 0;

        return {
          ...result,

          percentage: Number(
            percentage.toFixed(2)
          ),
        };
      });

    // -------------------------------------------------
    // Exam Statistics
    // -------------------------------------------------

    const totalResults =
      formattedResults.length;

    const passedResults =
      formattedResults.filter(
        (result) =>
          result.grade !== "F"
      ).length;

    const failedResults =
      formattedResults.filter(
        (result) =>
          result.grade === "F"
      ).length;

    const averagePercentage =
      totalResults > 0
        ? formattedResults.reduce(
            (sum, result) =>
              sum + result.percentage,
            0
          ) / totalResults
        : 0;

    const highestPercentage =
      totalResults > 0
        ? Math.max(
            ...formattedResults.map(
              (result) =>
                result.percentage
            )
          )
        : 0;

    const lowestPercentage =
      totalResults > 0
        ? Math.min(
            ...formattedResults.map(
              (result) =>
                result.percentage
            )
          )
        : 0;

    return res.status(200).json({
      success: true,

      exam: {
        id: exam.id,
        name: exam.name,
        examDate: exam.examDate,
        totalMarks: exam.totalMarks,
        class: exam.class,
      },

      statistics: {
        totalResults,
        passedResults,
        failedResults,
        averagePercentage: Number(
          averagePercentage.toFixed(2)
        ),
        highestPercentage: Number(
          highestPercentage.toFixed(2)
        ),
        lowestPercentage: Number(
          lowestPercentage.toFixed(2)
        ),
      },

      count: formattedResults.length,
      results: formattedResults,
    });
  } catch (error) {
    console.error(
      "GET EXAM RESULTS ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching exam results",
    });
  }
};

// =====================================================
// UPDATE RESULT
// ADMIN + TEACHER
// =====================================================

const updateResult = async (
  req,
  res
) => {
  try {
    const resultId =
      Number(req.params.id);

    const { marks, status = "PRESENT" } = req.body;

    if (
      !Number.isInteger(resultId) ||
      resultId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid result ID",
      });
    }

    if (marks === undefined && status !== "NOT_TAKEN") {
      return res.status(400).json({
        success: false,
        message: "Marks are required",
      });
    }

    const parsedMarks =
      status === "NOT_TAKEN" ? 0 : Number(marks);

    if (
      !Number.isFinite(parsedMarks) ||
      parsedMarks < 0 ||
      !["PRESENT", "NOT_TAKEN"].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Marks must be a valid non-negative number",
      });
    }

    // -------------------------------------------------
    // Find Existing Result
    // -------------------------------------------------

    const existingResult =
      await prisma.result.findUnique({
        where: {
          id: resultId,
        },

        include: {
          exam: true,
          student: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
          subject: true,
        },
      });

    if (!existingResult) {
      return res.status(404).json({
        success: false,
        message: "Result not found",
      });
    }

    // -------------------------------------------------
    // Validate Marks
    // -------------------------------------------------

    if (
      parsedMarks >
      existingResult.exam.totalMarks
    ) {
      return res.status(400).json({
        success: false,
        message:
          `Marks cannot exceed total marks (${existingResult.exam.totalMarks})`,
      });
    }

    // -------------------------------------------------
    // Calculate New Grade
    // -------------------------------------------------

    const percentage =
      status === "NOT_TAKEN"
        ? 0
        : (parsedMarks /
            existingResult.exam.totalMarks) *
          100;

    const grade =
      status === "NOT_TAKEN"
        ? null
        : calculateGrade(percentage);

    // -------------------------------------------------
    // Update
    // -------------------------------------------------

    const result =
      await prisma.result.update({
        where: {
          id: resultId,
        },

        data: {
          marks: parsedMarks,
          grade,
          status,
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
            },
          },

          exam: true,
          subject: true,
        },
      });

    return res.status(200).json({
      success: true,
      message:
        "Result updated successfully",

      result: {
        ...result,
        percentage: Number(
          percentage.toFixed(2)
        ),
      },
    });
  } catch (error) {
    console.error(
      "UPDATE RESULT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while updating result",
    });
  }
};

// =====================================================
// DELETE RESULT
// ADMIN ONLY
// =====================================================

const deleteResult = async (
  req,
  res
) => {
  try {
    const resultId =
      Number(req.params.id);

    if (
      !Number.isInteger(resultId) ||
      resultId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid result ID",
      });
    }

    const result =
      await prisma.result.findUnique({
        where: {
          id: resultId,
        },
      });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: "Result not found",
      });
    }

    await prisma.result.delete({
      where: {
        id: resultId,
      },
    });

    return res.status(200).json({
      success: true,
      message:
        "Result deleted successfully",
    });
  } catch (error) {
    console.error(
      "DELETE RESULT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while deleting result",
    });
  }
};

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  calculateGrade,
  createResult,
  getResults,
  getStudentResults,
  getExamResults,
  updateResult,
  deleteResult,
};