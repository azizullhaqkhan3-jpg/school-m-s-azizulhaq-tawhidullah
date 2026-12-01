const prisma = require("../utils/prisma");

// ==========================================
// GET DASHBOARD REPORT
// ==========================================

const getDashboardReport = async (req, res) => {
  try {
    const [
      totalStudents,
      totalTeachers,
      totalClasses,
      totalSubjects,
      totalExams,
      totalResults,
      totalFees,
    ] = await Promise.all([
      prisma.student.count(),
      prisma.teacher.count(),
      prisma.schoolClass.count(),
      prisma.subject.count(),
      prisma.exam.count(),
      prisma.result.count(),
      prisma.fee.count(),
    ]);

    // Attendance statistics
    const [
      presentCount,
      absentCount,
      lateCount,
      excusedCount,
    ] = await Promise.all([
      prisma.attendance.count({
        where: { status: "PRESENT" },
      }),

      prisma.attendance.count({
        where: { status: "ABSENT" },
      }),

      prisma.attendance.count({
        where: { status: "LATE" },
      }),

      prisma.attendance.count({
        where: { status: "EXCUSED" },
      }),
    ]);

    // Fees
    const feeSummary = await prisma.fee.aggregate({
      _sum: {
        amount: true,
        paidAmount: true,
      },
    });

    const totalAmount = feeSummary._sum.amount || 0;
    const totalPaid = feeSummary._sum.paidAmount || 0;
    const totalRemaining = totalAmount - totalPaid;

    // Results average
    const resultSummary = await prisma.result.aggregate({
      _avg: {
        marks: true,
      },
    });

    return res.status(200).json({
      success: true,

      summary: {
        totalStudents,
        totalTeachers,
        totalClasses,
        totalSubjects,
        totalExams,
        totalResults,
      },

      attendance: {
        present: presentCount,
        absent: absentCount,
        late: lateCount,
        excused: excusedCount,
        total:
          presentCount +
          absentCount +
          lateCount +
          excusedCount,
      },

      fees: {
        totalAmount,
        totalPaid,
        totalRemaining,
        totalFees,
      },

      results: {
        averageMarks:
          Number(
            (resultSummary._avg.marks || 0).toFixed(2)
          ),
      },
    });
  } catch (error) {
    console.error(
      "GET DASHBOARD REPORT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while generating dashboard report",
    });
  }
};

// ==========================================
// STUDENT REPORT
// ==========================================

const getStudentReport = async (req, res) => {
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

        class: true,

        section: true,

        attendances: true,

        results: {
          include: {
            exam: {
              select: {
                id: true,
                name: true,
                totalMarks: true,
                examDate: true,
              },
            },

            subject: {
              select: {
                id: true,
                name: true,
                code: true,
              },
            },
          },

          orderBy: {
            createdAt: "desc",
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

    // Attendance summary
    const attendance = {
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
      total: student.attendances.length,
    };

    student.attendances.forEach((item) => {
      if (item.status === "PRESENT") {
        attendance.present++;
      }

      if (item.status === "ABSENT") {
        attendance.absent++;
      }

      if (item.status === "LATE") {
        attendance.late++;
      }

      if (item.status === "EXCUSED") {
        attendance.excused++;
      }
    });

    attendance.percentage =
      attendance.total > 0
        ? Number(
            (
              (attendance.present /
                attendance.total) *
              100
            ).toFixed(2)
          )
        : 0;

    // Results
    const results = student.results.map(
      (result) => {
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
      }
    );

    const averageMarks =
      results.length > 0
        ? results.reduce(
            (sum, result) =>
              sum + result.marks,
            0
          ) / results.length
        : 0;

    // Fees
    const totalFees = student.fees.reduce(
      (sum, fee) =>
        sum + Number(fee.amount),
      0
    );

    const totalPaid = student.fees.reduce(
      (sum, fee) =>
        sum + Number(fee.paidAmount),
      0
    );

    const totalRemaining =
      totalFees - totalPaid;

    return res.status(200).json({
      success: true,

      student: {
        id: student.id,
        rollNumber: student.rollNumber,
        name: student.user?.name,
        email: student.user?.email,
        phone: student.user?.phone,
        class: student.class,
        section: student.section,
      },

      attendance,

      results: {
        count: results.length,
        averageMarks: Number(
          averageMarks.toFixed(2)
        ),
        records: results,
      },

      fees: {
        count: student.fees.length,
        totalFees,
        totalPaid,
        totalRemaining,
        records: student.fees,
      },
    });
  } catch (error) {
    console.error(
      "GET STUDENT REPORT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while generating student report",
    });
  }
};

// ==========================================
// CLASS REPORT
// ==========================================

const getClassReport = async (req, res) => {
  try {
    const classId = Number(req.params.classId);

    if (!Number.isInteger(classId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid class ID",
      });
    }

    const schoolClass =
      await prisma.schoolClass.findUnique({
        where: {
          id: classId,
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
                },
              },

              attendances: true,

              results: {
                include: {
                  exam: true,
                  subject: true,
                },
              },

              fees: true,
            },
          },

          subjects: true,

          exams: true,
        },
      });

    if (!schoolClass) {
      return res.status(404).json({
        success: false,
        message: "Class not found",
      });
    }

    let totalAttendance = 0;
    let presentAttendance = 0;

    let totalMarks = 0;
    let resultCount = 0;

    let totalFees = 0;
    let totalPaid = 0;

    schoolClass.students.forEach(
      (student) => {
        student.attendances.forEach(
          (attendance) => {
            totalAttendance++;

            if (
              attendance.status ===
              "PRESENT"
            ) {
              presentAttendance++;
            }
          }
        );

        student.results.forEach(
          (result) => {
            totalMarks +=
              Number(result.marks);

            resultCount++;
          }
        );

        student.fees.forEach((fee) => {
          totalFees += Number(
            fee.amount
          );

          totalPaid += Number(
            fee.paidAmount
          );
        });
      }
    );

    const attendancePercentage =
      totalAttendance > 0
        ? (presentAttendance /
            totalAttendance) *
          100
        : 0;

    const averageMarks =
      resultCount > 0
        ? totalMarks / resultCount
        : 0;

    return res.status(200).json({
      success: true,

      class: {
        id: schoolClass.id,
        name: schoolClass.name,
        description:
          schoolClass.description,
      },

      statistics: {
        students:
          schoolClass.students.length,

        sections:
          schoolClass.sections.length,

        subjects:
          schoolClass.subjects.length,

        exams:
          schoolClass.exams.length,

        attendancePercentage:
          Number(
            attendancePercentage.toFixed(
              2
            )
          ),

        averageMarks: Number(
          averageMarks.toFixed(2)
        ),

        totalFees,

        totalPaid,

        totalRemaining:
          totalFees - totalPaid,
      },

      students:
        schoolClass.students.map(
          (student) => ({
            id: student.id,
            rollNumber:
              student.rollNumber,
            name:
              student.user?.name ||
              "Unknown",

            results:
              student.results.length,

            fees:
              student.fees.reduce(
                (sum, fee) =>
                  sum +
                  Number(fee.amount),
                0
              ),
          })
        ),
    });
  } catch (error) {
    console.error(
      "GET CLASS REPORT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while generating class report",
    });
  }
};

// ==========================================
// FEE REPORT
// ==========================================

const getFeeReport = async (req, res) => {
  try {
    const fees = await prisma.fee.findMany({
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

            class: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },

      orderBy: {
        dueDate: "desc",
      },
    });

    const summary = {
      totalFees: fees.length,
      totalAmount: 0,
      totalPaid: 0,
      totalRemaining: 0,
      pending: 0,
      partial: 0,
      paid: 0,
      overdue: 0,
    };

    fees.forEach((fee) => {
      summary.totalAmount += Number(
        fee.amount
      );

      summary.totalPaid += Number(
        fee.paidAmount
      );

      if (fee.status === "PENDING") {
        summary.pending++;
      }

      if (fee.status === "PARTIAL") {
        summary.partial++;
      }

      if (fee.status === "PAID") {
        summary.paid++;
      }

      if (fee.status === "OVERDUE") {
        summary.overdue++;
      }
    });

    summary.totalRemaining =
      summary.totalAmount -
      summary.totalPaid;

    return res.status(200).json({
      success: true,
      summary,
      fees,
    });
  } catch (error) {
    console.error(
      "GET FEE REPORT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while generating fee report",
    });
  }
};

// ==========================================
// ATTENDANCE REPORT
// ==========================================

const getAttendanceReport = async (
  req,
  res
) => {
  try {
    const attendances =
      await prisma.attendance.findMany({
        include: {
          student: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                },
              },

              class: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },

        orderBy: {
          date: "desc",
        },
      });

    const summary = {
      total: attendances.length,
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
    };

    attendances.forEach(
      (attendance) => {
        if (
          attendance.status ===
          "PRESENT"
        ) {
          summary.present++;
        }

        if (
          attendance.status ===
          "ABSENT"
        ) {
          summary.absent++;
        }

        if (
          attendance.status === "LATE"
        ) {
          summary.late++;
        }

        if (
          attendance.status ===
          "EXCUSED"
        ) {
          summary.excused++;
        }
      }
    );

    summary.attendancePercentage =
      summary.total > 0
        ? Number(
            (
              (summary.present /
                summary.total) *
              100
            ).toFixed(2)
          )
        : 0;

    return res.status(200).json({
      success: true,
      summary,
      attendances,
    });
  } catch (error) {
    console.error(
      "GET ATTENDANCE REPORT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while generating attendance report",
    });
  }
};

// ==========================================
// RESULT REPORT
// ==========================================

const getResultReport = async (
  req,
  res
) => {
  try {
    const results =
      await prisma.result.findMany({
        include: {
          student: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                },
              },

              class: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },

          exam: {
            select: {
              id: true,
              name: true,
              totalMarks: true,
              examDate: true,
            },
          },

          subject: {
            select: {
              id: true,
              name: true,
              code: true,
            },
          },
        },

        orderBy: {
          createdAt: "desc",
        },
      });

    let totalPercentage = 0;

    const formattedResults =
      results.map((result) => {
        const percentage =
          result.exam.totalMarks > 0
            ? (result.marks /
                result.exam.totalMarks) *
              100
            : 0;

        totalPercentage += percentage;

        return {
          ...result,
          percentage: Number(
            percentage.toFixed(2)
          ),
        };
      });

    const averagePercentage =
      results.length > 0
        ? totalPercentage /
          results.length
        : 0;

    return res.status(200).json({
      success: true,

      summary: {
        totalResults:
          results.length,

        averagePercentage:
          Number(
            averagePercentage.toFixed(
              2
            )
          ),
      },

      results: formattedResults,
    });
  } catch (error) {
    console.error(
      "GET RESULT REPORT ERROR:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Server error while generating result report",
    });
  }
};

module.exports = {
  getDashboardReport,
  getStudentReport,
  getClassReport,
  getFeeReport,
  getAttendanceReport,
  getResultReport,
};