import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Kanban, ListTodo, Plus, Search, TableProperties } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import {
  getProjectIssues,
  getProjectMembers,
  getSprints,
  updateIssue,
} from "../services/api";
import StatusBadge from "../components/StatusBadge";
import "./Issues.css";

const KANBAN_COLUMNS = [
  { key: "open", label: "Open", dot: "#4f46e5" },
  { key: "in_progress", label: "In Progress", dot: "#2563eb" },
  { key: "resolved", label: "Resolved", dot: "#10b981" },
  { key: "closed", label: "Closed", dot: "#64748b" },
];

const PRIORITY_RANK = { urgent: 1, high: 2, medium: 3, low: 4 };

function Issues() {
  const navigate = useNavigate();
  const toast = useToast();
  const { activeProjectId } = useAuth();

  const [issues, setIssues] = useState([]);
  const [membersMap, setMembersMap] = useState({});
  const [sprints, setSprints] = useState([]);
  const [loading, setLoading] = useState(false);

  const [viewMode, setViewMode] = useState("table");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [sprintFilter, setSprintFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("latest");
  const [currentPage, setCurrentPage] = useState(1);

  const itemsPerPage = 7;

  const refreshIssues = useCallback(async () => {
    if (!activeProjectId) {
      setIssues([]);
      return;
    }
    setLoading(true);
    try {
      const [issueList, memberList, sprintList] = await Promise.all([
        getProjectIssues(activeProjectId),
        getProjectMembers(activeProjectId).catch(() => []),
        getSprints(activeProjectId).catch(() => []),
      ]);
      setIssues(Array.isArray(issueList) ? issueList : []);
      const mMap = {};
      (memberList || []).forEach((m) => {
        mMap[m.user_id] = m.name;
      });
      setMembersMap(mMap);
      setSprints(Array.isArray(sprintList) ? sprintList : []);
    } catch (err) {
      toast.error(err.message || "Failed to load issues.");
    } finally {
      setLoading(false);
    }
  }, [activeProjectId, toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!activeProjectId) {
        setIssues([]);
        return;
      }
      setLoading(true);
      try {
        const [issueList, memberList, sprintList] = await Promise.all([
          getProjectIssues(activeProjectId),
          getProjectMembers(activeProjectId).catch(() => []),
          getSprints(activeProjectId).catch(() => []),
        ]);
        if (!active) return;
        setIssues(Array.isArray(issueList) ? issueList : []);
        const mMap = {};
        (memberList || []).forEach((m) => {
          mMap[m.user_id] = m.name;
        });
        setMembersMap(mMap);
        setSprints(Array.isArray(sprintList) ? sprintList : []);
      } catch (err) {
        if (active) toast.error(err.message || "Failed to load issues.");
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [activeProjectId, toast]);

  const sprintNameMap = useMemo(() => {
    const map = {};
    sprints.forEach((s) => {
      map[s.sprint_id] = s.sprint_name;
    });
    return map;
  }, [sprints]);

  const filteredIssues = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = issues.filter((issue) => {
      const assigneeName = (membersMap[issue.assigned_to] || "Unassigned").toLowerCase();
      const matchesSearch =
        !q ||
        issue.issue_id.toLowerCase().includes(q) ||
        issue.title.toLowerCase().includes(q) ||
        assigneeName.includes(q);
      const matchesStatus = statusFilter === "all" || issue.status === statusFilter;
      const matchesSeverity = severityFilter === "all" || issue.severity === severityFilter;
      const matchesPriority = priorityFilter === "all" || issue.priority === priorityFilter;
      const matchesSprint = sprintFilter === "all" || issue.sprint_id === sprintFilter;
      return (
        matchesSearch &&
        matchesStatus &&
        matchesSeverity &&
        matchesPriority &&
        matchesSprint
      );
    });

    if (sortOrder === "priority_desc") {
      list = [...list].sort(
        (a, b) => (PRIORITY_RANK[a.priority] || 9) - (PRIORITY_RANK[b.priority] || 9)
      );
    } else if (sortOrder === "priority_asc") {
      list = [...list].sort(
        (a, b) => (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0)
      );
    }
    return list;
  }, [
    issues,
    membersMap,
    search,
    statusFilter,
    severityFilter,
    priorityFilter,
    sprintFilter,
    sortOrder,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredIssues.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const visibleIssues = filteredIssues.slice(
    (safePage - 1) * itemsPerPage,
    safePage * itemsPerPage
  );

  const openCount = issues.filter((i) => i.status === "open").length;
  const progressCount = issues.filter((i) => i.status === "in_progress").length;
  const resolvedCount = issues.filter(
    (i) => i.status === "resolved" || i.status === "closed"
  ).length;

  const handleQuickStatusChange = async (issueId, newStatus) => {
    try {
      await updateIssue(issueId, { status: newStatus });
      toast.success("Issue status updated.");
      await refreshIssues();
    } catch (err) {
      toast.error(err.message || "Could not update status.");
    }
  };

  if (!activeProjectId) {
    return (
      <div className="bf-card">
        <div className="bf-empty-state">
          <span className="bf-empty-icon">
            <ListTodo size={22} />
          </span>
          <h3>No Active Project Selected</h3>
          <p>Select or create a project from the Dashboard or Projects page to manage issues.</p>
          <Link to="/projects" className="bf-btn bf-btn-primary">
            Go to Projects
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="bf-page-toolbar">
        <div>
          <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>
            Filter, triage, and transition defects across Table and Kanban Board views.
          </span>
        </div>
        <Link to="/create-issue" className="bf-btn bf-btn-primary">
          <Plus size={15} />
          <span>Report Issue</span>
        </Link>
      </div>

      {/* Summary Strip */}
      <section className="bf-issues-summary">
        <div className="bf-mini-stat">
          <span>Total Issues</span>
          <strong>{issues.length}</strong>
        </div>
        <div className="bf-mini-stat">
          <span>Open</span>
          <strong style={{ color: "var(--primary)" }}>{openCount}</strong>
        </div>
        <div className="bf-mini-stat">
          <span>In Progress</span>
          <strong style={{ color: "var(--info)" }}>{progressCount}</strong>
        </div>
        <div className="bf-mini-stat">
          <span>Resolved / Closed</span>
          <strong style={{ color: "var(--success)" }}>{resolvedCount}</strong>
        </div>
      </section>

      {/* Filter Toolbar */}
      <section className="bf-card bf-filter-bar">
        <div className="bf-search-box">
          <Search size={15} className="bf-search-icon" />
          <input
            type="text"
            className="bf-input"
            placeholder="Search title, ID, or assignee..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        <select
          className="bf-select bf-filter-select"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setCurrentPage(1);
          }}
        >
          <option value="all">All Status</option>
          <option value="open">Open</option>
          <option value="in_progress">In Progress</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>

        <select
          className="bf-select bf-filter-select"
          value={severityFilter}
          onChange={(e) => {
            setSeverityFilter(e.target.value);
            setCurrentPage(1);
          }}
        >
          <option value="all">All Severity</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        <select
          className="bf-select bf-filter-select"
          value={priorityFilter}
          onChange={(e) => {
            setPriorityFilter(e.target.value);
            setCurrentPage(1);
          }}
        >
          <option value="all">All Priority</option>
          <option value="urgent">Urgent</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>

        {sprints.length > 0 && (
          <select
            className="bf-select bf-filter-select"
            value={sprintFilter}
            onChange={(e) => {
              setSprintFilter(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="all">All Sprints</option>
            {sprints.map((s) => (
              <option key={s.sprint_id} value={s.sprint_id}>
                {s.sprint_name}
              </option>
            ))}
          </select>
        )}

        <select
          className="bf-select bf-filter-select"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value)}
        >
          <option value="latest">Latest First</option>
          <option value="priority_desc">Priority: High to Low</option>
          <option value="priority_asc">Priority: Low to High</option>
        </select>

        <div className="bf-view-toggle" role="group" aria-label="View Mode">
          <button
            type="button"
            className={`bf-view-btn ${viewMode === "table" ? "active" : ""}`}
            onClick={() => setViewMode("table")}
          >
            <TableProperties size={14} />
            <span>Table</span>
          </button>
          <button
            type="button"
            className={`bf-view-btn ${viewMode === "kanban" ? "active" : ""}`}
            onClick={() => setViewMode("kanban")}
          >
            <Kanban size={14} />
            <span>Kanban</span>
          </button>
        </div>
      </section>

      {loading ? (
        <div className="bf-card bf-card-body">
          <div className="bf-skeleton" style={{ height: "220px" }} />
        </div>
      ) : viewMode === "table" ? (
        <section className="bf-card">
          {filteredIssues.length === 0 ? (
            <div className="bf-empty-state">
              <h3>No Matching Issues Found</h3>
              <p>Adjust your search filters or report a new issue in this project.</p>
              <Link to="/create-issue" className="bf-btn bf-btn-primary">
                <Plus size={15} />
                <span>Report Issue</span>
              </Link>
            </div>
          ) : (
            <>
              <div className="bf-table-wrap">
                <table className="bf-table">
                  <thead>
                    <tr>
                      <th>Defect</th>
                      <th>Status</th>
                      <th>Severity</th>
                      <th>Priority</th>
                      <th>Sprint</th>
                      <th>Assignee</th>
                      <th>Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleIssues.map((issue) => {
                      const assignee = issue.assigned_to
                        ? membersMap[issue.assigned_to] || "Member"
                        : null;
                      return (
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
                              #{issue.issue_id.slice(0, 8)} · {issue.issue_type}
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
                            {issue.sprint_id ? (
                              <span style={{ fontSize: "12.5px", fontWeight: 500 }}>
                                {sprintNameMap[issue.sprint_id] || "Sprint"}
                              </span>
                            ) : (
                              <span style={{ color: "var(--text-muted)" }}>—</span>
                            )}
                          </td>
                          <td>
                            {assignee ? (
                              <span className="bf-assignee-pill">
                                <span className="bf-assignee-avatar">
                                  {assignee.charAt(0).toUpperCase()}
                                </span>
                                <span>{assignee}</span>
                              </span>
                            ) : (
                              <span style={{ color: "var(--text-muted)" }}>Unassigned</span>
                            )}
                          </td>
                          <td style={{ whiteSpace: "nowrap", color: "var(--text-muted)" }}>
                            {new Date(issue.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="bf-pagination">
                <span>
                  Showing {(safePage - 1) * itemsPerPage + 1}–
                  {Math.min(safePage * itemsPerPage, filteredIssues.length)} of{" "}
                  {filteredIssues.length} issues
                </span>
                <div className="bf-pagination-btns">
                  <button
                    type="button"
                    className="bf-btn bf-btn-sm bf-btn-secondary"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="bf-btn bf-btn-sm bf-btn-secondary"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      ) : (
        <section className="bf-kanban-grid">
          {KANBAN_COLUMNS.map((col) => {
            const colIssues = filteredIssues.filter((i) => i.status === col.key);
            return (
              <div key={col.key} className="bf-kanban-col">
                <div className="bf-kanban-col-head">
                  <span className="bf-kanban-col-title">
                    <span
                      className="bf-kanban-dot"
                      style={{ backgroundColor: col.dot }}
                    />
                    <span>{col.label}</span>
                  </span>
                  <span className="bf-kanban-count">{colIssues.length}</span>
                </div>

                {colIssues.length === 0 ? (
                  <p
                    style={{
                      textAlign: "center",
                      fontSize: "12.5px",
                      color: "var(--text-muted)",
                      margin: "20px 0",
                    }}
                  >
                    No {col.label.toLowerCase()} issues
                  </p>
                ) : (
                  colIssues.map((issue) => {
                    const assignee = issue.assigned_to
                      ? membersMap[issue.assigned_to] || "Member"
                      : "Unassigned";
                    return (
                      <div key={issue.issue_id} className="bf-kanban-card">
                        <Link
                          to={`/issues/${issue.issue_id}`}
                          className="bf-kanban-card-title"
                        >
                          {issue.title}
                        </Link>
                        <div className="bf-kanban-badges">
                          <StatusBadge type="severity" value={issue.severity} />
                          <StatusBadge type="priority" value={issue.priority} />
                        </div>
                        <div className="bf-kanban-foot">
                          <span className="bf-assignee-pill">
                            <span className="bf-assignee-avatar">
                              {assignee.charAt(0).toUpperCase()}
                            </span>
                            <span>{assignee}</span>
                          </span>
                          <select
                            aria-label={`Move ${issue.title}`}
                            className="bf-kanban-status-select"
                            value={issue.status}
                            onChange={(e) =>
                              handleQuickStatusChange(issue.issue_id, e.target.value)
                            }
                          >
                            <option value="open">Open</option>
                            <option value="in_progress">In Progress</option>
                            <option value="resolved">Resolved</option>
                            <option value="closed">Closed</option>
                          </select>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}

export default Issues;
