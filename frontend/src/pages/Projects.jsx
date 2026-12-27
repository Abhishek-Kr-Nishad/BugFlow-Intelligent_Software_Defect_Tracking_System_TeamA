import { useCallback, useEffect, useState } from "react";
import { FolderKanban, FolderPlus, Lock, Trash2, UserPlus } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import {
  addProjectMember,
  createProject,
  getProjectMembers,
  getUsers,
  removeProjectMember,
} from "../services/api";
import StatusBadge from "../components/StatusBadge";

function Projects() {
  const toast = useToast();
  const {
    role,
    isManagerOrAdmin,
    projects,
    activeProjectId,
    selectProject,
    refreshProjects,
  } = useAuth();

  const [members, setMembers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [projectName, setProjectName] = useState("");
  const [projectDesc, setProjectDesc] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [memberRole, setMemberRole] = useState("developer");

  const fetchWorkspaceData = useCallback(async () => {
    const [mems, usersList] = await Promise.all([
      activeProjectId ? getProjectMembers(activeProjectId) : Promise.resolve([]),
      isManagerOrAdmin ? getUsers() : Promise.resolve([]),
    ]);
    return {
      mems: Array.isArray(mems) ? mems : [],
      usersList: Array.isArray(usersList) ? usersList : [],
    };
  }, [activeProjectId, isManagerOrAdmin]);

  const loadWorkspaceData = useCallback(async () => {
    try {
      const { mems, usersList } = await fetchWorkspaceData();
      setMembers(mems);
      setAllUsers(usersList);
    } catch (err) {
      toast.error(err.message || "Failed to load team data.");
    }
  }, [fetchWorkspaceData, toast]);

  useEffect(() => {
    let active = true;
    fetchWorkspaceData()
      .then(({ mems, usersList }) => {
        if (!active) return;
        setMembers(mems);
        setAllUsers(usersList);
      })
      .catch((err) => {
        if (active) toast.error(err.message || "Failed to load team data.");
      });
    return () => {
      active = false;
    };
  }, [fetchWorkspaceData, toast]);

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      const created = await createProject({
        project_name: projectName.trim(),
        description: projectDesc.trim() || null,
      });
      await refreshProjects();
      selectProject(created.project_id);
      setProjectName("");
      setProjectDesc("");
      toast.success(`Project "${created.project_name}" created.`);
    } catch (err) {
      toast.error(err.message || "Failed to create project.");
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    if (!activeProjectId || !selectedUserId) return;
    try {
      await addProjectMember(activeProjectId, {
        user_id: selectedUserId,
        role: memberRole,
      });
      setSelectedUserId("");
      toast.success("Team member added to project.");
      await loadWorkspaceData();
    } catch (err) {
      toast.error(err.message || "Could not add member.");
    }
  };

  const handleRemoveMember = async (userId) => {
    try {
      await removeProjectMember(activeProjectId, userId);
      toast.success("Member removed from project.");
      await loadWorkspaceData();
    } catch (err) {
      toast.error(err.message || "Failed to remove member.");
    }
  };

  const availableUsers = allUsers.filter(
    (u) => !members.some((m) => m.user_id === u.user_id)
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      <section className="bf-card" style={{ padding: "18px 22px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px" }}>
          <h2 style={{ margin: 0, fontSize: "18px" }}>Projects &amp; Team RBAC</h2>
          <StatusBadge type="role" value={role} />
        </div>
        <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)" }}>
          {isManagerOrAdmin
            ? "Admin / PM control active: create project workspaces and manage member access roles."
            : "Read-only RBAC view: only Admin or Project Manager can create projects or alter team membership."}
        </p>
      </section>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "20px",
          alignItems: "start",
        }}
      >
        {/* Workspaces Card */}
        <section className="bf-card">
          <div className="bf-card-header">
            <h3 className="bf-card-title">
              <FolderKanban size={16} color="var(--primary)" />
              <span>Project Workspaces ({projects.length})</span>
            </h3>
          </div>
          <div className="bf-card-body" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {projects.length === 0 ? (
              <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)" }}>
                No projects available.
              </p>
            ) : (
              projects.map((p) => {
                const isSelected = p.project_id === activeProjectId;
                return (
                  <div
                    key={p.project_id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "12px",
                      padding: "12px 14px",
                      borderRadius: "10px",
                      border: `1.5px solid ${
                        isSelected ? "var(--primary)" : "var(--border)"
                      }`,
                      background: isSelected ? "var(--primary-soft)" : "var(--bg-app)",
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <strong style={{ display: "block", fontSize: "14px", color: "var(--text-main)" }}>
                        {p.project_name}
                      </strong>
                      <small style={{ color: "var(--text-muted)" }}>
                        {p.description || "No description"}
                      </small>
                    </div>
                    <button
                      type="button"
                      className={`bf-btn bf-btn-sm ${
                        isSelected ? "bf-btn-primary" : "bf-btn-secondary"
                      }`}
                      onClick={() => selectProject(p.project_id)}
                    >
                      {isSelected ? "Active" : "Select"}
                    </button>
                  </div>
                );
              })
            )}

            {isManagerOrAdmin ? (
              <form
                onSubmit={handleCreateProject}
                style={{
                  marginTop: "10px",
                  paddingTop: "16px",
                  borderTop: "1px solid var(--border)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "10px",
                }}
              >
                <strong style={{ fontSize: "13px", display: "flex", alignItems: "center", gap: "6px" }}>
                  <FolderPlus size={15} color="var(--primary)" /> Create New Project
                </strong>
                <input
                  type="text"
                  className="bf-input"
                  placeholder="Project name (min 3 chars)"
                  minLength={3}
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  required
                />
                <input
                  type="text"
                  className="bf-input"
                  placeholder="Short description (optional)"
                  value={projectDesc}
                  onChange={(e) => setProjectDesc(e.target.value)}
                />
                <div>
                  <button type="submit" className="bf-btn bf-btn-primary">
                    <FolderPlus size={15} />
                    <span>Create Project</span>
                  </button>
                </div>
              </form>
            ) : (
              <small style={{ color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: "5px", marginTop: "6px" }}>
                <Lock size={12} /> Project creation restricted to Admin / Project Manager.
              </small>
            )}
          </div>
        </section>

        {/* Team Members Card */}
        <section className="bf-card">
          <div className="bf-card-header">
            <h3 className="bf-card-title">Active Project Members ({members.length})</h3>
          </div>
          <div className="bf-card-body" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {!activeProjectId ? (
              <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)" }}>
                Select a project first to manage team members.
              </p>
            ) : (
              <>
                <div className="bf-table-wrap">
                  <table className="bf-table">
                    <thead>
                      <tr>
                        <th>Member</th>
                        <th>Role</th>
                        {isManagerOrAdmin && <th style={{ textAlign: "right" }}>Action</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {members.map((m) => (
                        <tr key={m.user_id}>
                          <td>
                            <strong style={{ display: "block", fontSize: "13px", color: "var(--text-main)" }}>
                              {m.name}
                            </strong>
                            <small style={{ color: "var(--text-muted)" }}>{m.email}</small>
                          </td>
                          <td>
                            <StatusBadge type="role" value={m.role} />
                          </td>
                          {isManagerOrAdmin && (
                            <td style={{ textAlign: "right" }}>
                              <button
                                type="button"
                                className="bf-btn bf-btn-sm bf-btn-danger-outline"
                                onClick={() => handleRemoveMember(m.user_id)}
                                aria-label={`Remove ${m.name}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {isManagerOrAdmin && (
                  <form
                    onSubmit={handleAddMember}
                    style={{
                      paddingTop: "14px",
                      borderTop: "1px solid var(--border)",
                      display: "flex",
                      flexDirection: "column",
                      gap: "10px",
                    }}
                  >
                    <strong style={{ fontSize: "13px", display: "flex", alignItems: "center", gap: "6px" }}>
                      <UserPlus size={15} color="var(--primary)" /> Add Registered User
                    </strong>
                    <select
                      className="bf-select"
                      value={selectedUserId}
                      onChange={(e) => setSelectedUserId(e.target.value)}
                      required
                    >
                      <option value="">
                        {availableUsers.length === 0
                          ? "All registered users are already members"
                          : "-- Select User --"}
                      </option>
                      {availableUsers.map((u) => (
                        <option key={u.user_id} value={u.user_id}>
                          {u.name} ({u.email} · {u.role})
                        </option>
                      ))}
                    </select>
                    <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                      <select
                        className="bf-select"
                        value={memberRole}
                        onChange={(e) => setMemberRole(e.target.value)}
                      >
                        <option value="developer">Developer</option>
                        <option value="tester">Tester</option>
                        <option value="project_manager">Project Manager</option>
                      </select>
                      <button
                        type="submit"
                        className="bf-btn bf-btn-primary"
                        disabled={!selectedUserId}
                      >
                        Add Member
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

export default Projects;
