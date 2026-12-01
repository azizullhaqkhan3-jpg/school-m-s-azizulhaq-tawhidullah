import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function Subjects() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [viewingSubject, setViewingSubject] = useState(null);

  const [form, setForm] = useState({
    name: "",
    code: "",
    classId: "",
    teacherId: "",
  });

  const menuItems = [
    {
      path: "/dashboard",
      icon: "▦",
      label: t("dashboard"),
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      path: "/students",
      icon: "🎓",
      label: t("students"),
      roles: ["ADMIN", "TEACHER"],
    },
    {
      path: "/teachers",
      icon: "👨‍🏫",
      label: t("teachers"),
      roles: ["ADMIN"],
    },
    {
      path: "/classes",
      icon: "🏫",
      label: t("classes"),
      roles: ["ADMIN", "TEACHER"],
    },
    {
      path: "/subjects",
      icon: "📚",
      label: t("subjects"),
      roles: ["ADMIN", "TEACHER"],
    },
    {
      path: "/attendance",
      icon: "📝",
      label: t("attendance"),
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      path: "/exams",
      icon: "📋",
      label: t("examinations"),
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      path: "/results",
      icon: "📊",
      label: t("results"),
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      path: "/fees",
      icon: "💰",
      label: t("fees"),
      roles: ["ADMIN", "STUDENT"],
    },
    {
      path: "/reports",
      icon: "📈",
      label: t("reports"),
      roles: ["ADMIN", "TEACHER"],
    },
  ];

  const visibleMenuItems = menuItems.filter((item) =>
    item.roles.includes(user?.role)
  );

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const [subjectsResponse, teachersResponse, classesResponse] =
        await Promise.all([
          api.get("/subjects"),
          api.get("/teachers"),
          api.get("/classes"),
        ]);

      setSubjects(subjectsResponse.data.subjects || []);
      setTeachers(teachersResponse.data.teachers || []);
      setClasses(
        classesResponse.data.classes ||
          classesResponse.data.schoolClasses ||
          []
      );
    } catch (err) {
      console.error("Subjects loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load subjects."
      );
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
      name: "",
      code: "",
      classId: "",
      teacherId: "",
    });

    setEditingSubject(null);
  };

  const openCreateForm = () => {
    resetForm();
    setError("");
    setShowForm(true);
  };

  const openEditForm = (subject) => {
    setEditingSubject(subject);

    setForm({
      name: subject.name || "",
      code: subject.code || "",
      classId: subject.classId || "",
      teacherId: subject.teacherId || "",
    });

    setError("");
    setShowForm(true);
  };

  const openView = async (subject) => {
    try {
      setError("");

      const response = await api.get(`/subjects/${subject.id}`);

      setViewingSubject(response.data.subject || subject);
    } catch (err) {
      console.error("Load subject error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load subject details."
      );
    }
  };

  const closeView = () => {
    setViewingSubject(null);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        classId: Number(form.classId),
        teacherId: form.teacherId
          ? Number(form.teacherId)
          : null,
      };

      if (!payload.name || !payload.code || !payload.classId) {
        setError(
          "Subject name, code and class are required."
        );
        setSaving(false);
        return;
      }

      if (editingSubject) {
        await api.put(
          `/subjects/${editingSubject.id}`,
          payload
        );
      } else {
        await api.post("/subjects", payload);
      }

      await loadData();

      setShowForm(false);
      resetForm();
    } catch (err) {
      console.error("Save subject error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save subject."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (subject) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${subject.name}"?`
    );

    if (!confirmed) return;

    try {
      setError("");

      await api.delete(`/subjects/${subject.id}`);

      await loadData();
    } catch (err) {
      console.error("Delete subject error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to delete subject."
      );
    }
  };

  const filteredSubjects = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return subjects;
    }

    return subjects.filter((subject) => {
      const name =
        subject.name?.toLowerCase() || "";

      const code =
        subject.code?.toLowerCase() || "";

      const className =
        subject.class?.name?.toLowerCase() || "";

      const teacherName =
        subject.teacher?.user?.name?.toLowerCase() || "";

      return (
        name.includes(query) ||
        code.includes(query) ||
        className.includes(query) ||
        teacherName.includes(query)
      );
    });
  }, [subjects, search]);

  return (
    <div className="dashboard-layout">
      {/* SIDEBAR */}

      <aside className={`dashboard-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="sidebar-logo">🎓</div>

          <div>
            <h2>EduManage</h2>
            <span>School Management</span>
          </div>
        </div>

        <div className="sidebar-section-title">
          MAIN MENU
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
              {user?.name
                ?.charAt(0)
                ?.toUpperCase() || "U"}
            </div>

            <div className="sidebar-user-info">
              <strong>
                {user?.name || "User"}
              </strong>

              <span>
                {user?.role || "USER"}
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

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      {/* MAIN */}

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <button className="mobile-menu-button" type="button" onClick={() => setSidebarOpen((previous) => !previous)}>
              ☰
            </button>
            <h1>Subjects</h1>

            <p>
              Manage school subjects and assignments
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
                  ?.toUpperCase() || "U"}
              </div>

              <div className="topbar-user-info">
                <strong>
                  {user?.name || "User"}
                </strong>

                <span>
                  {user?.role || "USER"}
                </span>
              </div>
            </div>
          </div>
        </header>

        <div className="dashboard-content-new">
          {/* PAGE HEADER */}

          <div className="page-heading">
            <div>
              <span className="hero-label">
                SUBJECT MANAGEMENT
              </span>

              <h2>{t("subjects")}</h2>

              <p>
                Create, edit, search and manage
                school subjects.
              </p>
            </div>

            {(user?.role === "ADMIN" ||
              user?.role === "TEACHER") && (
              <button
                className="primary-button"
                onClick={openCreateForm}
              >
                + Add Subject
              </button>
            )}
          </div>

          {/* ERROR */}

          {error && (
            <div className="page-error">
              <span>⚠️</span>
              {error}
            </div>
          )}

          {/* PANEL */}

          <section className="students-panel">
            <div className="students-toolbar">
              <div>
                <h3>
                  All Subjects

                  <span className="count-badge">
                    {subjects.length}
                  </span>
                </h3>

                <p>
                  Available subjects in the school
                </p>
              </div>

              <div className="student-search">
                🔎

                <input
                  type="text"
                  placeholder="Search subjects..."
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />
              </div>
            </div>

            {loading ? (
              <div className="table-loading">
                <div className="loader"></div>

                <p>
                  Loading subjects...
                </p>
              </div>
            ) : filteredSubjects.length === 0 ? (
              <div className="empty-state">
                <div>📚</div>

                <h3>
                  No subjects found
                </h3>

                <p>
                  {search
                    ? "Try another search."
                    : "Start by adding your first subject."}
                </p>

                {!search &&
                  (user?.role === "ADMIN" ||
                    user?.role === "TEACHER") && (
                    <button
                      className="primary-button"
                      onClick={openCreateForm}
                    >
                      + Add Subject
                    </button>
                  )}
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="students-table">
                  <thead>
                    <tr>
                      <th>Subject</th>
                      <th>Code</th>
                      <th>Class</th>
                      <th>Teacher</th>
                      <th>Created</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredSubjects.map(
                      (subject) => (
                        <tr key={subject.id}>
                          <td>
                            <div className="student-name-cell">
                              <div className="student-avatar">
                                📚
                              </div>

                              <div>
                                <strong>
                                  {subject.name}
                                </strong>

                                <small>
                                  Subject ID:{" "}
                                  {subject.id}
                                </small>
                              </div>
                            </div>
                          </td>

                          <td>
                            <span className="roll-badge">
                              {subject.code}
                            </span>
                          </td>

                          <td>
                            {subject.class?.name ||
                              "—"}
                          </td>

                          <td>
                            {subject.teacher?.user
                              ?.name ||
                              "Not assigned"}
                          </td>

                          <td>
                            {subject.createdAt
                              ? new Date(
                                  subject.createdAt
                                ).toLocaleDateString()
                              : "—"}
                          </td>

                          <td>
                            <div className="table-actions">
                              <button
                                className="view-button"
                                onClick={() => openView(subject)}
                              >
                                View
                              </button>

                              {(user?.role ===
                                "ADMIN" ||
                                user?.role ===
                                  "TEACHER") && (
                                <button
                                  className="edit-button"
                                  onClick={() =>
                                    openEditForm(
                                      subject
                                    )
                                  }
                                >
                                  Edit
                                </button>
                              )}

                              {user?.role ===
                                "ADMIN" && (
                                <button
                                  className="delete-button"
                                  onClick={() =>
                                    handleDelete(
                                      subject
                                    )
                                  }
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* MODAL */}

      {showForm && (
        <div
          className="modal-backdrop"
          onMouseDown={() => {
            if (!saving) {
              setShowForm(false);
              resetForm();
            }
          }}
        >
          <div
            className="student-modal"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >
            <div className="modal-header">
              <div>
                <h2>
                  {editingSubject
                    ? "Edit Subject"
                    : "Add New Subject"}
                </h2>

                <p>
                  Enter the subject information below.
                </p>
              </div>

              <button
                className="modal-close"
                type="button"
                disabled={saving}
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
              >
                ×
              </button>
            </div>

            <form
              className="student-form"
              onSubmit={handleSubmit}
            >
              <div className="form-section">
                <h3>
                  Subject Information
                </h3>

                <div className="form-grid">
                  <div className="input-group">
                    <label>
                      Subject Name *
                    </label>

                    <input
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      placeholder="e.g. Mathematics"
                      required
                    />
                  </div>

                  <div className="input-group">
                    <label>
                      Subject Code *
                    </label>

                    <input
                      name="code"
                      value={form.code}
                      onChange={handleChange}
                      placeholder="e.g. MATH101"
                      required
                    />
                  </div>

                  <div className="input-group">
                    <label>
                      Class *
                    </label>

                    <select
                      name="classId"
                      value={form.classId}
                      onChange={handleChange}
                      required
                    >
                      <option value="">
                        Select class
                      </option>

                      {classes.map((schoolClass) => (
                        <option
                          key={schoolClass.id}
                          value={schoolClass.id}
                        >
                          {schoolClass.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="input-group">
                    <label>
                      Teacher
                    </label>

                    <select
                      name="teacherId"
                      value={form.teacherId}
                      onChange={handleChange}
                    >
                      <option value="">
                        No teacher assigned
                      </option>

                      {teachers.map((teacher) => (
                        <option
                          key={teacher.id}
                          value={teacher.id}
                        >
                          {teacher.user?.name ||
                            "Unknown Teacher"}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  disabled={saving}
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingSubject
                    ? "Update Subject"
                    : "Create Subject"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingSubject && (
        <div
          className="modal-backdrop"
          onMouseDown={closeView}
        >
          <div
            className="student-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="hero-label">SUBJECT DETAILS</span>
                <h2>{viewingSubject.name}</h2>
                <p>Subject information and result summary.</p>
              </div>

              <button
                className="modal-close"
                type="button"
                onClick={closeView}
              >
                ×
              </button>
            </div>

            <div className="student-details-grid">
              <div><strong>Subject ID</strong><span>{viewingSubject.id}</span></div>
              <div><strong>Code</strong><span>{viewingSubject.code}</span></div>
              <div><strong>Class</strong><span>{viewingSubject.class?.name || "Not assigned"}</span></div>
              <div><strong>Teacher</strong><span>{viewingSubject.teacher?.user?.name || "Not assigned"}</span></div>
              <div><strong>Teacher Email</strong><span>{viewingSubject.teacher?.user?.email || "Not provided"}</span></div>
              <div><strong>Results</strong><span>{viewingSubject.results?.length || 0}</span></div>
              <div className="detail-full-width"><strong>Students with Results</strong><span>{viewingSubject.results?.length ? viewingSubject.results.map((result) => result.student?.user?.name || "Unknown student").join(", ") : "No results recorded"}</span></div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={closeView}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Subjects;