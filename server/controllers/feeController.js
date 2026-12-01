const prisma = require("../utils/prisma");

// ==========================================
// CREATE FEE
// ==========================================

const createFee = async (req, res) => {
  try {
    const {
      studentId,
      feeType,
      amount,
      paidAmount,
      dueDate,
      description,
    } = req.body;

    // Required fields
    if (
      studentId === undefined ||
      studentId === null ||
      !feeType ||
      amount === undefined ||
      amount === null ||
      !dueDate
    ) {
      return res.status(400).json({
        success: false,
        message:
          "studentId, feeType, amount and dueDate are required",
      });
    }

    const parsedStudentId = Number(studentId);
    const parsedAmount = Number(amount);
    const parsedPaidAmount =
      paidAmount === undefined ||
      paidAmount === null ||
      paidAmount === ""
        ? 0
        : Number(paidAmount);

    // Validate numbers
    if (!Number.isInteger(parsedStudentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid studentId",
      });
    }

    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Amount must be greater than 0",
      });
    }

    if (
      !Number.isFinite(parsedPaidAmount) ||
      parsedPaidAmount < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid paidAmount",
      });
    }

    if (parsedPaidAmount > parsedAmount) {
      return res.status(400).json({
        success: false,
        message: "Paid amount cannot be greater than total amount",
      });
    }

    // Validate date
    const parsedDueDate = new Date(dueDate);

    if (Number.isNaN(parsedDueDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid dueDate",
      });
    }

    // Check student
    const student = await prisma.student.findUnique({
      where: {
        id: parsedStudentId,
      },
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
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    // Determine fee status
    let status = "PENDING";

    if (parsedPaidAmount >= parsedAmount) {
      status = "PAID";
    } else if (parsedPaidAmount > 0) {
      status = "PARTIAL";
    } else if (parsedDueDate < new Date()) {
      status = "OVERDUE";
    }

    // Create fee
    const fee = await prisma.fee.create({
      data: {
        studentId: parsedStudentId,
        feeType: feeType.trim(),
        amount: parsedAmount,
        paidAmount: parsedPaidAmount,
        dueDate: parsedDueDate,
        status,
        description: description
          ? description.trim()
          : null,
      },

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
      },
    });

    return res.status(201).json({
      success: true,
      message: "Fee created successfully",
      fee,
    });
  } catch (error) {
    console.error("CREATE FEE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while creating fee",
    });
  }
};

// ==========================================
// GET ALL FEES
// ==========================================

const getFees = async (req, res) => {
  try {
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

    const fees = await prisma.fee.findMany({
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
      },

      orderBy: {
        id: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      count: fees.length,
      fees,
    });
  } catch (error) {
    console.error("GET FEES ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching fees",
    });
  }
};

// ==========================================
// GET FEES BY STUDENT
// ==========================================

const getStudentFees = async (req, res) => {
  try {
    const studentId = Number(req.params.studentId);

    if (!Number.isInteger(studentId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const student = await prisma.student.findUnique({
      where: {
        id: studentId,
      },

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
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const fees = await prisma.fee.findMany({
      where: {
        studentId,
      },

      orderBy: {
        dueDate: "desc",
      },
    });

    return res.status(200).json({
      success: true,
      student,
      count: fees.length,
      fees,
    });
  } catch (error) {
    console.error("GET STUDENT FEES ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching student fees",
    });
  }
};

// ==========================================
// GET SINGLE FEE
// ==========================================

const getFee = async (req, res) => {
  try {
    const feeId = Number(req.params.id);

    if (!Number.isInteger(feeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fee ID",
      });
    }

    const fee = await prisma.fee.findUnique({
      where: {
        id: feeId,
      },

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
      },
    });

    if (!fee) {
      return res.status(404).json({
        success: false,
        message: "Fee not found",
      });
    }

    return res.status(200).json({
      success: true,
      fee,
    });
  } catch (error) {
    console.error("GET FEE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while fetching fee",
    });
  }
};

// ==========================================
// UPDATE FEE
// ==========================================

const updateFee = async (req, res) => {
  try {
    const feeId = Number(req.params.id);

    if (!Number.isInteger(feeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fee ID",
      });
    }

    const existingFee = await prisma.fee.findUnique({
      where: {
        id: feeId,
      },
    });

    if (!existingFee) {
      return res.status(404).json({
        success: false,
        message: "Fee not found",
      });
    }

    const {
      feeType,
      amount,
      paidAmount,
      dueDate,
      description,
    } = req.body;

    const data = {};

    let finalAmount = existingFee.amount;
    let finalPaidAmount = existingFee.paidAmount;
    let finalDueDate = existingFee.dueDate;

    if (feeType !== undefined) {
      if (!feeType.trim()) {
        return res.status(400).json({
          success: false,
          message: "Fee type cannot be empty",
        });
      }

      data.feeType = feeType.trim();
    }

    if (amount !== undefined) {
      const parsedAmount = Number(amount);

      if (
        !Number.isFinite(parsedAmount) ||
        parsedAmount <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Amount must be greater than 0",
        });
      }

      finalAmount = parsedAmount;
      data.amount = parsedAmount;
    }

    if (paidAmount !== undefined) {
      const parsedPaidAmount = Number(paidAmount);

      if (
        !Number.isFinite(parsedPaidAmount) ||
        parsedPaidAmount < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid paidAmount",
        });
      }

      finalPaidAmount = parsedPaidAmount;
      data.paidAmount = parsedPaidAmount;
    }

    if (finalPaidAmount > finalAmount) {
      return res.status(400).json({
        success: false,
        message:
          "Paid amount cannot be greater than total amount",
      });
    }

    if (dueDate !== undefined) {
      const parsedDueDate = new Date(dueDate);

      if (Number.isNaN(parsedDueDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid dueDate",
        });
      }

      finalDueDate = parsedDueDate;
      data.dueDate = parsedDueDate;
    }

    if (description !== undefined) {
      data.description = description
        ? description.trim()
        : null;
    }

    // Recalculate status
    if (finalPaidAmount >= finalAmount) {
      data.status = "PAID";
    } else if (finalPaidAmount > 0) {
      data.status = "PARTIAL";
    } else if (finalDueDate < new Date()) {
      data.status = "OVERDUE";
    } else {
      data.status = "PENDING";
    }

    const fee = await prisma.fee.update({
      where: {
        id: feeId,
      },

      data,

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
      },
    });

    return res.status(200).json({
      success: true,
      message: "Fee updated successfully",
      fee,
    });
  } catch (error) {
    console.error("UPDATE FEE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while updating fee",
    });
  }
};

// ==========================================
// DELETE FEE
// ==========================================

const deleteFee = async (req, res) => {
  try {
    const feeId = Number(req.params.id);

    if (!Number.isInteger(feeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid fee ID",
      });
    }

    const fee = await prisma.fee.findUnique({
      where: {
        id: feeId,
      },
    });

    if (!fee) {
      return res.status(404).json({
        success: false,
        message: "Fee not found",
      });
    }

    await prisma.fee.delete({
      where: {
        id: feeId,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Fee deleted successfully",
    });
  } catch (error) {
    console.error("DELETE FEE ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Server error while deleting fee",
    });
  }
};

module.exports = {
  createFee,
  getFees,
  getStudentFees,
  getFee,
  updateFee,
  deleteFee,
};