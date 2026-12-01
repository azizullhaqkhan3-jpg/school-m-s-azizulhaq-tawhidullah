import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function Classes() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [viewingClass, setViewingClass] = useState(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
  });

  // =====================================================
  // LOAD CLASSES
  // =====================================================

  const loadClasses = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/classes");

      setClasses(response.data.classes || []);
    } catch (err) {
      console.error("LOAD CLASSES ERROR:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load classes."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadClasses();
    });
  }, []);

  // =====================================================
  // RESET FORM
  // =====================================================

  const resetForm = () => {
    setForm({
      name: "",
      description: "",
    });

    setEditingClass(null);
  };

  // =====================================================
  // CREATE FORM
  // =====================================================

  const openCreateForm = () => {
    resetForm();
    setError("");
    setShowForm(true);
  };

  // =====================================================
  // EDIT FORM
  // =====================================================

  const openEditForm = (schoolClass) => {
    setEditingClass(schoolClass);

    setForm({
      name: schoolClass.name || "",
      description: schoolClass.description || "",
    });

    setError("");
    setShowForm(true);
  };

  const openView = async (schoolClass) => {
    try {
      setError("");

      const response = await api.get(`/classes/${schoolClass.id}`);

      setViewingClass(response.data.class || schoolClass);
    } catch (err) {
      console.error("LOAD CLASS ERROR:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load class details."
      );
    }
  };

  const closeView = () => {
    setViewingClass(null);
  };

  // =====================================================
  // HANDLE CHANGE
  // =====================================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // =====================================================
  // SUBMIT
  // =====================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const name = form.name.trim();

      if (!name) {
        setError("Class name is required.");
        setSaving(false);
        return;
      }

      const payload = {
        name,
        description:
          form.description.trim() || null,
      };

      if (editingClass) {
        await api.put(
          `/classes/${editingClass.id}`,
          payload
        );
      } else {
        await api.post("/classes", payload);
      }

      await loadClasses();

      setShowForm(false);
      resetForm();
    } catch (err) {
      console.error("SAVE CLASS ERROR:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save class."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // DELETE
  // =====================================================

  const handleDelete = async (schoolClass) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${schoolClass.name}"?`
    );

    if (!confirmed) {
      return;
    }

    try {
      setError("");

      await api.delete(
        `/classes/${schoolClass.id}`
      );

      await loadClasses();
    } catch (err) {
      console.error("DELETE CLASS ERROR:", err);

      setError(
        err.response?.data?.message ||
          "Unable to delete class."
      );
    }
  };

  // =====================================================
  // SEARCH
  // =====================================================

  const filteredClasses = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return classes;
    }

    return classes.filter((schoolClass) => {
      const name =
        schoolClass.name?.toLowerCase() || "";

      const description =
        schoolClass.description?.toLowerCase() ||
        "";

      return (
        name.includes(query) ||
        description.includes(query)
      );
    });
  }, [classes, search]);

  // =====================================================
  // HELPERS
  // =====================================================

  const getStudentCount = (schoolClass) => {
    if (Array.isArray(schoolClass.students)) {
      return schoolClass.students.length;
    }

    if (
      typeof schoolClass._count?.students ===
      "number"
    ) {
      return schoolClass._count.students;
    }

    return 0;
  };

  const getSectionCount = (schoolClass) => {
    if (Array.isArray(schoolClass.sections)) {
      return schoolClass.sections.length;
    }

    if (
      typeof schoolClass._count?.sections ===
      "number"
    ) {
      return schoolClass._count.sections;
    }

    return 0;
  };

  const getSubjectCount = (schoolClass) => {
    if (Array.isArray(schoolClass.subjects)) {
      return schoolClass.subjects.length;
    }

    if (
      typeof schoolClass._count?.subjects ===
      "number"
    ) {
      return schoolClass._count.subjects;
    }

    return 0;
  };

  // =====================================================
  // MENU
  // =====================================================

  const menuItems = [
    {
      path: "/dashboard",
      icon: "⌂",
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
      icon: "📋",
      label: t("attendance"),
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      path: "/exams",
      icon: "📝",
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

  const visibleMenuItems = menuItems.filter(
    (item) => item.roles.includes(user?.role)
  );

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="dashboard-layout">
      {/* =================================================
          SIDEBAR
      ================================================= */}

      <aside className={`dashboard-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="sidebar-logo">
            🏫
          </div>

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

      {/* =================================================
          MAIN
      ================================================= */}

      <main className="dashboard-main">
        {/* TOPBAR */}

        <header className="dashboard-topbar">
          <div className="topbar-left">
            <button className="mobile-menu-button" type="button" onClick={() => setSidebarOpen((previous) => !previous)}>
              ☰
            </button>
            <h1>Classes</h1>

            <p>
              Manage school classes and sections
            </p>
          </div>

          <div className="topbar-right">
            <button
              className="notification-button"
              title="Notifications"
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

        {/* CONTENT */}

        <div className="dashboard-content-new">
          {/* PAGE HEADING */}

          <div className="page-heading">
            <div>
              <span className="hero-label">
                CLASS MANAGEMENT
              </span>

              <h2>{t("classes")}</h2>

              <p>
                Create and manage your school's
                classes.
              </p>
            </div>

            {user?.role === "ADMIN" && (
              <button
                className="primary-button"
                onClick={openCreateForm}
              >
                + Add Class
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

          {/* =================================================
              CLASS PANEL
          ================================================= */}

          <section className="students-panel">
            {/* TOOLBAR */}

            <div className="students-toolbar">
              <div>
                <h3>
                  All Classes

                  <span className="count-badge">
                    {classes.length}
                  </span>
                </h3>

                <p>
                  Showing{" "}
                  {filteredClasses.length} of{" "}
                  {classes.length} classes
                </p>
              </div>

              <div className="student-search">
                🔎

                <input
                  type="text"
                  placeholder="Search classes..."
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />
              </div>
            </div>

            {/* LOADING */}

            {loading ? (
              <div className="table-loading">
                <div className="loader"></div>

                <p>
                  Loading classes...
                </p>
              </div>
            ) : filteredClasses.length ===
              0 ? (
              /* EMPTY */

              <div className="empty-state">
                <div>🏫</div>

                <h3>
                  No classes found
                </h3>

                <p>
                  {search
                    ? "Try another search."
                    : "Start by adding your first class."}
                </p>

                {!search &&
                  user?.role === "ADMIN" && (
                    <button
                      className="primary-button"
                      onClick={
                        openCreateForm
                      }
                    >
                      + Add Class
                    </button>
                  )}
              </div>
            ) : (
              /* TABLE */

              <div className="table-wrapper">
                <table className="students-table">
                  <thead>
                    <tr>
                      <th>Class</th>
                      <th>Description</th>
                      <th>Students</th>
                      <th>Sections</th>
                      <th>Subjects</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredClasses.map(
                      (schoolClass) => (
                        <tr
                          key={
                            schoolClass.id
                          }
                        >
                          {/* CLASS */}

                          <td>
                            <div className="student-name-cell">
                              <div className="student-avatar">
                                🏫
                              </div>

                              <div>
                                <strong>
                                  {
                                    schoolClass.name
                                  }
                                </strong>

                                <small>
                                  Class ID:{" "}
                                  {
                                    schoolClass.id
                                  }
                                </small>
                              </div>
                            </div>
                          </td>

                          {/* DESCRIPTION */}

                          <td>
                            <span
                              className="address-cell"
                              title={
                                schoolClass.description ||
                                ""
                              }
                            >
                              {schoolClass.description ||
                                "—"}
                            </span>
                          </td>

                          {/* STUDENTS */}

                          <td>
                            <span className="stat-pill">
                              {getStudentCount(
                                schoolClass
                              )}
                            </span>
                          </td>

                          {/* SECTIONS */}

                          <td>
                            <span className="stat-pill">
                              {getSectionCount(
                                schoolClass
                              )}
                            </span>
                          </td>

                          {/* SUBJECTS */}

                          <td>
                            <span className="stat-pill">
                              {getSubjectCount(
                                schoolClass
                              )}
                            </span>
                          </td>

                          {/* ACTIONS */}

                          <td>
                            <div className="table-actions">
                              <button
                                className="view-button"
                                onClick={() => openView(schoolClass)}
                              >
                                View
                              </button>

                              <button
                                className="edit-button"
                                onClick={() =>
                                  openEditForm(
                                    schoolClass
                                  )
                                }
                              >
                                Edit
                              </button>

                              {user?.role ===
                                "ADMIN" && (
                                <button
                                  className="delete-button"
                                  onClick={() =>
                                    handleDelete(
                                      schoolClass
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

          {/* =================================================
              SUMMARY CARDS
          ================================================= */}

          <section className="secondary-stats">
            <div className="mini-stat-card">
              <span className="mini-icon">
                🏫
              </span>

              <div>
                <strong>
                  {classes.length}
                </strong>

                <span>
                  Total Classes
                </span>
              </div>
            </div>

            <div className="mini-stat-card">
              <span className="mini-icon">
                👨‍🎓
              </span>

              <div>
                <strong>
                  {classes.reduce(
                    (total, item) =>
                      total +
                      getStudentCount(item),
                    0
                  )}
                </strong>

                <span>
                  Students
                </span>
              </div>
            </div>

            <div className="mini-stat-card">
              <span className="mini-icon">
                📂
              </span>

              <div>
                <strong>
                  {classes.reduce(
                    (total, item) =>
                      total +
                      getSectionCount(item),
                    0
                  )}
                </strong>

                <span>
                  Sections
                </span>
              </div>
            </div>

            <div className="mini-stat-card">
              <span className="mini-icon">
                📚
              </span>

              <div>
                <strong>
                  {classes.reduce(
                    (total, item) =>
                      total +
                      getSubjectCount(item),
                    0
                  )}
                </strong>

                <span>
                  Subjects
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* =====================================================
          ADD / EDIT MODAL
      ===================================================== */}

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
            {/* HEADER */}

            <div className="modal-header">
              <div>
                <span className="hero-label">
                  {editingClass
                    ? "UPDATE CLASS"
                    : "NEW CLASS"}
                </span>

                <h2>
                  {editingClass
                    ? "Edit Class"
                    : "Add New Class"}
                </h2>

                <p>
                  Enter the class information
                  below.
                </p>
              </div>

              <button
                type="button"
                className="modal-close"
                disabled={saving}
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
              >
                ×
              </button>
            </div>

            {/* FORM */}

            <form
              className="student-form"
              onSubmit={handleSubmit}
            >
              <div className="form-section">
                <h3>
                  Class Information
                </h3>

                <div className="form-grid">
                  <div className="input-group full-width">
                    <label>
                      Class Name *
                    </label>

                    <input
                      name="name"
                      value={form.name}
                      onChange={
                        handleChange
                      }
                      placeholder="e.g. Grade 10"
                      required
                    />
                  </div>

                  <div className="input-group full-width">
                    <label>
                      Description
                    </label>

                    <textarea
                      name="description"
                      value={
                        form.description
                      }
                      onChange={
                        handleChange
                      }
                      rows="5"
                      placeholder="Enter class description..."
                    />
                  </div>
                </div>
              </div>

              {/* ACTIONS */}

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
                    : editingClass
                    ? "Update Class"
                    : "Create Class"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingClass && (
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
                <span className="hero-label">CLASS DETAILS</span>
                <h2>{viewingClass.name}</h2>
                <p>{viewingClass.description || "No description provided."}</p>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={closeView}
              >
                ×
              </button>
            </div>

            <div className="student-details-grid">
              <div><strong>Class ID</strong><span>{viewingClass.id}</span></div>
              <div><strong>Students</strong><span>{viewingClass.students?.length || 0}</span></div>
              <div className="detail-full-width">
                <strong>Sections</strong>
                <span>
                  {viewingClass.sections?.length
                    ? viewingClass.sections
                        .map((section) => `${section.name} (ID: ${section.id})`)
                        .join(", ")
                    : "No sections added"}
                </span>
              </div>
              <div className="detail-full-width">
                <strong>Students List</strong>
                <span>
                  {viewingClass.students?.length
                    ? viewingClass.students
                        .map((student) => student.user?.name || "Unknown student")
                        .join(", ")
                    : "No students assigned"}
                </span>
              </div>
              <div className="detail-full-width">
                <strong>Subjects</strong>
                <span>
                  {viewingClass.subjects?.length
                    ? viewingClass.subjects
                        .map((subject) => subject.name)
                        .join(", ")
                    : "No subjects assigned"}
                </span>
              </div>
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

export default Classes;