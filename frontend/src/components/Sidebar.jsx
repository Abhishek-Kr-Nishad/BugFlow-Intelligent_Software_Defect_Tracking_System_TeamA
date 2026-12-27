import { NavLink, Link, useNavigate } from "react-router-dom";
import {
  Bug,
  FolderKanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Package,
  Plus,
  Timer,
  X,
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import "./Sidebar.css";

const ROLE_LABELS = {
  admin: "Admin",
  project_manager: "Project Manager",
  developer: "Developer",
  tester: "User / Tester",
};

const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/issues", label: "Issues & Board", icon: ListTodo },
  { to: "/sprints", label: "Sprints", icon: Timer },
  { to: "/releases", label: "Releases", icon: Package },
  { to: "/projects", label: "Projects & Team", icon: FolderKanban },
];

function Sidebar({ isOpen, onClose }) {
  const navigate = useNavigate();
  const { user, role, logout } = useAuth();

  const userName = user?.name || "User";
  const roleLabel = ROLE_LABELS[role] || role || "Member";

  const handleLogout = () => {
    logout();
    onClose?.();
    navigate("/login");
  };

  return (
    <>
      {isOpen && (
        <div
          className="bf-sidebar-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside className={`bf-sidebar ${isOpen ? "open" : ""}`}>
        <div className="bf-sidebar-top">
          <Link to="/dashboard" className="bf-brand" onClick={onClose}>
            <span className="bf-brand-mark">
              <Bug size={18} strokeWidth={2.4} />
            </span>
            <span className="bf-brand-text">BugFlow</span>
          </Link>
          <button
            type="button"
            className="bf-sidebar-close"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        </div>

        <Link
          to="/create-issue"
          className="bf-sidebar-cta"
          onClick={onClose}
        >
          <Plus size={16} strokeWidth={2.5} />
          <span>Report New Issue</span>
        </Link>

        <p className="bf-nav-section-label">WORKSPACE</p>

        <nav className="bf-nav-list">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  isActive ? "bf-nav-link active" : "bf-nav-link"
                }
              >
                <Icon size={17} strokeWidth={2} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="bf-sidebar-footer">
          <div className="bf-sidebar-user">
            <div className="bf-sidebar-avatar">
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="bf-sidebar-user-meta">
              <strong title={userName}>{userName}</strong>
              <span>{roleLabel}</span>
            </div>
          </div>

          <button
            type="button"
            className="bf-sidebar-logout"
            onClick={handleLogout}
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
