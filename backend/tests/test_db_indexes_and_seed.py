
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from backend.app.db.base import Base
from backend.app import models
from backend.app.db import seed


def test_required_database_indexes():
    expected_indexes = {
        "issues": {
            "sprint_id",
            "release_id",
            "status",
            "severity",
            "priority",
            "assigned_to",
            "created_at",
        },
        "comments": {"issue_id"},
        "issue_history": {"issue_id"},
        "notifications": {"user_id", "is_read"},
        "sprints": {"project_id"},
        "releases": {"project_id"},
        "issue_attachments": {"issue_id"},
        "ai_recommendations": {"issue_id"},
    }

    for table_name, columns in expected_indexes.items():
        table = Base.metadata.tables[table_name]

        indexed_columns = {
            column.name
            for index in table.indexes
            for column in index.columns
        }

        for column in columns:
            assert column in indexed_columns, (
                f"Missing index on {table_name}.{column}"
            )


def test_seed_database_is_idempotent(monkeypatch):
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    Base.metadata.create_all(bind=test_engine)

    TestSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=test_engine,
    )

    monkeypatch.setattr(seed, "engine", test_engine)
    monkeypatch.setattr(seed, "SessionLocal", TestSessionLocal)

    try:
        seed.seed_database()
        seed.seed_database()

        db = TestSessionLocal()

        try:
            from backend.app.models import User, Sprint, Release, Issue

            assert db.query(User).count() == 4
            assert db.query(Sprint).count() == 2
            assert db.query(Release).count() == 1
            assert db.query(Issue).count() == 4

        finally:
            db.close()

    finally:
        Base.metadata.drop_all(bind=test_engine)
        test_engine.dispose()
