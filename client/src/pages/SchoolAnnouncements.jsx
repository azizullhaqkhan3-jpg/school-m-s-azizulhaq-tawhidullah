import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function SchoolAnnouncements() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: "",
    message: "",
    audience: "ALL",
  });

  const menuItems = [
    { path: "/dashboard", icon: "⌂", label: "Dashboard", roles: ["ADMIN", "TEACHER", "STUDENT", "PARENT"] },
    { path: "/students", icon: "♙", label: "Students", roles: ["ADMIN", "TEACHER"] },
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
  ];

  const visibleMenuItems = menuItems.filter((item) => item.roles.includes(user?.role));

  useEffect(() => {
    loadAnnouncements();
  }, []);

  const loadAnnouncements = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/announcements");
      setAnnouncements(response.data.announcements || []);
    } catch (err) {
      console.error("Load announcements error:", err);
      setError(err.response?.data?.message || "Unable to load announcements.");
    } finally {
      setLoading(false);
    }
  };

  const filteredAnnouncements = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return announcements;

    return announcements.filter((item) => {
      const title = item.title?.toLowerCase() || "";
      const message = item.message?.toLowerCase() || "";
      return title.includes(query) || message.includes(query);
    });
  }, [announcements, search]);

  const canManageAnnouncements = user?.role === "ADMIN" || user?.role === "TEACHER";

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateAnnouncement = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      if (!form.title || !form.message) {
        setError("Title and message are required.");
        return;
      }

      await api.post("/announcements", {
        title: form.title,
        message: form.message,
        audience: form.audience,
      });

      setForm({ title: "", message: "", audience: "ALL" });
      setShowForm(false);
      await loadAnnouncements();
    } catch (err) {
      console.error("Create announcement error:", err);
      setError(err.response?.data?.message || "Unable to create announcement.");
    } finally {
      setSaving(false);
    }
  };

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
              <h1>{t("announcements")}</h1>
              <p>Broadcast updates and notices to students, parents, and staff</p>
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
              <span className="welcome-small">NEWSBOARD</span>
              <h2>Latest School Updates</h2>
              <p>Inform the school community with official messages and announcements.</p>
            </div>
            <div className="welcome-decoration">📢</div>
          </section>

          <div className="section-heading" style={{ marginTop: "30px" }}>
            <div>
              <h2>Announcements</h2>
              <p>All recent notices and public messages</p>
            </div>

            {canManageAnnouncements && (
              <button className="primary-button" onClick={() => setShowForm((prev) => !prev)}>
                {showForm ? "Close" : "+ Add Notice"}
              </button>
            )}
          </div>

          {error && <div className="error-message">{error}</div>}

          {showForm && (
            <div className="form-card" style={{ marginBottom: "20px" }}>
              <h3>Create Announcement</h3>
              <form onSubmit={handleCreateAnnouncement} className="form-grid">
                <div className="form-group">
                  <label>Title</label>
                  <input name="title" value={form.title} onChange={handleInputChange} />
                </div>

                <div className="form-group">
                  <label>Audience</label>
                  <select name="audience" value={form.audience} onChange={handleInputChange}>
                    <option value="ALL">All</option>
                    <option value="TEACHER">Teacher</option>
                    <option value="STUDENT">Student</option>
                    <option value="PARENT">Parent</option>
                  </select>
                </div>

                <div className="form-group full-width">
                  <label>Message</label>
                  <textarea name="message" value={form.message} onChange={handleInputChange} rows={5} />
                </div>

                <div className="form-actions full-width">
                  <button type="button" className="secondary-button" onClick={() => setShowForm(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="primary-button" disabled={saving}>
                    {saving ? "Saving..." : "Publish Announcement"}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="panel-toolbar" style={{ marginBottom: "18px" }}>
            <input
              type="text"
              className="search-input"
              placeholder="Search announcements..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="loading-state">Loading announcements...</div>
          ) : filteredAnnouncements.length === 0 ? (
            <div className="empty-state">No announcements published yet.</div>
          ) : (
            <div className="announcement-list">
              {filteredAnnouncements.map((item) => (
                <div key={item.id} className="announcement-card">
                  <div className="announcement-header">
                    <div>
                      <span className="welcome-small">{item.audience}</span>
                      <h3>{item.title}</h3>
                    </div>
                    <span className="status-badge">{new Date(item.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p>{item.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default SchoolAnnouncements;
