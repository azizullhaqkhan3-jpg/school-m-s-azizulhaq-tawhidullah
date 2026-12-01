const bcrypt = require("bcrypt");
const prisma = require("../utils/prisma");

// =====================================================
// CREATE TEACHER
// ADMIN ONLY
// =====================================================

const createTeacher = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      phone,
      qualification,
      experience,
      address,
    } = req.body;

    // -------------------------------------------------
    // Required fields
    // -------------------------------------------------

    if (
      !name ||
      !email ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name, email and password are required",
      });
    }

    // -------------------------------------------------
    // Validate name
    // -------------------------------------------------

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

    // -------------------------------------------------
    // Validate email
    // -------------------------------------------------

    if (
      typeof email !== "string" ||
      !email.trim()
    ) {
      return res.status(400).json({
        success: false,
        message:
          "A valid email is required",
      });
    }

    // -------------------------------------------------
    // Validate password
    // -------------------------------------------------

    if (
      typeof password !== "string" ||
      password.length < 6
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Password must be at least 6 characters",
      });
    }

    const normalizedEmail =
      email.trim().toLowerCase();

    // -------------------------------------------------
    // Check existing email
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
        message:
          "Email already exists",
      });
    }

    // -------------------------------------------------
    // Validate experience
    // -------------------------------------------------

    let parsedExperience = null;

    if (
      experience !== undefined &&
      experience !== null &&
      experience !== ""
    ) {
      parsedExperience =
        Number(experience);

      if (
        !Number.isInteger(
          parsedExperience
        ) ||
        parsedExperience < 0
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Experience must be a valid non-negative number",
        });
      }
    }

    // -------------------------------------------------
    // Hash password
    // -------------------------------------------------

    const hashedPassword =
      await bcrypt.hash(
        password,
        12
      );

    // =================================================
    // CREATE USER + TEACHER
    // =================================================

    const teacher =
      await prisma.$transaction(
        async (tx) => {
          // -------------------------------------------
          // Create User
          // -------------------------------------------

          const user =
            await tx.user.create({
              data: {
                name: name.trim(),

                email:
                  normalizedEmail,

                password:
                  hashedPassword,

                role: "TEACHER",

                phone:
                  phone &&
                  typeof phone ===
                    "string"
                    ? phone.trim()
                    : null,
              },
            });

          // -------------------------------------------
          // Create Teacher
          // -------------------------------------------

          return await tx.teacher.create({
            data: {
              userId: user.id,

              qualification:
                qualification &&
                typeof qualification ===
                  "string"
                  ? qualification.trim()
                  : null,

              experience:
                parsedExperience,

              address:
                address &&
                typeof address ===
                  "string"
                  ? address.trim()
                  : null,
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
            },
          });
        }
      );

    // -------------------------------------------------
    // Response
    // -------------------------------------------------

    return res.status(201).json({
      success: true,
      message:
        "Teacher created successfully",
      teacher,
    });
  } catch (error) {
    console.error(
      "CREATE TEACHER ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while creating teacher",
    });
  }
};

// =====================================================
// GET ALL TEACHERS
// ADMIN ONLY
// =====================================================

const getTeachers = async (
  req,
  res
) => {
  try {
    const teachers =
      await prisma.teacher.findMany({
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

          subjects: {
            select: {
              id: true,
              name: true,
              code: true,
              classId: true,
            },
          },
        },

        orderBy: {
          id: "desc",
        },
      });

    return res.status(200).json({
      success: true,
      count: teachers.length,
      teachers,
    });
  } catch (error) {
    console.error(
      "GET TEACHERS ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching teachers",
    });
  }
};

// =====================================================
// GET SINGLE TEACHER
// ADMIN ONLY
// =====================================================

const getTeacher = async (
  req,
  res
) => {
  try {
    const teacherId =
      Number(req.params.id);

    // -------------------------------------------------
    // Validate ID
    // -------------------------------------------------

    if (
      !Number.isInteger(
        teacherId
      ) ||
      teacherId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid teacher ID",
      });
    }

    // -------------------------------------------------
    // Find Teacher
    // -------------------------------------------------

    const teacher =
      await prisma.teacher.findUnique({
        where: {
          id: teacherId,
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

          subjects: {
            include: {
              class: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });

    // -------------------------------------------------
    // Not Found
    // -------------------------------------------------

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message:
          "Teacher not found",
      });
    }

    // -------------------------------------------------
    // Response
    // -------------------------------------------------

    return res.status(200).json({
      success: true,
      teacher,
    });
  } catch (error) {
    console.error(
      "GET TEACHER ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching teacher",
    });
  }
};

// =====================================================
// GET MY TEACHER PROFILE
// TEACHER ONLY
// =====================================================

const getMyTeacherProfile = async (
  req,
  res
) => {
  try {
    // -------------------------------------------------
    // Authenticated User ID
    // -------------------------------------------------

    const userId =
      Number(req.user.id);

    if (
      !Number.isInteger(userId) ||
      userId <= 0
    ) {
      return res.status(401).json({
        success: false,
        message:
          "Invalid authenticated user",
      });
    }

    // -------------------------------------------------
    // Find Teacher by User ID
    // -------------------------------------------------

    const teacher =
      await prisma.teacher.findUnique({
        where: {
          userId,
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

          subjects: {
            include: {
              class: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      });

    // -------------------------------------------------
    // Teacher Profile Not Found
    // -------------------------------------------------

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message:
          "Teacher profile not found",
      });
    }

    // -------------------------------------------------
    // Security Check
    // -------------------------------------------------

    if (
      teacher.user.role !==
      "TEACHER"
    ) {
      return res.status(403).json({
        success: false,
        message:
          "Invalid teacher account",
      });
    }

    // -------------------------------------------------
    // Response
    // -------------------------------------------------

    return res.status(200).json({
      success: true,
      teacher,
    });
  } catch (error) {
    console.error(
      "GET MY TEACHER PROFILE ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while fetching your teacher profile",
    });
  }
};

// =====================================================
// UPDATE TEACHER
// ADMIN ONLY
// =====================================================

const updateTeacher = async (
  req,
  res
) => {
  try {
    const teacherId =
      Number(req.params.id);

    // -------------------------------------------------
    // Validate ID
    // -------------------------------------------------

    if (
      !Number.isInteger(
        teacherId
      ) ||
      teacherId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid teacher ID",
      });
    }

    const {
      name,
      email,
      password,
      phone,
      qualification,
      experience,
      address,
    } = req.body;

    // -------------------------------------------------
    // Find Existing Teacher
    // -------------------------------------------------

    const existingTeacher =
      await prisma.teacher.findUnique({
        where: {
          id: teacherId,
        },

        include: {
          user: true,
        },
      });

    if (!existingTeacher) {
      return res.status(404).json({
        success: false,
        message:
          "Teacher not found",
      });
    }

    // -------------------------------------------------
    // Validate Name
    // -------------------------------------------------

    if (
      name !== undefined &&
      (
        typeof name !==
          "string" ||
        name.trim().length < 2
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name must be at least 2 characters",
      });
    }

    // -------------------------------------------------
    // Validate Email
    // -------------------------------------------------

    let normalizedEmail;

    if (email !== undefined) {
      if (
        typeof email !==
          "string" ||
        !email.trim()
      ) {
        return res.status(400).json({
          success: false,
          message:
            "A valid email is required",
        });
      }

      normalizedEmail =
        email.trim().toLowerCase();

      const emailOwner =
        await prisma.user.findFirst({
          where: {
            email:
              normalizedEmail,

            NOT: {
              id:
                existingTeacher.userId,
            },
          },
        });

      if (emailOwner) {
        return res.status(409).json({
          success: false,
          message:
            "Email already exists",
        });
      }
    }

    // -------------------------------------------------
    // Validate Password
    // -------------------------------------------------

    if (
      password !== undefined &&
      (
        typeof password !==
          "string" ||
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
    // Validate Experience
    // -------------------------------------------------

    let parsedExperience;

    if (
      experience !== undefined
    ) {
      if (
        experience === null ||
        experience === ""
      ) {
        parsedExperience = null;
      } else {
        parsedExperience =
          Number(experience);

        if (
          !Number.isInteger(
            parsedExperience
          ) ||
          parsedExperience < 0
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Experience must be a valid non-negative number",
          });
        }
      }
    }

    // =================================================
    // TRANSACTION
    // =================================================

    const teacher =
      await prisma.$transaction(
        async (tx) => {
          // -------------------------------------------
          // User Data
          // -------------------------------------------

          const userData = {};

          if (
            name !== undefined
          ) {
            userData.name =
              name.trim();
          }

          if (
            email !== undefined
          ) {
            userData.email =
              normalizedEmail;
          }

          if (
            phone !== undefined
          ) {
            userData.phone =
              phone &&
              typeof phone ===
                "string"
                ? phone.trim()
                : null;
          }

          if (
            password !==
            undefined
          ) {
            userData.password =
              await bcrypt.hash(
                password,
                12
              );
          }

          // -------------------------------------------
          // Update User
          // -------------------------------------------

          if (
            Object.keys(
              userData
            ).length > 0
          ) {
            await tx.user.update({
              where: {
                id:
                  existingTeacher.userId,
              },

              data:
                userData,
            });
          }

          // -------------------------------------------
          // Teacher Data
          // -------------------------------------------

          const teacherData = {};

          if (
            qualification !==
            undefined
          ) {
            teacherData.qualification =
              qualification &&
              typeof qualification ===
                "string"
                ? qualification.trim()
                : null;
          }

          if (
            experience !==
            undefined
          ) {
            teacherData.experience =
              parsedExperience;
          }

          if (
            address !== undefined
          ) {
            teacherData.address =
              address &&
              typeof address ===
                "string"
                ? address.trim()
                : null;
          }

          // -------------------------------------------
          // Update Teacher
          // -------------------------------------------

          return await tx.teacher.update({
            where: {
              id: teacherId,
            },

            data:
              teacherData,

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

              subjects: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                  classId: true,
                },
              },
            },
          });
        }
      );

    // -------------------------------------------------
    // Response
    // -------------------------------------------------

    return res.status(200).json({
      success: true,
      message:
        "Teacher updated successfully",
      teacher,
    });
  } catch (error) {
    console.error(
      "UPDATE TEACHER ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while updating teacher",
    });
  }
};

// =====================================================
// UPDATE MY TEACHER PROFILE
// TEACHER ONLY
// =====================================================
//
// Teacher can update only their own profile.
// req.user.id comes from JWT.
// The client cannot choose another teacher ID.
// =====================================================

const updateMyTeacherProfile = async (
  req,
  res
) => {
  try {
    // -------------------------------------------------
    // Authenticated User ID
    // -------------------------------------------------

    const userId =
      Number(req.user.id);

    if (
      !Number.isInteger(userId) ||
      userId <= 0
    ) {
      return res.status(401).json({
        success: false,
        message:
          "Invalid authenticated user",
      });
    }

    const {
      name,
      email,
      password,
      phone,
      qualification,
      experience,
      address,
    } = req.body;

    // -------------------------------------------------
    // Find Teacher
    // -------------------------------------------------

    const existingTeacher =
      await prisma.teacher.findUnique({
        where: {
          userId,
        },

        include: {
          user: true,
        },
      });

    if (!existingTeacher) {
      return res.status(404).json({
        success: false,
        message:
          "Teacher profile not found",
      });
    }

    // -------------------------------------------------
    // Make Sure Account Is Teacher
    // -------------------------------------------------

    if (
      existingTeacher.user.role !==
      "TEACHER"
    ) {
      return res.status(403).json({
        success: false,
        message:
          "This account is not a teacher account",
      });
    }

    // -------------------------------------------------
    // Validate Name
    // -------------------------------------------------

    if (
      name !== undefined &&
      (
        typeof name !==
          "string" ||
        name.trim().length < 2
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Name must be at least 2 characters",
      });
    }

    // -------------------------------------------------
    // Validate Email
    // -------------------------------------------------

    let normalizedEmail;

    if (email !== undefined) {
      if (
        typeof email !==
          "string" ||
        !email.trim()
      ) {
        return res.status(400).json({
          success: false,
          message:
            "A valid email is required",
        });
      }

      normalizedEmail =
        email.trim().toLowerCase();

      const emailOwner =
        await prisma.user.findFirst({
          where: {
            email:
              normalizedEmail,

            NOT: {
              id: userId,
            },
          },
        });

      if (emailOwner) {
        return res.status(409).json({
          success: false,
          message:
            "Email already exists",
        });
      }
    }

    // -------------------------------------------------
    // Validate Password
    // -------------------------------------------------

    if (
      password !== undefined &&
      (
        typeof password !==
          "string" ||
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
    // Validate Experience
    // -------------------------------------------------

    let parsedExperience;

    if (
      experience !== undefined
    ) {
      if (
        experience === null ||
        experience === ""
      ) {
        parsedExperience = null;
      } else {
        parsedExperience =
          Number(experience);

        if (
          !Number.isInteger(
            parsedExperience
          ) ||
          parsedExperience < 0
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Experience must be a valid non-negative number",
          });
        }
      }
    }

    // =================================================
    // TRANSACTION
    // =================================================

    const teacher =
      await prisma.$transaction(
        async (tx) => {
          // -------------------------------------------
          // User Data
          // -------------------------------------------

          const userData = {};

          if (
            name !== undefined
          ) {
            userData.name =
              name.trim();
          }

          if (
            email !== undefined
          ) {
            userData.email =
              normalizedEmail;
          }

          if (
            phone !== undefined
          ) {
            userData.phone =
              phone &&
              typeof phone ===
                "string"
                ? phone.trim()
                : null;
          }

          if (
            password !==
            undefined
          ) {
            userData.password =
              await bcrypt.hash(
                password,
                12
              );
          }

          // -------------------------------------------
          // Update Own User
          // -------------------------------------------

          if (
            Object.keys(
              userData
            ).length > 0
          ) {
            await tx.user.update({
              where: {
                id: userId,
              },

              data:
                userData,
            });
          }

          // -------------------------------------------
          // Teacher Data
          // -------------------------------------------

          const teacherData = {};

          if (
            qualification !==
            undefined
          ) {
            teacherData.qualification =
              qualification &&
              typeof qualification ===
                "string"
                ? qualification.trim()
                : null;
          }

          if (
            experience !==
            undefined
          ) {
            teacherData.experience =
              parsedExperience;
          }

          if (
            address !== undefined
          ) {
            teacherData.address =
              address &&
              typeof address ===
                "string"
                ? address.trim()
                : null;
          }

          // -------------------------------------------
          // Update Own Teacher Profile
          // -------------------------------------------

          return await tx.teacher.update({
            where: {
              userId,
            },

            data:
              teacherData,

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

              subjects: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                  classId: true,
                },
              },
            },
          });
        }
      );

    // -------------------------------------------------
    // Response
    // -------------------------------------------------

    return res.status(200).json({
      success: true,
      message:
        "Your teacher profile has been updated successfully",
      teacher,
    });
  } catch (error) {
    console.error(
      "UPDATE MY TEACHER PROFILE ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while updating your teacher profile",
    });
  }
};

// =====================================================
// DELETE TEACHER
// ADMIN ONLY
// =====================================================

const deleteTeacher = async (
  req,
  res
) => {
  try {
    const teacherId =
      Number(req.params.id);

    // -------------------------------------------------
    // Validate ID
    // -------------------------------------------------

    if (
      !Number.isInteger(
        teacherId
      ) ||
      teacherId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid teacher ID",
      });
    }

    // -------------------------------------------------
    // Find Teacher
    // -------------------------------------------------

    const teacher =
      await prisma.teacher.findUnique({
        where: {
          id: teacherId,
        },

        include: {
          user: true,
          subjects: true,
        },
      });

    if (!teacher) {
      return res.status(404).json({
        success: false,
        message:
          "Teacher not found",
      });
    }

    // =================================================
    // TRANSACTION
    // =================================================

    await prisma.$transaction(
      async (tx) => {
        // ---------------------------------------------
        // Remove Teacher Assignment
        // ---------------------------------------------

        await tx.subject.updateMany({
          where: {
            teacherId:
              teacherId,
          },

          data: {
            teacherId:
              null,
          },
        });

        // ---------------------------------------------
        // Delete Teacher
        // ---------------------------------------------

        await tx.teacher.delete({
          where: {
            id: teacherId,
          },
        });

        // ---------------------------------------------
        // Delete Related User
        // ---------------------------------------------

        await tx.user.delete({
          where: {
            id:
              teacher.userId,
          },
        });
      }
    );

    // -------------------------------------------------
    // Response
    // -------------------------------------------------

    return res.status(200).json({
      success: true,
      message:
        "Teacher deleted successfully",
    });
  } catch (error) {
    console.error(
      "DELETE TEACHER ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while deleting teacher",
    });
  }
};

// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  createTeacher,
  getTeachers,
  getTeacher,
  getMyTeacherProfile,
  updateTeacher,
  updateMyTeacherProfile,
  deleteTeacher,
};