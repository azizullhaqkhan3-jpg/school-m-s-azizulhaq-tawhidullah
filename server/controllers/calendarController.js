const prisma = require("../utils/prisma");

const createEvent = async (req, res) => {
  try {
    const { title, description, eventDate, eventType, classId } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Event title is required",
      });
    }

    if (!eventDate) {
      return res.status(400).json({
        success: false,
        message: "Event date is required",
      });
    }

    const parsedDate = new Date(eventDate);
    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid event date",
      });
    }

    let parsedClassId = classId === "" || classId === null || classId === undefined ? null : Number(classId);
    if (parsedClassId !== null && (!Number.isInteger(parsedClassId) || parsedClassId <= 0)) {
      return res.status(400).json({
        success: false,
        message: "Invalid class ID",
      });
    }

    if (parsedClassId !== null) {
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

    const event = await prisma.schoolCalendarEvent.create({
      data: {
        title: title.trim(),
        description: description?.trim() || null,
        eventDate: parsedDate,
        eventType: eventType || "EVENT",
        classId: parsedClassId,
      },
      include: {
        class: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Calendar event created successfully",
      event,
    });
  } catch (error) {
    console.error("CREATE CALENDAR EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while creating calendar event",
    });
  }
};

const getCalendarEvents = async (req, res) => {
  try {
    const events = await prisma.schoolCalendarEvent.findMany({
      orderBy: { eventDate: "asc" },
      include: {
        class: true,
      },
    });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("GET CALENDAR EVENTS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching calendar events",
    });
  }
};

const updateEvent = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { title, description, eventDate, eventType, classId } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    const existing = await prisma.schoolCalendarEvent.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const parsedDate = eventDate ? new Date(eventDate) : existing.eventDate;
    if (eventDate && Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid event date",
      });
    }

    let parsedClassId = classId === "" || classId === null || classId === undefined ? null : Number(classId);
    if (parsedClassId !== null && (!Number.isInteger(parsedClassId) || parsedClassId <= 0)) {
      return res.status(400).json({
        success: false,
        message: "Invalid class ID",
      });
    }

    if (parsedClassId !== null) {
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

    const event = await prisma.schoolCalendarEvent.update({
      where: { id },
      data: {
        title: title?.trim() || existing.title,
        description: description !== undefined ? (description?.trim() || null) : existing.description,
        eventDate: parsedDate,
        eventType: eventType || existing.eventType,
        classId: parsedClassId,
      },
      include: { class: true },
    });

    return res.status(200).json({
      success: true,
      message: "Calendar event updated successfully",
      event,
    });
  } catch (error) {
    console.error("UPDATE CALENDAR EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while updating calendar event",
    });
  }
};

const deleteEvent = async (req, res) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    const existing = await prisma.schoolCalendarEvent.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    await prisma.schoolCalendarEvent.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: "Calendar event deleted successfully",
    });
  } catch (error) {
    console.error("DELETE CALENDAR EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while deleting calendar event",
    });
  }
};

module.exports = {
  createEvent,
  getCalendarEvents,
  updateEvent,
  deleteEvent,
};
