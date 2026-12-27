import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FolderPlus,
  Layers,
  Plus,
  Settings,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import {
  createProject,
  downloadProjectAnalyticsCsv,
  getProjectAnalytics,
  getProjectIssues,
  getProjectIssueSummary,
  getProjectMembers,
} from "../services/api";
import StatusBadge from "../components/StatusBadge";
import "./Dashboard.css";

const ROLE_DESCRIPTIONS = {
  admin:
    "Full workspace control: create projects, manage team RBAC, assign developers, configure sprints & releases, and verify bug resolutions.",
  project_manager:
    "Manager permissions: manage projects, team memberships, issue assignments, sprints, releases, and verify bug resolutions.",
  developer:
    "Developer permissions: update defect workflow status, collaborate via comments & attachments, log root-cause fixes, and run AI triage.",
  tester:
    "Tester permissions: report defects with attachments, filter project issues, track audit history, and verify issue updates.",
};

const SEVERITY_COLORS = {
  Critical: "#dc2626",
  High: "#ea580c",
  Medium: "#d97706",
  Low: "#2563eb",
};

const TOOLTIP_STYLE = {
  backgroundColor: "#0f172a",
  border: "1px solid #334155",
  borderRadius: "8px",
  color: "#f8fafc",
  fontSize: "12.5px",
};

function Dashboard() {
  const navigate = useNavigate();
  const toast = useToast();
  const {
    role,
    isManagerOrAdmin,
    projects,
    activeProjectId,
    selectProject,
    refreshProjects,
  } = useAuth();

  const [summary, setSummary] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [issues, setIssues] = useState([]);
  const [membersMap, setMembersMap] = useState({});
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");
  const [creatingProject, setCreatingProject] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      if (!activeProjectId) {
        setSummary(null);
        setAnalytics(null);
        setIssues([]);
        return;
      }

      setLoading(true);
      try {
        const [sumRes, issueRes, memberRes, analyticsRes] = await Promise.all([
          getProjectIssueSummary(activeProjectId),
          getProjectIssues(activeProjectId),
          getProjectMembers(activeProjectId).catch(() => []),
          getProjectAnalytics(activeProjectId).catch(() => null),
        ]);
        if (!active) return;

        setSummary(sumRes);
        setIssues(Array.isArray(issueRes) ? issueRes : []);
        setAnalytics(analyticsRes);

        const mMap = {};
        (memberRes || []).forEach((m) => {
          mMap[m.user_id] = m.name;
        });
        setMembersMap(mMap);
      } catch (err) {
        if (active) {
          toast.error(err.message || "Failed to load dashboard metrics.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [activeProjectId, toast]);

  const handleCreateFirstProject = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    setCreatingProject(true);
    try {
      const created = await createProject({
        project_name: newProjectName.trim(),
        description: newProjectDesc.trim() || null,
      });
      await refreshProjects();
      selectProject(created.project_id);
      setNewProjectName("");
      setNewProjectDesc("");
      toast.success(`Project "${created.project_name}" created.`);
    } catch (err) {
      toast.error(err.message || "Failed to create project.");
    } finally {
      setCreatingProject(false);
    }
  };

  const handleExportCsv = async () => {
    if (!activeProjectId) return;
    setExporting(true);
    try {
      await downloadProjectAnalyticsCsv(activeProjectId);
      toast.success("Downloaded project defect report CSV.");
    } catch (err) {
      toast.error(err.message || "CSV export endpoint unavailable.");
    } finally {
      setExporting(false);
    }
  };

  const activeProject = projects.find((p) => p.project_id === activeProjectId);
  const totalIssues = summary?.total_issues ?? 0;
  const openCount = summary?.open_issues ?? 0;
  const inProgressCount = summary?.in_progress_issues ?? 0;
  const resolvedCount = summary?.resolved_issues ?? 0;
  const closedCount = summary?.closed_issues ?? 0;
  const completedCount = resolvedCount + closedCount;
  const resolutionRate =
    analytics?.resolution_rate ??
    (totalIssues > 0 ? Math.round((completedCount / totalIssues) * 100) : 0);

  const severityCounts = summary?.by_severity || analytics?.severity_counts || {};
  const severityData = [
    { name: "Critical", count: severityCounts.critical ?? severityCounts.Critical ?? 0 },
    { name: "High", count: severityCounts.high ?? severityCounts.High ?? 0 },
    { name: "Medium", count: severityCounts.medium ?? severityCounts.Medium ?? 0 },
    { name: "Low", count: severityCounts.low ?? severityCounts.Low ?? 0 },
  ];

  const statusData = [
    { name: "Open", value: openCount, color: "#4f46e5" },
    { name: "In Progress", value: inProgressCount, color: "#2563eb" },
    { name: "Resolved", value: resolvedCount, color: "#10b981" },
    { name: "Closed", value: closedCount, color: "#64748b" },
  ];

  const trendData = Array.isArray(analytics?.daily_trends)
    ? analytics.daily_trends
    : [];

  return (
    <div>
      {/* Workspace Banner */}
      <section className="bf-card bf-dash-banner">
        <div className="bf-dash-banner-left">
          <div className="bf-dash-banner-title-row">
            <h2>
              {activeProject
                ? activeProject.project_name
                : "Welcome to BugFlow"}
            </h2>
            <StatusBadge type="role" value={role} />
          </div>
          <p>{ROLE_DESCRIPTIONS[role] || ROLE_DESCRIPTIONS.tester}</p>
        </div>

        <div className="bf-dash-banner-actions">
          {activeProjectId && (
            <button
              type="button"
              className="bf-btn bf-btn-secondary"
              onClick={handleExportCsv}
              disabled={exporting}
            >
              <Download size={15} />
              <span>{exporting ? "Exporting..." : "Export CSV"}</span>
            </button>
          )}
          {isManagerOrAdmin && (
            <Link to="/projects" className="bf-btn bf-btn-secondary">
              <Settings size={15} />
              <span>Manage Team</span>
            </Link>
          )}
          {activeProjectId && (
            <Link to="/create-issue" className="bf-btn bf-btn-primary">
              <Plus size={15} />
              <span>Report Issue</span>
            </Link>
          )}
        </div>
      </section>

      {!activeProjectId ? (
        <section className="bf-card">
          <div className="bf-card-body">
            {isManagerOrAdmin ? (
              <>
                <h3 style={{ margin: "0 0 6px", fontSize: "16px" }}>
                  Create Your First Project
                </h3>
                <p style={{ margin: 0, color: "var(--text-muted)", fontSize: "13.5px" }}>
                  No active workspace project exists yet. Create one below to start tracking defects, sprints, and releases.
                </p>
                <form onSubmit={handleCreateFirstProject} className="bf-onboarding-form">
                  <div className="bf-field">
                    <label className="bf-label" htmlFor="first-proj-name">
                      Project Name
                    </label>
                    <input
                      id="first-proj-name"
                      type="text"
                      className="bf-input"
                      placeholder="e.g. BugFlow Core Platform"
                      minLength={3}
                      value={newProjectName}
                      onChange={(e) => setNewProjectName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="bf-field">
                    <label className="bf-label" htmlFor="first-proj-desc">
                      Description
                    </label>
                    <input
                      id="first-proj-desc"
                      type="text"
                      className="bf-input"
                      placeholder="Brief workspace summary"
                      value={newProjectDesc}
                      onChange={(e) => setNewProjectDesc(e.target.value)}
                    />
                  </div>
                  <button
                    type="submit"
                    className="bf-btn bf-btn-primary"
                    disabled={creatingProject}
                  >
                    <FolderPlus size={15} />
                    <span>{creatingProject ? "Creating..." : "Create Project"}</span>
                  </button>
                </form>
              </>
            ) : (
              <div className="bf-empty-state">
                <span className="bf-empty-icon">
                  <Layers size={22} />
                </span>
                <h3>No Projects Assigned Yet</h3>
                <p>
                  Ask an Admin or Project Manager to add you to a BugFlow project workspace to view metrics and issues.
                </p>
              </div>
            )}
          </div>
        </section>
      ) : (
        <>
          {/* KPI Strip */}
          <section className="bf-kpi-grid">
            <div className="bf-card bf-kpi-card">
              <div className="bf-kpi-top">
                <span className="bf-kpi-label">Total Defects</span>
                <span
                  className="bf-kpi-icon"
                  style={{ background: "var(--primary-soft)", color: "var(--primary)" }}
                >
                  <Layers size={18} />
                </span>
              </div>
              <div className="bf-kpi-value">
                {loading ? "—" : totalIssues}
              </div>
              <span className="bf-kpi-meta">
                Tracked across active workspace
              </span>
            </div>

            <div className="bf-card bf-kpi-card">
              <div className="bf-kpi-top">
                <span className="bf-kpi-label">Open &amp; Active</span>
                <span
                  className="bf-kpi-icon"
                  style={{ background: "var(--orange-bg)", color: "var(--orange)" }}
                >
                  <AlertTriangle size={18} />
                </span>
              </div>
              <div className="bf-kpi-value">
                {loading ? "—" : openCount + inProgressCount}
              </div>
              <span className="bf-kpi-meta">
                {openCount} Open · {inProgressCount} In Progress
              </span>
            </div>

            <div className="bf-card bf-kpi-card">
              <div className="bf-kpi-top">
                <span className="bf-kpi-label">Resolved &amp; Closed</span>
                <span
                  className="bf-kpi-icon"
                  style={{ background: "var(--success-bg)", color: "var(--success)" }}
                >
                  <CheckCircle2 size={18} />
                </span>
              </div>
              <div className="bf-kpi-value">
                {loading ? "—" : completedCount}
              </div>
              <span className="bf-kpi-meta">
                {resolvedCount} Resolved · {closedCount} Closed
              </span>
            </div>

            <div className="bf-card bf-kpi-card">
              <div className="bf-kpi-top">
                <span className="bf-kpi-label">Resolution Rate</span>
                <span
                  className="bf-kpi-icon"
                  style={{ background: "var(--info-bg)", color: "var(--info)" }}
                >
                  <Clock size={18} />
                </span>
              </div>
              <div>
                <div className="bf-kpi-value">
                  {loading ? "—" : `${resolutionRate}%`}
                </div>
                <div className="bf-progress-track">
                  <div
                    className="bf-progress-fill"
                    style={{ width: `${Math.min(100, resolutionRate)}%` }}
                  />
                </div>
              </div>
              <span className="bf-kpi-meta">
                {analytics?.average_resolution_hours != null
                  ? `Avg fix: ${analytics.average_resolution_hours}h`
                  : "Completion ratio"}
              </span>
            </div>
          </section>

          {/* Charts Grid */}
          <section className="bf-charts-grid">
            <div className="bf-card">
              <div className="bf-card-header">
                <div>
                  <h3 className="bf-card-title">
                    <Activity size={16} color="var(--primary)" />
                    <span>Defects by Severity</span>
                  </h3>
                  <p className="bf-card-subtitle">
                    Breakdown across Critical, High, Medium, and Low impact
                  </p>
                </div>
              </div>
              <div className="bf-card-body">
                <div className="bf-chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={severityData}
                      margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#f1f5f9" }} />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={48}>
                        {severityData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={SEVERITY_COLORS[entry.name] || "#4f46e5"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="bf-card">
              <div className="bf-card-header">
                <div>
                  <h3 className="bf-card-title">
                    <CheckCircle2 size={16} color="var(--success)" />
                    <span>Workflow Status Distribution</span>
                  </h3>
                  <p className="bf-card-subtitle">
                    Real-time state breakdown across active issues
                  </p>
                </div>
              </div>
              <div className="bf-card-body">
                <div className="bf-chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={
                          totalIssues > 0
                            ? statusData
                            : [{ name: "No Issues", value: 1, color: "#e2e8f0" }]
                        }
                        cx="50%"
                        cy="46%"
                        innerRadius={62}
                        outerRadius={88}
                        paddingAngle={totalIssues > 0 ? 3 : 0}
                        dataKey="value"
                      >
                        {(totalIssues > 0
                          ? statusData
                          : [{ name: "No Issues", color: "#e2e8f0" }]
                        ).map((entry) => (
                          <Cell key={entry.name} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="bf-donut-center">
                    <strong>{totalIssues}</strong>
                    <span>TOTAL</span>
                  </div>
                </div>
                <div className="bf-chart-legend">
                  {statusData.map((item) => (
                    <span key={item.name} className="bf-chart-legend-item">
                      <span
                        className="bf-chart-legend-dot"
                        style={{ backgroundColor: item.color }}
                      />
                      <span>
                        {item.name}: <strong>{item.value}</strong>
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Defect Trends Chart */}
          <section className="bf-card bf-trend-card">
            <div className="bf-card-header">
              <div>
                <h3 className="bf-card-title">
                  <TrendingUp size={16} color="var(--primary)" />
                  <span>Daily Defect Trends</span>
                </h3>
                <p className="bf-card-subtitle">
                  Reported vs. resolved defects over time from project analytics
                </p>
              </div>
            </div>
            <div className="bf-card-body">
              {trendData.length === 0 ? (
                <div className="bf-empty-state" style={{ padding: "24px" }}>
                  <p>No time-series defect trend records available yet for this project.</p>
                </div>
              ) : (
                <div style={{ width: "100%", height: "230px" }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={trendData}
                      margin={{ top: 10, right: 16, left: -16, bottom: 0 }}
                    >
                      <defs>
                        <linearGradient id="reportedGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="resolvedGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={TOOLTIP_STYLE} />
                      <Area
                        type="monotone"
                        dataKey="reported"
                        name="Reported"
                        stroke="#4f46e5"
                        strokeWidth={2}
                        fill="url(#reportedGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="resolved"
                        name="Resolved"
                        stroke="#10b981"
                        strokeWidth={2}
                        fill="url(#resolvedGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>

          {/* Recent Defects */}
          <section className="bf-card">
            <div className="bf-card-header">
              <div>
                <h3 className="bf-card-title">Recent Defects</h3>
                <p className="bf-card-subtitle">
                  Latest issues reported in this workspace
                </p>
              </div>
              <Link to="/issues" className="bf-btn bf-btn-sm bf-btn-secondary">
                <span>View All Issues</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            {issues.length === 0 && !loading ? (
              <div className="bf-empty-state">
                <h3>No Defects Recorded Yet</h3>
                <p>Report the first issue to begin tracking sprints and resolutions.</p>
                <Link to="/create-issue" className="bf-btn bf-btn-primary">
                  <Plus size={15} />
                  <span>Report First Issue</span>
                </Link>
              </div>
            ) : (
              <div className="bf-table-wrap">
                <table className="bf-table">
                  <thead>
                    <tr>
                      <th>Issue</th>
                      <th>Status</th>
                      <th>Severity</th>
                      <th>Priority</th>
                      <th>Assignee</th>
                    </tr>
                  </thead>
                  <tbody>
                    {issues.slice(0, 6).map((issue) => (
                      <tr
                        key={issue.issue_id}
                        className="clickable-row"
                        onClick={() => navigate(`/issues/${issue.issue_id}`)}
                      >
                        <td>
                          <div style={{ fontWeight: 600, color: "var(--text-main)" }}>
                            {issue.title}
                          </div>
                          <small className="bf-mono" style={{ color: "var(--text-muted)" }}>
                            #{issue.issue_id.slice(0, 8)}
                          </small>
                        </td>
                        <td>
                          <StatusBadge type="status" value={issue.status} />
                        </td>
                        <td>
                          <StatusBadge type="severity" value={issue.severity} />
                        </td>
                        <td>
                          <StatusBadge type="priority" value={issue.priority} />
                        </td>
                        <td>
                          {issue.assigned_to
                            ? membersMap[issue.assigned_to] || "Assigned"
                            : "Unassigned"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default Dashboard;
