const RAW_BASE_URL =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
export const API_BASE_URL = RAW_BASE_URL.replace(/\/$/, "") + "/api/v1";

const TOKEN_KEY = "bugflow_token";
const USER_KEY = "bugflow_user";
const PROJECT_KEY = "bugflow_project_id";

export function saveAuth(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function getUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    logout();
    return null;
  }
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(PROJECT_KEY);
}

export function getSelectedProject() {
  return localStorage.getItem(PROJECT_KEY);
}

export function setSelectedProject(projectId) {
  if (projectId) {
    localStorage.setItem(PROJECT_KEY, projectId);
  } else {
    localStorage.removeItem(PROJECT_KEY);
  }
}

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function parseErrorDetail(response) {
  const data = await response.json().catch(() => ({}));
  if (typeof data.detail === "string") return data.detail;
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    return data.detail.map((item) => item.msg || JSON.stringify(item)).join("; ");
  }
  if (typeof data.message === "string") return data.message;
  return `Request failed (${response.status})`;
}

export async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  const isFormData =
    typeof FormData !== "undefined" && options.body instanceof FormData;

  const headers = {
    ...(options.body && !isFormData ? { "Content-Type": "application/json" } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && !options.skipAuthRedirect) {
    logout();
    if (window.location.pathname !== "/login") {
      window.location.href = "/login";
    }
    throw new ApiError(await parseErrorDetail(response), 401);
  }

  if (!response.ok) {
    throw new ApiError(await parseErrorDetail(response), response.status);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json().catch(() => null);
}

async function downloadAuthenticatedFile(endpoint, fallbackFilename) {
  const token = getToken();
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    throw new ApiError(await parseErrorDetail(response), response.status);
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match ? match[1] : fallbackFilename;

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// Authentication
export async function loginUser(email, password) {
  const data = await apiRequest("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
    skipAuthRedirect: true,
  });
  saveAuth(data.access_token, data.user);
  return data;
}

export async function registerUser(name, email, password, role = "tester") {
  return apiRequest("/auth/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password, role }),
    skipAuthRedirect: true,
  });
}

export async function getCurrentUser() {
  return apiRequest("/auth/me");
}

export async function getUsers() {
  return apiRequest("/auth/users");
}

// Projects & Team Members
export async function getProjects() {
  return apiRequest("/projects");
}

export async function getProject(projectId) {
  return apiRequest(`/projects/${projectId}`);
}

export async function createProject(projectData) {
  return apiRequest("/projects", {
    method: "POST",
    body: JSON.stringify(projectData),
  });
}

export async function updateProject(projectId, projectData) {
  return apiRequest(`/projects/${projectId}`, {
    method: "PATCH",
    body: JSON.stringify(projectData),
  });
}

export async function getProjectMembers(projectId) {
  return apiRequest(`/projects/${projectId}/members`);
}

export async function addProjectMember(projectId, memberData) {
  return apiRequest(`/projects/${projectId}/members`, {
    method: "POST",
    body: JSON.stringify(memberData),
  });
}

export async function removeProjectMember(projectId, userId) {
  return apiRequest(`/projects/${projectId}/members/${userId}`, {
    method: "DELETE",
  });
}

// Issues, Comments & Audit History
export async function getProjectIssues(projectId, filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, value);
    }
  });
  const query = params.toString();
  return apiRequest(`/projects/${projectId}/issues${query ? `?${query}` : ""}`);
}

export async function createIssue(projectId, issueData) {
  return apiRequest(`/projects/${projectId}/issues`, {
    method: "POST",
    body: JSON.stringify(issueData),
  });
}

export async function getProjectIssueSummary(projectId) {
  return apiRequest(`/projects/${projectId}/issues/summary`);
}

export async function getIssue(issueId) {
  return apiRequest(`/issues/${issueId}`);
}

export async function updateIssue(issueId, payload) {
  return apiRequest(`/issues/${issueId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function getIssueHistory(issueId) {
  return apiRequest(`/issues/${issueId}/history`);
}

export async function getIssueComments(issueId) {
  return apiRequest(`/issues/${issueId}/comments`);
}

export async function addIssueComment(issueId, commentText) {
  return apiRequest(`/issues/${issueId}/comments`, {
    method: "POST",
    body: JSON.stringify({ comment_text: commentText }),
  });
}

// Sprints
export async function getSprints(projectId) {
  return apiRequest(`/projects/${projectId}/sprints`);
}

export async function createSprint(projectId, sprintData) {
  return apiRequest(`/projects/${projectId}/sprints`, {
    method: "POST",
    body: JSON.stringify(sprintData),
  });
}

export async function updateSprint(projectId, sprintId, payload) {
  return apiRequest(`/projects/${projectId}/sprints/${sprintId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteSprint(projectId, sprintId) {
  return apiRequest(`/projects/${projectId}/sprints/${sprintId}`, {
    method: "DELETE",
  });
}

export async function getSprintSummary(projectId, sprintId) {
  return apiRequest(`/projects/${projectId}/sprints/${sprintId}/summary`);
}

// Releases
export async function getReleases(projectId) {
  return apiRequest(`/projects/${projectId}/releases`);
}

export async function createRelease(projectId, releaseData) {
  return apiRequest(`/projects/${projectId}/releases`, {
    method: "POST",
    body: JSON.stringify(releaseData),
  });
}

export async function updateRelease(projectId, releaseId, payload) {
  return apiRequest(`/projects/${projectId}/releases/${releaseId}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function deleteRelease(projectId, releaseId) {
  return apiRequest(`/projects/${projectId}/releases/${releaseId}`, {
    method: "DELETE",
  });
}

// Resolutions
export async function getIssueResolution(issueId) {
  return apiRequest(`/issues/${issueId}/resolution`);
}

export async function createIssueResolution(issueId, payload) {
  return apiRequest(`/issues/${issueId}/resolution`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateIssueResolution(issueId, payload) {
  return apiRequest(`/issues/${issueId}/resolution`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

// Notifications
export async function getNotifications(unreadOnly = false) {
  return apiRequest(`/notifications${unreadOnly ? "?unread_only=true" : ""}`);
}

export async function getUnreadNotificationCount() {
  return apiRequest("/notifications/unread-count");
}

export async function markNotificationRead(notificationId) {
  return apiRequest(`/notifications/${notificationId}/read`, {
    method: "PATCH",
  });
}

export async function markAllNotificationsRead() {
  return apiRequest("/notifications/read-all", {
    method: "PATCH",
  });
}

// Attachments
export async function getIssueAttachments(issueId) {
  return apiRequest(`/issues/${issueId}/attachments`);
}

export async function uploadIssueAttachment(issueId, file) {
  const formData = new FormData();
  formData.append("file", file);
  return apiRequest(`/issues/${issueId}/attachments`, {
    method: "POST",
    body: formData,
  });
}

export async function downloadIssueAttachment(issueId, attachmentId, fileName) {
  return downloadAuthenticatedFile(
    `/issues/${issueId}/attachments/${attachmentId}/download`,
    fileName || "attachment"
  );
}

export async function deleteIssueAttachment(issueId, attachmentId) {
  return apiRequest(`/issues/${issueId}/attachments/${attachmentId}`, {
    method: "DELETE",
  });
}

// AI Triage Recommendations
export async function generateAiRecommendation(issueId) {
  return apiRequest(`/issues/${issueId}/ai-recommendations`, {
    method: "POST",
  });
}

export async function getIssueAiRecommendations(issueId) {
  return apiRequest(`/issues/${issueId}/ai-recommendations`);
}

export async function getLatestAiRecommendation(issueId) {
  return apiRequest(`/issues/${issueId}/ai-recommendations/latest`);
}

export async function applyAiRecommendation(issueId, recommendationId) {
  return apiRequest(
    `/issues/${issueId}/ai-recommendations/${recommendationId}/apply`,
    { method: "POST" }
  );
}

// Analytics & CSV Export
export async function getProjectAnalytics(projectId) {
  return apiRequest(`/projects/${projectId}/analytics`);
}

export async function downloadProjectAnalyticsCsv(projectId) {
  return downloadAuthenticatedFile(
    `/projects/${projectId}/analytics/export.csv`,
    "bugflow-project-report.csv"
  );
}
