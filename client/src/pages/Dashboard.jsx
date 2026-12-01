import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function Dashboard() {
  const { user, logout } = useAuth();
  const { darkMode, setDarkMode } = useTheme();
  const { language, setLanguage, languages, t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const notifications = useMemo(
    () => [
      {
        id: 1,
        title: "Fee reminder",
        text: "Tuition fees for Grade 9 are due this week.",
        time: "2 hours ago",
      },
      {
        id: 2,
        title: "Exam schedule",
        text: "Mid-term exams start next Monday for all classes.",
        time: "Today",
      },
      {
        id: 3,
        title: "Attendance alert",
        text: "Two students have been marked absent twice this week.",
        time: "Yesterday",
      },
    ],
    []
  );

  const [stats, setStats] = useState({
    students: 0,
    teachers: 0,
    classes: 0,
    subjects: 0,
    attendance: 0,
    exams: 0,
    results: 0,
    fees: 0,
  });

  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState("");

  useEffect(() => {
    loadDashboardStats();
  }, []);

  useEffect(() => {
    localStorage.setItem("school-dark-mode", JSON.stringify(darkMode));
  }, [darkMode]);

  const loadDashboardStats = async () => {
    setLoadingStats(true);
    setStatsError("");

    try {
      const requests = [
        api.get("/students"),
        api.get("/teachers"),
        api.get("/classes"),
        api.get("/subjects"),
        api.get("/attendance"),
        api.get("/exams"),
        api.get("/results"),
        api.get("/fees"),
      ];

      const responses = await Promise.allSettled(requests);

      const getCount = (result, keys = []) => {
        if (result.status !== "fulfilled") return 0;

        const data = result.value?.data || {};

        for (const key of keys) {
          if (Array.isArray(data[key])) {
            return data[key].length;
          }

          if (typeof data[key] === "number") {
            return data[key];
          }
        }

        if (typeof data.count === "number") {
          return data.count;
        }

        return 0;
      };

      setStats({
        students: getCount(responses[0], ["students"]),
        teachers: getCount(responses[1], ["teachers"]),
        classes: getCount(responses[2], ["classes", "schoolClasses"]),
        subjects: getCount(responses[3], ["subjects"]),
        attendance: getCount(responses[4], ["attendance"]),
        exams: getCount(responses[5], ["exams"]),
        results: getCount(responses[6], ["results"]),
        fees: getCount(responses[7], ["fees"]),
      });

      const failed = responses.filter(
        (item) => item.status === "rejected"
      );

      if (failed.length === responses.length) {
        setStatsError("Unable to load dashboard statistics.");
      }
    } catch (error) {
      console.error("Dashboard statistics error:", error);
      setStatsError("Unable to load dashboard statistics.");
    } finally {
      setLoadingStats(false);
    }
  };

  const menuItems = [
    {
      label: t("dashboard"),
      icon: "⌂",
      path: "/dashboard",
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      label: t("students"),
      icon: "♙",
      path: "/students",
      roles: ["ADMIN", "TEACHER"],
    },
    {
      label: t("teachers"),
      icon: "♟",
      path: "/teachers",
      roles: ["ADMIN"],
    },
    {
      label: t("classes"),
      icon: "▦",
      path: "/classes",
      roles: ["ADMIN", "TEACHER"],
    },
    {
      label: t("subjects"),
      icon: "▤",
      path: "/subjects",
      roles: ["ADMIN", "TEACHER"],
    },
    {
      label: t("attendance"),
      icon: "✓",
      path: "/attendance",
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      label: t("examinations"),
      icon: "▣",
      path: "/exams",
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      label: t("results"),
      icon: "▥",
      path: "/results",
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      label: t("fees"),
      icon: "$",
      path: "/fees",
      roles: ["ADMIN", "STUDENT"],
    },
    {
      label: t("reports"),
      icon: "◫",
      path: "/reports",
      roles: ["ADMIN", "TEACHER"],
    },
    {
      label: t("onlineClass"),
      icon: "📹",
      path: "/online-classes",
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      label: t("parentPortal"),
      icon: "👨‍👩‍👧",
      path: "/parent-portal",
      roles: ["ADMIN", "PARENT", "STUDENT"],
    },
    {
      label: t("homework"),
      icon: "📝",
      path: "/homework",
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      label: t("chat"),
      icon: "💬",
      path: "/chat",
      roles: ["ADMIN", "TEACHER", "STUDENT", "PARENT"],
    },
  ];

  const visibleMenuItems = menuItems.filter((item) =>
    item.roles.includes(user?.role)
  );

  const statCards = [
    {
      title: t("students"),
      value: stats.students,
      description: "Total registered students",
      icon: "♙",
      className: "blue",
    },
    {
      title: t("teachers"),
      value: stats.teachers,
      description: "Total teaching staff",
      icon: "♟",
      className: "purple",
    },
    {
      title: t("classes"),
      value: stats.classes,
      description: "Active school classes",
      icon: "▦",
      className: "green",
    },
    {
      title: t("subjects"),
      value: stats.subjects,
      description: "Available subjects",
      icon: "▤",
      className: "orange",
    },
  ];

  const quickActions = [
    {
      title: t("students"),
      description: t("studentRecords"),
      icon: "♙",
      path: "/students",
    },
    {
      title: t("attendance"),
      description: t("recordAttendance"),
      icon: "✓",
      path: "/attendance",
    },
    {
      title: t("examinations"),
      description: t("manageExams"),
      icon: "▣",
      path: "/exams",
    },
    {
      title: t("results"),
      description: t("viewResults"),
      icon: "▥",
      path: "/results",
    },
    {
      title: t("onlineClass"),
      description: t("scheduleClasses"),
      icon: "📹",
      path: "/online-classes",
    },
    {
      title: t("parentPortal"),
      description: t("trackSchoolUpdates"),
      icon: "👨‍👩‍👧",
      path: "/parent-portal",
    },
    {
      title: t("homework"),
      description: t("reviewAssignments"),
      icon: "📝",
      path: "/homework",
    },
  ];

  return (
    <div className={`dashboard-layout ${darkMode ? "dark-mode" : ""}`}>

      <aside
        className={`dashboard-sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <div className="sidebar-brand">
          <div className="sidebar-logo">E</div>

          <div>
            <h2>EduManage</h2>
            <span>School Management</span>
          </div>
        </div>

        <div className="sidebar-section-title">
          {t("mainMenu")}
        </div>

        <nav className="sidebar-nav">
          {visibleMenuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/dashboard"}
              className={({ isActive }) =>
                `sidebar-link ${
                  isActive ? "active" : ""
                }`
              }
              onClick={() => setSidebarOpen(false)}
            >
              <span className="sidebar-link-icon">
                {item.icon}
              </span>

              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>

            <div className="sidebar-user-info">
              <strong>{user?.name || "User"}</strong>
              <span>{user?.role || "USER"}</span>
            </div>
          </div>

          <button
            className="sidebar-logout"
            onClick={logout}
          >
            <span>↪</span>
            {t("logout")}
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <main className="dashboard-main">

        <header className="dashboard-topbar">
          <div className="topbar-left">

            <button
              className="mobile-menu-button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
            >
              ☰
            </button>

            <div>
              <h1>{t("dashboard")}</h1>
              <p>
                {t("overview")}
              </p>
            </div>

          </div>

          <div className="topbar-right">

            <select
              className="language-selector"
              value={language}
              aria-label={t("language")}
              onChange={(e) => setLanguage(e.target.value)}
            >
              {languages.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <button
              className="notification-button"
              title={t("notifications")}
              onClick={() => setNotificationOpen((prev) => !prev)}
            >
              🔔
              <span className="notification-dot" />
            </button>

            <button
              className="theme-toggle"
              title="Toggle dark mode"
              onClick={() => setDarkMode((prev) => !prev)}
            >
              {darkMode ? "☀️" : "🌙"}
            </button>

            <div className="topbar-user">
              <div className="topbar-avatar">
                {user?.name?.charAt(0)?.toUpperCase() || "U"}
              </div>

              <div className="topbar-user-info">
                <strong>{user?.name || "User"}</strong>
                <span>{user?.role || "USER"}</span>
              </div>
            </div>

          </div>
        </header>

        {notificationOpen && (
          <div className="notification-panel">
            <div className="notification-header">
              <h3>{t("notifications")}</h3>
              <span>{notifications.length}</span>
            </div>

            {notifications.map((item) => (
              <div key={item.id} className="notification-item">
                <div className="notification-badge">•</div>
                <div>
                  <strong>{item.title}</strong>
                  <p>{item.text}</p>
                  <small>{item.time}</small>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="dashboard-content-new">

          <section className="dashboard-welcome-new">

            <div>
              <span className="welcome-small">
                {user?.role || "USER"} {t("dashboard").toUpperCase()}
              </span>

              <h2>
                {t("welcomeBack")}, {user?.name || "User"} 👋
              </h2>

              <p>
                {t("welcomeSubtitle")}
              </p>
            </div>

            <div className="welcome-decoration">
              ♙
            </div>

          </section>

          {statsError && (
            <div className="dashboard-alert">
              <span>!</span>

              <div>
                <strong>{t("statisticsUnavailable")}</strong>
                <p>{statsError}</p>
              </div>

              <button onClick={loadDashboardStats}>
                Retry
              </button>
            </div>
          )}

          <section className="dashboard-section">

            <div className="section-heading">
              <div>
                <h2>{t("schoolOverview")}</h2>
                <p>
                  {t("currentStatistics")}
                </p>
              </div>

              <button
                className="refresh-button"
                onClick={loadDashboardStats}
                disabled={loadingStats}
              >
                ↻ {t("refresh")}
              </button>
            </div>

            <div className="stats-grid">

              {statCards.map((card) => (
                <div
                  className="stat-card"
                  key={card.title}
                >
                  <div
                    className={`stat-icon ${card.className}`}
                  >
                    {card.icon}
                  </div>

                  <div className="stat-details">
                    <span>{card.title}</span>

                    <strong>
                      {loadingStats ? "..." : card.value}
                    </strong>

                    <small>
                      {card.description}
                    </small>
                  </div>
                </div>
              ))}

            </div>
          </section>

          <section className="secondary-stats">

            <div className="mini-stat-card">
              <span className="mini-icon">✓</span>
              <div>
                <strong>
                  {loadingStats ? "..." : stats.attendance}
                </strong>
                <span>Attendance Records</span>
              </div>
            </div>

            <div className="mini-stat-card">
              <span className="mini-icon">▣</span>
              <div>
                <strong>
                  {loadingStats ? "..." : stats.exams}
                </strong>
                <span>Examinations</span>
              </div>
            </div>

            <div className="mini-stat-card">
              <span className="mini-icon">▥</span>
              <div>
                <strong>
                  {loadingStats ? "..." : stats.results}
                </strong>
                <span>Results</span>
              </div>
            </div>

            <div className="mini-stat-card">
              <span className="mini-icon">$</span>
              <div>
                <strong>
                  {loadingStats ? "..." : stats.fees}
                </strong>
                <span>Fee Records</span>
              </div>
            </div>

          </section>

          <section className="dashboard-section">

            <div className="section-heading">
              <div>
                <h2>Quick Actions</h2>
                <p>
                  Quickly access important school modules
                </p>
              </div>
            </div>

            <div className="quick-actions-grid">

              {quickActions
                .filter((action) =>
                  visibleMenuItems.some(
                    (item) => item.path === action.path
                  )
                )
                .map((action) => (
                  <NavLink
                    to={action.path}
                    className="quick-action-card"
                    key={action.title}
                  >
                    <div className="quick-action-icon">
                      {action.icon}
                    </div>

                    <div>
                      <h3>{action.title}</h3>
                      <p>{action.description}</p>
                    </div>

                    <span className="quick-arrow">
                      →
                    </span>
                  </NavLink>
                ))}

            </div>
          </section>

          <section className="account-section">

            <div className="section-heading">
              <div>
                <h2>Account Information</h2>
                <p>
                  Your current account details
                </p>
              </div>
            </div>

            <div className="account-grid">

              <div className="account-item">
                <span>Name</span>
                <strong>
                  {user?.name || "Not available"}
                </strong>
              </div>

              <div className="account-item">
                <span>Email</span>
                <strong>
                  {user?.email || "Not available"}
                </strong>
              </div>

              <div className="account-item">
                <span>Role</span>
                <strong className="role-badge">
                  {user?.role || "USER"}
                </strong>
              </div>

              <div className="account-item">
                <span>Phone</span>
                <strong>
                  {user?.phone || "Not provided"}
                </strong>
              </div>

            </div>
          </section>

        </div>
      </main>
    </div>
  );
}

export default Dashboard;