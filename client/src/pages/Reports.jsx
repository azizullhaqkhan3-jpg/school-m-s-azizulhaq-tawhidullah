import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function Reports() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [report, setReport] = useState(null);
  const [results, setResults] = useState(null);
  const [attendance, setAttendance] = useState(null);
  const [fees, setFees] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeReport, setActiveReport] = useState("overview");

  // =====================================================
  // LOAD REPORTS
  // =====================================================

  const loadReports = async () => {
    try {
      setLoading(true);
      setError("");

      const responses = await Promise.allSettled([
        api.get("/reports/dashboard"),
        api.get("/reports/results"),
        api.get("/reports/attendance"),
        api.get("/reports/fees"),
      ]);

      if (responses[0].status === "fulfilled") {
        setReport(responses[0].value?.data || null);
      }

      if (responses[1].status === "fulfilled") {
        setResults(responses[1].value?.data || null);
      }

      if (responses[2].status === "fulfilled") {
        setAttendance(responses[2].value?.data || null);
      }

      if (responses[3].status === "fulfilled") {
        setFees(responses[3].value?.data || null);
      }

      const failed = responses.filter(
        (item) => item.status === "rejected"
      );

      if (failed.length === responses.length) {
        throw failed[0].reason;
      }
    } catch (err) {
      console.error("Reports error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load reports."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadReports();
    });
  }, []);

  // =====================================================
  // DATA
  // =====================================================

  const summary = report?.summary || {};

  const attendanceData = report?.attendance || {};

  const feeData = report?.fees || {};

  const resultData = report?.results || {};

  const attendancePercentage =
    attendanceData.total > 0
      ? (
          (attendanceData.present / attendanceData.total) *
          100
        ).toFixed(1)
      : "0.0";

  const resultPercentage =
    resultData.averageMarks || 0;

  const feeCollectionPercentage =
    feeData.totalAmount > 0
      ? (
          (feeData.totalPaid / feeData.totalAmount) *
          100
        ).toFixed(1)
      : "0.0";

  const feeRows = useMemo(() => {
    return fees?.fees || [];
  }, [fees]);

  const resultRows = useMemo(() => {
    return results?.results || [];
  }, [results]);

  const attendanceRows = useMemo(() => {
    return attendance?.attendances || [];
  }, [attendance]);

  const attendanceChartData = [
    { name: "Present", value: attendanceData.present || 0, color: "#16a34a" },
    { name: "Absent", value: attendanceData.absent || 0, color: "#dc2626" },
    { name: "Late", value: attendanceData.late || 0, color: "#d97706" },
    { name: "Excused", value: attendanceData.excused || 0, color: "#2563eb" },
  ];

  const feeChartData = [
    { name: "Total", amount: Number(feeData.totalAmount || 0) },
    { name: "Paid", amount: Number(feeData.totalPaid || 0) },
    { name: "Remaining", amount: Number(feeData.totalRemaining || 0) },
  ];

  const resultChartData = resultRows.slice(0, 10).map((item, index) => ({
    name: item.subject?.name || item.exam?.name || `Result ${index + 1}`,
    marks: Number(item.marks || 0),
    percentage: Number(
      item.percentage ??
        ((Number(item.marks || 0) / Number(item.exam?.totalMarks || 100)) * 100).toFixed(1)
    ),
  }));

  // =====================================================
  // PRINT FUNCTION
  // =====================================================

  const printReport = (reportType) => {
    const reportTitles = {
      overview: "School Overview Report",
      attendance: "Attendance Report",
      results: "Academic Results Report",
      fees: "Financial Fee Report",
    };

    const title =
      reportTitles[reportType] || "School Report";

    const printWindow = window.open(
      "",
      "_blank",
      "width=1200,height=800"
    );

    if (!printWindow) {
      setError(
        "Unable to open print window. Please allow pop-ups for this website."
      );
      return;
    }

    const schoolName = "EduManage School";
    const generatedDate = new Date().toLocaleString();

    let content = "";

    // ===================================================
    // OVERVIEW PRINT
    // ===================================================

    if (reportType === "overview") {
      content = `
        <div class="summary-grid">
          <div class="summary-box">
            <span>Total Students</span>
            <strong>${summary.totalStudents || 0}</strong>
          </div>

          <div class="summary-box">
            <span>Total Teachers</span>
            <strong>${summary.totalTeachers || 0}</strong>
          </div>

          <div class="summary-box">
            <span>Total Classes</span>
            <strong>${summary.totalClasses || 0}</strong>
          </div>

          <div class="summary-box">
            <span>Total Subjects</span>
            <strong>${summary.totalSubjects || 0}</strong>
          </div>

          <div class="summary-box">
            <span>Total Examinations</span>
            <strong>${summary.totalExams || 0}</strong>
          </div>

          <div class="summary-box">
            <span>Total Results</span>
            <strong>${summary.totalResults || 0}</strong>
          </div>

          <div class="summary-box">
            <span>Attendance</span>
            <strong>${attendancePercentage}%</strong>
          </div>

          <div class="summary-box">
            <span>Fee Collection</span>
            <strong>${feeCollectionPercentage}%</strong>
          </div>
        </div>

        <h2>Attendance Summary</h2>

        <table>
          <thead>
            <tr>
              <th>Present</th>
              <th>Absent</th>
              <th>Late</th>
              <th>Excused</th>
              <th>Total</th>
            </tr>
          </thead>

          <tbody>
            <tr>
              <td>${attendanceData.present || 0}</td>
              <td>${attendanceData.absent || 0}</td>
              <td>${attendanceData.late || 0}</td>
              <td>${attendanceData.excused || 0}</td>
              <td>${attendanceData.total || 0}</td>
            </tr>
          </tbody>
        </table>

        <h2>Academic Performance</h2>

        <table>
          <thead>
            <tr>
              <th>Average Marks</th>
              <th>Average Percentage</th>
              <th>Total Results</th>
            </tr>
          </thead>

          <tbody>
            <tr>
              <td>${resultPercentage}</td>
              <td>${resultData.averagePercentage || 0}%</td>
              <td>${summary.totalResults || 0}</td>
            </tr>
          </tbody>
        </table>

        <h2>Fee Collection</h2>

        <table>
          <thead>
            <tr>
              <th>Total Amount</th>
              <th>Paid</th>
              <th>Remaining</th>
              <th>Collection</th>
            </tr>
          </thead>

          <tbody>
            <tr>
              <td>${Number(
                feeData.totalAmount || 0
              ).toLocaleString()}</td>

              <td>${Number(
                feeData.totalPaid || 0
              ).toLocaleString()}</td>

              <td>${Number(
                feeData.totalRemaining || 0
              ).toLocaleString()}</td>

              <td>${feeCollectionPercentage}%</td>
            </tr>
          </tbody>
        </table>
      `;
    }

    // ===================================================
    // ATTENDANCE PRINT
    // ===================================================

    if (reportType === "attendance") {
      const rows = attendanceRows
        .map(
          (item, index) => `
            <tr>
              <td>${index + 1}</td>

              <td>
                ${
                  item.student?.user?.name ||
                  "Unknown"
                }
              </td>

              <td>
                ${
                  item.student?.rollNumber ||
                  "—"
                }
              </td>

              <td>
                ${
                  item.student?.class?.name ||
                  "—"
                }
              </td>

              <td>
                ${
                  item.student?.section?.name ||
                  "—"
                }
              </td>

              <td>
                ${new Date(
                  item.date
                ).toLocaleDateString()}
              </td>

              <td>
                ${item.status || "—"}
              </td>

              <td>
                ${item.note || "—"}
              </td>
            </tr>
          `
        )
        .join("");

      content = `
        <div class="summary-grid">
          <div class="summary-box">
            <span>Attendance Rate</span>
            <strong>${attendancePercentage}%</strong>
          </div>

          <div class="summary-box">
            <span>Present</span>
            <strong>${attendanceData.present || 0}</strong>
          </div>

          <div class="summary-box">
            <span>Absent</span>
            <strong>${attendanceData.absent || 0}</strong>
          </div>

          <div class="summary-box">
            <span>Late</span>
            <strong>${attendanceData.late || 0}</strong>
          </div>

          <div class="summary-box">
            <span>Excused</span>
            <strong>${attendanceData.excused || 0}</strong>
          </div>

          <div class="summary-box">
            <span>Total Records</span>
            <strong>${attendanceData.total || 0}</strong>
          </div>
        </div>

        <h2>Attendance Records</h2>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Student</th>
              <th>Roll Number</th>
              <th>Class</th>
              <th>Section</th>
              <th>Date</th>
              <th>Status</th>
              <th>Note</th>
            </tr>
          </thead>

          <tbody>
            ${
              rows ||
              `
                <tr>
                  <td colspan="8">
                    No attendance records found.
                  </td>
                </tr>
              `
            }
          </tbody>
        </table>
      `;
    }

    // ===================================================
    // RESULTS PRINT
    // ===================================================

    if (reportType === "results") {
      const rows = resultRows
        .map((item, index) => {
          const marks = Number(item.marks || 0);

          const totalMarks = Number(
            item.exam?.totalMarks ||
              item.totalMarks ||
              100
          );

          const percentage =
            totalMarks > 0
              ? ((marks / totalMarks) * 100).toFixed(1)
              : "0.0";

          let grade = item.grade;

          if (!grade) {
            const percentageNumber =
              Number(percentage);

            if (percentageNumber >= 90)
              grade = "A+";
            else if (percentageNumber >= 80)
              grade = "A";
            else if (percentageNumber >= 70)
              grade = "B";
            else if (percentageNumber >= 60)
              grade = "C";
            else if (percentageNumber >= 50)
              grade = "D";
            else grade = "F";
          }

          return `
            <tr>
              <td>${index + 1}</td>

              <td>
                ${
                  item.student?.user?.name ||
                  "Unknown"
                }
              </td>

              <td>
                ${
                  item.student?.rollNumber ||
                  "—"
                }
              </td>

              <td>
                ${
                  item.student?.class?.name ||
                  "—"
                }
              </td>

              <td>
                ${item.exam?.name || "—"}
              </td>

              <td>
                ${item.subject?.name || "—"}
              </td>

              <td>
                ${marks} / ${totalMarks}
              </td>

              <td>
                ${percentage}%
              </td>

              <td>
                <strong>${grade}</strong>
              </td>
            </tr>
          `;
        })
        .join("");

      content = `
        <div class="summary-grid">
          <div class="summary-box">
            <span>Average Marks</span>
            <strong>${resultPercentage}</strong>
          </div>

          <div class="summary-box">
            <span>Average Percentage</span>
            <strong>${resultData.averagePercentage || 0}%</strong>
          </div>

          <div class="summary-box">
            <span>Total Results</span>
            <strong>${resultRows.length}</strong>
          </div>
        </div>

        <h2>Academic Results</h2>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Student</th>
              <th>Roll Number</th>
              <th>Class</th>
              <th>Exam</th>
              <th>Subject</th>
              <th>Marks</th>
              <th>Percentage</th>
              <th>Grade</th>
            </tr>
          </thead>

          <tbody>
            ${
              rows ||
              `
                <tr>
                  <td colspan="9">
                    No result records found.
                  </td>
                </tr>
              `
            }
          </tbody>
        </table>
      `;
    }

    // ===================================================
    // FEES PRINT
    // ===================================================

    if (reportType === "fees") {
      const rows = feeRows
        .map(
          (fee, index) => `
            <tr>
              <td>${index + 1}</td>

              <td>
                ${
                  fee.student?.user?.name ||
                  "Unknown"
                }
              </td>

              <td>
                ${
                  fee.student?.rollNumber ||
                  "—"
                }
              </td>

              <td>
                ${
                  fee.student?.class?.name ||
                  "—"
                }
              </td>

              <td>
                ${fee.feeType || "—"}
              </td>

              <td>
                ${Number(
                  fee.amount || 0
                ).toLocaleString()}
              </td>

              <td>
                ${Number(
                  fee.paidAmount || 0
                ).toLocaleString()}
              </td>

              <td>
                ${Number(
                  (fee.amount || 0) -
                    (fee.paidAmount || 0)
                ).toLocaleString()}
              </td>

              <td>
                ${fee.status || "—"}
              </td>

              <td>
                ${new Date(
                  fee.dueDate
                ).toLocaleDateString()}
              </td>
            </tr>
          `
        )
        .join("");

      content = `
        <div class="summary-grid">
          <div class="summary-box">
            <span>Total Amount</span>
            <strong>
              ${Number(
                feeData.totalAmount || 0
              ).toLocaleString()}
            </strong>
          </div>

          <div class="summary-box">
            <span>Total Paid</span>
            <strong>
              ${Number(
                feeData.totalPaid || 0
              ).toLocaleString()}
            </strong>
          </div>

          <div class="summary-box">
            <span>Total Remaining</span>
            <strong>
              ${Number(
                feeData.totalRemaining || 0
              ).toLocaleString()}
            </strong>
          </div>

          <div class="summary-box">
            <span>Collection Rate</span>
            <strong>
              ${feeCollectionPercentage}%
            </strong>
          </div>

          <div class="summary-box">
            <span>Fee Records</span>
            <strong>
              ${feeData.totalFees || feeRows.length}
            </strong>
          </div>
        </div>

        <h2>Fee Collection Records</h2>

        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Student</th>
              <th>Roll Number</th>
              <th>Class</th>
              <th>Fee Type</th>
              <th>Amount</th>
              <th>Paid</th>
              <th>Remaining</th>
              <th>Status</th>
              <th>Due Date</th>
            </tr>
          </thead>

          <tbody>
            ${
              rows ||
              `
                <tr>
                  <td colspan="10">
                    No fee records found.
                  </td>
                </tr>
              `
            }
          </tbody>
        </table>
      `;
    }

    // ===================================================
    // PRINT DOCUMENT
    // ===================================================

    printWindow.document.write(`
      <!DOCTYPE html>

      <html>
        <head>

          <meta charset="UTF-8" />

          <title>${title}</title>

          <style>

            * {
              box-sizing: border-box;
            }

            body {
              margin: 0;
              padding: 30px;
              font-family:
                Arial,
                Helvetica,
                sans-serif;
              color: #172033;
              background: #ffffff;
            }

            .print-header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              gap: 30px;
              border-bottom: 3px solid #2563eb;
              padding-bottom: 18px;
              margin-bottom: 25px;
            }

            .school-title h1 {
              margin: 0;
              font-size: 28px;
              color: #172033;
            }

            .school-title p {
              margin: 6px 0 0;
              color: #667085;
              font-size: 13px;
            }

            .report-title {
              text-align: right;
            }

            .report-title h2 {
              margin: 0;
              font-size: 22px;
              color: #2563eb;
            }

            .report-title p {
              margin: 6px 0 0;
              font-size: 12px;
              color: #667085;
            }

            .summary-grid {
              display: grid;
              grid-template-columns:
                repeat(4, 1fr);
              gap: 12px;
              margin-bottom: 28px;
            }

            .summary-box {
              border: 1px solid #dfe4ea;
              border-radius: 8px;
              padding: 14px;
              background: #f8fafc;
            }

            .summary-box span {
              display: block;
              font-size: 11px;
              color: #667085;
              margin-bottom: 7px;
              text-transform: uppercase;
              letter-spacing: .3px;
            }

            .summary-box strong {
              display: block;
              font-size: 20px;
              color: #172033;
            }

            h2 {
              font-size: 17px;
              margin:
                24px 0
                12px;
              color: #172033;
            }

            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 25px;
              font-size: 11px;
            }

            th {
              background: #f1f5f9;
              color: #172033;
              font-weight: 700;
              text-align: left;
              padding: 9px 8px;
              border: 1px solid #dfe4ea;
            }

            td {
              padding: 8px;
              border: 1px solid #dfe4ea;
              vertical-align: middle;
            }

            tbody tr:nth-child(even) {
              background: #fafafa;
            }

            .print-footer {
              margin-top: 35px;
              padding-top: 12px;
              border-top: 1px solid #dfe4ea;
              display: flex;
              justify-content: space-between;
              font-size: 10px;
              color: #667085;
            }

            .signature-area {
              margin-top: 55px;
              display: flex;
              justify-content: space-between;
            }

            .signature {
              width: 180px;
              text-align: center;
              border-top: 1px solid #172033;
              padding-top: 7px;
              font-size: 11px;
            }

            @media print {

              body {
                padding: 15px;
              }

              @page {
                size: A4 landscape;
                margin: 12mm;
              }

              .no-print {
                display: none !important;
              }

              table {
                page-break-inside: auto;
              }

              tr {
                page-break-inside: avoid;
                page-break-after: auto;
              }

              thead {
                display: table-header-group;
              }

              .summary-grid {
                page-break-inside: avoid;
              }

            }

          </style>

        </head>

        <body>

          <div class="print-header">

            <div class="school-title">

              <h1>${schoolName}</h1>

              <p>
                School Management System
              </p>

            </div>

            <div class="report-title">

              <h2>${title}</h2>

              <p>
                Generated: ${generatedDate}
              </p>

            </div>

          </div>

          ${content}

          <div class="signature-area">

            <div class="signature">
              Prepared By
            </div>

            <div class="signature">
              Checked By
            </div>

            <div class="signature">
              Principal / Administrator
            </div>

          </div>

          <div class="print-footer">

            <span>
              ${schoolName}
            </span>

            <span>
              Official School Report
            </span>

            <span>
              ${generatedDate}
            </span>

          </div>

          <script>

            window.onload = function() {

              setTimeout(function() {

                window.print();

              }, 500);

            };

            window.onafterprint = function() {

              setTimeout(function() {

                window.close();

              }, 300);

            };

          </script>

        </body>
      </html>
    `);

    printWindow.document.close();
  };

  // =====================================================
  // MENU
  // =====================================================

  const menuItems = [
    {
      path: "/dashboard",
      label: t("dashboard"),
      icon: "▦",
      roles: [
        "ADMIN",
        "TEACHER",
        "STUDENT",
      ],
    },
    {
      path: "/students",
      label: t("students"),
      icon: "🎓",
      roles: ["ADMIN", "TEACHER"],
    },
    {
      path: "/teachers",
      label: t("teachers"),
      icon: "👨‍🏫",
      roles: ["ADMIN"],
    },
    {
      path: "/classes",
      label: t("classes"),
      icon: "🏫",
      roles: ["ADMIN", "TEACHER"],
    },
    {
      path: "/subjects",
      label: t("subjects"),
      icon: "📚",
      roles: ["ADMIN", "TEACHER"],
    },
    {
      path: "/attendance",
      label: t("attendance"),
      icon: "📋",
      roles: [
        "ADMIN",
        "TEACHER",
        "STUDENT",
      ],
    },
    {
      path: "/exams",
      label: t("examinations"),
      icon: "📝",
      roles: [
        "ADMIN",
        "TEACHER",
        "STUDENT",
      ],
    },
    {
      path: "/results",
      label: t("results"),
      icon: "📊",
      roles: [
        "ADMIN",
        "TEACHER",
        "STUDENT",
      ],
    },
    {
      path: "/fees",
      label: t("fees"),
      icon: "💳",
      roles: ["ADMIN", "STUDENT"],
    },
    {
      path: "/reports",
      label: t("reports"),
      icon: "📈",
      roles: ["ADMIN", "TEACHER"],
    },
  ];

  const visibleMenuItems =
    menuItems.filter((item) =>
      item.roles.includes(user?.role)
    );

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="dashboard-layout reports-page">

      {/* =================================================
          SIDEBAR
      ================================================= */}

      <aside className={`dashboard-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>

        <div className="sidebar-brand">

          <div className="sidebar-logo">
            🎓
          </div>

          <div>
            <h2>EduManage</h2>

            <span>
              School Management
            </span>
          </div>

        </div>

        <div className="sidebar-section-title">
          MAIN MENU
        </div>

        <nav className="sidebar-nav">

          {visibleMenuItems.map(
            (item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={
                  item.path ===
                  "/dashboard"
                }
                className={({ isActive }) =>
                  `sidebar-link ${
                    isActive
                      ? "active"
                      : ""
                  }`
                }
              >

                <span className="sidebar-link-icon">
                  {item.icon}
                </span>

                <span>
                  {item.label}
                </span>

              </NavLink>
            )
          )}

        </nav>

        <div className="sidebar-bottom">

          <div className="sidebar-user">

            <div className="user-avatar">
              {user?.name
                ?.charAt(0)
                ?.toUpperCase() ||
                "U"}
            </div>

            <div className="sidebar-user-info">

              <strong>
                {user?.name ||
                  "User"}
              </strong>

              <span>
                {user?.role ||
                  "USER"}
              </span>

            </div>

          </div>

          <button
            className="sidebar-logout"
            onClick={logout}
          >
            <span>🚪</span>
            Logout
          </button>

        </div>

      </aside>

      {/* =================================================
          MAIN
      ================================================= */}

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <main className="dashboard-main">

        {/* TOPBAR */}

        <header className="dashboard-topbar">

          <div className="topbar-left">

            <button className="mobile-menu-button" type="button" onClick={() => setSidebarOpen((previous) => !previous)}>
              ☰
            </button>
            <h1>Reports</h1>

            <p>
              School performance and financial reports
            </p>

          </div>

          <div className="topbar-right">

            <button
              className="notification-button"
              type="button"
            >
              🔔
            </button>

            <div className="topbar-user">

              <div className="topbar-avatar">

                {user?.name
                  ?.charAt(0)
                  ?.toUpperCase() ||
                  "U"}

              </div>

              <div className="topbar-user-info">

                <strong>
                  {user?.name ||
                    "User"}
                </strong>

                <span>
                  {user?.role ||
                    "USER"}
                </span>

              </div>

            </div>

          </div>

        </header>

        {/* =================================================
            REPORT CONTENT
        ================================================= */}

        <div className="reports-content">

          {/* HERO */}

          <section className="reports-hero">

            <div>

              <span className="reports-eyebrow">
                ANALYTICS & REPORTING
              </span>

              <h2>
                School Reports
              </h2>

              <p>
                Monitor academic performance,
                attendance and fee collection
                from one place.
              </p>

            </div>

            <div className="report-hero-actions">

              <button
                className="report-refresh-button"
                onClick={loadReports}
              >
                ↻ Refresh Reports
              </button>

              <button
                className="report-print-button"
                onClick={() =>
                  printReport(
                    activeReport
                  )
                }
              >
                🖨 Print Report
              </button>

            </div>

          </section>

          {/* ERROR */}

          {error && (
            <div className="page-error">
              {error}
            </div>
          )}

          {/* LOADING */}

          {loading ? (

            <div className="reports-loading">

              <div className="loader"></div>

              <h3>
                Loading reports...
              </h3>

              <p>
                Please wait while we collect
                the latest school data.
              </p>

            </div>

          ) : (

            <>

              {/* =================================================
                  STATISTICS
              ================================================= */}

              <section className="report-stat-grid">

                <div className="report-stat-card">

                  <div className="report-stat-icon blue">
                    🎓
                  </div>

                  <div>

                    <span>
                      Total Students
                    </span>

                    <strong>
                      {summary.totalStudents || 0}
                    </strong>

                    <small>
                      Registered students
                    </small>

                  </div>

                </div>

                <div className="report-stat-card">

                  <div className="report-stat-icon purple">
                    👨‍🏫
                  </div>

                  <div>

                    <span>
                      Total Teachers
                    </span>

                    <strong>
                      {summary.totalTeachers || 0}
                    </strong>

                    <small>
                      Active teachers
                    </small>

                  </div>

                </div>

                <div className="report-stat-card">

                  <div className="report-stat-icon orange">
                    🏫
                  </div>

                  <div>

                    <span>
                      Total Classes
                    </span>

                    <strong>
                      {summary.totalClasses || 0}
                    </strong>

                    <small>
                      School classes
                    </small>

                  </div>

                </div>

                <div className="report-stat-card">

                  <div className="report-stat-icon green">
                    📚
                  </div>

                  <div>

                    <span>
                      Total Subjects
                    </span>

                    <strong>
                      {summary.totalSubjects || 0}
                    </strong>

                    <small>
                      Available subjects
                    </small>

                  </div>

                </div>

              </section>

              {/* =================================================
                  INTERACTIVE CHARTS
              ================================================= */}

              <section className="reports-chart-grid">

                <div className="report-card chart-card">
                  <div className="report-card-header">
                    <div>
                      <span>ATTENDANCE</span>
                      <h3>Attendance Breakdown</h3>
                    </div>
                    <div className="report-card-icon">◔</div>
                  </div>

                  <div className="report-chart-container">
                    <ResponsiveContainer width="100%" height={250}>
                      <PieChart>
                        <Pie
                          data={attendanceChartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={62}
                          outerRadius={92}
                          paddingAngle={3}
                        >
                          {attendanceChartData.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          formatter={(value, name) => [`${value} records`, name]}
                        />
                        <Legend verticalAlign="bottom" height={30} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="report-card chart-card">
                  <div className="report-card-header">
                    <div>
                      <span>FINANCE</span>
                      <h3>Fee Collection</h3>
                    </div>
                    <div className="report-card-icon">▥</div>
                  </div>

                  <div className="report-chart-container">
                    <ResponsiveContainer width="100%" height={250}>
                      <BarChart data={feeChartData} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip formatter={(value) => [Number(value).toLocaleString(), "Amount"]} />
                        <Bar dataKey="amount" fill="#2563eb" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="report-card chart-card chart-card-wide">
                  <div className="report-card-header">
                    <div>
                      <span>ACADEMIC</span>
                      <h3>Recent Results Trend</h3>
                    </div>
                    <div className="report-card-icon">⌁</div>
                  </div>

                  <div className="report-chart-container">
                    {resultChartData.length === 0 ? (
                      <div className="report-chart-empty">No result data available.</div>
                    ) : (
                      <ResponsiveContainer width="100%" height={250}>
                        <LineChart data={resultChartData} margin={{ top: 10, right: 14, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                          <YAxis domain={[0, 100]} />
                          <Tooltip
                            formatter={(value, name) => [value, name === "percentage" ? "Percentage" : "Marks"]}
                          />
                          <Legend />
                          <Line type="monotone" dataKey="percentage" stroke="#0f766e" strokeWidth={3} dot={{ r: 4 }} />
                          <Line type="monotone" dataKey="marks" stroke="#f97316" strokeWidth={2} dot={{ r: 3 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

              </section>

              {/* =================================================
                  TABS
              ================================================= */}

              <div className="reports-tabs">

                <button
                  className={
                    activeReport ===
                    "overview"
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setActiveReport(
                      "overview"
                    )
                  }
                >
                  📊 Overview
                </button>

                <button
                  className={
                    activeReport ===
                    "attendance"
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setActiveReport(
                      "attendance"
                    )
                  }
                >
                  📋 Attendance
                </button>

                <button
                  className={
                    activeReport ===
                    "results"
                      ? "active"
                      : ""
                  }
                  onClick={() =>
                    setActiveReport(
                      "results"
                    )
                  }
                >
                  📝 Results
                </button>

                {user?.role === "ADMIN" && (
                  <button
                    className={
                      activeReport ===
                      "fees"
                        ? "active"
                        : ""
                    }
                    onClick={() =>
                      setActiveReport(
                        "fees"
                      )
                    }
                  >
                    💰 Fees
                  </button>
                )}

              </div>

              {/* =================================================
                  OVERVIEW
              ================================================= */}

              {activeReport ===
                "overview" && (

                <section className="reports-grid">

                  {/* ATTENDANCE */}

                  <div className="report-card attendance-card">

                    <div className="report-card-header">

                      <div>

                        <span>
                          ATTENDANCE
                        </span>

                        <h3>
                          Attendance Overview
                        </h3>

                      </div>

                      <div className="report-card-icon">
                        📋
                      </div>

                    </div>

                    <div className="attendance-main">

                      <div
                        className="attendance-circle"
                        style={{
                          "--percentage":
                            `${attendancePercentage}%`,
                        }}
                      >

                        <div>

                          <strong>
                            {attendancePercentage}%
                          </strong>

                          <span>
                            Present
                          </span>

                        </div>

                      </div>

                      <div className="attendance-legend">

                        <div>
                          <span className="dot present"></span>
                          <span>Present</span>
                          <strong>
                            {attendanceData.present || 0}
                          </strong>
                        </div>

                        <div>
                          <span className="dot absent"></span>
                          <span>Absent</span>
                          <strong>
                            {attendanceData.absent || 0}
                          </strong>
                        </div>

                        <div>
                          <span className="dot late"></span>
                          <span>Late</span>
                          <strong>
                            {attendanceData.late || 0}
                          </strong>
                        </div>

                        <div>
                          <span className="dot excused"></span>
                          <span>Excused</span>
                          <strong>
                            {attendanceData.excused || 0}
                          </strong>
                        </div>

                      </div>

                    </div>

                  </div>

                  {/* PERFORMANCE */}

                  <div className="report-card performance-card">

                    <div className="report-card-header">

                      <div>

                        <span>
                          ACADEMIC
                        </span>

                        <h3>
                          Academic Performance
                        </h3>

                      </div>

                      <div className="report-card-icon">
                        📊
                      </div>

                    </div>

                    <div className="performance-score">

                      <strong>
                        {resultPercentage}
                      </strong>

                      <span>
                        Average Marks
                      </span>

                    </div>

                    <div className="performance-bar">

                      <span
                        style={{
                          width: `${Math.min(
                            Number(
                              resultPercentage
                            ) || 0,
                            100
                          )}%`,
                        }}
                      ></span>

                    </div>

                    <div className="performance-footer">

                      <span>
                        Total Results
                      </span>

                      <strong>
                        {summary.totalResults || 0}
                      </strong>

                    </div>

                  </div>

                  {/* FINANCE */}

                  <div className="report-card finance-card">

                    <div className="report-card-header">

                      <div>

                        <span>
                          FINANCE
                        </span>

                        <h3>
                          Fee Collection
                        </h3>

                      </div>

                      <div className="report-card-icon">
                        💰
                      </div>

                    </div>

                    <div className="finance-values">

                      <div>

                        <span>
                          Total Amount
                        </span>

                        <strong>
                          {Number(
                            feeData.totalAmount || 0
                          ).toLocaleString()}
                        </strong>

                      </div>

                      <div>

                        <span>
                          Collected
                        </span>

                        <strong>
                          {Number(
                            feeData.totalPaid || 0
                          ).toLocaleString()}
                        </strong>

                      </div>

                      <div>

                        <span>
                          Remaining
                        </span>

                        <strong>
                          {Number(
                            feeData.totalRemaining || 0
                          ).toLocaleString()}
                        </strong>

                      </div>

                    </div>

                    <div className="finance-progress">

                      <span
                        style={{
                          width: `${Math.min(
                            Number(
                              feeCollectionPercentage
                            ),
                            100
                          )}%`,
                        }}
                      ></span>

                    </div>

                    <div className="finance-footer">
                      {feeCollectionPercentage}%
                      collected
                    </div>

                  </div>

                  {/* QUICK */}

                  <div className="report-card quick-card">

                    <div className="report-card-header">

                      <div>

                        <span>
                          SCHOOL
                        </span>

                        <h3>
                          Quick Statistics
                        </h3>

                      </div>

                      <div className="report-card-icon">
                        ⚡
                      </div>

                    </div>

                    <div className="quick-stat-list">

                      <div>
                        <span>
                          Examinations
                        </span>

                        <strong>
                          {summary.totalExams || 0}
                        </strong>
                      </div>

                      <div>
                        <span>
                          Results
                        </span>

                        <strong>
                          {summary.totalResults || 0}
                        </strong>
                      </div>

                      <div>
                        <span>
                          Fee Records
                        </span>

                        <strong>
                          {feeData.totalFees || 0}
                        </strong>
                      </div>

                      <div>
                        <span>
                          Attendance Records
                        </span>

                        <strong>
                          {attendanceData.total || 0}
                        </strong>
                      </div>

                    </div>

                  </div>

                  {/* OVERVIEW PRINT */}

                  <div className="report-print-panel">

                    <div>

                      <strong>
                        School Overview Report
                      </strong>

                      <span>
                        Print complete school statistics,
                        attendance, academic and financial summary.
                      </span>

                    </div>

                    <button
                      className="report-print-button"
                      onClick={() =>
                        printReport(
                          "overview"
                        )
                      }
                    >
                      🖨 Print Overview
                    </button>

                  </div>

                </section>
              )}

              {/* =================================================
                  ATTENDANCE
              ================================================= */}

              {activeReport ===
                "attendance" && (

                <section className="report-card full-report-card">

                  <div className="report-card-header">

                    <div>

                      <span>
                        ATTENDANCE REPORT
                      </span>

                      <h3>
                        Attendance Records
                      </h3>

                    </div>

                    <div className="report-header-actions">

                      <div className="big-report-number">
                        {attendancePercentage}%
                      </div>

                      <button
                        className="report-print-button"
                        onClick={() =>
                          printReport(
                            "attendance"
                          )
                        }
                      >
                        🖨 Print Attendance
                      </button>

                    </div>

                  </div>

                  <div className="report-mini-grid">

                    <div>
                      <span>Present</span>
                      <strong>
                        {attendanceData.present || 0}
                      </strong>
                    </div>

                    <div>
                      <span>Absent</span>
                      <strong>
                        {attendanceData.absent || 0}
                      </strong>
                    </div>

                    <div>
                      <span>Late</span>
                      <strong>
                        {attendanceData.late || 0}
                      </strong>
                    </div>

                    <div>
                      <span>Excused</span>
                      <strong>
                        {attendanceData.excused || 0}
                      </strong>
                    </div>

                  </div>

                  <div className="report-table-wrapper">

                    <table className="reports-table">

                      <thead>

                        <tr>
                          <th>Student</th>
                          <th>Class</th>
                          <th>Section</th>
                          <th>Date</th>
                          <th>Status</th>
                          <th>Note</th>
                        </tr>

                      </thead>

                      <tbody>

                        {attendanceRows
                          .slice(0, 50)
                          .map(
                            (item) => (
                              <tr
                                key={
                                  item.id
                                }
                              >

                                <td>
                                  {item.student
                                    ?.user
                                    ?.name ||
                                    "Unknown"}
                                </td>

                                <td>
                                  {item.student
                                    ?.class
                                    ?.name ||
                                    "—"}
                                </td>

                                <td>
                                  {item.student
                                    ?.section
                                    ?.name ||
                                    "—"}
                                </td>

                                <td>
                                  {new Date(
                                    item.date
                                  ).toLocaleDateString()}
                                </td>

                                <td>

                                  <span
                                    className={`status-badge ${String(
                                      item.status
                                    ).toLowerCase()}`}
                                  >
                                    {item.status}
                                  </span>

                                </td>

                                <td>
                                  {item.note || "—"}
                                </td>

                              </tr>
                            )
                          )}

                        {attendanceRows.length ===
                          0 && (

                          <tr>

                            <td
                              colSpan="6"
                              style={{
                                textAlign:
                                  "center",
                              }}
                            >
                              No attendance records found.
                            </td>

                          </tr>

                        )}

                      </tbody>

                    </table>

                  </div>

                </section>
              )}

              {/* =================================================
                  RESULTS
              ================================================= */}

              {activeReport ===
                "results" && (

                <section className="report-card full-report-card">

                  <div className="report-card-header">

                    <div>

                      <span>
                        RESULT REPORT
                      </span>

                      <h3>
                        Academic Results
                      </h3>

                    </div>

                    <div className="report-header-actions">

                      <div className="big-report-number">
                        {resultData.averagePercentage ||
                          0}%
                      </div>

                      <button
                        className="report-print-button"
                        onClick={() =>
                          printReport(
                            "results"
                          )
                        }
                      >
                        🖨 Print Results
                      </button>

                    </div>

                  </div>

                  <div className="report-mini-grid">

                    <div>
                      <span>
                        Average Marks
                      </span>

                      <strong>
                        {resultPercentage}
                      </strong>
                    </div>

                    <div>
                      <span>
                        Average Percentage
                      </span>

                      <strong>
                        {resultData.averagePercentage ||
                          0}%
                      </strong>
                    </div>

                    <div>
                      <span>
                        Total Results
                      </span>

                      <strong>
                        {resultRows.length}
                      </strong>
                    </div>

                    <div>
                      <span>
                        Students
                      </span>

                      <strong>
                        {summary.totalStudents ||
                          0}
                      </strong>
                    </div>

                  </div>

                  <div className="report-table-wrapper">

                    <table className="reports-table">

                      <thead>

                        <tr>
                          <th>Student</th>
                          <th>Exam</th>
                          <th>Subject</th>
                          <th>Marks</th>
                          <th>Percentage</th>
                          <th>Grade</th>
                        </tr>

                      </thead>

                      <tbody>

                        {resultRows
                          .slice(0, 50)
                          .map(
                            (item) => (

                              <tr
                                key={
                                  item.id
                                }
                              >

                                <td>
                                  {item.student
                                    ?.user
                                    ?.name ||
                                    "Unknown"}
                                </td>

                                <td>
                                  {item.exam
                                    ?.name ||
                                    "—"}
                                </td>

                                <td>
                                  {item.subject
                                    ?.name ||
                                    "—"}
                                </td>

                                <td>
                                  {item.marks} /{" "}
                                  {item.exam
                                    ?.totalMarks ||
                                    100}
                                </td>

                                <td>

                                  <strong>
                                    {item.percentage ??
                                      (
                                        (Number(
                                          item.marks ||
                                            0
                                        ) /
                                          Number(
                                            item.exam
                                              ?.totalMarks ||
                                              100
                                          )) *
                                        100
                                      ).toFixed(1)}
                                    %
                                  </strong>

                                </td>

                                <td>

                                  <span className="grade-report-badge">
                                    {item.grade ||
                                      "—"}
                                  </span>

                                </td>

                              </tr>

                            )
                          )}

                        {resultRows.length ===
                          0 && (

                          <tr>

                            <td
                              colSpan="6"
                              style={{
                                textAlign:
                                  "center",
                              }}
                            >
                              No result records found.
                            </td>

                          </tr>

                        )}

                      </tbody>

                    </table>

                  </div>

                </section>
              )}

              {/* =================================================
                  FEES
              ================================================= */}

              {activeReport ===
                "fees" &&
                user?.role ===
                  "ADMIN" && (

                <section className="report-card full-report-card">

                  <div className="report-card-header">

                    <div>

                      <span>
                        FINANCIAL REPORT
                      </span>

                      <h3>
                        Fee Collection
                      </h3>

                    </div>

                    <div className="report-header-actions">

                      <div className="big-report-number">
                        {feeCollectionPercentage}%
                      </div>

                      <button
                        className="report-print-button"
                        onClick={() =>
                          printReport(
                            "fees"
                          )
                        }
                      >
                        🖨 Print Fees
                      </button>

                    </div>

                  </div>

                  <div className="report-mini-grid">

                    <div>

                      <span>
                        Total Amount
                      </span>

                      <strong>
                        {Number(
                          feeData.totalAmount ||
                            0
                        ).toLocaleString()}
                      </strong>

                    </div>

                    <div>

                      <span>
                        Paid
                      </span>

                      <strong>
                        {Number(
                          feeData.totalPaid ||
                            0
                        ).toLocaleString()}
                      </strong>

                    </div>

                    <div>

                      <span>
                        Remaining
                      </span>

                      <strong>
                        {Number(
                          feeData.totalRemaining ||
                            0
                        ).toLocaleString()}
                      </strong>

                    </div>

                    <div>

                      <span>
                        Fee Records
                      </span>

                      <strong>
                        {feeData.totalFees ||
                          feeRows.length}
                      </strong>

                    </div>

                  </div>

                  <div className="report-table-wrapper">

                    <table className="reports-table">

                      <thead>

                        <tr>

                          <th>
                            Student
                          </th>

                          <th>
                            Class
                          </th>

                          <th>
                            Fee Type
                          </th>

                          <th>
                            Amount
                          </th>

                          <th>
                            Paid
                          </th>

                          <th>
                            Remaining
                          </th>

                          <th>
                            Status
                          </th>

                          <th>
                            Due Date
                          </th>

                        </tr>

                      </thead>

                      <tbody>

                        {feeRows
                          .slice(0, 50)
                          .map(
                            (fee) => (

                              <tr
                                key={
                                  fee.id
                                }
                              >

                                <td>
                                  {fee.student
                                    ?.user
                                    ?.name ||
                                    "Unknown"}
                                </td>

                                <td>
                                  {fee.student
                                    ?.class
                                    ?.name ||
                                    "—"}
                                </td>

                                <td>
                                  {fee.feeType}
                                </td>

                                <td>
                                  {Number(
                                    fee.amount ||
                                      0
                                  ).toLocaleString()}
                                </td>

                                <td>
                                  {Number(
                                    fee.paidAmount ||
                                      0
                                  ).toLocaleString()}
                                </td>

                                <td>
                                  {Number(
                                    (fee.amount ||
                                      0) -
                                      (fee.paidAmount ||
                                        0)
                                  ).toLocaleString()}
                                </td>

                                <td>

                                  <span
                                    className={`status-badge ${String(
                                      fee.status
                                    ).toLowerCase()}`}
                                  >
                                    {fee.status}
                                  </span>

                                </td>

                                <td>
                                  {new Date(
                                    fee.dueDate
                                  ).toLocaleDateString()}
                                </td>

                              </tr>

                            )
                          )}

                        {feeRows.length ===
                          0 && (

                          <tr>

                            <td
                              colSpan="8"
                              style={{
                                textAlign:
                                  "center",
                              }}
                            >
                              No fee records found.
                            </td>

                          </tr>

                        )}

                      </tbody>

                    </table>

                  </div>

                </section>
              )}

            </>
          )}

        </div>

      </main>

    </div>
  );
}

export default Reports;