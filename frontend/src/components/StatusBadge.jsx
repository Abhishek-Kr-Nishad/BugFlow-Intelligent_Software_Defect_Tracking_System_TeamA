const STATUS_STYLES = {
  open: { bg: "#eef2ff", color: "#4f46e5", border: "#c7d2fe", label: "Open" },
  in_progress: {
    bg: "#eff6ff",
    color: "#2563eb",
    border: "#bfdbfe",
    label: "In Progress",
  },
  resolved: {
    bg: "#ecfdf5",
    color: "#059669",
    border: "#a7f3d0",
    label: "Resolved",
  },
  closed: { bg: "#f1f5f9", color: "#475569", border: "#cbd5e1", label: "Closed" },
  planned: { bg: "#eef2ff", color: "#4f46e5", border: "#c7d2fe", label: "Planned" },
  active: { bg: "#ecfdf5", color: "#059669", border: "#a7f3d0", label: "Active" },
  completed: {
    bg: "#f0fdf4",
    color: "#15803d",
    border: "#bbf7d0",
    label: "Completed",
  },
  cancelled: {
    bg: "#fef2f2",
    color: "#dc2626",
    border: "#fecaca",
    label: "Cancelled",
  },
  released: {
    bg: "#ecfdf5",
    color: "#059669",
    border: "#a7f3d0",
    label: "Released",
  },
  archived: {
    bg: "#f1f5f9",
    color: "#475569",
    border: "#cbd5e1",
    label: "Archived",
  },
};

const SEVERITY_STYLES = {
  critical: { bg: "#fef2f2", color: "#dc2626", border: "#fecaca" },
  high: { bg: "#fff7ed", color: "#ea580c", border: "#fed7aa" },
  medium: { bg: "#fffbeb", color: "#d97706", border: "#fde68a" },
  low: { bg: "#eff6ff", color: "#2563eb", border: "#bfdbfe" },
};

const PRIORITY_STYLES = {
  urgent: { bg: "#fef2f2", color: "#dc2626", border: "#fecaca" },
  high: { bg: "#fff7ed", color: "#ea580c", border: "#fed7aa" },
  medium: { bg: "#fffbeb", color: "#d97706", border: "#fde68a" },
  low: { bg: "#f1f5f9", color: "#475569", border: "#cbd5e1" },
};

const ROLE_STYLES = {
  admin: { bg: "#fef2f2", color: "#b91c1c", border: "#fecaca", label: "Admin" },
  project_manager: {
    bg: "#fffbeb",
    color: "#b45309",
    border: "#fde68a",
    label: "Project Manager",
  },
  developer: {
    bg: "#eff6ff",
    color: "#1d4ed8",
    border: "#bfdbfe",
    label: "Developer",
  },
  tester: {
    bg: "#ecfdf5",
    color: "#047857",
    border: "#a7f3d0",
    label: "Tester",
  },
};

function formatTitle(value) {
  if (!value) return "—";
  return String(value)
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function StatusBadge({ type = "status", value }) {
  const key = String(value || "").toLowerCase();
  const map =
    type === "severity"
      ? SEVERITY_STYLES
      : type === "priority"
      ? PRIORITY_STYLES
      : type === "role"
      ? ROLE_STYLES
      : STATUS_STYLES;

  const style = map[key] || {
    bg: "#f1f5f9",
    color: "#475569",
    border: "#cbd5e1",
  };

  return (
    <span
      className="bf-badge"
      style={{
        backgroundColor: style.bg,
        color: style.color,
        borderColor: style.border,
      }}
    >
      {style.label || formatTitle(value)}
    </span>
  );
}

export default StatusBadge;
