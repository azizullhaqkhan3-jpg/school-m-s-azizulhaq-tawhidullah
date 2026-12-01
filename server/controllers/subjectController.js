const prisma = require("../utils/prisma");

// =====================================================
// CREATE SUBJECT
// ADMIN ONLY
// =====================================================

const createSubject = async (req, res) => {
  try {
    const {
      name,
      code,
      classId,
      teacherId,
    } = req.body;

    // -------------------------------------------------
    // Validation
    // -------------------------------------------------

    if (!name || !code || !classId) {
      return res.status(400).json({
        success: false,
        message: "Name, code and classId are required",
      });
    }

    if (!name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Subject name cannot be empty",
      });
    }

    if (!code.trim()) {
      return res.status(400).json({
        success: false,
        message: "Subject code cannot be empty",
      });
    }

    const parsedClassId = Number(classId);

    if (
      !Number.isInteger(parsedClassId) ||
      parsedClassId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid classId",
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
    // Normalize Code
    // -------------------------------------------------

    const normalizedCode =
      code.trim().toUpperCase();

    // -------------------------------------------------
    // Check Duplicate Code
    // -------------------------------------------------

    const existingSubject =
      await prisma.subject.findUnique({
        where: {
          code: normalizedCode,
        },
      });

    if (existingSubject) {
      return res.status(409).json({
        success: false,
        message: "Subject code already exists",
      });
    }

    // -------------------------------------------------
    // Teacher
    // -------------------------------------------------

    let parsedTeacherId = null;

    if (
      teacherId !== undefined &&
      teacherId !== null &&
      teacherId !== ""
    ) {
      parsedTeacherId = Number(teacherId);

      if (
        !Number.isInteger(parsedTeacherId) ||
        parsedTeacherId <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid teacherId",
        });
      }

      const teacher =
        await prisma.teacher.findUnique({
          where: {
            id: parsedTeacherId,
          },
        });

      if (!teacher) {
        return res.status(404).json({
          success: false,
          message: "Teacher not found",
        });
      }
    }

    // -------------------------------------------------
    // Create Subject
    // -------------------------------------------------

    const subject =
      await prisma.subject.create({
        data: {
          name: name.trim(),
          code: normalizedCode,

          class: {
            connect: {
              id: parsedClassId,
            },
          },

          teacher: parsedTeacherId
            ? {
                connect: {
                  id: parsedTeacherId,
                },
              }
            : undefined,
        },

        include: {
          class: true,

          teacher: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
        },
      });

    return res.status(201).json({
      success: true,
      message: "Subject created successfully",
      subject,
    });
  } catch (error) {
    console.error(
      "CREATE SUBJECT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Server error while creating subject",
    });
  }
};

// =====================================================
// GET ALL SUBJECTS
// ADMIN + TEACHER
// =====================================================

const getSubjects = async (req, res) => {
  try {
    const subjects =
      await prisma.subject.findMany({
        include: {
          class: {
            select: {
              id: true,
              name: true,
            },
          },

          teacher: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
        },

        orderBy: {
          id: "desc",
        },
      });

    return res.status(200).json({
      success: true,
      count: subjects.length,
      subjects,
    });
  } catch (error) {
    console.error(
      "GET SUBJECTS ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Server error while fetching subjects",
    });
  }
};

// =====================================================
// GET SINGLE SUBJECT
// ADMIN + TEACHER
// =====================================================

const getSubject = async (req, res) => {
  try {
    const subjectId =
      Number(req.params.id);

    if (
      !Number.isInteger(subjectId) ||
      subjectId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid subject ID",
      });
    }

    const subject =
      await prisma.subject.findUnique({
        where: {
          id: subjectId,
        },

        include: {
          class: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },

          teacher: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  phone: true,
                },
              },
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
                    },
                  },
                },
              },

              exam: true,
            },
          },
        },
      });

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    return res.status(200).json({
      success: true,
      subject,
    });
  } catch (error) {
    console.error(
      "GET SUBJECT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Server error while fetching subject",
    });
  }
};

// =====================================================
// UPDATE SUBJECT
// ADMIN ONLY
// =====================================================

const updateSubject = async (req, res) => {
  try {
    const subjectId =
      Number(req.params.id);

    if (
      !Number.isInteger(subjectId) ||
      subjectId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid subject ID",
      });
    }

    const {
      name,
      code,
      classId,
      teacherId,
    } = req.body;

    // -------------------------------------------------
    // Find Subject
    // -------------------------------------------------

    const existingSubject =
      await prisma.subject.findUnique({
        where: {
          id: subjectId,
        },
      });

    if (!existingSubject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    const data = {};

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
          message: "Subject name cannot be empty",
        });
      }

      data.name = name.trim();
    }

    // -------------------------------------------------
    // Code
    // -------------------------------------------------

    if (code !== undefined) {
      if (
        typeof code !== "string" ||
        !code.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "Subject code cannot be empty",
        });
      }

      const normalizedCode =
        code.trim().toUpperCase();

      const duplicateCode =
        await prisma.subject.findFirst({
          where: {
            code: normalizedCode,

            NOT: {
              id: subjectId,
            },
          },
        });

      if (duplicateCode) {
        return res.status(409).json({
          success: false,
          message: "Subject code already exists",
        });
      }

      data.code = normalizedCode;
    }

    // -------------------------------------------------
    // Class
    // -------------------------------------------------

    if (classId !== undefined) {
      const parsedClassId =
        Number(classId);

      if (
        !Number.isInteger(parsedClassId) ||
        parsedClassId <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid classId",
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

      data.class = {
        connect: {
          id: parsedClassId,
        },
      };
    }

    // -------------------------------------------------
    // Teacher
    // -------------------------------------------------

    if (teacherId !== undefined) {
      if (
        teacherId === null ||
        teacherId === ""
      ) {
        data.teacher = {
          disconnect: true,
        };
      } else {
        const parsedTeacherId =
          Number(teacherId);

        if (
          !Number.isInteger(parsedTeacherId) ||
          parsedTeacherId <= 0
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid teacherId",
          });
        }

        const teacher =
          await prisma.teacher.findUnique({
            where: {
              id: parsedTeacherId,
            },
          });

        if (!teacher) {
          return res.status(404).json({
            success: false,
            message: "Teacher not found",
          });
        }

        data.teacher = {
          connect: {
            id: parsedTeacherId,
          },
        };
      }
    }

    // -------------------------------------------------
    // Update Subject
    // -------------------------------------------------

    const subject =
      await prisma.subject.update({
        where: {
          id: subjectId,
        },

        data,

        include: {
          class: true,

          teacher: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  phone: true,
                },
              },
            },
          },
        },
      });

    return res.status(200).json({
      success: true,
      message: "Subject updated successfully",
      subject,
    });
  } catch (error) {
    console.error(
      "UPDATE SUBJECT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Server error while updating subject",
    });
  }
};

// =====================================================
// DELETE SUBJECT
// ADMIN ONLY
// =====================================================

const deleteSubject = async (req, res) => {
  try {
    const subjectId =
      Number(req.params.id);

    if (
      !Number.isInteger(subjectId) ||
      subjectId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid subject ID",
      });
    }

    // -------------------------------------------------
    // Find Subject
    // -------------------------------------------------

    const subject =
      await prisma.subject.findUnique({
        where: {
          id: subjectId,
        },
      });

    if (!subject) {
      return res.status(404).json({
        success: false,
        message: "Subject not found",
      });
    }

    // -------------------------------------------------
    // Check Results
    // -------------------------------------------------

    const resultCount =
      await prisma.result.count({
        where: {
          subjectId,
        },
      });

    if (resultCount > 0) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete subject because it has examination results",
      });
    }

    // -------------------------------------------------
    // Delete Subject
    // -------------------------------------------------

    await prisma.subject.delete({
      where: {
        id: subjectId,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Subject deleted successfully",
    });
  } catch (error) {
    console.error(
      "DELETE SUBJECT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Server error while deleting subject",
    });
  }
};

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  createSubject,
  getSubjects,
  getSubject,
  updateSubject,
  deleteSubject,
};