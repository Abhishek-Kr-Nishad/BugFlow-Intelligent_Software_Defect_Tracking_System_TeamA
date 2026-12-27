
from datetime import date
from uuid import UUID

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.app.db.base import Base
from backend.app.db.session import get_db
from backend.app.main import app


@pytest.fixture()
def security_client():
    """Provide an isolated SQLite database for security tests."""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(connection, _record):
        cursor = connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=engine,
    )

    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(app) as client:
            yield client
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


def register_user(client, name, email, role="developer"):
    """Register a user and return its access token and profile."""
    password = "StrongPass123!"

    response = client.post(
        "/api/v1/auth/register",
        json={
            "name": name,
            "email": email,
            "password": password,
            "role": role,
        },
    )

    assert response.status_code == 201, response.text

    login = client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": password,
        },
    )

    assert login.status_code == 200, login.text

    data = login.json()

    return data["access_token"], data["user"], response.json()


def create_project(client, manager_token, name="Security Test Project"):
    """Create a project using a project manager account."""
    response = client.post(
        "/api/v1/projects",
        json={
            "project_name": name,
            "description": "Project for security testing",
        },
        headers={
            "Authorization": f"Bearer {manager_token}"
        },
    )

    assert response.status_code == 201, response.text

    return response.json()["project_id"]


def add_member(client, project_id, manager_token, user_id, role):
    """Add a user to a project."""
    response = client.post(
        f"/api/v1/projects/{project_id}/members",
        json={
            "user_id": user_id,
            "role": role,
        },
        headers={
            "Authorization": f"Bearer {manager_token}"
        },
    )

    assert response.status_code == 201, response.text


def create_issue(client, project_id, token):
    """Create an issue for security testing."""
    response = client.post(
        f"/api/v1/projects/{project_id}/issues",
        json={
            "title": "Security test issue",
            "description": "Issue used for access control testing",
            "issue_type": "bug",
            "severity": "high",
            "priority": "high",
            "status": "open",
        },
        headers={
            "Authorization": f"Bearer {token}"
        },
    )

    assert response.status_code == 201, response.text

    return response.json()["issue_id"]


def auth_header(token):
    return {"Authorization": f"Bearer {token}"}


# ---------------------------------------------------------
# 1. INVALID AND TAMPERED TOKEN TESTS
# ---------------------------------------------------------

@pytest.mark.parametrize(
    "invalid_token",
    [
        "invalid-token",
        "not.a.valid.jwt",
        "eyJhbGciOiJIUzI1NiJ9.invalid.signature",
        "",
    ],
)
def test_invalid_tokens_return_401(security_client, invalid_token):
    """Protected endpoints must reject malformed or invalid tokens."""
    protected_urls = [
        "/api/v1/auth/me",
        "/api/v1/projects",
    ]

    headers = {
        "Authorization": f"Bearer {invalid_token}"
    }

    for url in protected_urls:
        response = security_client.get(url, headers=headers)
        assert response.status_code == 401, (
            f"{url} accepted invalid token: {response.text}"
        )


def test_missing_bearer_token_returns_401(security_client):
    """Protected endpoints must reject requests without authentication."""
    response = security_client.get("/api/v1/auth/me")

    assert response.status_code == 401


# ---------------------------------------------------------
# 2. CROSS-PROJECT MEMBERSHIP ISOLATION
# ---------------------------------------------------------

def test_cross_project_access_is_forbidden(security_client):
    """A non-member must not access another project's resources."""

    client = security_client

    pm_token, pm_user, _ = register_user(
        client,
        "Security Manager",
        "security.pm@bugflow.test",
        "project_manager",
    )

    outsider_token, _, _ = register_user(
        client,
        "Outside User",
        "security.outsider@bugflow.test",
        "developer",
    )

    project_id = create_project(client, pm_token)

    issue_id = create_issue(client, project_id, pm_token)

    headers = auth_header(outsider_token)

    protected_urls = [
        f"/api/v1/projects/{project_id}/issues",
        f"/api/v1/projects/{project_id}/issues/summary",
        f"/api/v1/projects/{project_id}/analytics",
        f"/api/v1/projects/{project_id}/analytics/export.csv",
        f"/api/v1/projects/{project_id}/sprints",
        f"/api/v1/projects/{project_id}/releases",
        f"/api/v1/issues/{issue_id}/attachments",
        f"/api/v1/issues/{issue_id}/ai-recommendations",
    ]

    for url in protected_urls:
        response = client.get(url, headers=headers)

        assert response.status_code == 403, (
            f"Cross-project access was not blocked for {url}. "
            f"Received {response.status_code}: {response.text}"
        )


# ---------------------------------------------------------
# 3. ROLE-BASED ACCESS CONTROL
# ---------------------------------------------------------

def test_tester_and_developer_cannot_create_projects(security_client):
    """Only authorized system roles can create projects."""

    client = security_client

    tester_token, _, _ = register_user(
        client,
        "Security Tester",
        "rbac.tester@bugflow.test",
        "tester",
    )

    developer_token, _, _ = register_user(
        client,
        "Security Developer",
        "rbac.developer@bugflow.test",
        "developer",
    )

    payload = {
        "project_name": "Unauthorized Project"
    }

    for token in [tester_token, developer_token]:
        response = client.post(
            "/api/v1/projects",
            json=payload,
            headers=auth_header(token),
        )

        assert response.status_code == 403, response.text


def test_tester_and_developer_cannot_manage_members(security_client):
    """Only project managers may add project members."""

    client = security_client

    pm_token, _, _ = register_user(
        client,
        "Member Manager",
        "members.pm@bugflow.test",
        "project_manager",
    )

    tester_token, tester_user, _ = register_user(
        client,
        "Member Tester",
        "members.tester@bugflow.test",
        "tester",
    )

    developer_token, developer_user, _ = register_user(
        client,
        "Member Developer",
        "members.developer@bugflow.test",
        "developer",
    )

    project_id = create_project(client, pm_token)

    for token, user in [
        (tester_token, developer_user),
        (developer_token, tester_user),
    ]:
        response = client.post(
            f"/api/v1/projects/{project_id}/members",
            json={
                "user_id": user["user_id"],
                "role": "developer",
            },
            headers=auth_header(token),
        )

        assert response.status_code == 403, response.text


def test_tester_and_developer_cannot_assign_issues(security_client):
    """Tester and developer roles must not assign issues."""

    client = security_client

    pm_token, _, _ = register_user(
        client,
        "Assignment Manager",
        "assignment.pm@bugflow.test",
        "project_manager",
    )

    tester_token, tester_user, _ = register_user(
        client,
        "Assignment Tester",
        "assignment.tester@bugflow.test",
        "tester",
    )

    developer_token, developer_user, _ = register_user(
        client,
        "Assignment Developer",
        "assignment.developer@bugflow.test",
        "developer",
    )

    project_id = create_project(client, pm_token)

    add_member(
        client, project_id, pm_token,
        tester_user["user_id"], "tester",
    )

    add_member(
        client, project_id, pm_token,
        developer_user["user_id"], "developer",
    )

    issue_id = create_issue(client, project_id, pm_token)

    for token in [tester_token, developer_token]:
        response = client.patch(
            f"/api/v1/issues/{issue_id}",
            json={
                "assigned_to": developer_user["user_id"]
            },
            headers=auth_header(token),
        )

        assert response.status_code == 403, response.text


def test_tester_and_developer_cannot_mutate_sprints_or_releases(
    security_client,
):
    """Tester and developer roles cannot create, update or delete
    project sprints and releases.
    """

    client = security_client

    pm_token, _, _ = register_user(
        client,
        "Sprint Manager",
        "sprint.pm@bugflow.test",
        "project_manager",
    )

    tester_token, tester_user, _ = register_user(
        client,
        "Sprint Tester",
        "sprint.tester@bugflow.test",
        "tester",
    )

    developer_token, developer_user, _ = register_user(
        client,
        "Sprint Developer",
        "sprint.developer@bugflow.test",
        "developer",
    )

    project_id = create_project(client, pm_token)

    for user, role in [
        (tester_user, "tester"),
        (developer_user, "developer"),
    ]:
        add_member(
            client,
            project_id,
            pm_token,
            user["user_id"],
            role,
        )

    sprint_url = f"/api/v1/projects/{project_id}/sprints"
    release_url = f"/api/v1/projects/{project_id}/releases"

    sprint_payload = {
        "sprint_name": "Unauthorized Sprint",
        "goal": "Security test",
        "start_date": "2026-01-01",
        "end_date": "2026-01-14",
        "status": "planned",
    }

    release_payload = {
        "version_number": "SECURITY-1.0",
        "release_name": "Unauthorized Release",
        "description": "Security test",
        "release_date": "2026-01-14",
        "status": "planned",
    }

    for token in [tester_token, developer_token]:
        sprint_response = client.post(
            sprint_url,
            json=sprint_payload,
            headers=auth_header(token),
        )

        release_response = client.post(
            release_url,
            json=release_payload,
            headers=auth_header(token),
        )

        assert sprint_response.status_code == 403, sprint_response.text
        assert release_response.status_code == 403, release_response.text


def test_tester_and_developer_cannot_verify_resolutions(security_client):
    """Only project managers or admins can verify resolutions."""

    client = security_client

    pm_token, _, _ = register_user(
        client,
        "Resolution Manager",
        "resolution.pm@bugflow.test",
        "project_manager",
    )

    tester_token, tester_user, _ = register_user(
        client,
        "Resolution Tester",
        "resolution.tester@bugflow.test",
        "tester",
    )

    developer_token, developer_user, _ = register_user(
        client,
        "Resolution Developer",
        "resolution.developer@bugflow.test",
        "developer",
    )

    project_id = create_project(client, pm_token)

    for user, role in [
        (tester_user, "tester"),
        (developer_user, "developer"),
    ]:
        add_member(
            client,
            project_id,
            pm_token,
            user["user_id"],
            role,
        )

    issue_id = create_issue(client, project_id, pm_token)

    resolution_response = client.post(
        f"/api/v1/issues/{issue_id}/resolution",
        json={
            "root_cause": "Database configuration problem",
            "debugging_steps": "Checked database settings",
            "solution_description": "Corrected database configuration",
            "is_verified": False,
        },
        headers=auth_header(pm_token),
    )

    assert resolution_response.status_code == 201, (
        resolution_response.text
    )

    for token in [tester_token, developer_token]:
        response = client.patch(
            f"/api/v1/issues/{issue_id}/resolution",
            json={"is_verified": True},
            headers=auth_header(token),
        )

        assert response.status_code == 403, response.text


# ---------------------------------------------------------
# 4. PASSWORD HASH PROTECTION
# ---------------------------------------------------------

def test_password_hash_is_never_exposed(security_client):
    """Password hashes must not appear in user API responses."""

    client = security_client

    pm_token, _, registration_data = register_user(
        client,
        "Privacy Manager",
        "privacy.pm@bugflow.test",
        "project_manager",
    )

    developer_token, developer_user, _ = register_user(
        client,
        "Privacy Developer",
        "privacy.developer@bugflow.test",
        "developer",
    )

    assert "password_hash" not in registration_data

    me_response = client.get(
        "/api/v1/auth/me",
        headers=auth_header(developer_token),
    )

    assert me_response.status_code == 200
    assert "password_hash" not in me_response.json()

    users_response = client.get(
        "/api/v1/auth/users",
        headers=auth_header(pm_token),
    )

    assert users_response.status_code == 200

    for user in users_response.json():
        assert "password_hash" not in user

    project_id = create_project(client, pm_token)

    add_member(
        client,
        project_id,
        pm_token,
        developer_user["user_id"],
        "developer",
    )

    members_response = client.get(
        f"/api/v1/projects/{project_id}/members",
        headers=auth_header(pm_token),
    )

    assert members_response.status_code == 200

    for member in members_response.json():
        assert "password_hash" not in member
