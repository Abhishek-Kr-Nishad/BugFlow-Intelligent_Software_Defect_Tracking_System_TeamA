import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Download,
  History,
  Lock,
  MessageSquare,
  Paperclip,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import {
  addIssueComment,
  applyAiRecommendation,
  createIssueResolution,
  deleteIssueAttachment,
  downloadIssueAttachment,
  generateAiRecommendation,
  getIssue,
  getIssueAttachments,
  getIssueComments,
  getIssueHistory,
  getIssueResolution,
  getLatestAiRecommendation,
  getProjectMembers,
  getReleases,
  getSprints,
  updateIssue,
  updateIssueResolution,
  uploadIssueAttachment,
} from "../services/api";
import StatusBadge from "../components/StatusBadge";
import "./IssueDetails.css";

function IssueDetails() {
  const { id } = useParams();
  const toast = useToast();
  const { user, role, isManagerOrAdmin } = useAuth();

  const [issue, setIssue] = useState(null);
  const [members, setMembers] = useState([]);
  const [sprints, setSprints] = useState([]);
  const [releases, setReleases] = useState([]);
  const [comments, setComments] = useState([]);
  const [history, setHistory] = useState([]);
  const [resolution, setResolution] = useState(null);
  const [attachments, setAttachments] = useState([]);
  const [aiRec, setAiRec] = useState(null);

  const [loading, setLoading] = useState(true);
  const [savingControls, setSavingControls] = useState(false);
  const [runningAi, setRunningAi] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  const [statusInput, setStatusInput] = useState("open");
  const [priorityInput, setPriorityInput] = useState("medium");
  const [severityInput, setSeverityInput] = useState("medium");
  const [sprintInput, setSprintInput] = useState("");
  const [releaseInput, setReleaseInput] = useState("");
  const [assigneeInput, setAssigneeInput] = useState("");

  const [newComment, setNewComment] = useState("");
  const [rootCause, setRootCause] = useState("");
  const [debuggingSteps, setDebuggingSteps] = useState("");
  const [solutionDesc, setSolutionDesc] = useState("");

  const hydrateIssueBundle = useCallback(async () => {
    const issueData = await getIssue(id);
    const [
      memberList,
      sprintList,
      releaseList,
      commentList,
      historyList,
      resolutionData,
      attachmentList,
      latestAi,
    ] = await Promise.all([
      getProjectMembers(issueData.project_id).catch(() => []),
      getSprints(issueData.project_id).catch(() => []),
      getReleases(issueData.project_id).catch(() => []),
      getIssueComments(id).catch(() => []),
      getIssueHistory(id).catch(() => []),
      getIssueResolution(id).catch(() => null),
      getIssueAttachments(id).catch(() => []),
      getLatestAiRecommendation(id).catch(() => null),
    ]);

    return {
      issueData,
      memberList,
      sprintList,
      releaseList,
      commentList,
      historyList,
      resolutionData,
      attachmentList,
      latestAi,
    };
  }, [id]);

  const applyBundle = useCallback((data) => {
    setIssue(data.issueData);
    setStatusInput(data.issueData.status || "open");
    setPriorityInput(data.issueData.priority || "medium");
    setSeverityInput(data.issueData.severity || "medium");
    setSprintInput(data.issueData.sprint_id || "");
    setReleaseInput(data.issueData.release_id || "");
    setAssigneeInput(data.issueData.assigned_to || "");
    setMembers(Array.isArray(data.memberList) ? data.memberList : []);
    setSprints(Array.isArray(data.sprintList) ? data.sprintList : []);
    setReleases(Array.isArray(data.releaseList) ? data.releaseList : []);
    setComments(Array.isArray(data.commentList) ? data.commentList : []);
    setHistory(Array.isArray(data.historyList) ? data.historyList : []);
    setResolution(data.resolutionData);
    setAttachments(Array.isArray(data.attachmentList) ? data.attachmentList : []);
    setAiRec(data.latestAi);
  }, []);

  const reloadAll = useCallback(async () => {
    const data = await hydrateIssueBundle();
    applyBundle(data);
  }, [hydrateIssueBundle, applyBundle]);

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      try {
        const data = await hydrateIssueBundle();
        if (active) applyBundle(data);
      } catch (err) {
        if (active) toast.error(err.message || "Failed to load issue details.");
      } finally {
        if (active) setLoading(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [hydrateIssueBundle, applyBundle, toast]);

  const memberName = (userId) => {
    if (!userId) return "Unassigned";
    const found = members.find((m) => m.user_id === userId);
    return found ? `${found.name} (${found.role})` : `#${userId.slice(0, 8)}`;
  };

  const handleSaveControls = async (e) => {
    e.preventDefault();
    setSavingControls(true);
    try {
      const payload = {
        status: statusInput,
        priority: priorityInput,
        severity: severityInput,
        sprint_id: sprintInput || null,
        release_id: releaseInput || null,
      };
      if (isManagerOrAdmin) {
        payload.assigned_to = assigneeInput || null;
      }
      await updateIssue(id, payload);
      await reloadAll();
      toast.success("Issue updated and audit history recorded.");
    } catch (err) {
      toast.error(err.message || "Failed to update issue.");
    } finally {
      setSavingControls(false);
    }
  };

  const handleRunAiTriage = async () => {
    setRunningAi(true);
    try {
      const rec = await generateAiRecommendation(id);
      setAiRec(rec);
      toast.success("AI triage recommendation generated.");
    } catch (err) {
      toast.error(err.message || "Failed to run AI triage.");
    } finally {
      setRunningAi(false);
    }
  };

  const handleApplyAi = async () => {
    if (!aiRec) return;
    setRunningAi(true);
    try {
      await applyAiRecommendation(id, aiRec.recommendation_id);
      await reloadAll();
      toast.success("Applied AI severity & priority suggestions.");
    } catch (err) {
      toast.error(err.message || "Failed to apply AI suggestion.");
    } finally {
      setRunningAi(false);
    }
  };

  const handleCreateResolution = async (e) => {
    e.preventDefault();
    try {
      await createIssueResolution(id, {
        root_cause: rootCause.trim(),
        debugging_steps: debuggingSteps.trim() || null,
        solution_description: solutionDesc.trim(),
        is_verified: false,
      });
      setRootCause("");
      setDebuggingSteps("");
      setSolutionDesc("");
      await reloadAll();
      toast.success("Root-cause resolution submitted (pending verification).");
    } catch (err) {
      toast.error(err.message || "Failed to submit resolution.");
    }
  };

  const handleVerifyResolution = async () => {
    try {
      await updateIssueResolution(id, { is_verified: true });
      await reloadAll();
      toast.success("Resolution marked as verified.");
    } catch (err) {
      toast.error(err.message || "Only Admin or Project Manager can verify fixes.");
    }
  };

  const handleUploadAttachment = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      await uploadIssueAttachment(id, file);
      await reloadAll();
      toast.success(`Uploaded "${file.name}".`);
    } catch (err) {
      toast.error(err.message || "Attachment upload failed.");
    } finally {
      e.target.value = "";
      setUploadingFile(false);
    }
  };

  const handleDownloadAttachment = async (att) => {
    try {
      await downloadIssueAttachment(id, att.attachment_id, att.file_name);
    } catch (err) {
      toast.error(err.message || "Failed to download attachment.");
    }
  };

  const handleDeleteAttachment = async (att) => {
    try {
      await deleteIssueAttachment(id, att.attachment_id);
      await reloadAll();
      toast.success(`Deleted "${att.file_name}".`);
    } catch (err) {
      toast.error(err.message || "You do not have permission to delete this file.");
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    try {
      await addIssueComment(id, newComment.trim());
      setNewComment("");
      await reloadAll();
      toast.success("Comment posted.");
    } catch (err) {
      toast.error(err.message || "Failed to post comment.");
    }
  };

  if (loading) {
    return (
      <div className="bf-card bf-card-body">
        <div className="bf-skeleton" style={{ height: "280px" }} />
      </div>
    );
  }

  if (!issue) {
    return (
      <div className="bf-card bf-empty-state">
        <h3>Issue Not Found</h3>
        <p>You may lack membership access to this project or the issue was removed.</p>
        <Link to="/issues" className="bf-btn bf-btn-primary">
          Back to Issues
        </Link>
      </div>
    );
  }

  const sprintName =
    sprints.find((s) => s.sprint_id === issue.sprint_id)?.sprint_name || "Backlog";
  const releaseLabel =
    releases.find((r) => r.release_id === issue.release_id)?.version_number;

  return (
    <div>
      <header className="bf-details-header">
        <div>
          <Link to="/issues" className="bf-btn bf-btn-sm bf-btn-secondary">
            <ArrowLeft size={14} />
            <span>Back to Issues</span>
          </Link>
        </div>

        <div className="bf-details-title-row">
          <div>
            <small className="bf-mono" style={{ color: "var(--primary)", fontWeight: 700 }}>
              ISSUE #{issue.issue_id.slice(0, 8).toUpperCase()}
            </small>
            <h2>{issue.title}</h2>
            <small style={{ color: "var(--text-muted)" }}>
              Created {new Date(issue.created_at).toLocaleString()} · Last updated{" "}
              {new Date(issue.updated_at).toLocaleString()}
            </small>
          </div>

          <div className="bf-details-badges">
            <StatusBadge type="status" value={issue.status} />
            <StatusBadge type="severity" value={issue.severity} />
            <StatusBadge type="priority" value={issue.priority} />
          </div>
        </div>
      </header>

      <div className="bf-details-grid">
        {/* Left Main Stream */}
        <div className="bf-details-stack">
          {/* Description */}
          <section className="bf-card">
            <div className="bf-card-header">
              <h3 className="bf-card-title">Description</h3>
            </div>
            <div className="bf-card-body">
              <p
                style={{
                  margin: 0,
                  whiteSpace: "pre-line",
                  color: "var(--text-secondary)",
                  lineHeight: 1.65,
                }}
              >
                {issue.description || "No detailed description provided."}
              </p>
            </div>
          </section>

          {/* AI Triage Card */}
          <section className="bf-card bf-ai-card">
            <div className="bf-card-header">
              <div>
                <h3 className="bf-card-title">
                  <Sparkles size={16} color="var(--primary)" />
                  <span>AI Bug Triage Insights</span>
                </h3>
                <p className="bf-card-subtitle">
                  Hybrid domain rules + historical similarity analysis
                </p>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                {aiRec && (
                  <button
                    type="button"
                    className="bf-btn bf-btn-sm bf-btn-secondary"
                    onClick={handleApplyAi}
                    disabled={runningAi}
                  >
                    Apply Severity &amp; Priority
                  </button>
                )}
                <button
                  type="button"
                  className="bf-btn bf-btn-sm bf-btn-primary"
                  onClick={handleRunAiTriage}
                  disabled={runningAi}
                >
                  <Sparkles size={14} />
                  <span>{runningAi ? "Analyzing..." : aiRec ? "Re-run Triage" : "Run AI Triage"}</span>
                </button>
              </div>
            </div>

            <div className="bf-card-body">
              {!aiRec ? (
                <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)" }}>
                  No AI triage analysis generated yet. Click &quot;Run AI Triage&quot; to predict severity, priority, likely root cause, and suggested fix.
                </p>
              ) : (
                <div>
                  <div className="bf-ai-metrics-row">
                    <div className="bf-ai-metric-box">
                      <small>Predicted Severity</small>
                      <StatusBadge type="severity" value={aiRec.predicted_severity} />
                    </div>
                    <div className="bf-ai-metric-box">
                      <small>Suggested Priority</small>
                      <StatusBadge type="priority" value={aiRec.suggested_priority} />
                    </div>
                    <div className="bf-ai-metric-box">
                      <small>Confidence Score</small>
                      <strong style={{ fontSize: "15px", color: "var(--primary)" }}>
                        {aiRec.confidence_score ?? "—"}%
                      </strong>
                    </div>
                  </div>
                  <p style={{ margin: "0 0 8px", fontSize: "13px", color: "var(--text-secondary)" }}>
                    <strong>Possible Root Cause:</strong> {aiRec.possible_root_cause}
                  </p>
                  <p style={{ margin: 0, fontSize: "13px", color: "var(--text-secondary)" }}>
                    <strong>Suggested Solution:</strong> {aiRec.suggested_solution}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Root Cause & Resolution */}
          <section className="bf-card">
            <div className="bf-card-header">
              <h3 className="bf-card-title">
                <ShieldCheck size={16} color="var(--success)" />
                <span>Root Cause &amp; Resolution</span>
              </h3>
              {resolution && (
                <span
                  className="bf-badge"
                  style={{
                    background: resolution.is_verified ? "var(--success-bg)" : "var(--warning-bg)",
                    color: resolution.is_verified ? "var(--success)" : "var(--warning)",
                    borderColor: resolution.is_verified ? "var(--success-border)" : "var(--warning-border)",
                  }}
                >
                  {resolution.is_verified ? (
                    <>
                      <CheckCircle2 size={12} /> Verified Fix
                    </>
                  ) : (
                    <>
                      <Clock size={12} /> Pending Verification
                    </>
                  )}
                </span>
              )}
            </div>

            <div className="bf-card-body">
              {resolution ? (
                <div className="bf-details-stack" style={{ gap: "10px" }}>
                  <p style={{ margin: 0, fontSize: "13.5px" }}>
                    <strong>Root Cause:</strong> {resolution.root_cause}
                  </p>
                  {resolution.debugging_steps && (
                    <p style={{ margin: 0, fontSize: "13.5px" }}>
                      <strong>Debugging Steps:</strong> {resolution.debugging_steps}
                    </p>
                  )}
                  <p style={{ margin: 0, fontSize: "13.5px" }}>
                    <strong>Solution:</strong> {resolution.solution_description}
                  </p>

                  {!resolution.is_verified && (
                    <div style={{ marginTop: "6px" }}>
                      {isManagerOrAdmin ? (
                        <button
                          type="button"
                          className="bf-btn bf-btn-success"
                          onClick={handleVerifyResolution}
                        >
                          <CheckCircle2 size={15} />
                          <span>Verify Resolution (Admin / PM)</span>
                        </button>
                      ) : (
                        <small style={{ color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: "5px" }}>
                          <Lock size={13} /> Only Admin or Project Manager can verify a resolution.
                        </small>
                      )}
                    </div>
                  )}
                </div>
              ) : role === "developer" || isManagerOrAdmin ? (
                <form onSubmit={handleCreateResolution} className="bf-details-stack" style={{ gap: "12px" }}>
                  <input
                    type="text"
                    className="bf-input"
                    placeholder="Root cause summary (min 5 characters)..."
                    minLength={5}
                    value={rootCause}
                    onChange={(e) => setRootCause(e.target.value)}
                    required
                  />
                  <input
                    type="text"
                    className="bf-input"
                    placeholder="Debugging steps taken (optional)..."
                    value={debuggingSteps}
                    onChange={(e) => setDebuggingSteps(e.target.value)}
                  />
                  <textarea
                    className="bf-textarea"
                    placeholder="Solution description (min 5 characters)..."
                    minLength={5}
                    value={solutionDesc}
                    onChange={(e) => setSolutionDesc(e.target.value)}
                    required
                  />
                  <div>
                    <button type="submit" className="bf-btn bf-btn-primary">
                      Submit Fix &amp; Resolve Issue
                    </button>
                  </div>
                </form>
              ) : (
                <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "6px" }}>
                  <Lock size={14} /> No resolution submitted yet. Developers or Admin/PM log root-cause fixes once resolved.
                </p>
              )}
            </div>
          </section>

          {/* Attachments */}
          <section className="bf-card">
            <div className="bf-card-header">
              <h3 className="bf-card-title">
                <Paperclip size={16} />
                <span>Attachments ({attachments.length})</span>
              </h3>
              <label className="bf-btn bf-btn-sm bf-btn-secondary" style={{ cursor: "pointer" }}>
                <Upload size={14} />
                <span>{uploadingFile ? "Uploading..." : "Upload File"}</span>
                <input
                  type="file"
                  onChange={handleUploadAttachment}
                  disabled={uploadingFile}
                  style={{ display: "none" }}
                />
              </label>
            </div>
            <div className="bf-card-body">
              {attachments.length === 0 ? (
                <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)" }}>
                  No attachments uploaded yet.
                </p>
              ) : (
                <div className="bf-attachment-list">
                  {attachments.map((att) => {
                    const canDelete =
                      att.uploaded_by === user?.user_id || isManagerOrAdmin;
                    return (
                      <div key={att.attachment_id} className="bf-attachment-row">
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ display: "block", fontSize: "13px", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {att.file_name}
                          </strong>
                          <small style={{ color: "var(--text-muted)", fontSize: "11.5px" }}>
                            Uploaded by {att.uploader_name || "Member"} ·{" "}
                            {new Date(att.uploaded_at).toLocaleString()}
                          </small>
                        </div>
                        <div style={{ display: "flex", gap: "6px" }}>
                          <button
                            type="button"
                            className="bf-btn bf-btn-sm bf-btn-secondary"
                            onClick={() => handleDownloadAttachment(att)}
                            aria-label={`Download ${att.file_name}`}
                          >
                            <Download size={14} />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              className="bf-btn bf-btn-sm bf-btn-danger-outline"
                              onClick={() => handleDeleteAttachment(att)}
                              aria-label={`Delete ${att.file_name}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Comments */}
          <section className="bf-card">
            <div className="bf-card-header">
              <h3 className="bf-card-title">
                <MessageSquare size={16} />
                <span>Discussion ({comments.length})</span>
              </h3>
            </div>
            <div className="bf-card-body bf-details-stack" style={{ gap: "14px" }}>
              {comments.length === 0 ? (
                <p style={{ margin: 0, fontSize: "13px", color: "var(--text-muted)" }}>
                  No comments yet. Start the discussion below.
                </p>
              ) : (
                <div className="bf-comments-list">
                  {comments.map((c) => (
                    <div key={c.comment_id} className="bf-comment-item">
                      <div className="bf-comment-avatar">
                        {(c.author_name || "U").charAt(0).toUpperCase()}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: "8px", marginBottom: "4px" }}>
                          <strong style={{ fontSize: "13px" }}>
                            {c.author_name || "Member"}
                          </strong>
                          <small style={{ color: "var(--text-muted)", fontSize: "11.5px" }}>
                            {new Date(c.created_at).toLocaleString()}
                          </small>
                        </div>
                        <p style={{ margin: 0, fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.5 }}>
                          {c.comment_text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleAddComment} className="bf-details-stack" style={{ gap: "10px" }}>
                <textarea
                  className="bf-textarea"
                  placeholder="Write an update or question..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                />
                <div>
                  <button type="submit" className="bf-btn bf-btn-primary">
                    Post Comment
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>

        {/* Right Sticky Sidebar */}
        <aside className="bf-details-stack">
          <section className="bf-card">
            <div className="bf-card-header">
              <h3 className="bf-card-title">Issue Controls (RBAC)</h3>
            </div>
            <div className="bf-card-body">
              <form onSubmit={handleSaveControls} className="bf-details-stack" style={{ gap: "12px" }}>
                <div className="bf-field">
                  <label className="bf-label" htmlFor="ctrl-status">Workflow Status</label>
                  <select
                    id="ctrl-status"
                    className="bf-select"
                    value={statusInput}
                    onChange={(e) => setStatusInput(e.target.value)}
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <div className="bf-field">
                  <label className="bf-label" htmlFor="ctrl-severity">Severity</label>
                  <select
                    id="ctrl-severity"
                    className="bf-select"
                    value={severityInput}
                    onChange={(e) => setSeverityInput(e.target.value)}
                  >
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div className="bf-field">
                  <label className="bf-label" htmlFor="ctrl-priority">Priority</label>
                  <select
                    id="ctrl-priority"
                    className="bf-select"
                    value={priorityInput}
                    onChange={(e) => setPriorityInput(e.target.value)}
                  >
                    <option value="urgent">Urgent</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>

                <div className="bf-field">
                  <label className="bf-label" htmlFor="ctrl-sprint">Sprint</label>
                  <select
                    id="ctrl-sprint"
                    className="bf-select"
                    value={sprintInput}
                    onChange={(e) => setSprintInput(e.target.value)}
                  >
                    <option value="">Backlog (None)</option>
                    {sprints.map((s) => (
                      <option key={s.sprint_id} value={s.sprint_id}>
                        {s.sprint_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bf-field">
                  <label className="bf-label" htmlFor="ctrl-release">Release</label>
                  <select
                    id="ctrl-release"
                    className="bf-select"
                    value={releaseInput}
                    onChange={(e) => setReleaseInput(e.target.value)}
                  >
                    <option value="">Unscheduled</option>
                    {releases.map((r) => (
                      <option key={r.release_id} value={r.release_id}>
                        v{r.version_number}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="bf-field">
                  <label className="bf-label" htmlFor="ctrl-assignee">
                    <span>Assignee</span>
                    {!isManagerOrAdmin && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "11px", color: "var(--text-muted)" }}>
                        <Lock size={12} /> Locked
                      </span>
                    )}
                  </label>
                  <select
                    id="ctrl-assignee"
                    className="bf-select"
                    value={assigneeInput}
                    onChange={(e) => setAssigneeInput(e.target.value)}
                    disabled={!isManagerOrAdmin}
                  >
                    <option value="">-- Unassigned --</option>
                    {members.map((m) => (
                      <option key={m.user_id} value={m.user_id}>
                        {m.name} ({m.role})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="bf-btn bf-btn-primary"
                  style={{ width: "100%" }}
                  disabled={savingControls}
                >
                  <Save size={15} />
                  <span>{savingControls ? "Saving..." : "Save Changes"}</span>
                </button>
              </form>
            </div>
          </section>

          <section className="bf-card">
            <div className="bf-card-header">
              <h3 className="bf-card-title">Metadata</h3>
            </div>
            <div className="bf-card-body" style={{ padding: "12px 20px" }}>
              <div className="bf-meta-row">
                <span>Issue Type</span>
                <strong>{issue.issue_type}</strong>
              </div>
              <div className="bf-meta-row">
                <span>Sprint</span>
                <strong>{sprintName}</strong>
              </div>
              <div className="bf-meta-row">
                <span>Release</span>
                <strong>{releaseLabel ? `v${releaseLabel}` : "Unscheduled"}</strong>
              </div>
              <div className="bf-meta-row">
                <span>Assignee</span>
                <strong>{memberName(issue.assigned_to)}</strong>
              </div>
              <div className="bf-meta-row">
                <span>Reporter</span>
                <strong>{memberName(issue.created_by)}</strong>
              </div>
            </div>
          </section>

          <section className="bf-card">
            <div className="bf-card-header">
              <h3 className="bf-card-title">
                <History size={16} />
                <span>Audit History ({history.length})</span>
              </h3>
            </div>
            <div className="bf-card-body">
              {history.length === 0 ? (
                <p style={{ margin: 0, fontSize: "12.5px", color: "var(--text-muted)" }}>
                  No history records logged yet.
                </p>
              ) : (
                <div className="bf-timeline">
                  {history.map((h) => (
                    <div key={h.history_id} className="bf-timeline-item">
                      <span className="bf-timeline-dot" />
                      <strong>
                        {h.field_changed}: {h.old_value || "none"} →{" "}
                        {h.new_value || "none"}
                      </strong>
                      <small>
                        By {memberName(h.changed_by)} ·{" "}
                        {new Date(h.changed_at).toLocaleString()}
                      </small>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

export default IssueDetails;
