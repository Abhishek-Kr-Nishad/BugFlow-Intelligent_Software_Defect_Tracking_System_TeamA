
from datetime import date, datetime, timedelta
from time import perf_counter
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.app.db.base import Base
from backend.app.db.session import get_db
from backend.app.main import app
from backend.app.models.issue import Issue
from backend.app.models.issue_resolution import IssueResolution
from backend.app.models.release import Release
from backend.app.models.sprint import Sprint


@pytest.fixture()
def benchmark_client_and_db():
    """Create an isolated in-memory SQLite database."""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    @event.listens_for(engine, "connect")
    def enable_sqlite_foreign_keys(connection, _record):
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
            yield client, TestingSessionLocal
    finally:
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


def register_and_login(client):
    """Register and authenticate a benchmark project manager."""
    password = "StrongPass123!"
    email = "benchmark.pm@bugflow.test"

    registration = client.post(
        "/api/v1/auth/register",
        json={
            "name": "Benchmark Manager",
            "email": email,
            "password": password,
            "role": "project_manager",
        },
    )

    assert registration.status_code == 201, registration.text

    login = client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": password,
        },
    )

    assert login.status_code == 200, login.text

    data = login.json()
    return data["access_token"], data["user"]


def seed_benchmark_data(SessionLocal, project_id, user_id):
    """Insert 500 issues with linked sprints, releases and resolutions."""

    # API responses contain UUIDs as strings.
    project_id = UUID(str(project_id))
    user_id = UUID(str(user_id))

    db = SessionLocal()

    try:
        sprint = Sprint(
            project_id=project_id,
            sprint_name="Benchmark Sprint",
            goal="Performance testing",
            start_date=date(2026, 1, 1),
            end_date=date(2026, 1, 14),
            status="completed",
        )

        release = Release(
            project_id=project_id,
            version_number="BENCH-1.0",
            release_name="Benchmark Release",
            description="Performance test release",
            release_date=date(2026, 1, 14),
            status="released",
        )

        db.add_all([sprint, release])
        db.flush()

        issues = []
        resolutions = []

        base_time = datetime(2026, 1, 1, 9, 0, 0)

        for index in range(500):
            if index % 3 == 0:
                status = "resolved"
            elif index % 3 == 1:
                status = "in_progress"
            else:
                status = "open"

            issue_id = uuid4()

            issue = Issue(
                issue_id=issue_id,
                project_id=project_id,
                sprint_id=sprint.sprint_id,
                release_id=release.release_id,
                title=f"Benchmark issue {index + 1}",
                description=f"Performance benchmark record {index + 1}",
                issue_type="bug",
                severity=(
                    "critical",
                    "high",
                    "medium",
                    "low",
                )[index % 4],
                priority=(
                    "urgent",
                    "high",
                    "medium",
                    "low",
                )[index % 4],
                status=status,
                created_by=user_id,
                created_at=base_time + timedelta(minutes=index),
                updated_at=base_time + timedelta(minutes=index + 30),
            )

            issues.append(issue)

            if status == "resolved":
                resolutions.append(
                    IssueResolution(
                        issue_id=issue_id,
                        resolved_by=user_id,
                        root_cause="Benchmark root cause",
                        debugging_steps="Benchmark debugging steps",
                        solution_description="Benchmark solution applied",
                        is_verified=False,
                        resolved_at=(
                            base_time + timedelta(minutes=index + 30)
                        ),
                    )
                )

        db.add_all(issues)
        db.add_all(resolutions)
        db.commit()

    finally:
        db.close()


def measure_request(client, method, url, headers):
    """Measure API response time and verify successful response."""
    start = perf_counter()

    response = client.request(
        method,
        url,
        headers=headers,
    )

    elapsed_ms = (perf_counter() - start) * 1000

    print(
        f"BENCHMARK {method} {url}: "
        f"{elapsed_ms:.2f} ms"
    )

    assert response.status_code == 200, response.text

    # Generous limit to reduce CI timing instability.
    assert elapsed_ms < 5000, (
        f"{method} {url} took {elapsed_ms:.2f} ms"
    )

    return response, elapsed_ms


def test_500_issue_performance_benchmark(benchmark_client_and_db):
    """Verify performance and accuracy of four analytics endpoints."""

    client, SessionLocal = benchmark_client_and_db

    token, user = register_and_login(client)

    headers = {
        "Authorization": f"Bearer {token}"
    }

    # Create benchmark project.
    project_response = client.post(
        "/api/v1/projects",
        json={
            "project_name": "Performance Benchmark Project",
            "description": "Project containing 500 benchmark issues",
        },
        headers=headers,
    )

    assert project_response.status_code == 201, project_response.text

    project_id = project_response.json()["project_id"]

    # Insert 500 records directly into the isolated test database.
    seed_benchmark_data(
        SessionLocal,
        project_id,
        user["user_id"],
    )

    base_url = f"/api/v1/projects/{project_id}"

    # 1. Issues endpoint.
    issues_response, _ = measure_request(
        client,
        "GET",
        f"{base_url}/issues",
        headers,
    )

    issues = issues_response.json()

    assert len(issues) == 500

    # 2. Issues summary endpoint.
    summary_response, _ = measure_request(
        client,
        "GET",
        f"{base_url}/issues/summary",
        headers,
    )

    summary = summary_response.json()

    assert summary["total_issues"] == 500

    # 3. Analytics endpoint.
    analytics_response, _ = measure_request(
        client,
        "GET",
        f"{base_url}/analytics",
        headers,
    )

    analytics = analytics_response.json()

    assert analytics["total_issues"] == 500
    assert "average_resolution_hours" in analytics
    assert "daily_trends" in analytics
    assert "sprint_breakdown" in analytics
    assert "release_breakdown" in analytics

    # 4. CSV export endpoint.
    csv_response, _ = measure_request(
        client,
        "GET",
        f"{base_url}/analytics/export.csv",
        headers,
    )

    assert "text/csv" in csv_response.headers.get(
        "content-type", ""
    )

    assert "Benchmark issue" in csv_response.text

    print(
        "\nPERFORMANCE BENCHMARK PASSED: "
        "500 issues tested across four endpoints."
    )
