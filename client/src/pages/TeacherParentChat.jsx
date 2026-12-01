import { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../context/LanguageContext";
import api from "../services/api";

function TeacherParentChat() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [partners, setPartners] = useState([]);
  const [activePartnerId, setActivePartnerId] = useState("group");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");

  const menuItems = [
    { path: "/dashboard", icon: "⌂", label: "Dashboard", roles: ["ADMIN", "TEACHER", "STUDENT", "PARENT"] },
    { path: "/students", icon: "♙", label: "Students", roles: ["ADMIN", "TEACHER"] },
    { path: "/classes", icon: "▦", label: "Classes", roles: ["ADMIN", "TEACHER"] },
    { path: "/subjects", icon: "▤", label: "Subjects", roles: ["ADMIN", "TEACHER"] },
    { path: "/attendance", icon: "✓", label: "Attendance", roles: ["ADMIN", "TEACHER", "STUDENT"] },
    { path: "/exams", icon: "▣", label: "Examinations", roles: ["ADMIN", "TEACHER", "STUDENT"] },
    { path: "/results", icon: "▥", label: "Results", roles: ["ADMIN", "TEACHER", "STUDENT", "PARENT"] },
    { path: "/fees", icon: "$", label: "Fees", roles: ["ADMIN", "STUDENT", "PARENT"] },
    { path: "/reports", icon: "◫", label: "Reports", roles: ["ADMIN", "TEACHER"] },
    { path: "/online-classes", icon: "📹", label: "Online Class", roles: ["ADMIN", "TEACHER", "STUDENT"] },
    { path: "/parent-portal", icon: "👨‍👩‍👧", label: "Parent Portal", roles: ["ADMIN", "PARENT", "STUDENT"] },
    { path: "/homework", icon: "📝", label: "Homework", roles: ["ADMIN", "TEACHER", "STUDENT"] },
    { path: "/chat", icon: "💬", label: "Chat", roles: ["ADMIN", "TEACHER", "PARENT", "STUDENT"] },
  ];

  const visibleMenuItems = menuItems.filter((item) => item.roles.includes(user?.role));

  const loadPartners = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/chat/partners");
      const list = response.data.partners || [];
      setPartners(list);

    } catch (err) {
      console.error("Load chat partners error:", err);
      setError(err.response?.data?.message || "Unable to load chats.");
    } finally {
      setLoading(false);
    }
  };

  const loadConversation = async (partnerId) => {
    try {
      setError("");
      setLoading(true);
      const response = await api.get(`/chat/${partnerId}`);
      setMessages(response.data.messages || []);
    } catch (err) {
      console.error("Load conversation error:", err);
      setError(err.response?.data?.message || "Unable to load conversation.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => {
      loadPartners();
      loadConversation("group");
    });
  }, []);

  const selectConversation = (partnerId) => {
    setActivePartnerId(partnerId);
    loadConversation(partnerId);
  };

  const sendMessage = async (event) => {
    event.preventDefault();
    if (!activePartnerId || !draft.trim()) return;

    try {
      setSending(true);
      setError("");
      const endpoint = activePartnerId === "group"
        ? "/chat/group"
        : `/chat/${activePartnerId}`;
      const response = await api.post(endpoint, { content: draft.trim() });
      setMessages((prev) => [...prev, response.data.message]);
      setDraft("");
    } catch (err) {
      console.error("Send message error:", err);
      setError(err.response?.data?.message || "Unable to send message.");
    } finally {
      setSending(false);
    }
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
              <h1>{t("chat")}</h1>
              <p>Direct communication between school staff and parents</p>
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

        <div className="dashboard-content-new chat-layout">
          <aside className="table-card chat-members-card">
            <div className="section-heading" style={{ padding: "18px 20px 12px" }}>
              <div>
                <h3>Group Members</h3>
                <p>{partners.length + 1} participants · Select to message privately</p>
              </div>
            </div>

            <div className="chat-contacts">
              <button
                className={`chat-contact ${activePartnerId === "group" ? "active" : ""}`}
                onClick={() => selectConversation("group")}
                type="button"
              >
                <span className="chat-avatar">G</span>
                <span>
                  <strong>School Community</strong>
                  <small>GROUP · Everyone</small>
                </span>
              </button>

              {partners.length === 0 ? (
                <div className="empty-state">No contacts available.</div>
              ) : (
                partners.map((partner) => (
                  <button
                    key={partner.id}
                    className={`chat-contact ${String(activePartnerId) === String(partner.id) ? "active" : ""}`}
                    onClick={() => selectConversation(partner.id)}
                    type="button"
                  >
                    <span className="chat-avatar">{partner.name?.charAt(0)?.toUpperCase() || "U"}</span>
                    <span>
                      <strong>{partner.name}</strong>
                      <small>{partner.role} · Private message</small>
                    </span>
                  </button>
                ))
              )}
            </div>
          </aside>

          <section className="table-card chat-card">
            <div className="section-heading" style={{ padding: "18px 20px 12px" }}>
              <div>
                <h3>{activePartnerId === "group" ? "School Group Chat" : partners.find((partner) => String(partner.id) === String(activePartnerId))?.name || "Private Chat"}</h3>
                <p>{activePartnerId === "group" ? "Everyone sees the same conversation" : "Private conversation"}</p>
              </div>
            </div>

            {error && <div className="error-message" style={{ margin: "0 20px 10px" }}>{error}</div>}

            <div className="chat-window">
              {loading ? (
                <div className="loading-state">Loading chat...</div>
              ) : messages.length === 0 ? (
                <div className="empty-state">No messages yet. Start the conversation.</div>
              ) : (
                messages.map((message) => {
                  const isMine = Number(message.senderId) === Number(user?.id);
                  return (
                    <div
                      key={message.id}
                      className={`chat-bubble ${isMine ? "mine" : "other"}`}
                    >
                      <strong className="chat-sender-name">
                        {message.sender?.name || "Unknown user"}
                        <span>{message.sender?.role || "USER"}</span>
                      </strong>
                      <div className="chat-message-text">{message.content}</div>
                      <small>{new Date(message.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</small>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={sendMessage} style={{ padding: "18px 20px 20px", borderTop: "1px solid var(--border)" }}>
              <div className="chat-input-row">
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder={activePartnerId === "group" ? "Message the school community..." : "Write a private message..."}
                  disabled={sending}
                />
                <button type="submit" className="primary-button" disabled={sending || !draft.trim()}>
                  {sending ? "Sending..." : "Send"}
                </button>
              </div>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}

export default TeacherParentChat;
