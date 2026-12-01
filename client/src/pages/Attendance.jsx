import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function Attendance() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [attendance, setAttendance] = useState([]);
  const [students, setStudents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [attendanceSearch, setAttendanceSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [showAttendanceHistory] = useState(false);
  const [editingAttendance, setEditingAttendance] = useState(null);
  const [viewingStudentAttendance, setViewingStudentAttendance] = useState(null);
  const [attendanceRows, setAttendanceRows] = useState([]);

  const [form, setForm] = useState({
    studentId: "",
    date: new Date().toISOString().split("T")[0],
    status: "NOT_MARKED",
  });

  const today = new Date().toISOString().split("T")[0];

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
      label: "Teachers",
      roles: ["ADMIN"],
    },
    {
      path: "/classes",
      icon: "🏫",
      label: "Classes",
      roles: ["ADMIN", "TEACHER"],
    },
    {
      path: "/subjects",
      icon: "📚",
      label: "Subjects",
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

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const requests = [
        api.get("/attendance"),
        api.get("/students"),
      ];

      const responses = await Promise.allSettled(requests);

      const attendanceResponse = responses[0];
      const studentsResponse = responses[1];

      if (attendanceResponse.status === "fulfilled") {
        const data = attendanceResponse.value.data;

        setAttendance(
          data.attendance ||
            data.attendances ||
            []
        );
      }

      if (studentsResponse.status === "fulfilled") {
        setStudents(
          studentsResponse.value.data.students || []
        );
      }

      if (
        attendanceResponse.status === "rejected" &&
        studentsResponse.status === "rejected"
      ) {
        throw attendanceResponse.reason;
      }
    } catch (err) {
      console.error("Attendance loading error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to load attendance records."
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
      studentId: "",
      date: new Date().toISOString().split("T")[0],
      status: "NOT_MARKED",
    });

    setAttendanceRows([]);
    setAttendanceSearch("");
    setEditingAttendance(null);
  };

  const openCreateForm = () => {
    resetForm();
    setError("");

    const rows = students.map((student) => ({
      studentId: student.id,
      name: student.user?.name || "Unknown Student",
      parentName: student.parentName || "—",
      rollNumber: student.rollNumber || "—",
      status: "NOT_MARKED",
    }));

    setAttendanceRows(rows);
    setShowForm(true);
  };

  const filteredAttendanceRows = useMemo(() => {
    const query = attendanceSearch.trim().toLowerCase();

    if (!query) return attendanceRows;

    return attendanceRows.filter((row) =>
      [row.name, row.parentName, row.rollNumber]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [attendanceRows, attendanceSearch]);

  const openEditForm = (record) => {
    setEditingAttendance(record);

    setForm({
      studentId:
        record.studentId ||
        record.student?.id ||
        "",
      date: record.date
        ? new Date(record.date)
            .toISOString()
            .split("T")[0]
        : "",
      status: record.status || "NOT_MARKED",
    });

    setError("");
    setShowForm(true);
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

    if (!form.date) {
      setError("Please select attendance date.");
      return;
    }

    if (editingAttendance) {
      try {
        setSaving(true);
        setError("");

        const payload = {
          studentId: Number(form.studentId),
          date: form.date,
          status: form.status,
        };

        await api.put(
          `/attendance/${editingAttendance.id}`,
          payload
        );

        await loadData();
        setShowForm(false);
        resetForm();
      } catch (err) {
        console.error("Save attendance error:", err);

        setError(
          err.response?.data?.message ||
            "Unable to save attendance."
        );
      } finally {
        setSaving(false);
      }

      return;
    }

    if (!attendanceRows.length) {
      setError("No student rows available to record.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const failures = [];

      for (const row of attendanceRows) {
        try {
          await api.post("/attendance", {
            studentId: Number(row.studentId),
            date: form.date,
            status: row.status,
          });
        } catch (err) {
          const message =
            err.response?.data?.message ||
            "Unable to save attendance";

          failures.push(
            `${row.name || "Student"}: ${message}`
          );
        }
      }

      await loadData();

      if (failures.length > 0) {
        setError(
          failures.slice(0, 3).join(" | ")
        );
      } else {
        setShowForm(false);
        resetForm();
      }
    } catch (err) {
      console.error("Save attendance error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to save attendance."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (record) => {
    const studentName =
      record.student?.user?.name ||
      "this attendance record";

    const confirmed = window.confirm(
      `Are you sure you want to delete attendance for ${studentName}?`
    );

    if (!confirmed) return;

    try {
      setError("");

      await api.delete(
        `/attendance/${record.id}`
      );

      await loadData();
    } catch (err) {
      console.error("Delete attendance error:", err);

      setError(
        err.response?.data?.message ||
          "Unable to delete attendance."
      );
    }
  };

  const filteredAttendance = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return attendance;
    }

    return attendance.filter((record) => {
      const name =
        record.student?.user?.name?.toLowerCase() ||
        "";

      const email =
        record.student?.user?.email?.toLowerCase() ||
        "";

      const roll =
        record.student?.rollNumber?.toLowerCase() ||
        "";

      const status =
        record.status?.toLowerCase() || "";

      return (
        name.includes(query) ||
        email.includes(query) ||
        roll.includes(query) ||
        status.includes(query)
      );
    });
  }, [attendance, search]);

  const attendanceSummary = useMemo(() => {
    const summaryMap = new Map();

    attendance.forEach((record) => {
      const studentId =
        record.studentId ?? record.student?.id;

      if (!studentId) return;

      const studentName =
        record.student?.user?.name ||
        record.student?.name ||
        "Unknown Student";

      const rollNumber =
        record.student?.rollNumber || "—";

      const parentName =
        record.student?.parentName || "—";

      if (!summaryMap.has(studentId)) {
        summaryMap.set(studentId, {
          studentId,
          name: studentName,
          parentName,
          rollNumber,
          present: 0,
          absent: 0,
          late: 0,
          excused: 0,
          notMarked: 0,
        });
      }

      const summary = summaryMap.get(studentId);

      if (record.status === "NOT_MARKED") {
        summary.notMarked += 1;
      } else if (record.status === "PRESENT") {
        summary.present += 1;
      } else if (record.status === "ABSENT") {
        summary.absent += 1;
      } else if (record.status === "LATE") {
        summary.late += 1;
      } else if (record.status === "EXCUSED") {
        summary.excused += 1;
      }
    });

    return [...summaryMap.values()].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [attendance]);

  const filteredAttendanceSummary = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return attendanceSummary;

    return attendanceSummary.filter((item) =>
      [item.name, item.rollNumber, item.parentName]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [attendanceSummary, search]);

  const openStudentAttendanceView = (studentId) => {
    const records = attendance
      .filter(
        (record) =>
          (record.studentId ?? record.student?.id) === studentId
      )
      .sort((a, b) => new Date(b.date) - new Date(a.date));

    const student = records[0]?.student ||
      students.find((item) => item.id === studentId);

    const totals = records.reduce(
      (summary, record) => {
        const key = record.status === "NOT_MARKED"
          ? "notMarked"
          : record.status?.toLowerCase();

        if (Object.prototype.hasOwnProperty.call(summary, key)) {
          summary[key] += 1;
        }

        return summary;
      },
      {
        present: 0,
        absent: 0,
        late: 0,
        excused: 0,
        notMarked: 0,
      }
    );

    setViewingStudentAttendance({
      student,
      records,
      totals,
    });
  };

  const closeStudentAttendanceView = () => {
    setViewingStudentAttendance(null);
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "PRESENT":
        return "attendance-status present";

      case "NOT_MARKED":
        return "attendance-status not-marked";

      case "ABSENT":
        return "attendance-status absent";

      case "LATE":
        return "attendance-status late";

      case "EXCUSED":
        return "attendance-status excused";

      default:
        return "attendance-status";
    }
  };

  const getStudentName = (record) => {
    return (
      record.student?.user?.name ||
      "Unknown Student"
    );
  };

  const getStudentInitial = (record) => {
    return (
      getStudentName(record)
        ?.charAt(0)
        ?.toUpperCase() || "S"
    );
  };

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
            <h1>Attendance</h1>

            <p>
              Track and manage student attendance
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
          {/* HEADER */}

          <div className="page-heading">
            <div>
              <span className="hero-label">
                ATTENDANCE MANAGEMENT
              </span>

              <h2>{t("attendance")}</h2>

              <p>
                Record, update and monitor student
                attendance.
              </p>
            </div>

            {(user?.role === "ADMIN" ||
              user?.role === "TEACHER") && (
              <button
                className="primary-button"
                onClick={openCreateForm}
              >
                + Record Attendance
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

          {/* SUMMARY */}

          <div className="attendance-summary">
            <div className="attendance-summary-card">
              <div className="summary-icon blue">
                📝
              </div>

              <div>
                <span>Total Records</span>

                <strong>
                  {attendance.length}
                </strong>
              </div>
            </div>

            <div className="attendance-summary-card">
              <div className="summary-icon green">
                ✓
              </div>

              <div>
                <span>Present</span>

                <strong>
                  {
                    attendance.filter(
                      (item) =>
                        item.status === "PRESENT"
                    ).length
                  }
                </strong>
              </div>
            </div>

            <div className="attendance-summary-card">
              <div className="summary-icon red">
                !
              </div>

              <div>
                <span>Absent</span>

                <strong>
                  {
                    attendance.filter(
                      (item) =>
                        item.status === "ABSENT"
                    ).length
                  }
                </strong>
              </div>
            </div>

            <div className="attendance-summary-card">
              <div className="summary-icon orange">
                ⏱
              </div>

              <div>
                <span>Late</span>

                <strong>
                  {
                    attendance.filter(
                      (item) =>
                        item.status === "LATE"
                    ).length
                  }
                </strong>
              </div>
            </div>

            <div className="attendance-summary-card">
              <div className="summary-icon gray">
                —
              </div>

              <div>
                <span>Not Marked</span>

                <strong>
                  {attendance.filter(
                    (item) => item.status === "NOT_MARKED"
                  ).length}
                </strong>
              </div>
            </div>
          </div>

          <section className="students-panel">
            <div className="students-toolbar">
              <div>
                <h3>
                  Student Attendance Summary
                </h3>

                <p>
                  Complete attendance totals per student
                </p>
              </div>

              <div className="student-search">
                🔎

                <input
                  type="search"
                  placeholder="Search student or parent..."
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />
              </div>
            </div>

            {filteredAttendanceSummary.length === 0 ? (
              <div className="empty-state">
                <div>📊</div>

                <h3>
                  {search
                    ? "No students found"
                    : "No attendance summary available"}
                </h3>

                <p>
                  {search
                    ? "Try another search."
                    : "Record attendance first to see student totals."}
                </p>
              </div>
            ) : (
              <div className="table-wrapper">
                <table className="students-table">
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Roll</th>
                      <th>Present</th>
                      <th>Absent</th>
                      <th>Late</th>
                      <th>Excused</th>
                      <th>Not Marked</th>
                      <th>Total</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredAttendanceSummary.map((item) => (
                      <tr key={item.studentId}>
                        <td>{item.name}</td>
                        <td>
                          <span className="roll-badge">
                            {item.rollNumber}
                          </span>
                        </td>
                        <td>{item.present}</td>
                        <td>{item.absent}</td>
                        <td>{item.late}</td>
                        <td>{item.excused}</td>
                        <td>
                          {item.notMarked}
                        </td>
                        <td>
                          {item.present +
                            item.absent +
                            item.late +
                            item.excused +
                            item.notMarked}
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              className="view-button"
                              onClick={() =>
                                openStudentAttendanceView(item.studentId)
                              }
                            >
                              View
                            </button>
                            {(user?.role === "ADMIN" || user?.role === "TEACHER") && (
                              <button
                                className="edit-button"
                                onClick={() => {
                                  const record = attendance.find(
                                    (entry) =>
                                      (entry.studentId ?? entry.student?.id) === item.studentId
                                  );
                                  if (record) openEditForm(record);
                                }}
                              >
                                Edit
                              </button>
                            )}
                            {user?.role === "ADMIN" && (
                              <button
                                className="delete-button"
                                onClick={() => {
                                  const record = attendance.find(
                                    (entry) =>
                                      (entry.studentId ?? entry.student?.id) === item.studentId
                                  );
                                  if (record) handleDelete(record);
                                }}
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

          {/* DETAILED ATTENDANCE HISTORY IS AVAILABLE THROUGH VIEW */}

          {showAttendanceHistory && <section className="students-panel">
            <div className="students-toolbar">
              <div>
                <h3>
                  Attendance Records

                  <span className="count-badge">
                    {attendance.length}
                  </span>
                </h3>

                <p>
                  Student attendance history
                </p>
              </div>

              <div className="student-search">
                🔎

                <input
                  type="text"
                  placeholder="Search student..."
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
                  Loading attendance...
                </p>
              </div>
            ) : filteredAttendance.length ===
              0 ? (
              <div className="empty-state">
                <div>📝</div>

                <h3>
                  No attendance records found
                </h3>

                <p>
                  {search
                    ? "Try another search."
                    : "Start by recording student attendance."}
                </p>

                {!search &&
                  (user?.role === "ADMIN" ||
                    user?.role === "TEACHER") && (
                    <button
                      className="primary-button"
                      onClick={openCreateForm}
                    >
                      + Record Attendance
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
                      <th>Date</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredAttendance.map(
                      (record) => (
                        <tr key={record.id}>
                          <td>
                            <div className="student-name-cell">
                              <div className="student-avatar">
                                {getStudentInitial(
                                  record
                                )}
                              </div>

                              <div>
                                <strong>
                                  {getStudentName(
                                    record
                                  )}
                                </strong>

                                <small>
                                  {record.student
                                    ?.user
                                    ?.email ||
                                    "No email"}
                                </small>
                              </div>
                            </div>
                          </td>

                          <td>
                            <span className="roll-badge">
                              {record.student
                                ?.rollNumber ||
                                "—"}
                            </span>
                          </td>

                          <td>
                            {record.date
                              ? new Date(
                                  record.date
                                ).toLocaleDateString()
                              : "—"}
                          </td>

                          <td>
                            <span
                              className={getStatusClass(
                                record.status
                              )}
                            >
                              {record.status}
                            </span>
                          </td>

                          <td>
                            <div className="table-actions">
                              {(user?.role ===
                                "ADMIN" ||
                                user?.role ===
                                  "TEACHER") && (
                                <button
                                  className="edit-button"
                                  onClick={() =>
                                    openEditForm(
                                      record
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
                                      record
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
          </section>}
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
                  {editingAttendance
                    ? "Edit Attendance"
                    : "Record Attendance"}
                </h2>

                <p>
                  Enter the attendance information
                  below.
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
                  {editingAttendance
                    ? "Attendance Information"
                    : "Mark Attendance for the Selected Date"}
                </h3>

                <div className="form-grid">
                  {!editingAttendance && (
                    <div className="input-group full-width">
                      <label>
                        Date *
                      </label>

                      <input
                        type="date"
                        name="date"
                        value={form.date}
                        max={today}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  )}

                  {editingAttendance && (
                    <>
                      <div className="input-group full-width">
                        <label>
                          Student *
                        </label>

                        <select
                          name="studentId"
                          value={form.studentId}
                          onChange={handleChange}
                          required
                        >
                          <option value="">
                            Select student
                          </option>

                          {students.map((student) => (
                            <option
                              key={student.id}
                              value={student.id}
                            >
                              {student.user?.name ||
                                "Unknown Student"}{" "}
                              —{" "}
                              {student.rollNumber}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="input-group">
                        <label>
                          Date *
                        </label>

                        <input
                          type="date"
                          name="date"
                          value={form.date}
                          max={today}
                          onChange={handleChange}
                          required
                        />
                      </div>

                      <div className="input-group">
                        <label>
                          Status *
                        </label>

                        <select
                          name="status"
                          value={form.status}
                          onChange={handleChange}
                          required
                        >
                            <option value="NOT_MARKED">
                              Not Marked
                            </option>

                            <option value="PRESENT">
                            Present
                          </option>

                          <option value="ABSENT">
                            Absent
                          </option>

                          <option value="LATE">
                            Late
                          </option>

                          <option value="EXCUSED">
                            Excused
                          </option>
                        </select>
                      </div>

                    </>
                  )}

                  {!editingAttendance && attendanceRows.length > 0 && (
                    <div className="input-group full-width">
                      <label>
                        Search Student
                      </label>

                      <input
                        type="search"
                        value={attendanceSearch}
                        onChange={(event) =>
                          setAttendanceSearch(event.target.value)
                        }
                        placeholder="Search by student name, roll number or parent name"
                      />

                      <table className="students-table">
                        <thead>
                          <tr>
                            <th>Student</th>
                            <th>Parent Name</th>
                            <th>Roll</th>
                            <th>Status</th>
                          </tr>
                        </thead>

                        <tbody>
                          {filteredAttendanceRows.map((row) => (
                            <tr key={row.studentId}>
                              <td>{row.name}</td>

                              <td>{row.parentName}</td>

                              <td>{row.rollNumber}</td>

                              <td>
                                <div className="attendance-status-options">
                                  {["NOT_MARKED", "PRESENT", "ABSENT", "LATE", "EXCUSED"].map((status) => (
                                    <label key={status} className="attendance-status-option">
                                      <input
                                        type="radio"
                                        name={`attendance-${row.studentId}`}
                                        value={status}
                                        checked={row.status === status}
                                        onChange={(event) => {
                                          const value = event.target.value;
                                          setAttendanceRows((previous) =>
                                            previous.map((item) =>
                                              item.studentId === row.studentId
                                                ? { ...item, status: value }
                                                : item
                                            )
                                          );
                                        }}
                                      />
                                      <span>{status === "NOT_MARKED" ? "Not Marked" : status.charAt(0) + status.slice(1).toLowerCase()}</span>
                                    </label>
                                  ))}
                                </div>
                              </td>
                            </tr>
                          ))}
                          {filteredAttendanceRows.length === 0 && (
                            <tr>
                              <td colSpan="4">
                                No students found.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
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
                    : editingAttendance
                    ? "Update Attendance"
                    : "Save Attendance"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {viewingStudentAttendance && (
        <div
          className="modal-backdrop"
          onMouseDown={closeStudentAttendanceView}
        >
          <div
            className="student-modal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <span className="hero-label">ATTENDANCE DETAILS</span>
                <h2>
                  {viewingStudentAttendance.student?.user?.name ||
                    "Student attendance"}
                </h2>
                <p>
                  Roll: {viewingStudentAttendance.student?.rollNumber || "—"}
                  {viewingStudentAttendance.student?.parentName
                    ? ` | Parent: ${viewingStudentAttendance.student.parentName}`
                    : ""}
                </p>
              </div>

              <button
                className="modal-close"
                type="button"
                onClick={closeStudentAttendanceView}
              >
                ×
              </button>
            </div>

            <div className="attendance-summary">
              <div className="attendance-summary-card">
                <div className="summary-icon blue">✓</div>
                <div>
                  <span>Total Present</span>
                  <strong>{viewingStudentAttendance.totals.present}</strong>
                </div>
              </div>
              <div className="attendance-summary-card">
                <div className="summary-icon red">!</div>
                <div>
                  <span>Total Absent</span>
                  <strong>{viewingStudentAttendance.totals.absent}</strong>
                </div>
              </div>
              <div className="attendance-summary-card">
                <div className="summary-icon orange">⏱</div>
                <div>
                  <span>Total Late</span>
                  <strong>{viewingStudentAttendance.totals.late}</strong>
                </div>
              </div>
              <div className="attendance-summary-card">
                <div className="summary-icon blue">E</div>
                <div>
                  <span>Total Excused</span>
                  <strong>{viewingStudentAttendance.totals.excused}</strong>
                </div>
              </div>
              <div className="attendance-summary-card">
                <div className="summary-icon gray">—</div>
                <div>
                  <span>Total Not Marked</span>
                  <strong>{viewingStudentAttendance.totals.notMarked}</strong>
                </div>
              </div>
            </div>

            <div className="table-wrapper">
              <table className="students-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {viewingStudentAttendance.records.length ? (
                    viewingStudentAttendance.records.map((record) => (
                      <tr key={record.id}>
                        <td>
                          {record.date
                            ? new Date(record.date).toLocaleDateString()
                            : "—"}
                        </td>
                        <td>
                          <span className={getStatusClass(record.status)}>
                            {record.status === "NOT_MARKED"
                              ? "Not Marked"
                              : record.status}
                          </span>
                        </td>
                        <td>
                          <div className="table-actions">
                            {(user?.role === "ADMIN" || user?.role === "TEACHER") && (
                              <button
                                className="edit-button"
                                type="button"
                                onClick={() => {
                                  closeStudentAttendanceView();
                                  openEditForm(record);
                                }}
                              >
                                Edit
                              </button>
                            )}
                            {user?.role === "ADMIN" && (
                              <button
                                className="delete-button"
                                type="button"
                                onClick={() => handleDelete(record)}
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3">No attendance records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={closeStudentAttendanceView}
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

export default Attendance;