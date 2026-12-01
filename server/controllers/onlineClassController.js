const prisma = require("../utils/prisma");

const createOnlineClass = async (req, res) => {
  try {
    const {
      title,
      description,
      meetingLink,
      classId,
      teacherId,
      startTime,
      endTime,
      status,
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Class title is required",
      });
    }

    if (!startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: "Start time and end time are required",
      });
    }

    const parsedStart = new Date(startTime);
    const parsedEnd = new Date(endTime);

    if (Number.isNaN(parsedStart.getTime()) || Number.isNaN(parsedEnd.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format for class schedule",
      });
    }

    if (parsedEnd <= parsedStart) {
      return res.status(400).json({
        success: false,
        message: "End time must be after start time",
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

      const classExists = await prisma.schoolClass.findUnique({
        where: { id: parsedClassId },
      });

      if (!classExists) {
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

      const teacherExists = await prisma.teacher.findUnique({
        where: { id: parsedTeacherId },
      });

      if (!teacherExists) {
        return res.status(404).json({
          success: false,
          message: "Teacher not found",
        });
      }
    }

    const onlineClass = await prisma.onlineClass.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        meetingLink: meetingLink?.trim() || null,
        classId: parsedClassId,
        teacherId: parsedTeacherId,
        startTime: parsedStart,
        endTime: parsedEnd,
        status: status ? String(status).toUpperCase() : "SCHEDULED",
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
              },
            },
          },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message: "Online class created successfully",
      onlineClass,
    });
  } catch (error) {
    console.error("CREATE ONLINE CLASS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while creating online class",
    });
  }
};

const getOnlineClasses = async (req, res) => {
  try {
    const onlineClasses = await prisma.onlineClass.findMany({
      orderBy: { startTime: "asc" },
      include: {
        class: true,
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
    });

    return res.status(200).json({
      success: true,
      count: onlineClasses.length,
      onlineClasses,
    });
  } catch (error) {
    console.error("GET ONLINE CLASSES ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching online classes",
    });
  }
};

const getOnlineClass = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid online class ID",
      });
    }

    const onlineClass = await prisma.onlineClass.findUnique({
      where: { id },
      include: {
        class: true,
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
    });

    if (!onlineClass) {
      return res.status(404).json({
        success: false,
        message: "Online class not found",
      });
    }

    return res.status(200).json({
      success: true,
      onlineClass,
    });
  } catch (error) {
    console.error("GET ONLINE CLASS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching online class",
    });
  }
};

const updateOnlineClass = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid online class ID",
      });
    }

    const existingClass = await prisma.onlineClass.findUnique({
      where: { id },
    });

    if (!existingClass) {
      return res.status(404).json({
        success: false,
        message: "Online class not found",
      });
    }

    const {
      title,
      description,
      meetingLink,
      classId,
      teacherId,
      startTime,
      endTime,
      status,
    } = req.body;

    const nextStart = startTime ? new Date(startTime) : existingClass.startTime;
    const nextEnd = endTime ? new Date(endTime) : existingClass.endTime;

    if (nextEnd <= nextStart) {
      return res.status(400).json({
        success: false,
        message: "End time must be after start time",
      });
    }

    const updated = await prisma.onlineClass.update({
      where: { id },
      data: {
        title: title !== undefined ? title.trim() : existingClass.title,
        description: description !== undefined ? description.trim() || null : existingClass.description,
        meetingLink: meetingLink !== undefined ? meetingLink.trim() || null : existingClass.meetingLink,
        classId: classId !== undefined && classId !== null && classId !== "" ? Number(classId) : existingClass.classId,
        teacherId: teacherId !== undefined && teacherId !== null && teacherId !== "" ? Number(teacherId) : existingClass.teacherId,
        startTime: nextStart,
        endTime: nextEnd,
        status: status ? String(status).toUpperCase() : existingClass.status,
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
              },
            },
          },
        },
      },
    });

    return res.status(200).json({
      success: true,
      message: "Online class updated successfully",
      onlineClass: updated,
    });
  } catch (error) {
    console.error("UPDATE ONLINE CLASS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while updating online class",
    });
  }
};

const deleteOnlineClass = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid online class ID",
      });
    }

    const onlineClass = await prisma.onlineClass.findUnique({
      where: { id },
    });

    if (!onlineClass) {
      return res.status(404).json({
        success: false,
        message: "Online class not found",
      });
    }

    await prisma.onlineClass.delete({
      where: { id },
    });

    return res.status(200).json({
      success: true,
      message: "Online class deleted successfully",
    });
  } catch (error) {
    console.error("DELETE ONLINE CLASS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while deleting online class",
    });
  }
};

module.exports = {
  createOnlineClass,
  getOnlineClasses,
  getOnlineClass,
  updateOnlineClass,
  deleteOnlineClass,
};
