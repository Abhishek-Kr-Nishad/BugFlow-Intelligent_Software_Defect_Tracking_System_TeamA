import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, CheckCheck, ChevronRight, Folder, Menu } from "lucide-react";
import { useAuth } from "../context/useAuth";
import {
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/api";
import StatusBadge from "./StatusBadge";
import "./Navbar.css";

const PAGE_TITLES = {
  "/dashboard": "Dashboard",
  "/issues": "Issues & Board",
  "/create-issue": "Report Issue",
  "/sprints": "Sprints",
  "/releases": "Releases",
  "/projects": "Projects & Team",
};

function Navbar({ onMenuOpen }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, role, projects, activeProjectId, selectProject } = useAuth();

  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [bellOpen, setBellOpen] = useState(false);
  const bellRef = useRef(null);

  const pageTitle =
    PAGE_TITLES[location.pathname] ||
    (location.pathname.startsWith("/issues/") ? "Issue Details" : "Workspace");

  useEffect(() => {
    let active = true;
    async function loadUnread() {
      try {
        const res = await getUnreadNotificationCount();
        if (active) setUnreadCount(res?.unread_count || 0);
      } catch {
        // Ignore transient count failures
      }
    }
    loadUnread();
    return () => {
      active = false;
    };
  }, [location.pathname, activeProjectId]);

  useEffect(() => {
    function handleOutside(e) {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const toggleBell = async () => {
    const next = !bellOpen;
    setBellOpen(next);
    if (next) {
      try {
        const list = await getNotifications();
        setNotifications(Array.isArray(list) ? list : []);
      } catch {
        setNotifications([]);
      }
    }
  };

  const handleNotificationClick = async (note) => {
    if (!note.is_read) {
      try {
        await markNotificationRead(note.notification_id);
        setNotifications((prev) =>
          prev.map((n) =>
            n.notification_id === note.notification_id
              ? { ...n, is_read: true }
              : n
          )
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Ignore
      }
    }
    setBellOpen(false);
    if (note.issue_id) {
      navigate(`/issues/${note.issue_id}`);
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  const userName = user?.name || "User";

  return (
    <header className="bf-topbar">
      <div className="bf-topbar-left">
        <button
          type="button"
          className="bf-mobile-menu-btn"
          onClick={onMenuOpen}
          aria-label="Open navigation menu"
        >
          <Menu size={19} />
        </button>

        <div className="bf-topbar-crumbs">
          <span className="bf-crumb-root">Workspace</span>
          <ChevronRight size={14} className="bf-crumb-sep" />
          <h1 className="bf-topbar-title">{pageTitle}</h1>
        </div>
      </div>

      <div className="bf-topbar-right">
        {projects.length > 0 && (
          <div className="bf-project-picker">
            <Folder size={14} className="bf-project-picker-icon" />
            <select
              aria-label="Active Project"
              value={activeProjectId}
              onChange={(e) => selectProject(e.target.value)}
            >
              {projects.map((proj) => (
                <option key={proj.project_id} value={proj.project_id}>
                  {proj.project_name}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="bf-bell-wrap" ref={bellRef}>
          <button
            type="button"
            className="bf-icon-btn"
            onClick={toggleBell}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="bf-bell-badge">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <div className="bf-bell-popover">
              <div className="bf-bell-popover-head">
                <strong>Notifications</strong>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    className="bf-mark-all-btn"
                    onClick={handleMarkAll}
                  >
                    <CheckCheck size={13} />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              <div className="bf-bell-popover-list">
                {notifications.length === 0 ? (
                  <div className="bf-bell-empty">
                    You&apos;re all caught up — no notifications.
                  </div>
                ) : (
                  notifications.slice(0, 8).map((note) => (
                    <button
                      type="button"
                      key={note.notification_id}
                      onClick={() => handleNotificationClick(note)}
                      className={`bf-bell-item ${
                        note.is_read ? "read" : "unread"
                      }`}
                    >
                      <span className="bf-bell-dot" />
                      <div className="bf-bell-item-body">
                        <p>{note.message}</p>
                        <small>
                          {new Date(note.created_at).toLocaleString()}
                        </small>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="bf-topbar-user">
          <div className="bf-topbar-avatar">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="bf-topbar-user-info">
            <span className="bf-topbar-username">{userName}</span>
            <StatusBadge type="role" value={role} />
          </div>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
