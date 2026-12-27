import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Lock, Paperclip, Send, Trash2, UploadCloud } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { useToast } from "../context/useToast";
import {
  createIssue,
  getProjectMembers,
  getReleases,
  getSprints,
  uploadIssueAttachment,
} from "../services/api";
import "./CreateIssue.css";

function CreateIssue() {
  const navigate = useNavigate();
  const toast = useToast();
  const { role, isManagerOrAdmin, activeProjectId } = useAuth();

  const [members, setMembers] = useState([]);
  const [sprints, setSprints] = useState([]);
  const [releases, setReleases] = useState([]);
  const [queuedFiles, setQueuedFiles] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    steps: "",
    issue_type: "bug",
    severity: "medium",
    priority: "medium",
    sprint_id: "",
    release_id: "",
    assigned_to: "",
    module: "",
    browser: "",
    operatingSystem: "",
    device: "",
  });

  useEffect(() => {
    let active = true;
    async function loadOptions() {
      if (!activeProjectId) return;
      const [memberList, sprintList, releaseList] = await Promise.all([
        getProjectMembers(activeProjectId).catch(() => []),
        getSprints(activeProjectId).catch(() => []),
        getReleases(activeProjectId).catch(() => []),
      ]);
      if (!active) return;
      setMembers(Array.isArray(memberList) ? memberList : []);
      setSprints(Array.isArray(sprintList) ? sprintList : []);
      setReleases(Array.isArray(releaseList) ? releaseList : []);
    }
    loadOptions();
    return () => {
      active = false;
    };
  }, [activeProjectId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    if (selected.length === 0) return;
    setQueuedFiles((prev) => [...prev, ...selected]);
    e.target.value = "";
  };

  const removeQueuedFile = (index) => {
    setQueuedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeProjectId) {
      toast.error("Please select or create a project first.");
      return;
    }

    setSubmitting(true);
    const envParts = [
      formData.module ? `Module: ${formData.module}` : "",
      formData.browser ? `Browser: ${formData.browser}` : "",
      formData.operatingSystem ? `OS: ${formData.operatingSystem}` : "",
      formData.device ? `Device: ${formData.device}` : "",
    ].filter(Boolean);

    const fullDescription = [
      formData.description.trim(),
      formData.steps.trim() ? `\nSteps to Reproduce:\n${formData.steps.trim()}` : "",
      envParts.length > 0 ? `\nEnvironment: ${envParts.join(" | ")}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const payload = {
      title: formData.title.trim(),
      description: fullDescription || null,
      issue_type: formData.issue_type,
      severity: formData.severity,
      priority: formData.priority,
      status: "open",
      sprint_id: formData.sprint_id || null,
      release_id: formData.release_id || null,
      assigned_to:
        isManagerOrAdmin && formData.assigned_to ? formData.assigned_to : null,
    };

    try {
      const created = await createIssue(activeProjectId, payload);
      let failedUploads = 0;

      for (const file of queuedFiles) {
        try {
          await uploadIssueAttachment(created.issue_id, file);
        } catch {
          failedUploads += 1;
        }
      }

      if (failedUploads > 0) {
        toast.info(
          `Issue created, but ${failedUploads} attachment(s) failed validation.`
        );
      } else {
        toast.success("Issue reported successfully.");
      }
      navigate(`/issues/${created.issue_id}`);
    } catch (err) {
      toast.error(err.message || "Failed to create issue.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="bf-page-toolbar">
        <Link to="/issues" className="bf-btn bf-btn-sm bf-btn-secondary">
          <ArrowLeft size={14} />
          <span>Back to Issues</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="bf-create-layout">
        <div className="bf-create-stack">
          <section className="bf-card">
            <div className="bf-card-header">
              <div>
                <h2 className="bf-card-title">Defect Details</h2>
                <p className="bf-card-subtitle">
                  Provide a clear summary, reproduction steps, and environment context.
                </p>
              </div>
            </div>
            <div className="bf-card-body bf-create-stack">
              <div className="bf-field">
                <label className="bf-label" htmlFor="issue-title">
                  Title *
                </label>
                <input
                  id="issue-title"
                  name="title"
                  type="text"
                  className="bf-input"
                  placeholder="e.g. Login token expires prematurely on browser refresh"
                  minLength={3}
                  value={formData.title}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="bf-field">
                <label className="bf-label" htmlFor="issue-desc">
                  Description
                </label>
                <textarea
                  id="issue-desc"
                  name="description"
                  className="bf-textarea"
                  placeholder="Describe expected vs. actual behavior..."
                  value={formData.description}
                  onChange={handleChange}
                />
              </div>

              <div className="bf-field">
                <label className="bf-label" htmlFor="issue-steps">
                  Steps to Reproduce
                </label>
                <textarea
                  id="issue-steps"
                  name="steps"
                  className="bf-textarea"
                  placeholder="1. Navigate to...&#10;2. Click...&#10;3. Observe error..."
                  value={formData.steps}
                  onChange={handleChange}
                />
              </div>
            </div>
          </section>

          <section className="bf-card">
            <div className="bf-card-header">
              <h3 className="bf-card-title">Environment &amp; Attachments</h3>
            </div>
            <div className="bf-card-body bf-create-stack">
              <div className="bf-env-grid">
                <div className="bf-field">
                  <label className="bf-label" htmlFor="env-module">
                    Affected Module
                  </label>
                  <input
                    id="env-module"
                    name="module"
                    type="text"
                    className="bf-input"
                    placeholder="e.g. Auth / Dashboard"
                    value={formData.module}
                    onChange={handleChange}
                  />
                </div>
                <div className="bf-field">
                  <label className="bf-label" htmlFor="env-browser">
                    Browser
                  </label>
                  <input
                    id="env-browser"
                    name="browser"
                    type="text"
                    className="bf-input"
                    placeholder="e.g. Chrome 131"
                    value={formData.browser}
                    onChange={handleChange}
                  />
                </div>
                <div className="bf-field">
                  <label className="bf-label" htmlFor="env-os">
                    Operating System
                  </label>
                  <input
                    id="env-os"
                    name="operatingSystem"
                    type="text"
                    className="bf-input"
                    placeholder="e.g. Windows 11 / Ubuntu"
                    value={formData.operatingSystem}
                    onChange={handleChange}
                  />
                </div>
                <div className="bf-field">
                  <label className="bf-label" htmlFor="env-device">
                    Device / Viewport
                  </label>
                  <input
                    id="env-device"
                    name="device"
                    type="text"
                    className="bf-input"
                    placeholder="e.g. Desktop 1440px"
                    value={formData.device}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div>
                <label className="bf-dropzone">
                  <UploadCloud size={22} color="var(--primary)" />
                  <strong style={{ fontSize: "13.5px" }}>
                    Attach screenshots, logs, or PDFs
                  </strong>
                  <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                    PNG, JPG, PDF, LOG, TXT, CSV, JSON, ZIP (max 5 MB each)
                  </span>
                  <input
                    type="file"
                    multiple
                    onChange={handleFileSelect}
                    style={{ display: "none" }}
                  />
                </label>

                {queuedFiles.length > 0 && (
                  <div className="bf-queued-files">
                    {queuedFiles.map((file, index) => (
                      <div key={`${file.name}-${index}`} className="bf-queued-file">
                        <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <Paperclip size={14} color="var(--primary)" />
                          <span>{file.name}</span>
                          <small style={{ color: "var(--text-muted)" }}>
                            ({Math.max(1, Math.round(file.size / 1024))} KB)
                          </small>
                        </span>
                        <button
                          type="button"
                          className="bf-btn bf-btn-sm bf-btn-ghost"
                          onClick={() => removeQueuedFile(index)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        <aside className="bf-card bf-sticky-aside">
          <div className="bf-card-header">
            <h3 className="bf-card-title">Classification &amp; Routing</h3>
          </div>
          <div className="bf-card-body bf-create-stack">
            <div className="bf-field">
              <label className="bf-label" htmlFor="meta-type">
                Issue Type
              </label>
              <select
                id="meta-type"
                name="issue_type"
                className="bf-select"
                value={formData.issue_type}
                onChange={handleChange}
              >
                <option value="bug">Bug</option>
                <option value="feature_request">Feature Request</option>
                <option value="enhancement">Enhancement</option>
                <option value="technical_debt">Technical Debt</option>
              </select>
            </div>

            <div className="bf-field">
              <label className="bf-label" htmlFor="meta-severity">
                Severity
              </label>
              <select
                id="meta-severity"
                name="severity"
                className="bf-select"
                value={formData.severity}
                onChange={handleChange}
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="bf-field">
              <label className="bf-label" htmlFor="meta-priority">
                Priority
              </label>
              <select
                id="meta-priority"
                name="priority"
                className="bf-select"
                value={formData.priority}
                onChange={handleChange}
              >
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="bf-field">
              <label className="bf-label" htmlFor="meta-sprint">
                Target Sprint
              </label>
              <select
                id="meta-sprint"
                name="sprint_id"
                className="bf-select"
                value={formData.sprint_id}
                onChange={handleChange}
              >
                <option value="">Backlog (No Sprint)</option>
                {sprints.map((s) => (
                  <option key={s.sprint_id} value={s.sprint_id}>
                    {s.sprint_name} ({s.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="bf-field">
              <label className="bf-label" htmlFor="meta-release">
                Target Release
              </label>
              <select
                id="meta-release"
                name="release_id"
                className="bf-select"
                value={formData.release_id}
                onChange={handleChange}
              >
                <option value="">Unscheduled Release</option>
                {releases.map((r) => (
                  <option key={r.release_id} value={r.release_id}>
                    v{r.version_number}
                    {r.release_name ? ` — ${r.release_name}` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="bf-field">
              <label className="bf-label" htmlFor="meta-assignee">
                <span>Assignee</span>
                {!isManagerOrAdmin && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "var(--text-muted)", fontSize: "11px" }}>
                    <Lock size={12} /> Admin / PM only
                  </span>
                )}
              </label>
              <select
                id="meta-assignee"
                name="assigned_to"
                className="bf-select"
                value={formData.assigned_to}
                onChange={handleChange}
                disabled={!isManagerOrAdmin}
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.name} ({m.role})
                  </option>
                ))}
              </select>
              {!isManagerOrAdmin && (
                <small style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                  Role &quot;{role}&quot; submits to triage; an Admin or PM assigns ownership.
                </small>
              )}
            </div>

            <button
              type="submit"
              className="bf-btn bf-btn-primary"
              style={{ width: "100%", height: "42px", marginTop: "4px" }}
              disabled={submitting || !activeProjectId}
            >
              <Send size={15} />
              <span>{submitting ? "Submitting..." : "Submit Issue"}</span>
            </button>
          </div>
        </aside>
      </form>
    </div>
  );
}

export default CreateIssue;
