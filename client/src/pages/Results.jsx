import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function Results() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [results, setResults] = useState([]);
  const [students, setStudents] = useState([]);
  const [exams, setExams] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [editingResult, setEditingResult] = useState(null);
  const [resultRows, setResultRows] = useState([]);
  const [resultSearch, setResultSearch] = useState("");
  const [viewingResult, setViewingResult] = useState(null);

  const [form, setForm] = useState({
    studentId: "",
    examId: "",
    subjectId: "",
    marks: "",
    remarks: "",
  });

  // =====================================================
  // LOAD DATA
  // =====================================================

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const responses = await Promise.allSettled([
        api.get("/results"),
        api.get("/students"),
        api.get("/exams"),
        api.get("/subjects"),
      ]);

      const resultResponse = responses[0];
      const studentResponse = responses[1];
      const examResponse = responses[2];
      const subjectResponse = responses[3];

      // ================================
      // RESULTS
      // ================================

      if (resultResponse.status === "fulfilled") {
        const data = resultResponse.value?.data || {};

        const loadedResults =
          data.results ||
          data.data ||
          [];

        setResults(
          Array.isArray(loadedResults)
            ? loadedResults
            : []
        );
      } else {
        throw (
          resultResponse.reason ||
          new Error("Unable to load results.")
        );
      }

      // ================================
      // STUDENTS
      // ================================

      if (studentResponse.status === "fulfilled") {
        const data = studentResponse.value?.data || {};

        const loadedStudents =
          data.students ||
          data.data ||
          [];

        setStudents(
          Array.isArray(loadedStudents)
            ? loadedStudents
            : []
        );
      }

      // ================================
      // EXAMS
      // ================================

      if (examResponse.status === "fulfilled") {
        const data = examResponse.value?.data || {};

        const loadedExams =
          data.exams ||
          data.data ||
          [];

        setExams(
          Array.isArray(loadedExams)
            ? loadedExams
            : []
        );
      }

      // ================================
      // SUBJECTS
      // ================================

      if (subjectResponse.status === "fulfilled") {
        const data = subjectResponse.value?.data || {};

        const loadedSubjects =
          data.subjects ||
          data.data ||
          [];

        setSubjects(
          Array.isArray(loadedSubjects)
            ? loadedSubjects
            : []
        );
      } else {
        console.warn(
          "Unable to load subjects:",
          subjectResponse.reason
        );
      }
    } catch (err) {
      console.error(
        "Results load error:",
        err
      );

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load results."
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
      studentId: "",
      examId: "",
      subjectId: "",
      marks: "",
      remarks: "",
    });

    setEditingResult(null);
    setResultRows([]);
    setResultSearch("");
  };

  const availableSubjects = useMemo(() => {
    return subjects;
  }, [subjects]);

  const canManageResults =
    user?.role === "ADMIN" || user?.role === "TEACHER";

  const openCreateModal = () => {
    if (!canManageResults) return;

    setError("");
    setSuccess("");

    resetForm();

    setResultRows(
      students.map((student) => ({
        studentId: student.id,
        name: student.user?.name || student.name || "Unknown Student",
        fatherName: student.parentName || "—",
        rollNumber: student.rollNumber || "—",
        classId: student.classId ?? student.class?.id,
        examMarks: "",
        activityMarks: "",
        homeworkMarks: "",
        notTaken: false,
      }))
    );

    setShowModal(true);
  };

  const openEditModal = (result) => {
    if (!canManageResults) return;

    setError("");
    setSuccess("");

    setEditingResult(result);

    setForm({
      studentId:
        result.studentId?.toString() ||
        result.student?.id?.toString() ||
        "",

      examId:
        result.examId?.toString() ||
        result.exam?.id?.toString() ||
        "",

      subjectId:
        result.subjectId?.toString() ||
        result.subject?.id?.toString() ||
        "",

      marks:
        result.marks?.toString() ||
        result.obtainedMarks?.toString() ||
        "",

      remarks:
        result.remarks ||
        "",
    });

    setShowModal(true);
  };

  const openViewModal = (result) => {
    setViewingResult(result);
  };

  const closeViewModal = () => {
    setViewingResult(null);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    resetForm();
  };

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
      ...(name === "examId" || name === "studentId"
        ? { subjectId: "" }
        : {}),
    }));
  };

  const filteredResultRows = useMemo(() => {
    const query = resultSearch.trim().toLowerCase();
    const selectedExam = exams.find(
      (exam) => String(exam.id) === String(form.examId)
    );
    const examClassId = selectedExam?.classId ?? selectedExam?.class?.id;
    const examRows = examClassId
      ? resultRows.filter(
          (row) => String(row.classId) === String(examClassId)
        )
      : resultRows;

    if (!query) return examRows;

    return examRows.filter((row) =>
      `${row.name} ${row.fatherName} ${row.rollNumber}`.toLowerCase().includes(query)
    );
  }, [exams, form.examId, resultRows, resultSearch]);

  const updateResultRow = (studentId, field, value) => {
    setResultRows((previous) =>
      previous.map((row) =>
        row.studentId === studentId
          ? { ...row, [field]: value }
          : row
      )
    );
  };

  // =====================================================
  // CREATE / UPDATE
  // =====================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!canManageResults) {
      setError("Students cannot create or edit results.");
      return;
    }

    if (!editingResult) {
      if (!form.examId || !form.subjectId) {
        setError("Please select an examination and subject.");
        return;
      }

      const selectedExam = exams.find(
        (exam) => String(exam.id) === String(form.examId)
      );
      const totalMarks = Number(selectedExam?.totalMarks || 100);
      const failures = [];

      try {
        setSaving(true);

        const selectedExamClassId =
          selectedExam?.classId ?? selectedExam?.class?.id;
        const rowsToSubmit = resultRows.filter(
          (row) =>
            String(row.classId) === String(selectedExamClassId)
        );

        for (const row of rowsToSubmit) {
          const examMarks = Number(row.examMarks || 0);
          const activityMarks = Number(row.activityMarks || 0);
          const homeworkMarks = Number(row.homeworkMarks || 0);
          const marks = examMarks + activityMarks + homeworkMarks;

          if (!row.notTaken && (![examMarks, activityMarks, homeworkMarks].every(Number.isFinite) || marks > totalMarks)) {
            failures.push(`${row.name}: total marks cannot exceed ${totalMarks}`);
            continue;
          }

          try {
            await api.post("/results", {
              studentId: Number(row.studentId),
              examId: Number(form.examId),
              subjectId: Number(form.subjectId),
              marks,
              status: row.notTaken ? "NOT_TAKEN" : "PRESENT",
            });
          } catch (err) {
            failures.push(
              `${row.name}: ${err.response?.data?.message || "Unable to save result"}`
            );
          }
        }

        await loadData();

        if (failures.length) {
          setError(failures.slice(0, 3).join(" | "));
        } else {
          setSuccess("Results created successfully.");
          setShowModal(false);
          resetForm();
        }
      } catch (err) {
        setError(err.response?.data?.message || "Unable to save results.");
      } finally {
        setSaving(false);
      }

      return;
    }

    // Student
    if (!form.studentId) {
      setError("Please select a student.");
      return;
    }

    // Exam
    if (!form.examId) {
      setError(
        "Please select an examination."
      );
      return;
    }

    // Subject
    if (!form.subjectId) {
      setError("Please select a subject.");
      return;
    }

    // Marks
    if (form.marks === "") {
      setError("Marks are required.");
      return;
    }

    const marks = Number(form.marks);

    if (
      !Number.isFinite(marks) ||
      marks < 0
    ) {
      setError(
        "Marks must be a valid positive number."
      );
      return;
    }

    // Find selected exam
    const selectedExam = exams.find(
      (exam) =>
        String(exam.id) ===
        String(form.examId)
    );

    const totalMarks = Number(
      selectedExam?.totalMarks || 100
    );

    if (marks > totalMarks) {
      setError(
        `Marks cannot be greater than ${totalMarks}.`
      );
      return;
    }

    try {
      setSaving(true);

      // ==========================================
      // IMPORTANT:
      // Backend requires:
      // studentId
      // examId
      // subjectId
      // marks
      // ==========================================

      const payload = {
        studentId: Number(form.studentId),
        examId: Number(form.examId),
        subjectId: Number(form.subjectId),
        marks,
      };

      // ================================
      // UPDATE
      // ================================

      if (editingResult) {
        await api.put(
          `/results/${editingResult.id}`,
          payload
        );

        setSuccess(
          "Result updated successfully."
        );
      }

      // ================================
      // CREATE
      // ================================

      else {
        await api.post(
          "/results",
          payload
        );

        setSuccess(
          "Result created successfully."
        );
      }

      await loadData();

      setShowModal(false);
      resetForm();
    } catch (err) {
      console.error(
        "Save result error:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Unable to save result."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // DELETE
  // =====================================================

  const handleDelete = async (result) => {
    if (user?.role !== "ADMIN") {
      setError(
        "Only administrators can delete results."
      );

      return;
    }

    const studentName =
      result.student?.user?.name ||
      result.student?.name ||
      "this result";

    const confirmed = window.confirm(
      `Are you sure you want to delete the result of ${studentName}?`
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await api.delete(
        `/results/${result.id}`
      );

      setSuccess(
        "Result deleted successfully."
      );

      await loadData();
    } catch (err) {
      console.error(
        "Delete result error:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Unable to delete result."
      );
    }
  };

  // =====================================================
  // HELPERS
  // =====================================================

  const getStudentName = (result) => {
    return (
      result.student?.user?.name ||
      result.student?.name ||
      "Unknown Student"
    );
  };

  const getStudentEmail = (result) => {
    return (
      result.student?.user?.email ||
      result.student?.email ||
      "No email"
    );
  };

  const getFatherName = (result) => {
    return result.student?.parentName || "—";
  };

  const getExamName = (result) => {
    return (
      result.exam?.name ||
      "Unknown Exam"
    );
  };

  const getSubjectName = (result) => {
    return (
      result.subject?.name ||
      "Unknown Subject"
    );
  };

  const getMarks = (result) => {
    return Number(
      result.marks ??
        result.obtainedMarks ??
        0
    );
  };

  const isNotTaken = (result) => result.status === "NOT_TAKEN";

  const getTotalMarks = (result) => {
    return Number(
      result.exam?.totalMarks ||
        result.totalMarks ||
        100
    );
  };

  const getPercentage = (result) => {
    if (isNotTaken(result)) return 0;

    const marks = getMarks(result);
    const total = getTotalMarks(result);

    if (!total) return 0;

    return (marks / total) * 100;
  };

  const getGrade = (percentage) => {
    if (percentage >= 90) return "A+";
    if (percentage >= 80) return "A";
    if (percentage >= 70) return "B";
    if (percentage >= 60) return "C";
    if (percentage >= 50) return "D";

    return "F";
  };

  const getGradeClass = (grade) => {
    if (
      grade === "A+" ||
      grade === "A"
    ) {
      return "grade-excellent";
    }

    if (grade === "B") {
      return "grade-good";
    }

    if (grade === "C") {
      return "grade-average";
    }

    if (grade === "D") {
      return "grade-pass";
    }

    return "grade-fail";
  };

  // =====================================================
  // SEARCH
  // =====================================================

  const filteredResults = useMemo(() => {
    const query = search
      .trim()
      .toLowerCase();

    if (!query) {
      return results;
    }

    return results.filter((result) => {
      const studentName =
        getStudentName(result)
          .toLowerCase();

      const email =
        getStudentEmail(result)
          .toLowerCase();

      const examName =
        getExamName(result)
          .toLowerCase();

      const subjectName =
        getSubjectName(result)
          .toLowerCase();

      const percentage =
        getPercentage(result)
          .toFixed(1);

      const grade =
        getGrade(
          getPercentage(result)
        ).toLowerCase();

      return (
        studentName.includes(query) ||
        email.includes(query) ||
        examName.includes(query) ||
        subjectName.includes(query) ||
        percentage.includes(query) ||
        grade.includes(query)
      );
    });
  }, [results, search]);

  // =====================================================
  // MENU
  // =====================================================

  const menuItems = [
    {
      path: "/dashboard",
      label: t("dashboard"),
      icon: "▦",
      roles: [
        "ADMIN",
        "TEACHER",
        "STUDENT",
      ],
    },

    {
      path: "/students",
      label: t("students"),
      icon: "🎓",
      roles: [
        "ADMIN",
        "TEACHER",
      ],
    },

    {
      path: "/teachers",
      label: t("teachers"),
      icon: "👨‍🏫",
      roles: ["ADMIN"],
    },

    {
      path: "/classes",
      label: t("classes"),
      icon: "🏫",
      roles: [
        "ADMIN",
        "TEACHER",
      ],
    },

    {
      path: "/subjects",
      label: t("subjects"),
      icon: "📚",
      roles: [
        "ADMIN",
        "TEACHER",
      ],
    },

    {
      path: "/attendance",
      label: t("attendance"),
      icon: "📋",
      roles: [
        "ADMIN",
        "TEACHER",
        "STUDENT",
      ],
    },

    {
      path: "/exams",
      label: t("examinations"),
      icon: "📝",
      roles: [
        "ADMIN",
        "TEACHER",
        "STUDENT",
      ],
    },

    {
      path: "/results",
      label: t("results"),
      icon: "📊",
      roles: [
        "ADMIN",
        "TEACHER",
        "STUDENT",
      ],
    },

    {
      path: "/fees",
      label: t("fees"),
      icon: "💳",
      roles: [
        "ADMIN",
        "STUDENT",
      ],
    },

    {
      path: "/reports",
      label: t("reports"),
      icon: "📈",
      roles: [
        "ADMIN",
        "TEACHER",
      ],
    },
  ];

  const visibleMenuItems =
    menuItems.filter((item) =>
      item.roles.includes(user?.role)
    );

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div className="dashboard-layout">

      {/* SIDEBAR */}

      <aside className={`dashboard-sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>

        <div className="sidebar-brand">

          <div className="sidebar-logo">
            🎓
          </div>

          <div>
            <h2>EduManage</h2>

            <span>
              School Management
            </span>
          </div>

        </div>

        <div className="sidebar-section-title">
          MAIN MENU
        </div>

        <nav className="sidebar-nav">

          {visibleMenuItems.map(
            (item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={
                  item.path ===
                  "/dashboard"
                }
                className={({
                  isActive,
                }) =>
                  `sidebar-link ${
                    isActive
                      ? "active"
                      : ""
                  }`
                }
              >

                <span className="sidebar-link-icon">
                  {item.icon}
                </span>

                <span>
                  {item.label}
                </span>

              </NavLink>
            )
          )}

        </nav>

        <div className="sidebar-bottom">

          <div className="sidebar-user">

            <div className="user-avatar">
              {user?.name
                ?.charAt(0)
                ?.toUpperCase() ||
                "U"}
            </div>

            <div className="sidebar-user-info">

              <strong>
                {user?.name ||
                  "User"}
              </strong>

              <span>
                {user?.role ||
                  "USER"}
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

      {/* MAIN */}

      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <main className="dashboard-main">

        {/* TOPBAR */}

        <header className="dashboard-topbar">

          <div className="topbar-left">
            <button className="mobile-menu-button" type="button" onClick={() => setSidebarOpen((previous) => !previous)}>
              ☰
            </button>
            <h1>Results</h1>

            <p>
              Manage student examination results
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
                  ?.toUpperCase() ||
                  "U"}
              </div>

              <div className="topbar-user-info">

                <strong>
                  {user?.name ||
                    "User"}
                </strong>

                <span>
                  {user?.role ||
                    "USER"}
                </span>

              </div>

            </div>

          </div>

        </header>

        {/* CONTENT */}

        <div className="dashboard-content-new">

          {/* PAGE HEADER */}

          <div className="page-heading">

            <div>

              <span className="hero-label">
                RESULT MANAGEMENT
              </span>

              <h2>
                Student Results
              </h2>

              <p>
                Add, edit, search and manage examination results.
              </p>

            </div>

            {(
              user?.role === "ADMIN" ||
              user?.role === "TEACHER"
            ) && (
              <button
                className="primary-button"
                onClick={
                  openCreateModal
                }
              >
                + Add Result
              </button>
            )}

          </div>

          {/* MESSAGES */}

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

          {/* RESULTS PANEL */}

          <section className="students-panel">

            <div className="students-toolbar">

              <div>

                <h3>

                  All Results

                  <span className="count-badge">
                    {results.length}
                  </span>

                </h3>

              </div>

              <div className="student-search">

                🔎

                <input
                  type="text"
                  placeholder="Search results..."
                  value={search}
                  onChange={(event) =>
                    setSearch(
                      event.target.value
                    )
                  }
                />

              </div>

            </div>

            {/* LOADING */}

            {loading ? (

              <div className="table-loading">

                <div className="loader"></div>

                <p>
                  Loading results...
                </p>

              </div>

            ) : filteredResults.length === 0 ? (

              /* EMPTY */

              <div className="empty-state">

                <div>📊</div>

                <h3>
                  No results found
                </h3>

                <p>
                  {search
                    ? "Try another search."
                    : "Start by adding the first student result."}
                </p>

                {!search &&
                  (
                    user?.role === "ADMIN" ||
                    user?.role === "TEACHER"
                  ) && (
                    <button
                      className="primary-button"
                      onClick={
                        openCreateModal
                      }
                    >
                      + Add Result
                    </button>
                  )}

              </div>

            ) : (

              /* TABLE */

              <div className="table-wrapper">

                <table className="students-table results-overview-table">

                  <thead>

                    <tr>

                      <th>
                        Student
                      </th>

                      <th>
                        Father Name
                      </th>

                      <th>
                        Examination
                      </th>

                      <th>
                        Subject
                      </th>

                      <th>
                        Marks
                      </th>

                      <th>
                        Percentage
                      </th>

                      <th>
                        Grade
                      </th>

                      <th>
                        Actions
                      </th>

                    </tr>

                  </thead>

                  <tbody>

                    {filteredResults.map(
                      (result) => {

                        const percentage =
                          getPercentage(
                            result
                          );

                        const grade = isNotTaken(result)
                          ? "—"
                          : getGrade(percentage);

                        return (

                          <tr
                            key={
                              result.id
                            }
                          >

                            {/* STUDENT */}

                            <td>

                              <div className="student-name-cell">

                                <div className="student-avatar">

                                  {getStudentName(
                                    result
                                  )
                                    .charAt(0)
                                    .toUpperCase()}

                                </div>

                                <div>

                                  <strong>
                                    {getStudentName(
                                      result
                                    )}
                                  </strong>

                                  <small>
                                    {getStudentEmail(
                                      result
                                    )}
                                  </small>

                                </div>

                              </div>

                            </td>

                            {/* FATHER NAME */}

                            <td>
                              {getFatherName(result)}
                            </td>

                            {/* EXAM */}

                            <td>

                              <strong>
                                {getExamName(
                                  result
                                )}
                              </strong>

                            </td>

                            {/* SUBJECT */}

                            <td>

                              <strong>
                                {getSubjectName(
                                  result
                                )}
                              </strong>

                            </td>

                            {/* MARKS */}

                            <td>

                              <span className="roll-badge">

                                {isNotTaken(result)
                                  ? "Not taken"
                                  : `${getMarks(result)} / ${getTotalMarks(result)}`}

                              </span>

                            </td>

                            {/* PERCENTAGE */}

                            <td>

                              <strong>

                                {isNotTaken(result)
                                  ? "—"
                                  : `${percentage.toFixed(1)}%`}

                              </strong>

                            </td>

                            {/* GRADE */}

                            <td>

                              <span
                                className={`grade-badge ${getGradeClass(
                                  grade
                                )}`}
                              >
                                {grade}
                              </span>

                            </td>

                            {/* ACTIONS */}

                            <td>

                              <div className="table-actions">

                                <button
                                  className="view-button"
                                  type="button"
                                  onClick={() => openViewModal(result)}
                                >
                                  View
                                </button>

                                {canManageResults && (
                                  <button
                                    className="edit-button"
                                    onClick={() =>
                                      openEditModal(
                                        result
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
                                        result
                                      )
                                    }
                                  >
                                    Delete
                                  </button>

                                )}

                              </div>

                            </td>

                          </tr>

                        );
                      }
                    )}

                  </tbody>

                </table>

              </div>

            )}

          </section>

        </div>

      </main>

      {/* =====================================================
          MODAL
      ===================================================== */}

      {showModal && (

        <div
          className="modal-backdrop"
          onMouseDown={
            closeModal
          }
        >

          <div
            className="student-modal"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >

            {/* MODAL HEADER */}

            <div className="modal-header">

              <div>

                <h2>

                  {editingResult
                    ? "Edit Result"
                    : "Add New Result"}

                </h2>

                <p>
                  Enter the student's examination result.
                </p>

              </div>

              <button
                className="modal-close"
                onClick={
                  closeModal
                }
                disabled={saving}
                type="button"
              >
                ×
              </button>

            </div>

            {/* FORM */}

            <form
              className="student-form"
              onSubmit={
                handleSubmit
              }
            >

              <div className="form-section">

                <h3>
                  Result Information
                </h3>

                <div className="form-grid">

                  {/* STUDENT */}

                  {editingResult && <div className="input-group">

                    <label>
                      Student *
                    </label>

                    <select
                      name="studentId"
                      value={
                        form.studentId
                      }
                      onChange={
                        handleChange
                      }
                      required
                    >

                      <option value="">
                        Select student
                      </option>

                      {students.map(
                        (student) => (

                          <option
                            key={
                              student.id
                            }
                            value={
                              student.id
                            }
                          >

                            {student.user?.name ||
                              student.name ||
                              `Student #${student.id}`}

                          </option>

                        )
                      )}

                    </select>

                  </div>}

                  {/* EXAM */}

                  <div className="input-group">

                    <label>
                      Examination *
                    </label>

                    <select
                      name="examId"
                      value={
                        form.examId
                      }
                      onChange={
                        handleChange
                      }
                      required
                    >

                      <option value="">
                        Select examination
                      </option>

                      {exams.map(
                        (exam) => (

                          <option
                            key={
                              exam.id
                            }
                            value={
                              exam.id
                            }
                          >

                            {exam.name}

                            {" — "}

                            {exam.totalMarks ||
                              100}

                            {" marks"}

                          </option>

                        )
                      )}

                    </select>

                  </div>

                  {/* SUBJECT */}

                  <div className="input-group">

                    <label>
                      Subject *
                    </label>

                    <select
                      name="subjectId"
                      value={
                        form.subjectId
                      }
                      onChange={
                        handleChange
                      }
                      required
                    >

                      <option value="">
                        Select subject
                      </option>

                      {availableSubjects.map(
                        (subject) => (

                          <option
                            key={
                              subject.id
                            }
                            value={
                              subject.id
                            }
                          >

                            {subject.name}

                            {subject.code
                              ? ` (${subject.code})`
                              : ""}

                            {subject.class?.name
                              ? ` — ${subject.class.name}`
                              : ""}

                          </option>

                        )
                      )}

                      {form.examId && availableSubjects.length === 0 && (
                        <option value="" disabled>
                          No subjects found for this student's class
                        </option>
                      )}

                    </select>

                  </div>

                  {/* MARKS */}

                  {editingResult && <div className="input-group">

                    <label>
                      Obtained Marks *
                    </label>

                    <input
                      type="number"
                      name="marks"
                      value={
                        form.marks
                      }
                      onChange={
                        handleChange
                      }
                      min="0"
                      step="0.01"
                      required
                      placeholder="e.g. 85"
                    />

                  </div>}

                  {!editingResult && (
                    <div className="input-group full-width">
                      <label>Search Students</label>
                      <input
                        type="search"
                        value={resultSearch}
                        onChange={(event) => setResultSearch(event.target.value)}
                        placeholder="Search by student name or roll number"
                      />

                      <div className="table-wrapper">
                        <table className="students-table results-entry-table">
                          <thead>
                            <tr>
                              <th>Student</th>
                              <th>Father Name</th>
                              <th>Exam Marks</th>
                              <th>Class Activity</th>
                              <th>Homework</th>
                              <th>Total</th>
                              <th>Not Taken</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredResultRows.map((row) => {
                              const total =
                                Number(row.examMarks || 0) +
                                Number(row.activityMarks || 0) +
                                Number(row.homeworkMarks || 0);

                              return (
                                <tr key={row.studentId}>
                                  <td>
                                    {row.name} ({row.rollNumber})
                                  </td>
                                  <td>{row.fatherName}</td>
                                  {["examMarks", "activityMarks", "homeworkMarks"].map((field) => (
                                    <td key={field}>
                                      <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={row[field]}
                                        disabled={row.notTaken}
                                        onChange={(event) =>
                                          updateResultRow(row.studentId, field, event.target.value)
                                        }
                                      />
                                    </td>
                                  ))}
                                  <td><strong>{total}</strong></td>
                                  <td>
                                    <input
                                      type="checkbox"
                                      checked={row.notTaken}
                                      onChange={(event) =>
                                        updateResultRow(row.studentId, "notTaken", event.target.checked)
                                      }
                                      aria-label={`Mark ${row.name} as exam not taken`}
                                    />
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      <div className="not-taken-results">
                        <h4>
                          Students who did not take the exam ({resultRows.filter((row) => row.notTaken).length})
                        </h4>
                        {resultRows.filter((row) => row.notTaken).length === 0 ? (
                          <p>No students marked as not taken.</p>
                        ) : (
                          <ul>
                            {resultRows.filter((row) => row.notTaken).map((row) => (
                              <li key={row.studentId}>
                                <strong>{row.name}</strong> | Father: {row.fatherName} | Roll: {row.rollNumber}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}

                </div>

              </div>

              {/* =====================================================
                  PREVIEW
              ===================================================== */}

              {form.marks !== "" &&
                form.examId && (

                  <div className="result-preview">

                    <h3>
                      Result Preview
                    </h3>

                    <div className="result-preview-grid">

                      {/* TOTAL */}

                      <div>

                        <span>
                          Total Marks
                        </span>

                        <strong>

                          {
                            exams.find(
                              (exam) =>
                                String(
                                  exam.id
                                ) ===
                                String(
                                  form.examId
                                )
                            )?.totalMarks ||
                            100
                          }

                        </strong>

                      </div>

                      {/* OBTAINED */}

                      <div>
                        <span>
                          Obtained
                        </span>

                        <strong>
                          {form.marks}
                        </strong>

                      </div>

                      {/* PERCENTAGE */}

                      <div>

                        <span>
                          Percentage
                        </span>

                        <strong>

                          {(
                            (
                              Number(
                                form.marks
                              ) /
                              Number(
                                exams.find(
                                  (exam) =>
                                    String(
                                      exam.id
                                    ) ===
                                    String(
                                      form.examId
                                    )
                                )?.totalMarks ||
                                100
                              )
                            ) * 100
                          ).toFixed(1)}

                          %

                        </strong>

                      </div>

                      {/* GRADE */}

                      <div>

                        <span>
                          Grade
                        </span>

                        <strong>

                          {getGrade(
                            (
                              Number(
                                form.marks
                              ) /
                              Number(
                                exams.find(
                                  (exam) =>
                                    String(
                                      exam.id
                                    ) ===
                                    String(
                                      form.examId
                                    )
                                )?.totalMarks ||
                                100
                              )
                            ) * 100
                          )}

                        </strong>

                      </div>

                    </div>

                  </div>

                )}

              {/* =====================================================
                  ACTIONS
              ===================================================== */}

              <div className="modal-actions">

                <button
                  type="button"
                  className="cancel-button"
                  onClick={
                    closeModal
                  }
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
                    : editingResult
                    ? "Update Result"
                    : "Create Result"}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {viewingResult && (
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
                <span className="hero-label">RESULT DETAILS</span>
                <h2>{getStudentName(viewingResult)}</h2>
                <p>{getExamName(viewingResult)} - {getSubjectName(viewingResult)}</p>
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
              <div><strong>Student</strong><span>{getStudentName(viewingResult)}</span></div>
              <div><strong>Examination</strong><span>{getExamName(viewingResult)}</span></div>
              <div><strong>Subject</strong><span>{getSubjectName(viewingResult)}</span></div>
              <div><strong>Total Marks</strong><span>{getMarks(viewingResult)} / {getTotalMarks(viewingResult)}</span></div>
              <div><strong>Percentage</strong><span>{getPercentage(viewingResult).toFixed(1)}%</span></div>
              <div><strong>Grade</strong><span>{getGrade(getPercentage(viewingResult))}</span></div>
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

export default Results;