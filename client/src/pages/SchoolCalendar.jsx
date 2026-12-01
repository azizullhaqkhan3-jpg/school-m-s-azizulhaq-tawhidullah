import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function SchoolCalendar() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [events, setEvents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    eventDate: "",
    eventType: "EVENT",
    classId: "",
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
  ];

  const visibleMenuItems = menuItems.filter((item) => item.roles.includes(user?.role));

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [calendarRes, classesRes] = await Promise.all([
        api.get("/calendar"),
        api.get("/classes"),
      ]);

      setEvents(calendarRes.data.events || []);
      setClasses(classesRes.data.classes || []);
    } catch (err) {
      console.error("Load calendar data error:", err);
      setError(err.response?.data?.message || "Unable to load calendar data.");
    } finally {
      setLoading(false);
    }
  };

  const filteredEvents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return events;

    return events.filter((event) => {
      const title = event.title?.toLowerCase() || "";
      const description = event.description?.toLowerCase() || "";
      const className = event.class?.name?.toLowerCase() || "";
      return title.includes(query) || description.includes(query) || className.includes(query);
    });
  }, [events, search]);

  const canManageCalendar = user?.role === "ADMIN" || user?.role === "TEACHER";

  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateEvent = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError("");

      if (!form.title || !form.eventDate) {
        setError("Title and date are required.");
        return;
      }

      await api.post("/calendar", {
        title: form.title,
        description: form.description,
        eventDate: form.eventDate,
        eventType: form.eventType,
        classId: form.classId || null,
      });

      setForm({ title: "", description: "", eventDate: "", eventType: "EVENT", classId: "" });
      setShowForm(false);
      await loadData();
    } catch (err) {
      console.error("Create calendar event error:", err);
      setError(err.response?.data?.message || "Unable to create calendar event.");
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
              <h1>{t("calendar")}</h1>
              <p>Track school dates, exam days, and class activities</p>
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
              <span className="welcome-small">ACADEMIC SCHEDULE</span>
              <h2>Upcoming Events</h2>
              <p>View all academic activities, deadlines, and important school dates.</p>
            </div>
            <div className="welcome-decoration">📅</div>
          </section>

          <div className="section-heading" style={{ marginTop: "30px" }}>
            <div>
              <h2>Calendar Events</h2>
              <p>School timeline and class reminders</p>
            </div>

            {canManageCalendar && (
              <button className="primary-button" onClick={() => setShowForm((prev) => !prev)}>
                {showForm ? "Close" : "+ Add Event"}
              </button>
            )}
          </div>

          {error && <div className="error-message">{error}</div>}

          {showForm && (
            <div className="form-card" style={{ marginBottom: "20px" }}>
              <h3>Create Event</h3>
              <form onSubmit={handleCreateEvent} className="form-grid">
                <div className="form-group">
                  <label>Title</label>
                  <input name="title" value={form.title} onChange={handleInputChange} />
                </div>

                <div className="form-group">
                  <label>Date</label>
                  <input type="date" name="eventDate" value={form.eventDate} onChange={handleInputChange} />
                </div>

                <div className="form-group">
                  <label>Type</label>
                  <select name="eventType" value={form.eventType} onChange={handleInputChange}>
                    <option value="EVENT">Event</option>
                    <option value="EXAM">Exam</option>
                    <option value="HOLIDAY">Holiday</option>
                    <option value="MEETING">Meeting</option>
                  </select>
                </div>

                <div className="form-group">
                  <label>Class</label>
                  <select name="classId" value={form.classId} onChange={handleInputChange}>
                    <option value="">All Classes</option>
                    {classes.map((item) => (
                      <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group full-width">
                  <label>Description</label>
                  <textarea name="description" value={form.description} onChange={handleInputChange} rows={3} />
                </div>

                <div className="form-actions full-width">
                  <button type="button" className="secondary-button" onClick={() => setShowForm(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="primary-button" disabled={saving}>
                    {saving ? "Saving..." : "Create Event"}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="panel-toolbar" style={{ marginBottom: "18px" }}>
            <input
              type="text"
              className="search-input"
              placeholder="Search events..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="loading-state">Loading calendar...</div>
          ) : filteredEvents.length === 0 ? (
            <div className="empty-state">No calendar events available.</div>
          ) : (
            <div className="table-card">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Class</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEvents.map((event) => (
                    <tr key={event.id}>
                      <td><strong>{event.title}</strong></td>
                      <td><span className="status-badge">{event.eventType}</span></td>
                      <td>{new Date(event.eventDate).toLocaleDateString()}</td>
                      <td>{event.class?.name || "All Classes"}</td>
                      <td>{event.description || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default SchoolCalendar;
