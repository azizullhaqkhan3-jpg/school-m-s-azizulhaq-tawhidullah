import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function Students() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState(null);
  const [viewingStudent, setViewingStudent] = useState(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    rollNumber: "",
    classId: "",
    sectionId: "",
    dateOfBirth: "",
    gender: "",
    parentName: "",
    parentPhone: "",
    address: "",
  });

  const loadStudents = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/students");

      setStudents(response.data.students || []);
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
          "Unable to load students."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadClasses = async () => {
    try {
      const response = await api.get("/classes");

      setClasses(response.data.classes || []);
    } catch (err) {
      console.error(err);
    }
  };

  const loadSections = async (classId) => {
    if (!classId) {
      setSections([]);
      return;
    }

    try {
      const response = await api.get(`/classes/${classId}/sections`);

      setSections(response.data.sections || []);
    } catch (err) {
      console.error(err);
      setSections([]);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadStudents();
      loadClasses();
    });
  }, []);

  const resetForm = () => {
    setForm({
      name: "",
      email: "",
      password: "",
      phone: "",
      rollNumber: "",
      classId: "",
      sectionId: "",
      dateOfBirth: "",
      gender: "",
      parentName: "",
      parentPhone: "",
      address: "",
    });

    setEditingStudent(null);
  };

  const openCreateForm = () => {
    resetForm();
    setSections([]);
    setForm((previous) => ({
      ...previous,
      rollNumber: String(
        students.reduce((highest, student) => {
          const rollNumber = Number(student.rollNumber);

          return Number.isInteger(rollNumber) && rollNumber > highest
            ? rollNumber
            : highest;
        }, 0) + 1
      ),
    }));
    setError("");
    setShowForm(true);
  };

  const openEditForm = (student) => {
    setError("");
    setEditingStudent(student);

    setForm({
      name: student.user?.name || "",
      email: student.user?.email || "",
      password: "",
      phone: student.user?.phone || "",
      rollNumber: student.rollNumber || "",
      classId: student.classId || "",
      sectionId: student.sectionId || "",
      dateOfBirth: student.dateOfBirth
        ? student.dateOfBirth.substring(0, 10)
        : "",
      gender: student.gender || "",
      parentName: student.parentName || "",
      parentPhone: student.parentPhone || "",
      address: student.address || "",
    });

    loadSections(student.classId);

    setShowForm(true);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    resetForm();
  };

  const openView = (student) => {
    setError("");
    setViewingStudent(student);
  };

  const closeView = () => {
    setViewingStudent(null);
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    if (name === "classId") {
      loadSections(value);
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "classId" ? { sectionId: "" } : {}),
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      const payload = {
        ...form,
        classId: form.classId || null,
        sectionId: form.sectionId || null,
        gender: form.gender || null,
      };

      if (editingStudent && !payload.password) {
        delete payload.password;
      }

      if (editingStudent) {
        await api.put(
          `/students/${editingStudent.id}`,
          payload
        );
      } else {
        await api.post("/students", payload);
      }

      await loadStudents();

      setShowForm(false);
      resetForm();
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
          "Unable to save student."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (student) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${
        student.user?.name || "this student"
      }?`
    );

    if (!confirmed) return;

    try {
      setError("");

      await api.delete(`/students/${student.id}`);

      await loadStudents();
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
          "Unable to delete student."
      );
    }
  };

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return students;

    return students.filter((student) => {
      const name =
        student.user?.name?.toLowerCase() || "";

      const email =
        student.user?.email?.toLowerCase() || "";

      const roll =
        student.rollNumber?.toLowerCase() || "";

      const phone =
        student.user?.phone?.toLowerCase() || "";

      return (
        name.includes(query) ||
        email.includes(query) ||
        roll.includes(query) ||
        phone.includes(query)
      );
    });
  }, [students, search]);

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
      label: "Attendance",
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      path: "/exams",
      icon: "📋",
      label: "Examinations",
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      path: "/results",
      icon: "📊",
      label: "Results",
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      path: "/fees",
      icon: "💰",
      label: "Fees",
      roles: ["ADMIN", "STUDENT"],
    },
    {
      path: "/reports",
      icon: "📈",
      label: "Reports",
      roles: ["ADMIN", "TEACHER"],
    },
  ];

  const visibleMenuItems = menuItems.filter((item) =>
    item.roles.includes(user?.role)
  );

  return (
    <div className="dashboard-layout">

      {/* SIDEBAR */}
      <aside
        className={`dashboard-sidebar ${
          sidebarOpen ? "sidebar-open" : ""
        }`}
      >
        <div className="sidebar-brand">

          <div className="sidebar-logo">
            E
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
            <span>OUT</span>
            Logout
          </button>

        </div>
      </aside>

      {/* MOBILE OVERLAY */}
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* MAIN */}
      <main className="dashboard-main">

        {/* TOPBAR */}
        <header className="dashboard-topbar">

          <div className="topbar-left">

            <button
              className="mobile-menu-button"
              onClick={() =>
                setSidebarOpen((previous) => !previous)
              }
            >
              ☰
            </button>

            <div>
              <h1>Students</h1>

              <p>
                Manage all registered students
              </p>
            </div>

          </div>

          <div className="topbar-right">

            <button
              className="notification-button"
              title="Notifications"
            >
              N
              <span className="notification-dot" />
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
                STUDENT MANAGEMENT
              </span>

              <h2>{t("students")}</h2>

              <p>
                Add, edit, search and manage student
                information.
              </p>
            </div>

            <button
              className="primary-button"
              onClick={openCreateForm}
            >
              + Add Student
            </button>

          </div>

          {error && (
            <div className="page-error">
              <span>{error}</span>

              <button
                onClick={() => setError("")}
              >
                Close
              </button>
            </div>
          )}

          {/* STUDENTS PANEL */}
          <section className="students-panel">

            <div className="students-toolbar">

              <div>
                <h3>
                  All Students

                  <span className="count-badge">
                    {students.length}
                  </span>
                </h3>

                <p>
                  {filteredStudents.length} student
                  {filteredStudents.length !== 1
                    ? "s"
                    : ""}{" "}
                  displayed
                </p>
              </div>

              <div className="student-search">

                <span className="search-icon">
                  SEARCH
                </span>

                <input
                  type="text"
                  placeholder="Search students..."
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
                  Loading students...
                </p>

              </div>

            ) : filteredStudents.length === 0 ? (

              <div className="empty-state">

                <div className="empty-icon">
                  ST
                </div>

                <h3>
                  No students found
                </h3>

                <p>
                  {search
                    ? "Try another search."
                    : "Start by adding your first student."}
                </p>

                {!search && (
                  <button
                    className="primary-button"
                    onClick={openCreateForm}
                  >
                    + Add Student
                  </button>
                )}

              </div>

            ) : (

              <div className="table-wrapper">

                <table className="students-table">

                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Roll Number</th>
                      <th>Class</th>
                      <th>Section</th>
                      <th>Gender</th>
                      <th>Phone</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>

                    {filteredStudents.map(
                      (student) => (
                        <tr key={student.id}>

                          <td>
                            <div className="student-name-cell">

                              <div className="student-avatar">
                                {student.user?.name
                                  ?.charAt(0)
                                  ?.toUpperCase() ||
                                  "S"}
                              </div>

                              <div>
                                <strong>
                                  {student.user?.name ||
                                    "Unknown"}
                                </strong>

                                <small>
                                  {student.user?.email ||
                                    "No email"}
                                </small>
                              </div>

                            </div>
                          </td>

                          <td>
                            <span className="roll-badge">
                              {student.rollNumber}
                            </span>
                          </td>

                          <td>
                            {student.class?.name ||
                              "—"}
                          </td>

                          <td>
                            {student.section?.name ||
                              "—"}
                          </td>

                          <td>
                            {student.gender ||
                              "—"}
                          </td>

                          <td>
                            {student.user?.phone ||
                              "—"}
                          </td>

                          <td>
                            <div className="table-actions">

                              <button
                                className="view-button"
                                onClick={() => openView(student)}
                              >
                                View
                              </button>

                              <button
                                className="edit-button"
                                onClick={() =>
                                  openEditForm(
                                    student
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
                                      student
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
          onMouseDown={closeForm}
        >

          <div
            className="student-modal"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >

            <div className="modal-header">

              <div>
                <span className="modal-label">
                  STUDENT MANAGEMENT
                </span>

                <h2>
                  {editingStudent
                    ? "Edit Student"
                    : "Add New Student"}
                </h2>

                <p>
                  Enter the student's information below.
                </p>
              </div>

              <button
                className="modal-close"
                onClick={closeForm}
                disabled={saving}
              >
                X
              </button>

            </div>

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
                      onChange={handleChange}
                      required
                      placeholder="Student name"
                    />
                  </div>

                  <div className="input-group">
                    <label>
                      Roll Number
                    </label>

                    <input
                      name="rollNumber"
                      value={form.rollNumber}
                      readOnly
                      placeholder="Generated automatically"
                    />
                  </div>

                  <div className="input-group">
                    <label>Email</label>

                    <input
                      type="email"
                      name="email"
                      value={form.email}
                      onChange={handleChange}
                      placeholder="student@example.com"
                    />
                  </div>

                  <div className="input-group">
                    <label>
                      Password
                    </label>

                    <input
                      type="password"
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      placeholder={
                        editingStudent
                          ? "Leave empty to keep current"
                          : "Minimum 6 characters"
                      }
                    />
                  </div>

                  <div className="input-group">
                    <label>
                      Phone
                    </label>

                    <input
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      placeholder="+93..."
                    />
                  </div>

                  <div className="input-group">
                    <label>
                      Date of Birth
                    </label>

                    <input
                      type="date"
                      name="dateOfBirth"
                      value={form.dateOfBirth}
                      onChange={handleChange}
                    />
                  </div>

                  <div className="input-group">
                    <label>
                      Gender
                    </label>

                    <select
                      name="gender"
                      value={form.gender}
                      onChange={handleChange}
                    >
                      <option value="">
                        Select gender
                      </option>

                      <option value="MALE">
                        Male
                      </option>

                      <option value="FEMALE">
                        Female
                      </option>
                    </select>
                  </div>

                </div>
              </div>

              {/* ACADEMIC */}
              <div className="form-section">

                <h3>
                  Academic Information
                </h3>

                <div className="form-grid">

                  <div className="input-group">
                    <label>
                      Class ID
                    </label>

                    <select
                      name="classId"
                      value={form.classId}
                      onChange={handleChange}
                    >
                      <option value="">Select class</option>
                      {classes.map((schoolClass) => (
                        <option key={schoolClass.id} value={schoolClass.id}>
                          {schoolClass.name} (ID: {schoolClass.id})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="input-group">
                    <label>
                      Section ID
                    </label>

                    <select
                      name="sectionId"
                      value={form.sectionId}
                      onChange={handleChange}
                    >
                      <option value="">
                        {form.classId ? "Select section" : "Select a class first"}
                      </option>
                      {sections.map((section) => (
                        <option key={section.id} value={section.id}>
                          {section.name} (ID: {section.id})
                        </option>
                      ))}
                    </select>
                  </div>

                </div>
              </div>

              {/* PARENT */}
              <div className="form-section">

                <h3>
                  Parent Information
                </h3>

                <div className="form-grid">

                  <div className="input-group">
                    <label>
                      Parent Name
                    </label>

                    <input
                      name="parentName"
                      value={form.parentName}
                      onChange={handleChange}
                      placeholder="Parent / Guardian name"
                    />
                  </div>

                  <div className="input-group">
                    <label>
                      Parent Phone
                    </label>

                    <input
                      name="parentPhone"
                      value={form.parentPhone}
                      onChange={handleChange}
                      placeholder="+93..."
                    />
                  </div>

                  <div className="input-group full-width">
                    <label>
                      Address
                    </label>

                    <textarea
                      name="address"
                      value={form.address}
                      onChange={handleChange}
                      rows="3"
                      placeholder="Student address"
                    />
                  </div>

                </div>
              </div>

              {/* ACTIONS */}
              <div className="modal-actions">

                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeForm}
                  disabled={saving}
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
                    : editingStudent
                    ? "Update Student"
                    : "Create Student"}
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

      {viewingStudent && (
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
                <span className="modal-label">STUDENT DETAILS</span>
                <h2>{viewingStudent.user?.name || "Unknown student"}</h2>
                <p>Student information and academic placement.</p>
              </div>

              <button
                className="modal-close"
                onClick={closeView}
              >
                X
              </button>
            </div>

            <div className="student-details-grid">
              <div><strong>Roll Number</strong><span>{viewingStudent.rollNumber || "-"}</span></div>
              <div><strong>Email</strong><span>{viewingStudent.user?.email || "Not provided"}</span></div>
              <div><strong>Phone</strong><span>{viewingStudent.user?.phone || "Not provided"}</span></div>
              <div><strong>Date of Birth</strong><span>{viewingStudent.dateOfBirth ? viewingStudent.dateOfBirth.substring(0, 10) : "Not provided"}</span></div>
              <div><strong>Class</strong><span>{viewingStudent.class?.name || "Not assigned"}</span></div>
              <div><strong>Section</strong><span>{viewingStudent.section?.name || "Not assigned"}</span></div>
              <div><strong>Gender</strong><span>{viewingStudent.gender || "Not provided"}</span></div>
              <div><strong>Parent</strong><span>{viewingStudent.parentName || "Not provided"}</span></div>
              <div><strong>Parent Phone</strong><span>{viewingStudent.parentPhone || "Not provided"}</span></div>
              <div className="detail-full-width"><strong>Address</strong><span>{viewingStudent.address || "Not provided"}</span></div>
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

export default Students;