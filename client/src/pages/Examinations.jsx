import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function Examinations() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [exams, setExams] = useState([]);
  const [classes, setClasses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingExam, setEditingExam] = useState(null);
  const [viewingExam, setViewingExam] = useState(null);

  const [form, setForm] = useState({
    name: "",
    description: "",
    examDate: "",
    totalMarks: "100",
    classId: "",
  });

  // =====================================================
  // LOAD DATA
  // =====================================================

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const examResponse = await api.get("/exams");

      setExams(examResponse.data?.exams || []);

      if (user?.role !== "ADMIN" && user?.role !== "TEACHER") {
        setClasses([]);
        return;
      }

      const classResponse = await api.get("/classes");
      const classData = classResponse.data || {};

      const loadedClasses =
        classData.classes ||
        classData.schoolClasses ||
        classData.data ||
        [];

      setClasses(
        Array.isArray(loadedClasses)
          ? loadedClasses
          : []
      );
    } catch (err) {
      console.error("Examinations load error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load examinations or classes."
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

  // =====================================================
  // FORM
  // =====================================================

  const resetForm = () => {
    setForm({
      name: "",
      description: "",
      examDate: "",
      totalMarks: "100",
      classId: "",
    });

    setEditingExam(null);
  };

  const openCreateModal = () => {
    setSuccess("");
    setError("");
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (exam) => {
    setSuccess("");
    setError("");

    setEditingExam(exam);

    setForm({
      name: exam.name || "",
      description: exam.description || "",
      examDate: exam.examDate
        ? new Date(exam.examDate)
            .toISOString()
            .substring(0, 10)
        : "",
      totalMarks:
        exam.totalMarks?.toString() || "100",
      classId:
        exam.classId?.toString() ||
        exam.class?.id?.toString() ||
        "",
    });

    setShowModal(true);
  };

  const openViewModal = async (exam) => {
    try {
      setError("");

      const response = await api.get(`/exams/${exam.id}`);

      setViewingExam(response.data.exam || exam);
    } catch (err) {
      console.error("Load examination error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load examination details."
      );
    }
  };

  const closeViewModal = () => {
    setViewingExam(null);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    resetForm();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    if (name === "search") {
      setSearch(value);
      return;
    }

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // =====================================================
  // CREATE / UPDATE
  // =====================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError("Exam name is required.");
      return;
    }

    if (!form.examDate) {
      setError("Exam date is required.");
      return;
    }

    if (!form.classId) {
      setError("Please select a class.");
      return;
    }

    const totalMarks = Number(form.totalMarks);

    if (
      !Number.isFinite(totalMarks) ||
      totalMarks <= 0
    ) {
      setError(
        "Total marks must be greater than 0."
      );
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name: form.name.trim(),
        description:
          form.description.trim() || null,
        examDate: form.examDate,
        totalMarks,
        classId: Number(form.classId),
      };

      if (editingExam) {
        await api.put(
          `/exams/${editingExam.id}`,
          payload
        );

        setSuccess(
          "Examination updated successfully."
        );
      } else {
        await api.post("/exams", payload);

        setSuccess(
          "Examination created successfully."
        );
      }

      await loadData();

      setShowModal(false);
      resetForm();
    } catch (err) {
      console.error("Save exam error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save examination."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // DELETE
  // =====================================================

  const handleDelete = async (exam) => {
    if (user?.role !== "ADMIN") {
      setError(
        "Only administrators can delete examinations."
      );
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete "${exam.name}"?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await api.delete(`/exams/${exam.id}`);

      setSuccess(
        "Examination deleted successfully."
      );

      await loadData();
    } catch (err) {
      console.error("Delete exam error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to delete examination."
      );
    }
  };

  // =====================================================
  // SEARCH
  // =====================================================

  const filteredExams = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return exams;
    }

    return exams.filter((exam) => {
      const name =
        exam.name?.toLowerCase() || "";

      const description =
        exam.description?.toLowerCase() || "";

      const className =
        exam.class?.name?.toLowerCase() || "";

      return (
        name.includes(query) ||
        description.includes(query) ||
        className.includes(query)
      );
    });
  }, [exams, search]);

  // =====================================================
  // MENU
  // =====================================================

  const menuItems = [
    {
      path: "/dashboard",
      label: "Dashboard",
      icon: "▦",
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      path: "/students",
      label: "Students",
      icon: "🎓",
      roles: ["ADMIN", "TEACHER"],
    },
    {
      path: "/teachers",
      label: "Teachers",
      icon: "👨‍🏫",
      roles: ["ADMIN"],
    },
    {
      path: "/classes",
      label: "Classes",
      icon: "🏫",
      roles: ["ADMIN", "TEACHER"],
    },
    {
      path: "/subjects",
      label: "Subjects",
      icon: "📚",
      roles: ["ADMIN", "TEACHER"],
    },
    {
      path: "/attendance",
      label: "Attendance",
      icon: "📋",
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      path: "/exams",
      label: "Examinations",
      icon: "📝",
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      path: "/results",
      label: "Results",
      icon: "📊",
      roles: ["ADMIN", "TEACHER", "STUDENT"],
    },
    {
      path: "/fees",
      label: "Fees",
      icon: "💳",
      roles: ["ADMIN", "STUDENT"],
    },
    {
      path: "/reports",
      label: "Reports",
      icon: "📈",
      roles: ["ADMIN", "TEACHER"],
    },
  ];

  const visibleMenuItems = menuItems.filter(
    (item) =>
      item.roles.includes(user?.role)
  );

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="dashboard-layout">
      {/* ================= SIDEBAR ================= */}

      <aside className={`dashboard-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="sidebar-logo">
            🎓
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
            <span>↪</span>
            Logout
          </button>
        </div>
      </aside>

      {/* ================= MAIN ================= */}

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="topbar-left">
            <button className="mobile-menu-button" type="button" onClick={() => setSidebarOpen((previous) => !previous)}>
              ☰
            </button>
            <h1>Examinations</h1>

            <p>
              Manage school examinations
            </p>
          </div>

          <div className="topbar-right">
            <button className="notification-button">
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
          {/* ================= PAGE HEADING ================= */}

          <div className="page-heading">
            <div>
              <span className="hero-label">
                EXAMINATION MANAGEMENT
              </span>

              <h2>{t("examinations")}</h2>

              <p>
                Create, edit, search and manage
                school examinations.
              </p>
            </div>

            {(user?.role === "ADMIN" ||
              user?.role === "TEACHER") && (
              <button
                className="primary-button"
                onClick={openCreateModal}
              >
                + Add Examination
              </button>
            )}
          </div>

          {/* ================= ALERTS ================= */}

          {error && (
            <div className="page-error">
              {error}
            </div>
          )}

          {success && (
            <div className="page-success">
              {success}
            </div>
          )}

          {/* ================= PANEL ================= */}

          <section className="students-panel">
            <div className="students-toolbar">
              <div>
                <h3>
                  All Examinations

                  <span className="count-badge">
                    {exams.length}
                  </span>
                </h3>

                <p>
                  {filteredExams.length} examination
                  {filteredExams.length !== 1
                    ? "s"
                    : ""}{" "}
                  displayed
                </p>
              </div>

              <div className="student-search">
                🔎

                <input
                  type="text"
                  placeholder="Search examinations..."
                  value={search}
                  onChange={handleChange}
                  name="search"
                />
              </div>
            </div>

            {/* ================= LOADING ================= */}

            {loading ? (
              <div className="table-loading">
                <div className="loader"></div>

                <p>
                  Loading examinations...
                </p>
              </div>
            ) : filteredExams.length === 0 ? (
              <div className="empty-state">
                <div>📝</div>

                <h3>
                  No examinations found
                </h3>

                <p>
                  {search
                    ? "Try another search."
                    : "Create your first examination to get started."}
                </p>

                {!search &&
                  (user?.role === "ADMIN" ||
                    user?.role === "TEACHER") && (
                    <button
                      className="primary-button"
                      onClick={openCreateModal}
                    >
                      + Add Examination
                    </button>
                  )}
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="students-table">
                  <thead>
                    <tr>
                      <th>Examination</th>
                      <th>Date</th>
                      <th>Class</th>
                      <th>Total Marks</th>
                      <th>Results</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredExams.map((exam) => (
                      <tr key={exam.id}>
                        <td>
                          <div className="student-name-cell">
                            <div className="student-avatar">
                              📝
                            </div>

                            <div>
                              <strong>
                                {exam.name}
                              </strong>

                              <small>
                                {exam.description ||
                                  "No description"}
                              </small>
                            </div>
                          </div>
                        </td>

                        <td>
                          {exam.examDate
                            ? new Date(
                                exam.examDate
                              ).toLocaleDateString()
                            : "—"}
                        </td>

                        <td>
                          <span className="roll-badge">
                            {exam.class?.name ||
                              "—"}
                          </span>
                        </td>

                        <td>
                          <strong>
                            {exam.totalMarks}
                          </strong>
                        </td>

                        <td>
                          <span className="count-badge">
                            {exam._count?.results || 0}
                          </span>
                        </td>

                        <td>
                          <div className="table-actions">
                              <button
                                className="view-button"
                                type="button"
                                onClick={() => openViewModal(exam)}
                              >
                                View
                              </button>

                            {(user?.role === "ADMIN" ||
                              user?.role === "TEACHER") && (
                              <button
                                className="edit-button"
                                onClick={() =>
                                  openEditModal(exam)
                                }
                              >
                                Edit
                              </button>
                            )}

                            {user?.role === "ADMIN" && (
                              <button
                                className="delete-button"
                                onClick={() =>
                                  handleDelete(exam)
                                }
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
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

      {showModal && (
        <div
          className="modal-backdrop"
          onMouseDown={closeModal}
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
                  {editingExam
                    ? "Edit Examination"
                    : "Add Examination"}
                </h2>

                <p>
                  Enter examination information
                  below.
                </p>
              </div>

              <button
                className="modal-close"
                onClick={closeModal}
                disabled={saving}
              >
                ×
              </button>
            </div>

            <form
              className="student-form"
              onSubmit={handleSubmit}
            >
              {/* BASIC INFO */}

              <div className="form-section">
                <h3>
                  Examination Information
                </h3>

                <div className="form-grid">
                  <div className="input-group">
                    <label>
                      Examination Name *
                    </label>

                    <select
                      name="name"
                      value={form.name}
                      onChange={handleChange}
                      required
                    >
                      <option value="">
                        Select examination
                      </option>
                      <option value="Four-and-a-Half-Month Examination">
                        Four-and-a-Half-Month Examination
                      </option>
                      <option value="Annual Examination">
                        Annual Examination
                      </option>
                    </select>
                  </div>

                  <div className="input-group">
                    <label>
                      Exam Date *
                    </label>

                    <input
                      type="date"
                      name="examDate"
                      value={form.examDate}
                      onChange={handleChange}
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
                        Select Class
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

                    {classes.length === 0 && (
                      <small>
                        No classes available.
                        Create a class first.
                      </small>
                    )}
                  </div>

                  <div className="input-group">
                    <label>
                      Total Marks *
                    </label>

                    <input
                      type="number"
                      name="totalMarks"
                      min="1"
                      value={form.totalMarks}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="input-group full-width">
                    <label>
                      Description
                    </label>

                    <textarea
                      name="description"
                      value={form.description}
                      onChange={handleChange}
                      rows="4"
                      placeholder="Optional examination description..."
                    />
                  </div>
                </div>
              </div>

              {/* ACTIONS */}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={closeModal}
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
                    : editingExam
                    ? "Update Examination"
                    : "Create Examination"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingExam && (
        <div
          className="modal-backdrop"
          onMouseDown={closeViewModal}
        >
          <div
            className="student-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="hero-label">EXAMINATION DETAILS</span>
                <h2>{viewingExam.name}</h2>
                <p>{viewingExam.description || "No description provided."}</p>
              </div>

              <button
                className="modal-close"
                type="button"
                onClick={closeViewModal}
              >
                ×
              </button>
            </div>

            <div className="student-details-grid">
              <div><strong>Examination ID</strong><span>{viewingExam.id}</span></div>
              <div><strong>Exam Date</strong><span>{viewingExam.examDate ? new Date(viewingExam.examDate).toLocaleDateString() : "—"}</span></div>
              <div><strong>Class</strong><span>{viewingExam.class?.name || "Not assigned"}</span></div>
              <div><strong>Total Marks</strong><span>{viewingExam.totalMarks}</span></div>
              <div className="detail-full-width"><strong>Results</strong><span>{viewingExam.results?.length || 0}</span></div>
              <div className="detail-full-width"><strong>Students with Results</strong><span>{viewingExam.results?.length ? viewingExam.results.map((result) => `${result.student?.user?.name || "Unknown student"}: ${result.marks}`).join(", ") : "No results recorded"}</span></div>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={closeViewModal}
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

export default Examinations;