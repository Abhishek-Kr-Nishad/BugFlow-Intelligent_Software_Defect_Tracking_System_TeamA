import { useCallback, useEffect, useState } from "react";
import { Lock, Plus, Timer, Trash2 } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import {
  createSprint,
  deleteSprint,
  getSprints,
  getSprintSummary,
  updateSprint,
} from "../services/api";
import StatusBadge from "../components/StatusBadge";

function Sprints() {
  const toast = useToast();
  const { role, isManagerOrAdmin, activeProjectId } = useAuth();

  const [sprints, setSprints] = useState([]);
  const [summaries, setSummaries] = useState({});
  const [loading, setLoading] = useState(false);

  const [sprintName, setSprintName] = useState("");
  const [goal, setGoal] = useState("");
  const [startDate, setStartDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [endDate, setEndDate] = useState(() =>
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );

  const fetchSprintsBundle = useCallback(async () => {
    if (!activeProjectId) {
      return { sprintArray: [], summaryMap: {} };
    }
    const list = await getSprints(activeProjectId);
    const sprintArray = Array.isArray(list) ? list : [];
    const summaryPairs = await Promise.all(
      sprintArray.map(async (s) => {
        const sum = await getSprintSummary(activeProjectId, s.sprint_id).catch(
          () => null
        );
        return [s.sprint_id, sum];
      })
    );
    return { sprintArray, summaryMap: Object.fromEntries(summaryPairs) };
  }, [activeProjectId]);

  const loadSprints = useCallback(async () => {
    if (!activeProjectId) {
      setSprints([]);
      setSummaries({});
      return;
    }
    setLoading(true);
    try {
      const { sprintArray, summaryMap } = await fetchSprintsBundle();
      setSprints(sprintArray);
      setSummaries(summaryMap);
    } catch (err) {
      toast.error(err.message || "Failed to load sprints.");
    } finally {
      setLoading(false);
    }
  }, [activeProjectId, fetchSprintsBundle, toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!activeProjectId) {
        setSprints([]);
        setSummaries({});
        return;
      }
      setLoading(true);
      try {
        const { sprintArray, summaryMap } = await fetchSprintsBundle();
        if (!active) return;
        setSprints(sprintArray);
        setSummaries(summaryMap);
      } catch (err) {
        if (active) toast.error(err.message || "Failed to load sprints.");
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [activeProjectId, fetchSprintsBundle, toast]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!activeProjectId) return;
    try {
      await createSprint(activeProjectId, {
        sprint_name: sprintName.trim(),
        goal: goal.trim() || null,
        start_date: startDate,
        end_date: endDate,
        status: "active",
      });
      setSprintName("");
      setGoal("");
      toast.success("Sprint created.");
      await loadSprints();
    } catch (err) {
      toast.error(err.message || "Could not create sprint.");
    }
  };

  const handleStatusChange = async (sprintId, status) => {
    try {
      await updateSprint(activeProjectId, sprintId, { status });
      toast.success("Sprint status updated.");
      await loadSprints();
    } catch (err) {
      toast.error(err.message || "Could not update sprint.");
    }
  };

  const handleDelete = async (sprintId) => {
    try {
      await deleteSprint(activeProjectId, sprintId);
      toast.success("Sprint deleted.");
      await loadSprints();
    } catch (err) {
      toast.error(err.message || "Could not delete sprint.");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <section className="bf-card" style={{ padding: "18px 22px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
            <h2 style={{ margin: 0, fontSize: "18px" }}>Agile Sprint Cycles</h2>
            <StatusBadge type="role" value={role} />
          </div>
          <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)" }}>
            {isManagerOrAdmin
              ? "Admin / PM permissions active: plan new sprints, update cycle states, and monitor completion."
              : "Read-only RBAC view: only Admin or Project Manager can create, update, or delete sprints."}
          </p>
        </div>
      </section>

      {isManagerOrAdmin && activeProjectId && (
        <section className="bf-card">
          <div className="bf-card-header">
            <h3 className="bf-card-title">
              <Plus size={16} color="var(--primary)" />
              <span>Create Sprint</span>
            </h3>
          </div>
          <div className="bf-card-body">
            <form
              onSubmit={handleCreate}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "12px",
                alignItems: "end",
              }}
            >
              <div className="bf-field">
                <label className="bf-label" htmlFor="sp-name">Sprint Name</label>
                <input
                  id="sp-name"
                  type="text"
                  className="bf-input"
                  placeholder="Sprint 3 — Polishing"
                  minLength={2}
                  value={sprintName}
                  onChange={(e) => setSprintName(e.target.value)}
                  required
                />
              </div>
              <div className="bf-field">
                <label className="bf-label" htmlFor="sp-goal">Goal</label>
                <input
                  id="sp-goal"
                  type="text"
                  className="bf-input"
                  placeholder="Resolve critical auth bugs"
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                />
              </div>
              <div className="bf-field">
                <label className="bf-label" htmlFor="sp-start">Start Date</label>
                <input
                  id="sp-start"
                  type="date"
                  className="bf-input"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>
              <div className="bf-field">
                <label className="bf-label" htmlFor="sp-end">End Date</label>
                <input
                  id="sp-end"
                  type="date"
                  className="bf-input"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="bf-btn bf-btn-primary">
                <Plus size={15} />
                <span>Create Sprint</span>
              </button>
            </form>
          </div>
        </section>
      )}

      {loading ? (
        <div className="bf-card bf-card-body">
          <div className="bf-skeleton" style={{ height: "160px" }} />
        </div>
      ) : sprints.length === 0 ? (
        <div className="bf-card bf-empty-state">
          <span className="bf-empty-icon">
            <Timer size={22} />
          </span>
          <h3>No Sprints Planned</h3>
          <p>
            {isManagerOrAdmin
              ? "Create your first sprint above to organize project backlog items."
              : "No sprints have been configured for this project yet."}
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))",
            gap: "16px",
          }}
        >
          {sprints.map((s) => {
            const sum = summaries[s.sprint_id];
            const pct = sum?.completion_percentage ?? 0;
            return (
              <div key={s.sprint_id} className="bf-card" style={{ display: "flex", flexDirection: "column" }}>
                <div className="bf-card-header">
                  <div>
                    <h3 className="bf-card-title">{s.sprint_name}</h3>
                    <small style={{ color: "var(--text-muted)" }}>
                      {s.start_date} → {s.end_date}
                    </small>
                  </div>
                  <StatusBadge type="status" value={s.status} />
                </div>

                <div className="bf-card-body" style={{ flex: 1, display: "flex", flexDirection: "column", gap: "14px" }}>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--text-secondary)" }}>
                    {s.goal || "No sprint goal specified."}
                  </p>

                  {sum && (
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "5px" }}>
                        <span style={{ color: "var(--text-muted)" }}>
                          {sum.resolved_issues + sum.closed_issues} / {sum.total_issues} completed
                        </span>
                        <strong style={{ color: "var(--success)" }}>{pct}%</strong>
                      </div>
                      <div style={{ height: "7px", background: "var(--bg-subtle)", borderRadius: "999px", overflow: "hidden" }}>
                        <div
                          style={{
                            width: `${Math.min(100, pct)}%`,
                            height: "100%",
                            background: "var(--success)",
                          }}
                        />
                      </div>
                    </div>
                  )}

                  <div style={{ marginTop: "auto", paddingTop: "10px", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                    {isManagerOrAdmin ? (
                      <>
                        <select
                          aria-label={`Status for ${s.sprint_name}`}
                          className="bf-select"
                          style={{ height: "32px", fontSize: "12.5px" }}
                          value={s.status}
                          onChange={(e) => handleStatusChange(s.sprint_id, e.target.value)}
                        >
                          <option value="planned">Planned</option>
                          <option value="active">Active</option>
                          <option value="completed">Completed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                        <button
                          type="button"
                          className="bf-btn bf-btn-sm bf-btn-danger-outline"
                          onClick={() => handleDelete(s.sprint_id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </>
                    ) : (
                      <small style={{ color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: "5px" }}>
                        <Lock size={12} /> Manager permissions required to modify
                      </small>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Sprints;
