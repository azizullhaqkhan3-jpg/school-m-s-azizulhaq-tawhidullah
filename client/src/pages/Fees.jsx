import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

function Fees() {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [fees, setFees] = useState([]);
  const [students, setStudents] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [showModal, setShowModal] = useState(false);
  const [editingFee, setEditingFee] = useState(null);
  const [viewingFee, setViewingFee] = useState(null);
  const [feeEntryRows, setFeeEntryRows] = useState([]);

  const [form, setForm] = useState({
    studentId: "",
    feeType: "",
    amount: "",
    paidAmount: "0",
    dueDate: "",
    description: "",
  });

  // =====================================================
  // LOAD DATA
  // =====================================================

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const responses = await Promise.allSettled([
        api.get("/fees"),
        api.get("/students"),
      ]);

      const feeResponse = responses[0];
      const studentResponse = responses[1];

      // ================================
      // FEES
      // ================================

      if (feeResponse.status === "fulfilled") {
        const data = feeResponse.value?.data || {};

        const loadedFees =
          data.fees ||
          data.data ||
          [];

        setFees(
          Array.isArray(loadedFees)
            ? loadedFees
            : []
        );
      } else {
        throw (
          feeResponse.reason ||
          new Error("Unable to load fees.")
        );
      }

      // ================================
      // STUDENTS
      // ================================

      if (studentResponse.status === "fulfilled") {
        const data =
          studentResponse.value?.data || {};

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
    } catch (err) {
      console.error(
        "Fees load error:",
        err
      );

      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to load fees."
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
  // HELPERS
  // =====================================================

  const getStudentName = (fee) => {
    return (
      fee.student?.user?.name ||
      fee.student?.name ||
      "Unknown Student"
    );
  };

  const getStudentEmail = (fee) => {
    return (
      fee.student?.user?.email ||
      fee.student?.email ||
      "No email"
    );
  };

  const getFatherName = (fee) => {
    return fee.student?.parentName || "—";
  };

  const getClassName = (fee) => {
    return (
      fee.student?.class?.name ||
      "No class"
    );
  };

  const getSectionName = (fee) => {
    return (
      fee.student?.section?.name ||
      "No section"
    );
  };

  const getAmount = (fee) => {
    return Number(fee.amount || 0);
  };

  const getPaidAmount = (fee) => {
    return Number(fee.paidAmount || 0);
  };

  const getRemainingAmount = (fee) => {
    return Math.max(
      getAmount(fee) -
        getPaidAmount(fee),
      0
    );
  };

  const getStatus = (fee) => {
    return (
      fee.status ||
      "PENDING"
    );
  };

  const formatAmount = (amount) => {
    return Number(amount || 0).toLocaleString();
  };

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate =
      new Date(date);

    if (
      Number.isNaN(
        parsedDate.getTime()
      )
    ) {
      return "—";
    }

    return parsedDate.toLocaleDateString();
  };

  const getStatusClass = (status) => {
    switch (status) {
      case "PAID":
        return "fee-status-paid";

      case "PARTIAL":
        return "fee-status-partial";

      case "OVERDUE":
        return "fee-status-overdue";

      default:
        return "fee-status-pending";
    }
  };

  // =====================================================
  // STATISTICS
  // =====================================================

  const statistics = useMemo(() => {
    const totalAmount = fees.reduce(
      (sum, fee) =>
        sum + getAmount(fee),
      0
    );

    const totalPaid = fees.reduce(
      (sum, fee) =>
        sum + getPaidAmount(fee),
      0
    );

    const totalRemaining = fees.reduce(
      (sum, fee) =>
        sum + getRemainingAmount(fee),
      0
    );

    const paidCount = fees.filter(
      (fee) =>
        getStatus(fee) === "PAID"
    ).length;

    const pendingCount = fees.filter(
      (fee) =>
        getStatus(fee) === "PENDING"
    ).length;

    const partialCount = fees.filter(
      (fee) =>
        getStatus(fee) === "PARTIAL"
    ).length;

    const overdueCount = fees.filter(
      (fee) =>
        getStatus(fee) === "OVERDUE"
    ).length;

    return {
      totalAmount,
      totalPaid,
      totalRemaining,
      paidCount,
      pendingCount,
      partialCount,
      overdueCount,
    };
  }, [fees]);

  // =====================================================
  // FORM
  // =====================================================

  const resetForm = () => {
    setForm({
      studentId: "",
      feeType: "",
      amount: "",
      paidAmount: "0",
      dueDate: "",
      description: "",
    });

    setEditingFee(null);
  };

  const openCreateModal = (studentId = "") => {
    setError("");
    setSuccess("");

    resetForm();

    setFeeEntryRows(
      students.map((student) => ({
        studentId: student.id,
        name: student.user?.name || student.name || "Unknown Student",
        fatherName: student.parentName || "—",
        feeType: "",
        amount: "",
        paidAmount: "0",
        dueDate: "",
        description: "",
      }))
    );

    if (studentId) {
      setForm((previous) => ({
        ...previous,
        studentId: String(studentId),
      }));
    }

    setShowModal(true);
  };

  const openEditModal = (fee) => {
    setError("");
    setSuccess("");

    setEditingFee(fee);
    setFeeEntryRows([]);

    setForm({
      studentId:
        fee.studentId?.toString() ||
        fee.student?.id?.toString() ||
        "",

      feeType:
        fee.feeType || "",

      amount:
        fee.amount?.toString() ||
        "",

      paidAmount:
        fee.paidAmount?.toString() ||
        "0",

      dueDate: fee.dueDate
        ? new Date(fee.dueDate)
            .toISOString()
            .split("T")[0]
        : "",

      description:
        fee.description || "",
    });

    setShowModal(true);
  };

  const openViewModal = (fee) => {
    setViewingFee(fee);
  };

  const closeViewModal = () => {
    setViewingFee(null);
  };

  const closeModal = () => {
    if (saving) return;

    setShowModal(false);
    resetForm();
    setFeeEntryRows([]);
  };

  const handleChange = (event) => {
    const {
      name,
      value,
    } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const updateFeeEntryRow = (studentId, field, value) => {
    setFeeEntryRows((previous) =>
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

    if (!editingFee) {
      const rowsToSave = feeEntryRows.filter(
        (row) =>
          row.feeType.trim() ||
          row.amount !== "" ||
          row.paidAmount !== "0" ||
          row.dueDate
      );

      if (rowsToSave.length === 0) {
        setError("Enter fee information for at least one student.");
        return;
      }

      const failures = [];
      let savedCount = 0;

      try {
        setSaving(true);

        for (const row of rowsToSave) {
          const amount = Number(row.amount);
          const paidAmount = row.paidAmount === ""
            ? 0
            : Number(row.paidAmount);

          if (!row.feeType.trim() || !Number.isFinite(amount) || amount <= 0) {
            failures.push(`${row.name}: fee type and a valid amount are required`);
            continue;
          }

          if (!Number.isFinite(paidAmount) || paidAmount < 0 || paidAmount > amount) {
            failures.push(`${row.name}: paid amount is invalid`);
            continue;
          }

          if (!row.dueDate) {
            failures.push(`${row.name}: due date is required`);
            continue;
          }

          try {
            await api.post("/fees", {
              studentId: Number(row.studentId),
              feeType: row.feeType.trim(),
              amount,
              paidAmount,
              dueDate: row.dueDate,
              description: row.description.trim() || null,
            });
            savedCount += 1;
          } catch (err) {
            failures.push(
              `${row.name}: ${err.response?.data?.message || "Unable to save fee"}`
            );
          }
        }

        await loadData();

        if (failures.length) {
          setError(failures.slice(0, 5).join(" | "));
        }

        if (savedCount > 0) {
          setSuccess(`${savedCount} fee record(s) created successfully.`);
        }

        if (savedCount > 0 && failures.length === 0) {
          setShowModal(false);
          resetForm();
          setFeeEntryRows([]);
        }
      } catch (err) {
        setError(err.response?.data?.message || "Unable to save fees.");
      } finally {
        setSaving(false);
      }

      return;
    }

    // Student
    if (!form.studentId) {
      setError(
        "Please select a student."
      );
      return;
    }

    // Fee Type
    if (!form.feeType.trim()) {
      setError(
        "Please enter the fee type."
      );
      return;
    }

    // Amount
    if (form.amount === "") {
      setError(
        "Amount is required."
      );
      return;
    }

    const amount =
      Number(form.amount);

    if (
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setError(
        "Amount must be greater than 0."
      );
      return;
    }

    // Paid Amount
    const paidAmount =
      form.paidAmount === ""
        ? 0
        : Number(form.paidAmount);

    if (
      !Number.isFinite(
        paidAmount
      ) ||
      paidAmount < 0
    ) {
      setError(
        "Paid amount must be a valid number."
      );
      return;
    }

    if (paidAmount > amount) {
      setError(
        "Paid amount cannot be greater than total amount."
      );
      return;
    }

    // Due Date
    if (!form.dueDate) {
      setError(
        "Please select a due date."
      );
      return;
    }

    try {
      setSaving(true);

      const payload = {
        studentId:
          Number(form.studentId),

        feeType:
          form.feeType.trim(),

        amount,

        paidAmount,

        dueDate:
          form.dueDate,

        description:
          form.description.trim() ||
          null,
      };

      // ================================
      // UPDATE
      // ================================

      if (editingFee) {
        await api.put(
          `/fees/${editingFee.id}`,
          {
            feeType:
              payload.feeType,

            amount:
              payload.amount,

            paidAmount:
              payload.paidAmount,

            dueDate:
              payload.dueDate,

            description:
              payload.description,
          }
        );

        setSuccess(
          "Fee updated successfully."
        );
      }

      // ================================
      // CREATE
      // ================================

      else {
        await api.post(
          "/fees",
          payload
        );

        setSuccess(
          "Fee created successfully."
        );
      }

      await loadData();

      setShowModal(false);
      resetForm();
    } catch (err) {
      console.error(
        "Save fee error:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Unable to save fee."
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // DELETE
  // =====================================================

  const handleDelete = async (fee) => {
    if (user?.role !== "ADMIN") {
      setError(
        "Only administrators can delete fees."
      );

      return;
    }

    const studentName =
      getStudentName(fee);

    const confirmed =
      window.confirm(
        `Are you sure you want to delete the fee of ${studentName}?`
      );

    if (!confirmed) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      await api.delete(
        `/fees/${fee.id}`
      );

      setSuccess(
        "Fee deleted successfully."
      );

      await loadData();
    } catch (err) {
      console.error(
        "Delete fee error:",
        err
      );

      setError(
        err.response?.data?.message ||
          "Unable to delete fee."
      );
    }
  };

  // =====================================================
  // SEARCH + FILTER
  // =====================================================

  const filteredFees = useMemo(() => {
    const query =
      search.trim().toLowerCase();

    return fees.filter((fee) => {
      const studentName =
        getStudentName(fee)
          .toLowerCase();

      const email =
        getStudentEmail(fee)
          .toLowerCase();

      const feeType =
        String(
          fee.feeType || ""
        ).toLowerCase();

      const status =
        getStatus(fee)
          .toLowerCase();

      const matchesSearch =
        !query ||
        studentName.includes(
          query
        ) ||
        email.includes(query) ||
        feeType.includes(query) ||
        status.includes(query);

      const matchesStatus =
        statusFilter === "ALL" ||
        getStatus(fee) === statusFilter;

      return (
        matchesSearch &&
        matchesStatus
      );
      });
      }, [fees, search, statusFilter]);

  // =====================================================
  // MENU
  // =====================================================

  const menuItems = [
    {
      path: "/dashboard",
      label: "Dashboard",
      icon: "▦",
      roles: [
        "ADMIN",
        "TEACHER",
        "STUDENT",
      ],
    },

    {
      path: "/students",
      label: "Students",
      icon: "🎓",
      roles: [
        "ADMIN",
        "TEACHER",
      ],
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
      roles: [
        "ADMIN",
        "TEACHER",
      ],
    },

    {
      path: "/subjects",
      label: "Subjects",
      icon: "📚",
      roles: [
        "ADMIN",
        "TEACHER",
      ],
    },

    {
      path: "/attendance",
      label: "Attendance",
      icon: "📋",
      roles: [
        "ADMIN",
        "TEACHER",
        "STUDENT",
      ],
    },

    {
      path: "/exams",
      label: "Examinations",
      icon: "📝",
      roles: [
        "ADMIN",
        "TEACHER",
        "STUDENT",
      ],
    },

    {
      path: "/results",
      label: "Results",
      icon: "📊",
      roles: [
        "ADMIN",
        "TEACHER",
        "STUDENT",
      ],
    },

    {
      path: "/fees",
      label: "Fees",
      icon: "💳",
      roles: [
        "ADMIN",
        "STUDENT",
      ],
    },

    {
      path: "/reports",
      label: "Reports",
      icon: "📈",
      roles: [
        "ADMIN",
        "TEACHER",
      ],
    },
  ];

  const visibleMenuItems =
    menuItems.filter((item) =>
      item.roles.includes(
        user?.role
      )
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
                key={
                  item.path
                }
                to={
                  item.path
                }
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
            <h1>Fees</h1>

            <p>
              Manage student fees and payments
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
                FEE MANAGEMENT
              </span>

              <h2>
                Student Fees
              </h2>

              <p>
                Manage tuition fees, payments and outstanding balances.
              </p>

            </div>

            {user?.role ===
              "ADMIN" && (

              <button
                className="primary-button"
                onClick={
                  openCreateModal
                }
              >
                + Add Fee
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

          {/* =====================================================
              STATISTICS
          ===================================================== */}

          <div className="stats-grid">

            <div className="stat-card">

              <div className="stat-icon">
                💰
              </div>

              <div>

                <span>
                  Total Fees
                </span>

                <strong>
                  {formatAmount(
                    statistics.totalAmount
                  )}
                </strong>

              </div>

            </div>

            <div className="stat-card">

              <div className="stat-icon">
                ✅
              </div>

              <div>

                <span>
                  Total Paid
                </span>

                <strong>
                  {formatAmount(
                    statistics.totalPaid
                  )}
                </strong>

              </div>

            </div>

            <div className="stat-card">

              <div className="stat-icon">
                ⏳
              </div>

              <div>

                <span>
                  Remaining
                </span>

                <strong>
                  {formatAmount(
                    statistics.totalRemaining
                  )}
                </strong>

              </div>

            </div>

            <div className="stat-card">

              <div className="stat-icon">
                ⚠️
              </div>

              <div>

                <span>
                  Overdue
                </span>

                <strong>
                  {
                    statistics.overdueCount
                  }
                </strong>

              </div>

            </div>

          </div>

          {/* =====================================================
              FEES PANEL
          ===================================================== */}

          <section className="students-panel">

            <div className="students-toolbar">

              <div>

                <h3>

                  All Fees

                  <span className="count-badge">
                    {fees.length}
                  </span>

                </h3>

              </div>

              <div className="student-search">

                🔎

                <input
                  type="text"
                  placeholder="Search fees..."
                  value={
                    search
                  }
                  onChange={(
                    event
                  ) =>
                    setSearch(
                      event.target.value
                    )
                  }
                />

              </div>

            </div>

            {/* FILTERS */}

            <div
              style={{
                display: "flex",
                gap: "10px",
                flexWrap:
                  "wrap",
                padding:
                  "0 24px 20px",
              }}
            >

              {[
                "ALL",
                "PAID",
                "PARTIAL",
                "PENDING",
                "OVERDUE",
              ].map(
                (status) => (

                  <button
                    key={
                      status
                    }
                    type="button"
                    className={
                      statusFilter ===
                      status
                        ? "primary-button"
                        : "cancel-button"
                    }
                    onClick={() =>
                      setStatusFilter(
                        status
                      )
                    }
                  >

                    {status ===
                    "ALL"
                      ? "All"
                      : status}

                  </button>

                )
              )}

            </div>

            {/* LOADING */}

            {loading ? (

              <div className="table-loading">

                <div className="loader"></div>

                <p>
                  Loading fees...
                </p>

              </div>

            ) : filteredFees.length ===
              0 ? (

              /* EMPTY */

              <div className="empty-state">

                <div>
                  💳
                </div>

                <h3>
                  No fees found
                </h3>

                <p>
                  {search ||
                  statusFilter !==
                    "ALL"
                    ? "Try changing your search or filter."
                    : "Start by adding the first student fee."}
                </p>

                {!search &&
                  statusFilter ===
                    "ALL" &&
                  user?.role ===
                    "ADMIN" && (

                    <button
                      className="primary-button"
                      onClick={
                        openCreateModal
                      }
                    >
                      + Add Fee
                    </button>

                  )}

              </div>

            ) : (

              /* TABLE */

              <div className="table-wrapper">

                <table className="students-table">

                  <thead>

                    <tr>

                      <th>
                        Student
                      </th>

                      <th>
                        Class
                      </th>

                      <th>
                        Fee Type
                      </th>

                      <th>
                        Amount
                      </th>

                      <th>
                        Paid
                      </th>

                      <th>
                        Remaining
                      </th>

                      <th>
                        Due Date
                      </th>

                      <th>
                        Status
                      </th>

                      {user?.role ===
                        "ADMIN" && (
                        <th>
                          Actions
                        </th>
                      )}

                    </tr>

                  </thead>

                  <tbody>

                    {filteredFees.map(
                      (fee) => (

                        <tr
                          key={
                            fee.id
                          }
                        >

                          {/* STUDENT */}

                          <td>

                            <div className="student-name-cell">

                              <div className="student-avatar">

                                {getStudentName(
                                  fee
                                )
                                  .charAt(
                                    0
                                  )
                                  .toUpperCase()}

                              </div>

                              <div>

                                <strong>
                                  {getStudentName(
                                    fee
                                  )}
                                </strong>

                                <small>
                                  {getStudentEmail(
                                    fee
                                  )}
                                </small>

                              </div>

                            </div>

                          </td>

                          {/* CLASS */}

                          <td>

                            <strong>
                              {getClassName(
                                fee
                              )}
                            </strong>

                            <small
                              style={{
                                display:
                                  "block",
                                marginTop:
                                  "4px",
                                color:
                                  "#667085",
                              }}
                            >
                              {getSectionName(
                                fee
                              )}
                            </small>

                          </td>

                          {/* FEE TYPE */}

                          <td>

                            <strong>
                              {fee.feeType}
                            </strong>

                          </td>

                          {/* AMOUNT */}

                          <td>

                            <strong>
                              {formatAmount(getAmount(fee))}
                            </strong>

                          </td>

                          {/* PAID */}

                          <td>

                            <strong>
                              {formatAmount(getPaidAmount(fee))}
                            </strong>

                          </td>

                          {/* REMAINING */}

                          <td>

                            <strong>
                              {formatAmount(getRemainingAmount(fee))}
                            </strong>

                          </td>

                          {/* DUE DATE */}

                          <td>
                            {formatDate(fee.dueDate)}
                          </td>

                          {/* STATUS */}

                          <td>

                            <span
                              className={`grade-badge ${getStatusClass(
                                getStatus(
                                  fee
                                )
                              )}`}
                            >
                              {getStatus(fee)}
                            </span>

                          </td>

                          {/* ACTIONS */}

                          {user?.role === "ADMIN" && (

                            <td>

                              <div className="table-actions">

                                <button
                                  className="view-button"
                                  type="button"
                                  onClick={() => openViewModal(fee)}
                                >
                                  View
                                </button>

                                <button
                                  className="edit-button"
                                  onClick={() => openEditModal(fee)}
                                >
                                  Edit
                                </button>

                                <button
                                  className="delete-button"
                                  onClick={() => handleDelete(fee)}
                                >
                                  Delete
                                </button>

                              </div>

                            </td>

                          )}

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

                  {editingFee
                    ? "Edit Fee"
                    : "Add New Fee"}

                </h2>

                <p>
                  Enter student fee and payment information.
                </p>

              </div>

              <button
                className="modal-close"
                onClick={
                  closeModal
                }
                disabled={
                  saving
                }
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
                  Fee Information
                </h3>

                {!editingFee && (
                  <div className="fee-entry-table-wrapper">
                    <table className="students-table fee-entry-table">
                      <thead>
                        <tr>
                          <th>Student</th>
                          <th>Father Name</th>
                          <th>Fee Type</th>
                          <th>Amount</th>
                          <th>Paid Amount</th>
                          <th>Due Date</th>
                          <th>Description</th>
                        </tr>
                      </thead>
                      <tbody>
                        {feeEntryRows.map((row) => (
                          <tr key={row.studentId}>
                            <td>
                              <strong>{row.name}</strong>
                            </td>
                            <td>{row.fatherName}</td>
                            <td>
                              <input
                                type="text"
                                value={row.feeType}
                                placeholder="Fee type"
                                onChange={(event) =>
                                  updateFeeEntryRow(row.studentId, "feeType", event.target.value)
                                }
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={row.amount}
                                placeholder="Amount"
                                onChange={(event) =>
                                  updateFeeEntryRow(row.studentId, "amount", event.target.value)
                                }
                              />
                            </td>
                            <td>
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={row.paidAmount}
                                onChange={(event) =>
                                  updateFeeEntryRow(row.studentId, "paidAmount", event.target.value)
                                }
                              />
                            </td>
                            <td>
                              <input
                                type="date"
                                value={row.dueDate}
                                onChange={(event) =>
                                  updateFeeEntryRow(row.studentId, "dueDate", event.target.value)
                                }
                              />
                            </td>
                            <td>
                              <input
                                type="text"
                                value={row.description}
                                placeholder="Optional"
                                onChange={(event) =>
                                  updateFeeEntryRow(row.studentId, "description", event.target.value)
                                }
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {editingFee && (
                <div className="form-grid">

                  {/* STUDENT */}

                  <div className="input-group">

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
                      disabled={
                        Boolean(
                          editingFee
                        )
                      }
                    >

                      <option value="">
                        Select student
                      </option>

                      {students.map(
                        (
                          student
                        ) => (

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

                  </div>

                  {/* FEE TYPE */}

                  <div className="input-group">

                    <label>
                      Fee Type *
                    </label>

                    <input
                      type="text"
                      name="feeType"
                      value={
                        form.feeType
                      }
                      onChange={
                        handleChange
                      }
                      required
                      placeholder="e.g. Monthly Tuition"
                    />

                  </div>

                  {/* AMOUNT */}

                  <div className="input-group">

                    <label>
                      Total Amount *
                    </label>

                    <input
                      type="number"
                      name="amount"
                      value={
                        form.amount
                      }
                      onChange={
                        handleChange
                      }
                      min="0.01"
                      step="0.01"
                      required
                      placeholder="e.g. 5000"
                    />

                  </div>

                  {/* PAID */}

                  <div className="input-group">

                    <label>
                      Paid Amount
                    </label>

                    <input
                      type="number"
                      name="paidAmount"
                      value={
                        form.paidAmount
                      }
                      onChange={
                        handleChange
                      }
                      min="0"
                      step="0.01"
                      placeholder="0"
                    />

                  </div>

                  {/* DUE DATE */}

                  <div className="input-group">

                    <label>
                      Due Date *
                    </label>

                    <input
                      type="date"
                      name="dueDate"
                      value={
                        form.dueDate
                      }
                      onChange={
                        handleChange
                      }
                      required
                    />

                  </div>

                  {/* DESCRIPTION */}

                  <div className="input-group">

                    <label>
                      Description
                    </label>

                    <input
                      type="text"
                      name="description"
                      value={
                        form.description
                      }
                      onChange={
                        handleChange
                      }
                      placeholder="Optional description"
                    />

                  </div>

                </div>
                )}

              </div>

              {/* =====================================================
                  PAYMENT PREVIEW
              ===================================================== */}

              {editingFee && form.amount !== "" && (

                <div className="result-preview">

                  <h3>
                    Payment Preview
                  </h3>

                  <div className="result-preview-grid">

                    <div>

                      <span>
                        Total
                      </span>

                      <strong>
                        {formatAmount(
                          Number(
                            form.amount
                          )
                        )}
                      </strong>

                    </div>

                    <div>

                      <span>
                        Paid
                      </span>

                      <strong>
                        {formatAmount(
                          Number(
                            form.paidAmount ||
                              0
                          )
                        )}
                      </strong>

                    </div>

                    <div>

                      <span>
                        Remaining
                      </span>

                      <strong>
                        {formatAmount(
                          Math.max(
                            Number(
                              form.amount
                            ) -
                              Number(
                                form.paidAmount ||
                                  0
                              ),
                            0
                          )
                        )}
                      </strong>

                    </div>

                    <div>

                      <span>
                        Status
                      </span>

                      <strong>

                        {Number(
                          form.paidAmount ||
                            0
                        ) >=
                        Number(
                          form.amount
                        )
                          ? "PAID"
                          : Number(
                              form.paidAmount ||
                                0
                            ) > 0
                          ? "PARTIAL"
                          : form.dueDate &&
                            new Date(
                              form.dueDate
                            ) <
                              new Date()
                          ? "OVERDUE"
                          : "PENDING"}

                      </strong>

                    </div>

                  </div>

                </div>

              )}

              {/* ACTIONS */}

              <div className="modal-actions">

                <button
                  type="button"
                  className="cancel-button"
                  onClick={
                    closeModal
                  }
                  disabled={
                    saving
                  }
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-button"
                  disabled={
                    saving
                  }
                >

                  {saving
                    ? "Saving..."
                    : editingFee
                    ? "Update Fee"
                    : "Create Fee"}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {viewingFee && (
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
                <span className="modal-label">FEE DETAILS</span>
                <h2>{getStudentName(viewingFee)}</h2>
                <p>Student fee and payment information.</p>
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
              <div>
                <strong>Father Name</strong>
                <span>{getFatherName(viewingFee)}</span>
              </div>
              <div>
                <strong>Email</strong>
                <span>{getStudentEmail(viewingFee)}</span>
              </div>
              <div>
                <strong>Class</strong>
                <span>{getClassName(viewingFee)}</span>
              </div>
              <div>
                <strong>Section</strong>
                <span>{getSectionName(viewingFee)}</span>
              </div>
              <div>
                <strong>Fee Type</strong>
                <span>{viewingFee.feeType || "—"}</span>
              </div>
              <div>
                <strong>Due Date</strong>
                <span>{formatDate(viewingFee.dueDate)}</span>
              </div>
              <div>
                <strong>Total Amount</strong>
                <span>{formatAmount(getAmount(viewingFee))}</span>
              </div>
              <div>
                <strong>Paid Amount</strong>
                <span>{formatAmount(getPaidAmount(viewingFee))}</span>
              </div>
              <div>
                <strong>Remaining</strong>
                <span>{formatAmount(getRemainingAmount(viewingFee))}</span>
              </div>
              <div>
                <strong>Status</strong>
                <span>{getStatus(viewingFee)}</span>
              </div>
              <div className="detail-full-width">
                <strong>Description</strong>
                <span>{viewingFee.description || "—"}</span>
              </div>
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

export default Fees;