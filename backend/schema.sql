-- BugFlow database performance indexes

-- Issues
CREATE INDEX IF NOT EXISTS ix_issues_sprint_id ON issues (sprint_id);
CREATE INDEX IF NOT EXISTS ix_issues_release_id ON issues (release_id);
CREATE INDEX IF NOT EXISTS ix_issues_status ON issues (status);
CREATE INDEX IF NOT EXISTS ix_issues_severity ON issues (severity);
CREATE INDEX IF NOT EXISTS ix_issues_priority ON issues (priority);
CREATE INDEX IF NOT EXISTS ix_issues_assigned_to ON issues (assigned_to);
CREATE INDEX IF NOT EXISTS ix_issues_created_at ON issues (created_at);

-- Comments
CREATE INDEX IF NOT EXISTS ix_comments_issue_id ON comments (issue_id);

-- Issue history
CREATE INDEX IF NOT EXISTS ix_issue_history_issue_id ON issue_history (issue_id);

-- Notifications
CREATE INDEX IF NOT EXISTS ix_notifications_user_id ON notifications (user_id);
CREATE INDEX IF NOT EXISTS ix_notifications_is_read ON notifications (is_read);

-- Sprints
CREATE INDEX IF NOT EXISTS ix_sprints_project_id ON sprints (project_id);

-- Releases
CREATE INDEX IF NOT EXISTS ix_releases_project_id ON releases (project_id);

-- Issue attachments
CREATE INDEX IF NOT EXISTS ix_issue_attachments_issue_id ON issue_attachments (issue_id);

-- AI recommendations
CREATE INDEX IF NOT EXISTS ix_ai_recommendations_issue_id ON ai_recommendations (issue_id);