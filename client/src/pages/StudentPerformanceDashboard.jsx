import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function StudentPerformanceDashboard() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [studentList, setStudentList] = useState([]);
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const menuItems = [
    { path: "/dashboard", icon: "⌂", label: t("dashboard"), roles: ["ADMIN", "TEACHER", "STUDENT", "PARENT"] },
    { path: "/students", icon: "♙", label: t("students"), roles: ["ADMIN", "TEACHER"] },
    { path: "/classes", icon: "▦", label: "Classes", roles: ["ADMIN", "TEACHER"] },
    { path: "/subjects", icon: "▤", label: "Subjects", roles: ["ADMIN", "TEACHER"] },
    { path: "/attendance", icon: "✓", label: "Attendance", roles: ["ADMIN", "TEACHER", "STUDENT"] },
    { path: "/exams", icon: "▣", label: "Examinations", roles: ["ADMIN", "TEACHER", "STUDENT"] },
    { path: "/results", icon: "▥", label: "Results", roles: ["ADMIN", "TEACHER", "STUDENT", "PARENT"] },
    { path: "/fees", icon: "$", label: "Fees", roles: ["ADMIN", "STUDENT", "PARENT"] },
    { path: "/reports", icon: "◫", label: "Reports", roles: ["ADMIN", "TEACHER"] },
    { path: "/online-classes", icon: "📹", label: "Online Class", roles: ["ADMIN", "TEACHER", "STUDENT"] },
    { path: "/homework", icon: "📝", label: "Homework", roles: ["ADMIN", "TEACHER", "STUDENT"] },
    { path: "/chat", icon: "💬", label: "Chat", roles: ["ADMIN", "TEACHER", "PARENT", "STUDENT"] },
    { path: "/calendar", icon: "📅", label: "Calendar", roles: ["ADMIN", "TEACHER", "STUDENT", "PARENT"] },
    { path: "/announcements", icon: "📢", label: "Announcements", roles: ["ADMIN", "TEACHER", "STUDENT", "PARENT"] },
    { path: "/performance", icon: "📊", label: "Performance", roles: ["ADMIN", "TEACHER", "STUDENT", "PARENT"] },
  ];

  const visibleMenuItems = menuItems.filter((item) => item.roles.includes(user?.role));

  useEffect(() => {
    loadStudentOptions();
  }, []);

  useEffect(() => {
    if (!selectedStudentId && studentList.length > 0) {
      setSelectedStudentId(String(studentList[0].id));
      return;
    }

    if (selectedStudentId) {
      loadStudentPerformance(selectedStudentId);
    }
  }, [selectedStudentId, studentList]);

  const loadStudentOptions = async () => {
    try {
      setLoading(true);
      setError("");

      let students = [];

      if (user?.role === "STUDENT") {
        const response = await api.get("/students/me");
        const student = response.data.student;
        if (student?.id) {
          students = [{ id: student.id, name: student.user?.name || "My Profile" }];
        }
      } else {
        const response = await api.get("/students");
        students = response.data.students || [];
      }

      setStudentList(students);
      if (students.length > 0) {
        setSelectedStudentId(String(students[0].id));
      }
    } catch (err) {
      console.error("Load students for performance error:", err);
      setError(err.response?.data?.message || "Unable to load student data.");
    } finally {
      setLoading(false);
    }
  };

  const loadStudentPerformance = async (studentId) => {
    try {
      setError("");
      const response = await api.get(`/reports/student/${studentId}`);
      setReport(response.data || null);
    } catch (err) {
      console.error("Load student performance error:", err);
      setError(err.response?.data?.message || "Unable to load performance report.");
    }
  };

  const summaryCards = useMemo(() => {
    if (!report) return [];

    const attendance = report.attendance || {};
    const results = report.results || {};
    const fees = report.fees || {};

    return [
      { title: "Average Marks", value: `${results.averageMarks ?? 0}%`, tone: "blue" },
      { title: "Attendance", value: `${attendance.percentage ?? 0}%`, tone: "green" },
      { title: "Exams", value: `${results.count ?? 0}`, tone: "purple" },
      { title: "Fee Balance", value: ` $${Number(fees.totalRemaining ?? 0).toFixed(2)}`, tone: "orange" },
    ];
  }, [report]);

  const scoreRows = useMemo(() => {
    if (!report?.results?.records) return [];
    return report.results.records;
  }, [report]);

  const studentName = report?.student?.name || studentList.find((student) => String(student.id) === String(selectedStudentId))?.name || "Student";

  return (
    <div className="dashboard-layout">
      <aside className={`dashboard-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="sidebar-logo">E</div>
          <div>
            <h2>EduManage</h2>
            <span>School Management</span>
          </div>
        </div>

        <div className="sidebar-section-title">MAIN MENU</div>

        <nav className="sidebar-nav">
          {visibleMenuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/dashboard"}
              className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">{user?.name?.charAt(0)?.toUpperCase() || "U"}</div>
            <div className="sidebar-user-info">
              <strong>{user?.name || "User"}</strong>
              <span>{user?.role || "USER"}</span>
            </div>
          </div>

          <button className="sidebar-logout" onClick={logout}>
            <span>↪</span>
            Logout
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <button className="mobile-menu-button" onClick={() => setSidebarOpen(!sidebarOpen)}>
              ☰
            </button>
            <div>
              <h1>{t("performance")}</h1>
              <p>Track academic strengths, attendance, and assessment trends</p>
            </div>
          </div>

          <div className="topbar-right">
            <div className="topbar-user">
              <div className="topbar-avatar">{user?.name?.charAt(0)?.toUpperCase() || "U"}</div>
              <div className="topbar-user-info">
                <strong>{user?.name || "User"}</strong>
                <span>{user?.role || "USER"}</span>
              </div>
            </div>
          </div>
        </header>

        <div className="dashboard-content-new">
          <section className="dashboard-welcome-new">
            <div>
              <span className="welcome-small">ACADEMIC INSIGHTS</span>
              <h2>{studentName}</h2>
              <p>Live overview of performance, exam outcomes, and school attendance.</p>
            </div>
            <div className="welcome-decoration">📊</div>
          </section>

          {studentList.length > 1 && (
            <div className="panel-toolbar" style={{ marginTop: "20px", marginBottom: "20px" }}>
              <select
                className="search-input"
                value={selectedStudentId}
                onChange={(e) => setSelectedStudentId(e.target.value)}
              >
                {studentList.map((student) => (
                  <option key={student.id} value={student.id}>{student.name}</option>
                ))}
              </select>
            </div>
          )}

          {error && <div className="error-message">{error}</div>}

          {loading ? (
            <div className="loading-state">Loading dashboard...</div>
          ) : !report ? (
            <div className="empty-state">No student performance data available.</div>
          ) : (
            <>
              <div className="performance-summary">
                {summaryCards.map((card) => (
                  <div key={card.title} className={`performance-card ${card.tone}`}>
                    <span>{card.title}</span>
                    <strong>{card.value}</strong>
                  </div>
                ))}
              </div>

              <div className="performance-grid">
                <div className="table-card">
                  <div className="section-heading">
                    <div>
                      <h3>Performance Breakdown</h3>
                    </div>
                  </div>

                  {scoreRows.length === 0 ? (
                    <div className="empty-state">No exam records yet.</div>
                  ) : (
                    <div className="performance-list">
                      {scoreRows.map((row) => {
                        const percentage = Number(row.percentage || 0);
                        return (
                          <div key={`${row.examId}-${row.subjectId}`} className="performance-row">
                            <div className="performance-row-head">
                              <strong>{row.subject?.name || "Subject"}</strong>
                              <span>{row.marks} / {row.exam?.totalMarks || 0}</span>
                            </div>
                            <div className="performance-bar-track">
                              <div className="performance-bar-fill" style={{ width: `${Math.min(percentage, 100)}%` }} />
                            </div>
                            <small>{percentage}%</small>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="table-card">
                  <div className="section-heading">
                    <div>
                      <h3>Exam Results</h3>
                    </div>
                  </div>

                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Exam</th>
                        <th>Subject</th>
                        <th>Marks</th>
                        <th>%</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scoreRows.length === 0 ? (
                        <tr>
                          <td colSpan="4">No results</td>
                        </tr>
                      ) : (
                        scoreRows.map((row) => (
                          <tr key={`${row.examId}-${row.subjectId}`}>
                            <td>{row.exam?.name || "Exam"}</td>
                            <td>{row.subject?.name || "Subject"}</td>
                            <td>{row.marks}</td>
                            <td>{row.percentage || 0}%</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default StudentPerformanceDashboard;
