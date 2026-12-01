import { useEffect, useMemo, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function HomeworkSubmission() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [homework, setHomework] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [submissionHomework, setSubmissionHomework] = useState(null);
  const [submissionContent, setSubmissionContent] = useState("");
  const [submissionFile, setSubmissionFile] = useState(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    instructions: "",
    dueDate: "",
    classId: "",
  });

  const menuItems = [
    { path: "/dashboard", icon: "⌂", label: t("dashboard"), roles: ["ADMIN", "TEACHER", "STUDENT", "PARENT"] },
    { path: "/students", icon: "♙", label: t("students"), roles: ["ADMIN", "TEACHER"] },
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

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError("");

      const homeworkRes = await api.get("/homework");

      setHomework(homeworkRes.data.homeworks || []);

      if (user?.role !== "ADMIN" && user?.role !== "TEACHER") {
        setClasses([]);
        return;
      }

      const classesRes = await api.get("/classes");
      setClasses(classesRes.data.classes || []);
    } catch (err) {
      console.error("Load homework data error:", err);
      setError(err.response?.data?.message || "Unable to load homework.");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleCreateHomework = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");

      if (!form.title || !form.dueDate) {
        setError("Title and due date are required.");
        return;
      }

      await api.post("/homework", {
        title: form.title,
        description: form.description,
        instructions: form.instructions,
        dueDate: form.dueDate,
        classId: form.classId || null,
      });

      setShowForm(false);
      setForm({ title: "", description: "", instructions: "", dueDate: "", classId: "" });
      await loadData();
    } catch (err) {
      console.error("Create homework error:", err);
      setError(err.response?.data?.message || "Unable to create homework.");
    } finally {
      setSaving(false);
    }
  };

  const openSubmissionForm = (homeworkItem) => {
    setError("");
    setSubmissionHomework(homeworkItem);
    setSubmissionContent("");
    setSubmissionFile(null);
  };

  const closeSubmissionForm = () => {
    if (saving) return;

    setSubmissionHomework(null);
    setSubmissionContent("");
    setSubmissionFile(null);
  };

  const handleSubmitHomework = async (event) => {
    event.preventDefault();

    if (!submissionHomework) return;

    if (!submissionContent.trim() && !submissionFile) {
      setError("Please add a comment or choose a file before submitting.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const formData = new FormData();
      formData.append("content", submissionContent.trim());

      if (submissionFile) {
        formData.append("file", submissionFile);
      }

      await api.post(
        `/homework/${submissionHomework.id}/submit`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      await loadData();
      closeSubmissionForm();
    } catch (err) {
      console.error("Submit homework error:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Unable to submit homework."
      );
    } finally {
      setSaving(false);
    }
  };

  const filteredHomework = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return homework;

    return homework.filter((item) => {
      const title = item.title?.toLowerCase() || "";
      const description = item.description?.toLowerCase() || "";
      const className = item.class?.name?.toLowerCase() || "";
      return title.includes(query) || description.includes(query) || className.includes(query);
    });
  }, [homework, search]);

  const canManageHomework = user?.role === "ADMIN" || user?.role === "TEACHER";
  const getSubmissionFileUrl = (fileUrl) => {
    if (!fileUrl) return "";
    if (fileUrl.startsWith("http")) return fileUrl;

    return `http://localhost:5000${fileUrl}`;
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
              <h1>{t("homework")}</h1>
              <p>Assign, view and submit class tasks</p>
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
              <span className="welcome-small">ASSIGNMENTS</span>
              <h2>Homework Tracking</h2>
              <p>Keep all class assignments and student submissions in one place.</p>
            </div>
            <div className="welcome-decoration">📝</div>
          </section>

          <div className="section-heading" style={{ marginTop: "30px" }}>
            <div>
              <h2>Homework List</h2>
              <p>Shared tasks for students and teachers</p>
            </div>

            {canManageHomework && (
              <button className="primary-button" onClick={() => setShowForm((prev) => !prev)}>
                {showForm ? "Close" : "+ Add Homework"}
              </button>
            )}
          </div>

          {error && <div className="error-message">{error}</div>}

          {showForm && (
            <div className="form-card" style={{ marginBottom: "20px" }}>
              <h3>Create Homework</h3>
              <form onSubmit={handleCreateHomework} className="form-grid">
                <div className="form-group">
                  <label>Title</label>
                  <input name="title" value={form.title} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label>Due Date</label>
                  <input type="date" name="dueDate" value={form.dueDate} onChange={handleChange} />
                </div>

                <div className="form-group full-width">
                  <label>Description</label>
                  <textarea name="description" value={form.description} onChange={handleChange} rows={3} />
                </div>

                <div className="form-group full-width">
                  <label>Instructions</label>
                  <textarea name="instructions" value={form.instructions} onChange={handleChange} rows={3} />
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

                <div className="form-actions full-width">
                  <button type="button" className="secondary-button" onClick={() => setShowForm(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="primary-button" disabled={saving}>
                    {saving ? "Saving..." : "Create Homework"}
                  </button>
                </div>
              </form>
            </div>
          )}

          <div className="panel-toolbar" style={{ marginBottom: "18px" }}>
            <input
              type="text"
              className="search-input"
              placeholder="Search homework..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="loading-state">Loading homework...</div>
          ) : filteredHomework.length === 0 ? (
            <div className="empty-state">No homework assigned yet.</div>
          ) : (
            <div className="table-card">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Class</th>
                    <th>Due Date</th>
                    <th>Teacher</th>
                    <th>Submissions</th>
                    {canManageHomework && <th>Submission Details</th>}
                    {user?.role === "STUDENT" && <th>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredHomework.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.title}</strong>
                        <div className="table-subtext">{item.description || item.instructions || "No description"}</div>
                      </td>
                      <td>{item.class?.name || "—"}</td>
                      <td>{new Date(item.dueDate).toLocaleDateString()}</td>
                      <td>{item.teacher?.user?.name || "—"}</td>
                      <td>{item.submissions?.length || 0}</td>
                      {canManageHomework && (
                        <td>
                          {item.submissions?.length ? (
                            item.submissions.map((submission) => (
                              <div key={submission.id} className="table-subtext">
                                <strong>
                                  {submission.student?.user?.name || "Student"}
                                </strong>
                                <div>{submission.content || "No comment"}</div>
                                {submission.fileUrl && (
                                  <a
                                    href={getSubmissionFileUrl(submission.fileUrl)}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    Open attachment
                                  </a>
                                )}
                              </div>
                            ))
                          ) : (
                            "No submissions"
                          )}
                        </td>
                      )}
                      {user?.role === "STUDENT" && (
                        <td>
                          <button className="table-action edit" onClick={() => openSubmissionForm(item)}>
                            Submit
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {submissionHomework && (
            <div className="modal-backdrop" onMouseDown={closeSubmissionForm}>
              <div className="student-modal" onMouseDown={(event) => event.stopPropagation()}>
                <div className="modal-header">
                  <div>
                    <h2>Submit Homework</h2>
                    <p>{submissionHomework.title}</p>
                  </div>

                  <button
                    type="button"
                    className="modal-close"
                    onClick={closeSubmissionForm}
                    disabled={saving}
                  >
                    ×
                  </button>
                </div>

                <form onSubmit={handleSubmitHomework} className="student-form">
                  <div className="input-group full-width">
                    <label htmlFor="submission-content">Comment for teacher</label>
                    <textarea
                      id="submission-content"
                      value={submissionContent}
                      onChange={(event) => setSubmissionContent(event.target.value)}
                      rows={5}
                      placeholder="Write a comment about your homework..."
                    />
                  </div>

                  <div className="input-group full-width">
                    <label htmlFor="submission-file">Attach file</label>
                    <input
                      id="submission-file"
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png"
                      onChange={(event) => setSubmissionFile(event.target.files?.[0] || null)}
                    />
                    <small>PDF, Office, text, JPG or PNG. Maximum 10MB.</small>
                  </div>

                  <div className="modal-actions">
                    <button type="button" className="secondary-button" onClick={closeSubmissionForm} disabled={saving}>
                      Cancel
                    </button>
                    <button type="submit" className="primary-button" disabled={saving}>
                      {saving ? "Submitting..." : "Submit Homework"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default HomeworkSubmission;
