const bcrypt = require("bcrypt");
const prisma = require("../utils/prisma");

const getNextRollNumber = async () => {
  const students = await prisma.student.findMany({
    select: { rollNumber: true },
  });

  const highestRollNumber = students.reduce(
    (highest, student) => {
      const rollNumber = Number(student.rollNumber);

      return Number.isInteger(rollNumber) && rollNumber > highest
        ? rollNumber
        : highest;
    },
    0
  );

  return String(highestRollNumber + 1);
};

// =====================================================
// CREATE STUDENT
// =====================================================

const createStudent = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      rollNumber,
      dateOfBirth,
      gender,
      parentName,
      parentPhone,
      address,
      classId,
      sectionId,
    } = req.body;

    // -------------------------------------------------
    // Required fields
    // -------------------------------------------------

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Name is required",
      });
    }

    if (
      typeof name !== "string" ||
      name.trim().length < 2
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name must be at least 2 characters",
      });
    }

    if (password !== undefined && password !== null && password !== "" &&
      (typeof password !== "string" || password.length < 6)) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 6 characters",
      });
    }

    // -------------------------------------------------
    // Normalize
    // -------------------------------------------------

    const normalizedRollNumber = rollNumber
      ? String(rollNumber).trim()
      : await getNextRollNumber();
    const normalizedEmail = email?.trim()
      ? email.trim().toLowerCase()
      : `student-${normalizedRollNumber}-${Date.now()}@placeholder.local`;

    // -------------------------------------------------
    // Check duplicate email
    // -------------------------------------------------

    const existingUser =
      await prisma.user.findUnique({
        where: {
          email: normalizedEmail,
        },
      });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already exists",
      });
    }

    // -------------------------------------------------
    // Check duplicate roll number
    // -------------------------------------------------

    const existingStudent =
      await prisma.student.findUnique({
        where: {
          rollNumber:
            normalizedRollNumber,
        },
      });

    if (existingStudent) {
      return res.status(409).json({
        success: false,
        message:
          "Roll number already exists",
      });
    }

    // -------------------------------------------------
    // Class
    // -------------------------------------------------

    let parsedClassId = null;

    if (
      classId !== undefined &&
      classId !== null &&
      classId !== ""
    ) {
      parsedClassId = Number(classId);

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
    }

    // -------------------------------------------------
    // Section
    // -------------------------------------------------

    let parsedSectionId = null;

    if (
      sectionId !== undefined &&
      sectionId !== null &&
      sectionId !== ""
    ) {
      parsedSectionId = Number(sectionId);

      if (
        !Number.isInteger(
          parsedSectionId
        ) ||
        parsedSectionId <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid sectionId",
        });
      }

      const section =
        await prisma.section.findUnique({
          where: {
            id: parsedSectionId,
          },
        });

      if (!section) {
        return res.status(404).json({
          success: false,
          message: "Section not found",
        });
      }

      if (
        parsedClassId &&
        section.classId !== parsedClassId
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Selected section does not belong to selected class",
        });
      }
    }

    // -------------------------------------------------
    // Gender
    // -------------------------------------------------

    let selectedGender = null;

    if (
      gender !== undefined &&
      gender !== null &&
      gender !== ""
    ) {
      const normalizedGender =
        String(gender).toUpperCase();

      if (
        !["MALE", "FEMALE"].includes(
          normalizedGender
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid gender",
        });
      }

      selectedGender = normalizedGender;
    }

    // -------------------------------------------------
    // Date of Birth
    // -------------------------------------------------

    let parsedDateOfBirth = null;

    if (
      dateOfBirth !== undefined &&
      dateOfBirth !== null &&
      dateOfBirth !== ""
    ) {
      parsedDateOfBirth =
        new Date(dateOfBirth);

      if (
        Number.isNaN(
          parsedDateOfBirth.getTime()
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid dateOfBirth",
        });
      }
    }

    // -------------------------------------------------
    // Hash password
    // -------------------------------------------------

    const hashedPassword = await bcrypt.hash(
      password || `Student-${Date.now()}-${Math.random().toString(36)}`,
      12
    );

    // =================================================
    // CREATE USER + STUDENT
    // =================================================

    const student =
      await prisma.$transaction(
        async (tx) => {
          const user =
            await tx.user.create({
              data: {
                name: name.trim(),
                email: normalizedEmail,
                password:
                  hashedPassword,
                role: "STUDENT",
                phone:
                  typeof phone === "string" &&
                  phone.trim()
                    ? phone.trim()
                    : null,
              },
            });

          return await tx.student.create({
            data: {
              userId: user.id,
              rollNumber:
                normalizedRollNumber,
              dateOfBirth:
                parsedDateOfBirth,
              gender: selectedGender,
              parentName:
                typeof parentName ===
                  "string" &&
                parentName.trim()
                  ? parentName.trim()
                  : null,
              parentPhone:
                typeof parentPhone ===
                  "string" &&
                parentPhone.trim()
                  ? parentPhone.trim()
                  : null,
              address:
                typeof address ===
                  "string" &&
                address.trim()
                  ? address.trim()
                  : null,
              classId: parsedClassId,
              sectionId:
                parsedSectionId,
            },

            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  role: true,
                  phone: true,
                },
              },

              class: true,
              section: true,
            },
          });
        }
      );

    return res.status(201).json({
      success: true,
      message:
        "Student created successfully",
      student,
    });
  } catch (error) {
    console.error(
      "CREATE STUDENT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while creating student",
    });
  }
};

// =====================================================
// GET ALL STUDENTS
// =====================================================

const getStudents = async (req, res) => {
  try {
    const students =
      await prisma.student.findMany({
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              phone: true,
              createdAt: true,
            },
          },

          class: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },

          section: {
            select: {
              id: true,
              name: true,
              classId: true,
            },
          },

          _count: {
            select: {
              attendances: true,
              results: true,
              fees: true,
            },
          },
        },

        orderBy: {
          id: "desc",
        },
      });

    return res.status(200).json({
      success: true,
      count: students.length,
      students,
    });
  } catch (error) {
    console.error(
      "GET STUDENTS ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching students",
    });
  }
};

// =====================================================
// GET MY STUDENT PROFILE
// =====================================================

const getMyStudentProfile = async (
  req,
  res
) => {
  try {
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message:
          "Authentication required",
      });
    }

    const student =
      await prisma.student.findUnique({
        where: {
          userId: Number(req.user.id),
        },

        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              phone: true,
              createdAt: true,
            },
          },

          class: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },

          section: {
            select: {
              id: true,
              name: true,
              classId: true,
            },
          },

          attendances: {
            orderBy: {
              date: "desc",
            },

            take: 30,
          },

          results: {
            include: {
              exam: true,

              subject: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },

            orderBy: {
              id: "desc",
            },

            take: 30,
          },

          fees: {
            orderBy: {
              dueDate: "desc",
            },

            take: 30,
          },
        },
      });

    if (!student) {
      return res.status(404).json({
        success: false,
        message:
          "Student profile not found",
      });
    }

    return res.status(200).json({
      success: true,
      student,
    });
  } catch (error) {
    console.error(
      "GET MY STUDENT PROFILE ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching student profile",
    });
  }
};

// =====================================================
// GET SINGLE STUDENT
// =====================================================

const getStudent = async (req, res) => {
  try {
    const studentId =
      Number(req.params.id);

    if (
      !Number.isInteger(studentId) ||
      studentId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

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
              role: true,
              phone: true,
              createdAt: true,
            },
          },

          class: {
            select: {
              id: true,
              name: true,
              description: true,
            },
          },

          section: {
            select: {
              id: true,
              name: true,
              classId: true,
            },
          },

          attendances: {
            orderBy: {
              date: "desc",
            },
          },

          results: {
            include: {
              exam: true,

              subject: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },

            orderBy: {
              id: "desc",
            },
          },

          fees: {
            orderBy: {
              dueDate: "desc",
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

    return res.status(200).json({
      success: true,
      student,
    });
  } catch (error) {
    console.error(
      "GET STUDENT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching student",
    });
  }
};

// =====================================================
// UPDATE STUDENT
// =====================================================

const updateStudent = async (
  req,
  res
) => {
  try {
    const studentId =
      Number(req.params.id);

    if (
      !Number.isInteger(studentId) ||
      studentId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const {
      name,
      email,
      password,
      phone,
      rollNumber,
      dateOfBirth,
      gender,
      parentName,
      parentPhone,
      address,
      classId,
      sectionId,
    } = req.body;

    // -------------------------------------------------
    // Find student
    // -------------------------------------------------

    const existingStudent =
      await prisma.student.findUnique({
        where: {
          id: studentId,
        },

        include: {
          user: true,
        },
      });

    if (!existingStudent) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    // -------------------------------------------------
    // Email
    // -------------------------------------------------

    let normalizedEmail;

    if (email !== undefined && email !== null && email !== "") {
      if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
          success: false,
          message: "Valid email is required",
        });
      }

      normalizedEmail = email.trim().toLowerCase();

      const emailOwner =
        await prisma.user.findFirst({
          where: {
            email: normalizedEmail,

            NOT: {
              id: existingStudent.userId,
            },
          },
        });

      if (emailOwner) {
        return res.status(409).json({
          success: false,
          message: "Email already exists",
        });
      }
    }

    // -------------------------------------------------
    // Password
    // -------------------------------------------------

    if (
      password !== undefined &&
      (
        typeof password !== "string" ||
        password.length < 6
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 6 characters",
      });
    }

    // -------------------------------------------------
    // Roll number
    // -------------------------------------------------

    let normalizedRollNumber;

    if (rollNumber !== undefined) {
      if (
        !String(rollNumber).trim()
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Roll number cannot be empty",
        });
      }

      normalizedRollNumber =
        String(rollNumber).trim();

      const rollOwner =
        await prisma.student.findFirst({
          where: {
            rollNumber:
              normalizedRollNumber,

            NOT: {
              id: studentId,
            },
          },
        });

      if (rollOwner) {
        return res.status(409).json({
          success: false,
          message:
            "Roll number already exists",
        });
      }
    }

    // -------------------------------------------------
    // Class
    // -------------------------------------------------

    let parsedClassId;

    if (classId !== undefined) {
      if (
        classId === null ||
        classId === ""
      ) {
        parsedClassId = null;
      } else {
        parsedClassId = Number(classId);

        if (
          !Number.isInteger(
            parsedClassId
          ) ||
          parsedClassId <= 0
        ) {
          return res.status(400).json({
            success: false,
            message: "Invalid classId",
          });
        }

        const schoolClass =
          await prisma.schoolClass.findUnique(
            {
              where: {
                id: parsedClassId,
              },
            }
          );

        if (!schoolClass) {
          return res.status(404).json({
            success: false,
            message:
              "Class not found",
          });
        }
      }
    }

    // -------------------------------------------------
    // Section
    // -------------------------------------------------

    let parsedSectionId;

    if (sectionId !== undefined) {
      if (
        sectionId === null ||
        sectionId === ""
      ) {
        parsedSectionId = null;
      } else {
        parsedSectionId = Number(
          sectionId
        );

        if (
          !Number.isInteger(
            parsedSectionId
          ) ||
          parsedSectionId <= 0
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Invalid sectionId",
          });
        }

        const section =
          await prisma.section.findUnique({
            where: {
              id: parsedSectionId,
            },
          });

        if (!section) {
          return res.status(404).json({
            success: false,
            message:
              "Section not found",
          });
        }

        const finalClassId =
          classId !== undefined
            ? parsedClassId
            : existingStudent.classId;

        if (
          finalClassId &&
          section.classId !==
            finalClassId
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Selected section does not belong to selected class",
          });
        }
      }
    }

    // -------------------------------------------------
    // Gender
    // -------------------------------------------------

    let selectedGender;

    if (gender !== undefined) {
      if (
        gender === null ||
        gender === ""
      ) {
        selectedGender = null;
      } else {
        selectedGender =
          String(gender).toUpperCase();

        if (
          !["MALE", "FEMALE"].includes(
            selectedGender
          )
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Invalid gender",
          });
        }
      }
    }

    // -------------------------------------------------
    // Date of Birth
    // -------------------------------------------------

    let parsedDateOfBirth;

    if (dateOfBirth !== undefined) {
      if (
        dateOfBirth === null ||
        dateOfBirth === ""
      ) {
        parsedDateOfBirth = null;
      } else {
        parsedDateOfBirth =
          new Date(dateOfBirth);

        if (
          Number.isNaN(
            parsedDateOfBirth.getTime()
          )
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Invalid dateOfBirth",
          });
        }
      }
    }

    // =================================================
    // TRANSACTION
    // =================================================

    const updatedStudent =
      await prisma.$transaction(
        async (tx) => {
          // -------------------------------------------
          // User update
          // -------------------------------------------

          const userData = {};

          if (name !== undefined) {
            if (
              typeof name !== "string" ||
              name.trim().length < 2
            ) {
              throw new Error(
                "INVALID_NAME"
              );
            }

            userData.name =
              name.trim();
          }

          if (email !== undefined) {
            userData.email =
              normalizedEmail;
          }

          if (phone !== undefined) {
            userData.phone =
              typeof phone === "string" &&
              phone.trim()
                ? phone.trim()
                : null;
          }

          if (password !== undefined) {
            userData.password =
              await bcrypt.hash(
                password,
                12
              );
          }

          if (
            Object.keys(userData)
              .length > 0
          ) {
            await tx.user.update({
              where: {
                id:
                  existingStudent.userId,
              },

              data: userData,
            });
          }

          // -------------------------------------------
          // Student update
          // -------------------------------------------

          const studentData = {};

          if (
            rollNumber !== undefined
          ) {
            studentData.rollNumber =
              normalizedRollNumber;
          }

          if (
            dateOfBirth !== undefined
          ) {
            studentData.dateOfBirth =
              parsedDateOfBirth;
          }

          if (gender !== undefined) {
            studentData.gender =
              selectedGender;
          }

          if (
            parentName !== undefined
          ) {
            studentData.parentName =
              typeof parentName ===
                "string" &&
              parentName.trim()
                ? parentName.trim()
                : null;
          }

          if (
            parentPhone !== undefined
          ) {
            studentData.parentPhone =
              typeof parentPhone ===
                "string" &&
              parentPhone.trim()
                ? parentPhone.trim()
                : null;
          }

          if (address !== undefined) {
            studentData.address =
              typeof address ===
                "string" &&
              address.trim()
                ? address.trim()
                : null;
          }

          if (classId !== undefined) {
            studentData.classId =
              parsedClassId;
          }

          if (
            sectionId !== undefined
          ) {
            studentData.sectionId =
              parsedSectionId;
          }

          return await tx.student.update({
            where: {
              id: studentId,
            },

            data: studentData,

            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                  role: true,
                  phone: true,
                },
              },

              class: true,
              section: true,
            },
          });
        }
      );

    return res.status(200).json({
      success: true,
      message:
        "Student updated successfully",
      student: updatedStudent,
    });
  } catch (error) {
    if (
      error.message ===
      "INVALID_NAME"
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name must be at least 2 characters",
      });
    }

    console.error(
      "UPDATE STUDENT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while updating student",
    });
  }
};

// =====================================================
// DELETE STUDENT
// =====================================================

const deleteStudent = async (
  req,
  res
) => {
  try {
    const studentId =
      Number(req.params.id);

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
    // Find student
    // -------------------------------------------------

    const student =
      await prisma.student.findUnique({
        where: {
          id: studentId,
        },

        include: {
          user: true,
        },
      });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    // -------------------------------------------------
    // Delete student
    // -------------------------------------------------
    // Because the Prisma relation has
    // onDelete: Cascade, related attendance,
    // results and fees will also be removed.
    // -------------------------------------------------

    await prisma.student.delete({
      where: {
        id: studentId,
      },
    });

    // -------------------------------------------------
    // Delete associated user
    // -------------------------------------------------

    await prisma.user.delete({
      where: {
        id: student.userId,
      },
    });

    return res.status(200).json({
      success: true,
      message:
        "Student deleted successfully",
    });
  } catch (error) {
    console.error(
      "DELETE STUDENT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while deleting student",
    });
  }
};

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  createStudent,
  getStudents,
  getMyStudentProfile,
  getStudent,
  updateStudent,
  deleteStudent,
};