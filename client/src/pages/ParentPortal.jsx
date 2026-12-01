import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function ParentPortal() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [stats, setStats] = useState({
    students: 0,
    attendance: 0,
    results: 0,
    fees: 0,
  });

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
    { path: "/online-classes", icon: "📹", label: "Online Class", roles: ["ADMIN", "TEACHER", "STUDENT", "PARENT"] },
    { path: "/parent-portal", icon: "👨‍👩‍👧", label: "Parent Portal", roles: ["ADMIN", "PARENT", "STUDENT"] },
    { path: "/homework", icon: "📝", label: "Homework", roles: ["ADMIN", "TEACHER", "STUDENT", "PARENT"] },
  ];

  const visibleMenuItems = menuItems.filter((item) => item.roles.includes(user?.role));

  useEffect(() => {
    loadPortalStats();
  }, []);

  const loadPortalStats = async () => {
    try {
      setLoading(true);
      setError("");

      const [studentsRes, attendanceRes, resultsRes, feesRes] = await Promise.all([
        api.get("/students"),
        api.get("/attendance"),
        api.get("/results"),
        api.get("/fees"),
      ]);

      setStats({
        students: studentsRes.data.count || 0,
        attendance: attendanceRes.data.count || 0,
        results: resultsRes.data.count || 0,
        fees: feesRes.data.count || 0,
      });
    } catch (err) {
      console.error("Portal stats load error:", err);
      setError(err.response?.data?.message || "Unable to load parent portal data.");
    } finally {
      setLoading(false);
    }
  };

  const parentCards = useMemo(
    () => [
      { title: "Student Records", value: stats.students, icon: "♙", tone: "blue" },
      { title: "Attendance", value: stats.attendance, icon: "✓", tone: "green" },
      { title: "Results", value: stats.results, icon: "▥", tone: "purple" },
      { title: "Fee Records", value: stats.fees, icon: "$", tone: "orange" },
    ],
    [stats]
  );

  const announcements = useMemo(
    () => [
      {
        id: 1,
        title: "Academic Update",
        message: "Mid-term report cards will be shared next Friday.",
        source: "School Office",
        type: "Update",
      },
      {
        id: 2,
        title: "Fee Reminder",
        message: "Tuition fee payment deadline is approaching this week.",
        source: "Finance",
        type: "Payment",
      },
      {
        id: 3,
        title: "Online Learning",
        message: "Weekly virtual classes are scheduled every Tuesday and Thursday.",
        source: "Academic Team",
        type: "Learning",
      },
      {
        id: 4,
        title: "Meeting Notice",
        message: "Parent-teacher meeting will be held on Saturday at 10:00 AM.",
        source: "Administration",
        type: "Meeting",
      },
    ],
    []
  );

  const filteredAnnouncements = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return announcements;

    return announcements.filter((item) =>
      [item.title, item.message, item.source, item.type]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [announcements, search]);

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
              <h1>{t("parentPortal")}</h1>
              <p>Monitor your child’s progress and school updates</p>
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
              <span className="welcome-small">PARENT ACCESS</span>
              <h2>Welcome, {user?.name || "Parent"} 👋</h2>
              <p>Keep an eye on your child’s academic performance, fees, and attendance.</p>
            </div>
            <div className="welcome-decoration">👨‍👩‍👧</div>
          </section>

          {error && <div className="error-message">{error}</div>}

          <div className="section-heading" style={{ marginTop: "28px" }}>
            <div>
              <h2>{t("dashboard")}</h2>
              <p>Latest school information</p>
            </div>
          </div>

          {loading ? (
            <div className="loading-state">Loading parent portal...</div>
          ) : (
            <div className="stats-grid">
              {parentCards.map((card) => (
                <div key={card.title} className="stat-card">
                  <div className={`stat-icon ${card.tone}`}>{card.icon}</div>
                  <div className="stat-details">
                    <span>{card.title}</span>
                    <strong>{card.value}</strong>
                    <small>Updated today</small>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="dashboard-section">
            <div className="section-heading">
              <div>
                <h2>Latest Announcements</h2>
                <p>Your child’s school updates</p>
              </div>
            </div>

            <div className="panel-toolbar" style={{ marginBottom: "18px" }}>
              <input
                type="text"
                className="search-input"
                placeholder="Search updates..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="table-card">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Message</th>
                    <th>Source</th>
                    <th>Type</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAnnouncements.length > 0 ? (
                    filteredAnnouncements.map((item) => (
                      <tr key={item.id}>
                        <td><strong>{item.title}</strong></td>
                        <td>{item.message}</td>
                        <td>{item.source}</td>
                        <td>
                          <span className="badge badge-scheduled">{item.type}</span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="4" style={{ textAlign: "center", color: "var(--muted)" }}>
                        No matching announcements found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default ParentPortal;
