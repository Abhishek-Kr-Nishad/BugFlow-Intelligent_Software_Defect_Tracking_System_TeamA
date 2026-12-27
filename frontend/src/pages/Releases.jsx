import { useCallback, useEffect, useState } from "react";
import { Lock, Package, Plus, Trash2 } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import {
  createRelease,
  deleteRelease,
  getReleases,
  updateRelease,
} from "../services/api";
import StatusBadge from "../components/StatusBadge";

function Releases() {
  const toast = useToast();
  const { role, isManagerOrAdmin, activeProjectId } = useAuth();

  const [releases, setReleases] = useState([]);
  const [loading, setLoading] = useState(false);

  const [versionNumber, setVersionNumber] = useState("");
  const [releaseName, setReleaseName] = useState("");
  const [releaseDate, setReleaseDate] = useState("");
  const [description, setDescription] = useState("");

  const fetchReleases = useCallback(async () => {
    if (!activeProjectId) return [];
    const list = await getReleases(activeProjectId);
    return Array.isArray(list) ? list : [];
  }, [activeProjectId]);

  const loadReleases = useCallback(async () => {
    if (!activeProjectId) {
      setReleases([]);
      return;
    }
    setLoading(true);
    try {
      const list = await fetchReleases();
      setReleases(list);
    } catch (err) {
      toast.error(err.message || "Failed to load releases.");
    } finally {
      setLoading(false);
    }
  }, [activeProjectId, fetchReleases, toast]);

  useEffect(() => {
    let active = true;
    async function init() {
      if (!activeProjectId) {
        setReleases([]);
        return;
      }
      setLoading(true);
      try {
        const list = await fetchReleases();
        if (active) setReleases(list);
      } catch (err) {
        if (active) toast.error(err.message || "Failed to load releases.");
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [activeProjectId, fetchReleases, toast]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!activeProjectId) return;
    try {
      await createRelease(activeProjectId, {
        version_number: versionNumber.trim(),
        release_name: releaseName.trim() || null,
        release_date: releaseDate || null,
        description: description.trim() || null,
        status: "planned",
      });
      setVersionNumber("");
      setReleaseName("");
      setReleaseDate("");
      setDescription("");
      toast.success("Release version created.");
      await loadReleases();
    } catch (err) {
      toast.error(err.message || "Failed to create release.");
    }
  };

  const handleStatusChange = async (releaseId, status) => {
    try {
      await updateRelease(activeProjectId, releaseId, { status });
      toast.success("Release status updated.");
      await loadReleases();
    } catch (err) {
      toast.error(err.message || "Could not update release.");
    }
  };

  const handleDelete = async (releaseId) => {
    try {
      await deleteRelease(activeProjectId, releaseId);
      toast.success("Release removed.");
      await loadReleases();
    } catch (err) {
      toast.error(err.message || "Could not remove release.");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <section className="bf-card" style={{ padding: "18px 22px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
          <h2 style={{ margin: 0, fontSize: "18px" }}>Software Releases</h2>
          <StatusBadge type="role" value={role} />
        </div>
        <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)" }}>
          {isManagerOrAdmin
            ? "Admin / PM permissions active: publish version milestones and track release status."
            : "Read-only RBAC view: only Admin or Project Manager can manage releases."}
        </p>
      </section>

      {isManagerOrAdmin && activeProjectId && (
        <section className="bf-card">
          <div className="bf-card-header">
            <h3 className="bf-card-title">
              <Plus size={16} color="var(--primary)" />
              <span>Create Release</span>
            </h3>
          </div>
          <div className="bf-card-body">
            <form
              onSubmit={handleCreate}
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                gap: "12px",
                alignItems: "end",
              }}
            >
              <div className="bf-field">
                <label className="bf-label" htmlFor="rel-ver">Version *</label>
                <input
                  id="rel-ver"
                  type="text"
                  className="bf-input"
                  placeholder="1.2.0"
                  value={versionNumber}
                  onChange={(e) => setVersionNumber(e.target.value)}
                  required
                />
              </div>
              <div className="bf-field">
                <label className="bf-label" htmlFor="rel-name">Release Name</label>
                <input
                  id="rel-name"
                  type="text"
                  className="bf-input"
                  placeholder="Milestone 4 Launch"
                  value={releaseName}
                  onChange={(e) => setReleaseName(e.target.value)}
                />
              </div>
              <div className="bf-field">
                <label className="bf-label" htmlFor="rel-date">Target Date</label>
                <input
                  id="rel-date"
                  type="date"
                  className="bf-input"
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                />
              </div>
              <div className="bf-field">
                <label className="bf-label" htmlFor="rel-desc">Notes</label>
                <input
                  id="rel-desc"
                  type="text"
                  className="bf-input"
                  placeholder="Release changelog notes"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
              <button type="submit" className="bf-btn bf-btn-primary">
                <Plus size={15} />
                <span>Add Release</span>
              </button>
            </form>
          </div>
        </section>
      )}

      {loading ? (
        <div className="bf-card bf-card-body">
          <div className="bf-skeleton" style={{ height: "160px" }} />
        </div>
      ) : releases.length === 0 ? (
        <div className="bf-card bf-empty-state">
          <span className="bf-empty-icon">
            <Package size={22} />
          </span>
          <h3>No Releases Scheduled</h3>
          <p>
            {isManagerOrAdmin
              ? "Add your first semantic version release above to link resolved defects."
              : "No software releases have been registered for this project yet."}
          </p>
        </div>
      ) : (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
            gap: "16px",
          }}
        >
          {releases.map((rel) => (
            <div key={rel.release_id} className="bf-card" style={{ display: "flex", flexDirection: "column" }}>
              <div className="bf-card-header">
                <div>
                  <span className="bf-mono" style={{ fontSize: "12px", fontWeight: 700, color: "var(--primary)" }}>
                    v{rel.version_number}
                  </span>
                  <h3 className="bf-card-title">
                    {rel.release_name || `Release ${rel.version_number}`}
                  </h3>
                </div>
                <StatusBadge type="status" value={rel.status} />
              </div>

              <div className="bf-card-body" style={{ flex: 1, display: "flex", flexDirection: "column", gap: "12px" }}>
                <p style={{ margin: 0, fontSize: "13px", color: "var(--text-secondary)" }}>
                  {rel.description || "No release notes provided."}
                </p>
                {rel.release_date && (
                  <small style={{ color: "var(--text-muted)" }}>
                    Target Date: <strong>{rel.release_date}</strong>
                  </small>
                )}

                <div style={{ marginTop: "auto", paddingTop: "10px", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                  {isManagerOrAdmin ? (
                    <>
                      <select
                        aria-label={`Status for release ${rel.version_number}`}
                        className="bf-select"
                        style={{ height: "32px", fontSize: "12.5px" }}
                        value={rel.status}
                        onChange={(e) => handleStatusChange(rel.release_id, e.target.value)}
                      >
                        <option value="planned">Planned</option>
                        <option value="in_progress">In Progress</option>
                        <option value="released">Released</option>
                        <option value="archived">Archived</option>
                      </select>
                      <button
                        type="button"
                        className="bf-btn bf-btn-sm bf-btn-danger-outline"
                        onClick={() => handleDelete(rel.release_id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  ) : (
                    <small style={{ color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: "5px" }}>
                      <Lock size={12} /> Manager permissions required
                    </small>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Releases;
