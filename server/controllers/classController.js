const prisma = require("../utils/prisma");

// ==========================================
// CREATE CLASS
// ==========================================

const createClass = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Class name is required",
      });
    }

    const className = name.trim();

    const existingClass = await prisma.schoolClass.findUnique({
      where: {
        name: className,
      },
    });

    if (existingClass) {
      return res.status(409).json({
        success: false,
        message: "Class already exists",
      });
    }

    const schoolClass = await prisma.schoolClass.create({
      data: {
        name: className,
        description: description?.trim() || null,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Class created successfully",
      class: schoolClass,
    });
  } catch (error) {
    console.error("CREATE CLASS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating class",
    });
  }
};

// ==========================================
// GET ALL CLASSES
// ==========================================

const getClasses = async (req, res) => {
  try {
    const classes = await prisma.schoolClass.findMany({
      orderBy: {
        name: "asc",
      },

      include: {
        sections: true,

        _count: {
          select: {
            students: true,
            subjects: true,
            exams: true,
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      count: classes.length,
      classes,
    });
  } catch (error) {
    console.error("GET CLASSES ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching classes",
    });
  }
};

// ==========================================
// GET SINGLE CLASS
// ==========================================

const getClass = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid class ID",
      });
    }

    const schoolClass = await prisma.schoolClass.findUnique({
      where: {
        id,
      },

      include: {
        sections: true,

        students: {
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

        subjects: {
          include: {
            teacher: {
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
          },
        },
      },
    });

    if (!schoolClass) {
      return res.status(404).json({
        success: false,
        message: "Class not found",
      });
    }

    return res.status(200).json({
      success: true,
      class: schoolClass,
    });
  } catch (error) {
    console.error("GET CLASS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching class",
    });
  }
};

// ==========================================
// UPDATE CLASS
// ==========================================

const updateClass = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid class ID",
      });
    }

    const { name, description } = req.body;

    const existingClass = await prisma.schoolClass.findUnique({
      where: {
        id,
      },
    });

    if (!existingClass) {
      return res.status(404).json({
        success: false,
        message: "Class not found",
      });
    }

    if (name) {
      const duplicateClass =
        await prisma.schoolClass.findFirst({
          where: {
            name: name.trim(),
            NOT: {
              id,
            },
          },
        });

      if (duplicateClass) {
        return res.status(409).json({
          success: false,
          message: "Another class with this name already exists",
        });
      }
    }

    const updatedClass = await prisma.schoolClass.update({
      where: {
        id,
      },

      data: {
        ...(name !== undefined && {
          name: name.trim(),
        }),

        ...(description !== undefined && {
          description: description?.trim() || null,
        }),
      },
    });

    return res.status(200).json({
      success: true,
      message: "Class updated successfully",
      class: updatedClass,
    });
  } catch (error) {
    console.error("UPDATE CLASS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating class",
    });
  }
};

// ==========================================
// DELETE CLASS
// ==========================================

const deleteClass = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid class ID",
      });
    }

    const existingClass = await prisma.schoolClass.findUnique({
      where: {
        id,
      },

      include: {
        _count: {
          select: {
            students: true,
            sections: true,
            subjects: true,
            exams: true,
          },
        },
      },
    });

    if (!existingClass) {
      return res.status(404).json({
        success: false,
        message: "Class not found",
      });
    }

    if (
      existingClass._count.students > 0 ||
      existingClass._count.sections > 0 ||
      existingClass._count.subjects > 0 ||
      existingClass._count.exams > 0
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Cannot delete a class that contains students, sections, subjects or exams",
      });
    }

    await prisma.schoolClass.delete({
      where: {
        id,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Class deleted successfully",
    });
  } catch (error) {
    console.error("DELETE CLASS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting class",
    });
  }
};

// ==========================================
// CREATE SECTION
// ==========================================

const createSection = async (req, res) => {
  try {
    const classId = Number(req.params.classId);
    const { name } = req.body;

    if (!Number.isInteger(classId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid class ID",
      });
    }

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Section name is required",
      });
    }

    const schoolClass = await prisma.schoolClass.findUnique({
      where: {
        id: classId,
      },
    });

    if (!schoolClass) {
      return res.status(404).json({
        success: false,
        message: "Class not found",
      });
    }

    const sectionName = name.trim();

    const existingSection = await prisma.section.findUnique({
      where: {
        name_classId: {
          name: sectionName,
          classId,
        },
      },
    });

    if (existingSection) {
      return res.status(409).json({
        success: false,
        message: "Section already exists in this class",
      });
    }

    const section = await prisma.section.create({
      data: {
        name: sectionName,
        classId,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Section created successfully",
      section,
    });
  } catch (error) {
    console.error("CREATE SECTION ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating section",
    });
  }
};

// ==========================================
// GET SECTIONS BY CLASS
// ==========================================

const getSections = async (req, res) => {
  try {
    const classId = Number(req.params.classId);

    if (!Number.isInteger(classId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid class ID",
      });
    }

    const schoolClass = await prisma.schoolClass.findUnique({
      where: {
        id: classId,
      },
    });

    if (!schoolClass) {
      return res.status(404).json({
        success: false,
        message: "Class not found",
      });
    }

    const sections = await prisma.section.findMany({
      where: {
        classId,
      },

      orderBy: {
        name: "asc",
      },

      include: {
        _count: {
          select: {
            students: true,
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      count: sections.length,
      sections,
    });
  } catch (error) {
    console.error("GET SECTIONS ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching sections",
    });
  }
};

// ==========================================
// UPDATE SECTION
// ==========================================

const updateSection = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { name } = req.body;

    if (!Number.isInteger(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid section ID",
      });
    }

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Section name is required",
      });
    }

    const section = await prisma.section.findUnique({
      where: {
        id,
      },
    });

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Section not found",
      });
    }

    const duplicateSection =
      await prisma.section.findFirst({
        where: {
          name: name.trim(),
          classId: section.classId,

          NOT: {
            id,
          },
        },
      });

    if (duplicateSection) {
      return res.status(409).json({
        success: false,
        message: "Section already exists in this class",
      });
    }

    const updatedSection = await prisma.section.update({
      where: {
        id,
      },

      data: {
        name: name.trim(),
      },
    });

    return res.status(200).json({
      success: true,
      message: "Section updated successfully",
      section: updatedSection,
    });
  } catch (error) {
    console.error("UPDATE SECTION ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating section",
    });
  }
};

// ==========================================
// DELETE SECTION
// ==========================================

const deleteSection = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid section ID",
      });
    }

    const section = await prisma.section.findUnique({
      where: {
        id,
      },

      include: {
        _count: {
          select: {
            students: true,
          },
        },
      },
    });

    if (!section) {
      return res.status(404).json({
        success: false,
        message: "Section not found",
      });
    }

    if (section._count.students > 0) {
      return res.status(400).json({
        success: false,
        message:
          "Cannot delete a section that contains students",
      });
    }

    await prisma.section.delete({
      where: {
        id,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Section deleted successfully",
    });
  } catch (error) {
    console.error("DELETE SECTION ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting section",
    });
  }
};

module.exports = {
  createClass,
  getClasses,
  getClass,
  updateClass,
  deleteClass,
  createSection,
  getSections,
  updateSection,
  deleteSection,
};