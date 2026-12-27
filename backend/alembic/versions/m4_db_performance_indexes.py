"""Add database performance indexes.

Revision ID: m4_db_performance_indexes
Revises: a925e4a4f059
"""

from alembic import op

revision = "m4_db_performance_indexes"
down_revision = "a925e4a4f059"
branch_labels = None
depends_on = None


def upgrade() -> None:
    indexes = [
        ("issues", "sprint_id"),
        ("issues", "release_id"),
        ("issues", "status"),
        ("issues", "severity"),
        ("issues", "priority"),
        ("issues", "assigned_to"),
        ("issues", "created_at"),
        ("comments", "issue_id"),
        ("issue_history", "issue_id"),
        ("notifications", "user_id"),
        ("notifications", "is_read"),
        ("sprints", "project_id"),
        ("releases", "project_id"),
        ("issue_attachments", "issue_id"),
        ("ai_recommendations", "issue_id"),
    ]

    for table, column in indexes:
        op.create_index(
            f"ix_{table}_{column}",
            table,
            [column],
            unique=False,
        )


def downgrade() -> None:
    indexes = [
        ("issues", "sprint_id"),
        ("issues", "release_id"),
        ("issues", "status"),
        ("issues", "severity"),
        ("issues", "priority"),
        ("issues", "assigned_to"),
        ("issues", "created_at"),
        ("comments", "issue_id"),
        ("issue_history", "issue_id"),
        ("notifications", "user_id"),
        ("notifications", "is_read"),
        ("sprints", "project_id"),
        ("releases", "project_id"),
        ("issue_attachments", "issue_id"),
        ("ai_recommendations", "issue_id"),
    ]

    for table, column in reversed(indexes):
        op.drop_index(f"ix_{table}_{column}", table_name=table)