import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function Teachers() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState(null);
  const [viewingTeacher, setViewingTeacher] = useState(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    qualification: "",
    experience: "",
    address: "",
  });

  // =====================================================
  // LOAD TEACHERS
  // =====================================================

  const loadTeachers = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/teachers");

      setTeachers(response.data.teachers || []);
    } catch (err) {
      console.error("LOAD TEACHERS ERROR:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load teachers."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadTeachers();
    });
  }, []);

  // =====================================================
  // FORM RESET
  // =====================================================

  const resetForm = () => {
    setForm({
      name: "",
      email: "",
      password: "",
      phone: "",
      qualification: "",
      experience: "",
      address: "",
    });

    setEditingTeacher(null);
  };

  // =====================================================
  // OPEN CREATE
  // =====================================================

  const openCreateForm = () => {
    resetForm();
    setError("");
    setShowForm(true);
  };

  // =====================================================
  // OPEN EDIT
  // =====================================================

  const openEditForm = (teacher) => {
    setEditingTeacher(teacher);

    setForm({
      name: teacher.user?.name || "",
      email: teacher.user?.email || "",
      password: "",
      phone: teacher.user?.phone || "",
      qualification: teacher.qualification || "",
      experience:
        teacher.experience !== null &&
        teacher.experience !== undefined
          ? String(teacher.experience)
          : "",
      address: teacher.address || "",
    });

    setError("");
    setShowForm(true);
  };

  const openView = async (teacher) => {
    try {
      setError("");

      const response = await api.get(`/teachers/${teacher.id}`);

      setViewingTeacher(response.data.teacher || teacher);
    } catch (err) {
      console.error("LOAD TEACHER ERROR:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load teacher details."
      );
    }
  };

  const closeView = () => {
    setViewingTeacher(null);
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

      if (!form.name.trim()) {
        setError("Teacher name is required.");
        setSaving(false);
        return;
      }

      if (!form.email.trim()) {
        setError("Email is required.");
        setSaving(false);
        return;
      }

      if (!editingTeacher && !form.password) {
        setError(
          "Password is required for a new teacher."
        );
        setSaving(false);
        return;
      }

      if (
        form.password &&
        form.password.length < 6
      ) {
        setError(
          "Password must be at least 6 characters."
        );
        setSaving(false);
        return;
      }

      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || null,
        qualification:
          form.qualification.trim() || null,
        experience:
          form.experience !== ""
            ? Number(form.experience)
            : null,
        address: form.address.trim() || null,
      };

      if (form.password) {
        payload.password = form.password;
      }

      if (editingTeacher) {
        await api.put(
          `/teachers/${editingTeacher.id}`,
          payload
        );
      } else {
        await api.post("/teachers", {
          ...payload,
          password: form.password,
        });
      }

      await loadTeachers();

      setShowForm(false);
      resetForm();
    } catch (err) {
      console.error("SAVE TEACHER ERROR:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save teacher."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // DELETE
  // =====================================================

  const handleDelete = async (teacher) => {
    const teacherName =
      teacher.user?.name || "this teacher";

    const confirmed = window.confirm(
      `Are you sure you want to delete ${teacherName}?`
    );

    if (!confirmed) return;

    try {
      setError("");

      await api.delete(
        `/teachers/${teacher.id}`
      );

      await loadTeachers();
    } catch (err) {
      console.error("DELETE TEACHER ERROR:", err);

      setError(
        err.response?.data?.message ||
          "Unable to delete teacher."
      );
    }
  };

  // =====================================================
  // SEARCH
  // =====================================================

  const filteredTeachers = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return teachers;
    }

    return teachers.filter((teacher) => {
      const name =
        teacher.user?.name?.toLowerCase() || "";

      const email =
        teacher.user?.email?.toLowerCase() || "";

      const phone =
        teacher.user?.phone?.toLowerCase() || "";

      const qualification =
        teacher.qualification?.toLowerCase() || "";

      const address =
        teacher.address?.toLowerCase() || "";

      return (
        name.includes(query) ||
        email.includes(query) ||
        phone.includes(query) ||
        qualification.includes(query) ||
        address.includes(query)
      );
    });
  }, [teachers, search]);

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
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <button className="mobile-menu-button" type="button" onClick={() => setSidebarOpen((previous) => !previous)}>
              ☰
            </button>
            <h1>Teachers</h1>

            <p>
              Manage your school's teaching staff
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

        {/* =================================================
            CONTENT
        ================================================= */}

        <div className="dashboard-content-new">
          <div className="page-heading">
            <div>
              <span className="hero-label">
                TEACHER MANAGEMENT
              </span>

              <h2>{t("teachers")}</h2>

              <p>
                Add, edit, search and manage
                teachers.
              </p>
            </div>

            {user?.role === "ADMIN" && (
              <button
                className="primary-button"
                onClick={openCreateForm}
              >
                + Add Teacher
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
              PANEL
          ================================================= */}

          <section className="students-panel">
            <div className="students-toolbar">
              <div>
                <h3>
                  All Teachers

                  <span className="count-badge">
                    {teachers.length}
                  </span>
                </h3>

                <p>
                  Showing{" "}
                  {filteredTeachers.length} of{" "}
                  {teachers.length} teachers
                </p>
              </div>

              <div className="student-search">
                🔎

                <input
                  type="text"
                  placeholder="Search teachers..."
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
                  Loading teachers...
                </p>
              </div>
            ) : filteredTeachers.length ===
              0 ? (
              /* EMPTY */

              <div className="empty-state">
                <div>👨‍🏫</div>

                <h3>
                  No teachers found
                </h3>

                <p>
                  {search
                    ? "Try another search."
                    : "Start by adding your first teacher."}
                </p>

                {!search &&
                  user?.role === "ADMIN" && (
                    <button
                      className="primary-button"
                      onClick={
                        openCreateForm
                      }
                    >
                      + Add Teacher
                    </button>
                  )}
              </div>
            ) : (
              /* TABLE */

              <div className="table-wrapper">
                <table className="students-table">
                  <thead>
                    <tr>
                      <th>Teacher</th>
                      <th>Phone</th>
                      <th>Qualification</th>
                      <th>Experience</th>
                      <th>Address</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredTeachers.map(
                      (teacher) => (
                        <tr key={teacher.id}>
                          {/* TEACHER */}

                          <td>
                            <div className="student-name-cell">
                              <div className="student-avatar">
                                {teacher.user?.name
                                  ?.charAt(0)
                                  ?.toUpperCase() ||
                                  "T"}
                              </div>

                              <div>
                                <strong>
                                  {teacher.user
                                    ?.name ||
                                    "Unknown"}
                                </strong>

                                <small>
                                  {teacher.user
                                    ?.email ||
                                    "No email"}
                                </small>
                              </div>
                            </div>
                          </td>

                          {/* PHONE */}

                          <td>
                            {teacher.user?.phone ||
                              "—"}
                          </td>

                          {/* QUALIFICATION */}

                          <td>
                            {teacher.qualification ||
                              "—"}
                          </td>

                          {/* EXPERIENCE */}

                          <td>
                            {teacher.experience !==
                              null &&
                            teacher.experience !==
                              undefined
                              ? `${teacher.experience} ${
                                  teacher.experience ===
                                  1
                                    ? "year"
                                    : "years"
                                }`
                              : "—"}
                          </td>

                          {/* ADDRESS */}

                          <td>
                            <span
                              className="address-cell"
                              title={
                                teacher.address ||
                                ""
                              }
                            >
                              {teacher.address ||
                                "—"}
                            </span>
                          </td>

                          {/* ACTIONS */}

                          <td>
                            <div className="table-actions">
                              <button
                                className="view-button"
                                onClick={() => openView(teacher)}
                              >
                                View
                              </button>

                              <button
                                className="edit-button"
                                onClick={() =>
                                  openEditForm(
                                    teacher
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
                                      teacher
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

      {/* =================================================
          MODAL
      ================================================= */}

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
                  {editingTeacher
                    ? "UPDATE TEACHER"
                    : "NEW TEACHER"}
                </span>

                <h2>
                  {editingTeacher
                    ? "Edit Teacher"
                    : "Add New Teacher"}
                </h2>

                <p>
                  Enter the teacher's
                  information below.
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

            {/* FORM */}

            <form
              className="student-form"
              onSubmit={handleSubmit}
            >
              {/* PERSONAL */}

              <div className="form-section">
                <h3>
                  Personal Information
                </h3>

                <div className="form-grid">
                  <div className="input-group">
                    <label>
                      Full Name *
                    </label>

                    <input
                      name="name"
                      value={form.name}
                      onChange={
                        handleChange
                      }
                      placeholder="Teacher full name"
                      required
                    />
                  </div>

                  <div className="input-group">
                    <label>
                      Email Address *
                    </label>

                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={
                        handleChange
                      }
                      placeholder="teacher@example.com"
                      required
                    />
                  </div>

                  <div className="input-group">
                    <label>
                      Phone
                    </label>

                    <input
                      name="phone"
                      value={form.phone}
                      onChange={
                        handleChange
                      }
                      placeholder="+93..."
                    />
                  </div>

                  <div className="input-group">
                    <label>
                      Password
                      {!editingTeacher &&
                        " *"}
                    </label>

                    <input
                      type="password"
                      name="password"
                      value={
                        form.password
                      }
                      onChange={
                        handleChange
                      }
                      required={
                        !editingTeacher
                      }
                      placeholder={
                        editingTeacher
                          ? "Leave empty to keep current"
                          : "Minimum 6 characters"
                      }
                    />
                  </div>
                </div>
              </div>

              {/* PROFESSIONAL */}

              <div className="form-section">
                <h3>
                  Professional Information
                </h3>

                <div className="form-grid">
                  <div className="input-group">
                    <label>
                      Qualification
                    </label>

                    <select
                      name="qualification"
                      value={
                        form.qualification
                      }
                      onChange={
                        handleChange
                      }
                    >
                      <option value="">
                        Select qualification
                      </option>
                      <option value="High School Diploma">
                        High School Diploma
                      </option>
                      <option value="Bachelor's Degree">
                        Bachelor's Degree
                      </option>
                      <option value="Master's Degree">
                        Master's Degree
                      </option>
                      <option value="PhD">
                        PhD
                      </option>
                      <option value="Diploma">
                        Diploma
                      </option>
                      <option value="Associate Degree">
                        Associate Degree
                      </option>
                    </select>
                  </div>

                  <div className="input-group">
                    <label>
                      Experience (Years)
                    </label>

                    <input
                      type="number"
                      min="0"
                      name="experience"
                      value={
                        form.experience
                      }
                      onChange={
                        handleChange
                      }
                      placeholder="e.g. 5"
                    />
                  </div>

                  <div className="input-group full-width">
                    <label>
                      Address
                    </label>

                    <textarea
                      name="address"
                      value={
                        form.address
                      }
                      onChange={
                        handleChange
                      }
                      rows="4"
                      placeholder="Teacher address"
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
                    : editingTeacher
                    ? "Update Teacher"
                    : "Create Teacher"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingTeacher && (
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
                <span className="hero-label">TEACHER DETAILS</span>
                <h2>{viewingTeacher.user?.name || "Unknown teacher"}</h2>
                <p>Teacher profile and assigned subjects.</p>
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
              <div><strong>Email</strong><span>{viewingTeacher.user?.email || "Not provided"}</span></div>
              <div><strong>Phone</strong><span>{viewingTeacher.user?.phone || "Not provided"}</span></div>
              <div><strong>Qualification</strong><span>{viewingTeacher.qualification || "Not provided"}</span></div>
              <div><strong>Experience</strong><span>{viewingTeacher.experience !== null && viewingTeacher.experience !== undefined ? `${viewingTeacher.experience} years` : "Not provided"}</span></div>
              <div className="detail-full-width"><strong>Address</strong><span>{viewingTeacher.address || "Not provided"}</span></div>
              <div className="detail-full-width">
                <strong>Subjects</strong>
                <span>
                  {viewingTeacher.subjects?.length
                    ? viewingTeacher.subjects
                        .map((subject) => `${subject.name}${subject.class?.name ? ` (${subject.class.name})` : ""}`)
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

export default Teachers;