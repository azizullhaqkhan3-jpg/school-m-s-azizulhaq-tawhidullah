const prisma = require("../utils/prisma");

const createAnnouncement = async (req, res) => {
  try {
    const { title, message, audience } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Announcement title is required",
      });
    }

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Announcement message is required",
      });
    }

    const announcement = await prisma.schoolAnnouncement.create({
      data: {
        title: title.trim(),
        message: message.trim(),
        audience: audience || "ALL",
      },
    });

    return res.status(201).json({
      success: true,
      message: "Announcement created successfully",
      announcement,
    });
  } catch (error) {
    console.error("CREATE ANNOUNCEMENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while creating announcement",
    });
  }
};

const getAnnouncements = async (req, res) => {
  try {
    const announcements = await prisma.schoolAnnouncement.findMany({
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json({
      success: true,
      count: announcements.length,
      announcements,
    });
  } catch (error) {
    console.error("GET ANNOUNCEMENTS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching announcements",
    });
  }
};

const updateAnnouncement = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const { title, message, audience } = req.body;

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid announcement ID",
      });
    }

    const existing = await prisma.schoolAnnouncement.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found",
      });
    }

    const updated = await prisma.schoolAnnouncement.update({
      where: { id },
      data: {
        title: title?.trim() || existing.title,
        message: message?.trim() || existing.message,
        audience: audience || existing.audience,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Announcement updated successfully",
      announcement: updated,
    });
  } catch (error) {
    console.error("UPDATE ANNOUNCEMENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while updating announcement",
    });
  }
};

const deleteAnnouncement = async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid announcement ID",
      });
    }

    const existing = await prisma.schoolAnnouncement.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Announcement not found",
      });
    }

    await prisma.schoolAnnouncement.delete({ where: { id } });

    return res.status(200).json({
      success: true,
      message: "Announcement deleted successfully",
    });
  } catch (error) {
    console.error("DELETE ANNOUNCEMENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while deleting announcement",
    });
  }
};

module.exports = {
  createAnnouncement,
  getAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
};
