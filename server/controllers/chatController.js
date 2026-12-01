const prisma = require("../utils/prisma");

const getChatPartners = async (req, res) => {
  try {
    const currentUserId = Number(req.user.id);

    const teacherUsers = await prisma.user.findMany({
      where: { role: "TEACHER" },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    const parentUsers = await prisma.user.findMany({
      where: {
        role: {
          in: ["ADMIN", "TEACHER", "PARENT", "STUDENT"],
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    const chatPartners = [...teacherUsers, ...parentUsers]
      .filter((user) => user.id !== currentUserId)
      .reduce((unique, user) => {
        if (!unique.some((item) => item.id === user.id)) unique.push(user);
        return unique;
      }, [])
      .sort((a, b) => a.name.localeCompare(b.name));

    return res.status(200).json({
      success: true,
      partners: chatPartners,
    });
  } catch (error) {
    console.error("GET CHAT PARTNERS ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load chat partners",
    });
  }
};

const sendGroupMessage = async (req, res) => {
  try {
    const currentUserId = Number(req.user.id);
    const trimmed = typeof req.body.content === "string"
      ? req.body.content.trim()
      : "";

    if (!trimmed) {
      return res.status(400).json({
        success: false,
        message: "Message content is required",
      });
    }

    const message = await prisma.chatMessage.create({
      data: {
        senderId: currentUserId,
        recipientId: currentUserId,
        isGroup: true,
        content: trimmed,
      },
      include: {
        sender: {
          select: { id: true, name: true, role: true },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message,
    });
  } catch (error) {
    console.error("SEND GROUP MESSAGE ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to send group message",
    });
  }
};

const getConversation = async (req, res) => {
  try {
    const currentUserId = Number(req.user.id);
    const isGroup = req.params.partnerId === "group";
    const partnerId = Number(req.params.partnerId);

    if (!isGroup && (!Number.isInteger(partnerId) || partnerId <= 0)) {
      return res.status(400).json({
        success: false,
        message: "Invalid partner ID",
      });
    }

    const partner = isGroup
      ? { id: "group", name: "School Community", role: "GROUP" }
      : await prisma.user.findUnique({
          where: { id: partnerId },
          select: { id: true, name: true, email: true, role: true },
        });

    if (!partner) {
      return res.status(404).json({
        success: false,
        message: "Partner not found",
      });
    }

    const conversationFilter = isGroup
      ? { isGroup: true }
      : {
          isGroup: false,
          OR: [
            { senderId: currentUserId, recipientId: partnerId },
            { senderId: partnerId, recipientId: currentUserId },
          ],
        };

    const messages = await prisma.chatMessage.findMany({
      where: conversationFilter,
      orderBy: { createdAt: "asc" },
      include: {
        sender: {
          select: { id: true, name: true, role: true },
        },
        recipient: {
          select: { id: true, name: true, role: true },
        },
      },
    });

    return res.status(200).json({
      success: true,
      partner,
      messages,
    });
  } catch (error) {
    console.error("GET CONVERSATION ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load conversation",
    });
  }
};

const sendMessage = async (req, res) => {
  try {
    const currentUserId = Number(req.user.id);
    const partnerId = Number(req.params.partnerId);
    const { content } = req.body;

    if (!Number.isInteger(partnerId) || partnerId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid partner ID",
      });
    }

    const trimmed = typeof content === "string" ? content.trim() : "";
    if (!trimmed) {
      return res.status(400).json({
        success: false,
        message: "Message content is required",
      });
    }

    const partner = await prisma.user.findUnique({
      where: { id: partnerId },
      select: { id: true, role: true },
    });

    if (!partner) {
      return res.status(404).json({
        success: false,
        message: "Partner not found",
      });
    }

    const currentRole = String(req.user.role).toUpperCase();
    const partnerRole = String(partner.role).toUpperCase();
    const allowed = ["ADMIN", "TEACHER", "PARENT", "STUDENT"];

    if (!allowed.includes(currentRole) || !allowed.includes(partnerRole)) {
      return res.status(403).json({
        success: false,
        message: "This conversation type is not allowed",
      });
    }

    const message = await prisma.chatMessage.create({
      data: {
        senderId: currentUserId,
        recipientId: partnerId,
        isGroup: false,
        content: trimmed,
      },
      include: {
        sender: {
          select: { id: true, name: true, role: true },
        },
        recipient: {
          select: { id: true, name: true, role: true },
        },
      },
    });

    return res.status(201).json({
      success: true,
      message,
    });
  } catch (error) {
    console.error("SEND MESSAGE ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to send message",
    });
  }
};

module.exports = {
  getChatPartners,
  getConversation,
  sendMessage,
  sendGroupMessage,
};
