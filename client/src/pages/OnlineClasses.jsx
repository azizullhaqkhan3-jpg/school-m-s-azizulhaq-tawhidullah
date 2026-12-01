import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function OnlineClasses() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();

  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [onlineClasses, setOnlineClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [viewingClass, setViewingClass] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [form, setForm] = useState({
    title: "",
    description: "",
    meetingLink: "",
    classId: "",
    teacherId: "",
    startTime: "",
    endTime: "",
    status: "SCHEDULED",
  });

  const menuItems = [
    { path: "/dashboard", icon: "⌂", label: t("dashboard"), roles: ["ADMIN", "TEACHER", "STUDENT", "PARENT"] },
    { path: "/students", icon: "♙", label: t("students"), roles: ["ADMIN", "TEACHER"] },
    { path: "/teachers", icon: "♟", label: "Teachers", roles: ["ADMIN"] },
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

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const onlineRes = await api.get("/online-classes");

      setOnlineClasses(onlineRes.data.onlineClasses || []);

      if (user?.role !== "ADMIN" && user?.role !== "TEACHER") {
        setClasses([]);
        setTeachers([]);
        return;
      }

      const [classesRes, teachersRes] = await Promise.all([
        api.get("/classes"),
        api.get("/teachers"),
      ]);

      setClasses(classesRes.data.classes || []);
      setTeachers(teachersRes.data.teachers || []);
    } catch (err) {
      console.error("Load online class data error:", err);
      setError(err.response?.data?.message || "Unable to load online classes.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadData();
    });
  }, []);

  const resetForm = () => {
    setForm({
      title: "",
      description: "",
      meetingLink: "",
      classId: "",
      teacherId: "",
      startTime: "",
      endTime: "",
      status: "SCHEDULED",
    });
    setEditingClass(null);
  };

  const openCreateForm = () => {
    resetForm();
    setError("");
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setEditingClass(item);
    setForm({
      title: item.title || "",
      description: item.description || "",
      meetingLink: item.meetingLink || "",
      classId: item.classId || "",
      teacherId: item.teacherId || "",
      startTime: item.startTime ? new Date(item.startTime).toISOString().slice(0, 16) : "",
      endTime: item.endTime ? new Date(item.endTime).toISOString().slice(0, 16) : "",
      status: item.status || "SCHEDULED",
    });
    setError("");
    setShowForm(true);
  };

  const openViewModal = (item) => {
    setViewingClass(item);
  };

  const closeViewModal = () => {
    setViewingClass(null);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        meetingLink: form.meetingLink.trim(),
        classId: form.classId ? Number(form.classId) : null,
        teacherId: form.teacherId ? Number(form.teacherId) : null,
        startTime: form.startTime,
        endTime: form.endTime,
        status: form.status,
      };

      if (!payload.title || !payload.startTime || !payload.endTime) {
        setError("Title, start time, and end time are required.");
        setSaving(false);
        return;
      }

      if (editingClass) {
        await api.put(`/online-classes/${editingClass.id}`, payload);
      } else {
        await api.post("/online-classes", payload);
      }

      await loadData();
      setShowForm(false);
      resetForm();
    } catch (err) {
      console.error("Save online class error:", err);
      setError(err.response?.data?.message || "Unable to save online class.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const confirmed = window.confirm(`Are you sure you want to delete "${item.title}"?`);
    if (!confirmed) return;

    try {
      setError("");
      await api.delete(`/online-classes/${item.id}`);
      await loadData();
    } catch (err) {
      console.error("Delete online class error:", err);
      setError(err.response?.data?.message || "Unable to delete online class.");
    }
  };

  const filteredClasses = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return onlineClasses;

    return onlineClasses.filter((item) => {
      const title = item.title?.toLowerCase() || "";
      const description = item.description?.toLowerCase() || "";
      const className = item.class?.name?.toLowerCase() || "";
      const teacherName = item.teacher?.user?.name?.toLowerCase() || "";

      return title.includes(query) || description.includes(query) || className.includes(query) || teacherName.includes(query);
    });
  }, [onlineClasses, search]);

  const canManageOnlineClasses = user?.role === "ADMIN" || user?.role === "TEACHER";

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
              <h1>Online Classes</h1>
              <p>Virtual classroom schedule and links</p>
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
              <span className="welcome-small">VIRTUAL LEARNING</span>
              <h2>{t("onlineClass")}</h2>
              <p>Schedule and access live class sessions with students and teachers.</p>
            </div>
            <div className="welcome-decoration">📹</div>
          </section>

          <div className="section-heading" style={{ marginTop: "30px" }}>
            <div>
              <h2>Class Schedule</h2>
              <p>Track upcoming online sessions</p>
            </div>

            {canManageOnlineClasses && (
              <button className="primary-button" onClick={openCreateForm}>
                + Add Online Class
              </button>
            )}
          </div>

          {error && <div className="error-message">{error}</div>}

          <div className="panel-toolbar" style={{ marginBottom: "18px" }}>
            <input
              type="text"
              className="search-input"
              placeholder="Search online classes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {showForm && (
            <div className="form-card" style={{ marginBottom: "22px" }}>
              <h3>{editingClass ? "Edit Online Class" : "Create Online Class"}</h3>
              <form onSubmit={handleSubmit} className="form-grid">
                <div className="form-group">
                  <label>Title</label>
                  <input name="title" value={form.title} onChange={handleChange} placeholder="Math Class Live" />
                </div>

                <div className="form-group">
                  <label>Status</label>
                  <select name="status" value={form.status} onChange={handleChange}>
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="LIVE">Live</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>

                <div className="form-group full-width">
                  <label>Description</label>
                  <textarea name="description" value={form.description} onChange={handleChange} rows={3} placeholder="Class description" />
                </div>

                <div className="form-group">
                  <label>Class</label>
                  <select name="classId" value={form.classId} onChange={handleChange}>
                    <option value="">Select class</option>
                    {classes.map((item) => (
                      <option key={item.id} value={item.id}>{item.name}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Teacher</label>
                  <select name="teacherId" value={form.teacherId} onChange={handleChange}>
                    <option value="">Select teacher</option>
                    {teachers.map((item) => (
                      <option key={item.id} value={item.id}>{item.user?.name || "Teacher"}</option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Start time</label>
                  <input type="datetime-local" name="startTime" value={form.startTime} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label>End time</label>
                  <input type="datetime-local" name="endTime" value={form.endTime} onChange={handleChange} />
                </div>

                <div className="form-group full-width">
                  <label>Meeting link</label>
                  <input name="meetingLink" value={form.meetingLink} onChange={handleChange} placeholder="https://meet.google.com/..." />
                </div>

                <div className="form-actions full-width">
                  <button type="button" className="secondary-button" onClick={() => { setShowForm(false); resetForm(); }}>
                    Cancel
                  </button>
                  <button type="submit" className="primary-button" disabled={saving}>
                    {saving ? "Saving..." : editingClass ? "Update Class" : "Create Class"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {loading ? (
            <div className="loading-state">Loading online classes...</div>
          ) : filteredClasses.length === 0 ? (
            <div className="empty-state">No online classes found.</div>
          ) : (
            <div className="table-card">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Class</th>
                    <th>Teacher</th>
                    <th>Schedule</th>
                    <th>Status</th>
                    <th>Meeting</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredClasses.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.title}</strong>
                        <div className="table-subtext">{item.description || "No description"}</div>
                      </td>
                      <td>{item.class?.name || "—"}</td>
                      <td>{item.teacher?.user?.name || "—"}</td>
                      <td>
                        <div>{new Date(item.startTime).toLocaleString()}</div>
                        <small>to {new Date(item.endTime).toLocaleString()}</small>
                      </td>
                      <td>
                        <span className={`badge badge-${String(item.status || "SCHEDULED").toLowerCase()}`}>
                          {item.status || "SCHEDULED"}
                        </span>
                      </td>
                      <td>
                        {item.meetingLink ? (
                          <a href={item.meetingLink} target="_blank" rel="noreferrer" className="link-button">
                            Join
                          </a>
                        ) : "—"}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button className="table-action view" type="button" onClick={() => openViewModal(item)}>
                            View
                          </button>
                          {canManageOnlineClasses && (
                            <>
                            <button className="table-action edit" onClick={() => openEditForm(item)}>
                              Edit
                            </button>
                            <button className="table-action delete" onClick={() => handleDelete(item)}>
                              Delete
                            </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {viewingClass && (
        <div className="modal-backdrop" onMouseDown={closeViewModal}>
          <div className="student-modal" onMouseDown={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="modal-label">ONLINE CLASS DETAILS</span>
                <h2>{viewingClass.title}</h2>
                <p>Virtual classroom schedule and session information.</p>
              </div>
              <button className="modal-close" type="button" onClick={closeViewModal}>
                ×
              </button>
            </div>

            <div className="student-details-grid">
              <div>
                <strong>Class</strong>
                <span>{viewingClass.class?.name || "—"}</span>
              </div>
              <div>
                <strong>Teacher</strong>
                <span>{viewingClass.teacher?.user?.name || "—"}</span>
              </div>
              <div>
                <strong>Start Time</strong>
                <span>{new Date(viewingClass.startTime).toLocaleString()}</span>
              </div>
              <div>
                <strong>End Time</strong>
                <span>{new Date(viewingClass.endTime).toLocaleString()}</span>
              </div>
              <div>
                <strong>Status</strong>
                <span>{viewingClass.status || "SCHEDULED"}</span>
              </div>
              <div>
                <strong>Meeting</strong>
                <span>
                  {viewingClass.meetingLink ? (
                    <a href={viewingClass.meetingLink} target="_blank" rel="noreferrer">
                      Open meeting link
                    </a>
                  ) : "No meeting link"}
                </span>
              </div>
              <div className="detail-full-width">
                <strong>Description</strong>
                <span>{viewingClass.description || "No description"}</span>
              </div>
            </div>

            <div className="modal-actions">
              <button type="button" className="secondary-button" onClick={closeViewModal}>
                Close
              </button>
              {viewingClass.meetingLink && (
                <a href={viewingClass.meetingLink} target="_blank" rel="noreferrer" className="primary-button">
                  Join Class
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default OnlineClasses;
