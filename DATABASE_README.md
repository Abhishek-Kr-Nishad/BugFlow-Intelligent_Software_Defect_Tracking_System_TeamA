# BugFlow Database Documentation

## Overview
BugFlow is an Intelligent Software Defect Tracking System with Resolution Assistance.

The database uses PostgreSQL, SQLAlchemy ORM, and Alembic.

## Technology Stack
- PostgreSQL
- Python and FastAPI
- SQLAlchemy ORM
- Alembic migrations

## Database Tables
1. users - User accounts and roles
2. projects - Project information
3. project_members - Project membership
4. sprints - Sprint schedules and goals
5. releases - Release and version information
6. issues - Bugs, feature requests, enhancements and technical debt
7. comments - Issue comments
8. issue_history - Tracks issue changes
9. issue_resolution - Root causes and solutions
10. issue_attachments - Attachment metadata
11. notifications - User notifications
12. ai_recommendations - AI-generated recommendations

## Database Relationships
- Projects contain members, sprints, releases and issues.
- Issues can have comments, history, attachments and AI recommendations.
- Issues can belong to a sprint and a release.
- An issue can have one resolution record.

Refer to `er.png` for the Entity Relationship Diagram.

## Database Setup
1. Install PostgreSQL.
2. Create a database named `bugflow`.
3. Configure database credentials in `.env`.
4. Install dependencies using `pip install -r backend/requirements.txt`.

## SQL Files
- `backend/schema.sql` contains database index definitions.
- `seed.sql` contains sample data.
- `er.png` shows the database relationships.

## Alembic Migrations
Migration files are located in `backend/alembic/versions/`.

The database performance migration adds indexes to frequently queried columns in:
- issues
- comments
- issue_history
- notifications
- sprints
- releases
- issue_attachments
- ai_recommendations

The migration revision is `m4_db_performance_indexes`, with parent revision `a925e4a4f059`.

Run migrations from the backend directory:

```bash
python -m alembic upgrade head
```

To view migration history:

```bash
python -m alembic history
```

To view the current revision:

```bash
python -m alembic current
```

To roll back one migration:

```bash
python -m alembic downgrade -1
```

## Demo Seed Data

Run the seed script from the backend directory:

```bash
python -m app.db.seed
```

When using Docker:

```bash
docker compose exec backend python -m app.db.seed
```

### Demo Login Credentials

All four demo accounts use the password `BugFlow@123`.

| Role | Email |
|---|---|
| Admin | admin@bugflow.com |
| Project Manager | pm@bugflow.com |
| Developer | dev@bugflow.com |
| User | user@bugflow.com |

The seed script creates demo users, sprints, releases and issues. It should be safe to run multiple times.

## Important Notes
- Keep credentials in `.env`.
- Never commit `.env`.
- Keep SQL scripts and SQLAlchemy models synchronized.
- Use sample seed data for development and demonstration.
- Apply Alembic migrations to keep the database schema up to date.
