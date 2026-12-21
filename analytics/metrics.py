
from datetime import date, datetime, timezone
from collections import defaultdict


def _get_value(item, key, default=None):
    """Read a field from a dictionary or ORM object."""
    if isinstance(item, dict):
        return item.get(key, default)
    return getattr(item, key, default)


def _to_datetime(value):
    """Convert supported timestamp values into datetime objects."""
    if isinstance(value, datetime):
        return value

    if isinstance(value, date):
        return datetime.combine(value, datetime.min.time())

    if isinstance(value, str):
        try:
            return datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return None

    return None


def _to_date(value):
    """Convert datetime, date or ISO strings into a date."""
    parsed = _to_datetime(value)
    return parsed.date() if parsed else None


def _get_resolution_timestamp(defect):
    """Get the actual resolution timestamp when available."""
    resolution = _get_value(defect, "resolution")

    resolved_at = (
        _get_value(resolution, "resolved_at")
        if resolution is not None else None
    )

    resolved_at = resolved_at or _get_value(defect, "resolved_at")

    status = str(_get_value(defect, "status", "")).lower()

    if not resolved_at and status in ("resolved", "closed"):
        resolved_at = _get_value(defect, "updated_at")

    return resolved_at


def calculate_defect_metrics(defects):
    """
    Calculate comprehensive defect analytics.

    Supports dictionaries and SQLAlchemy Issue objects.
    Includes resolution rates, severity, priority,
    average fix time, average resolution hours and daily trends.
    """
    defects = list(defects)
    total_defects = len(defects)

    statuses = ("open", "in_progress", "resolved", "closed")

    status_counts = {status: 0 for status in statuses}
    severity_counts = {}
    priority_counts = {}

    daily = defaultdict(lambda: {"reported": 0, "resolved": 0})

    resolution_hours = []
    resolution_days = []

    for defect in defects:
        status = str(_get_value(defect, "status", "")).lower()

        if status in status_counts:
            status_counts[status] += 1

        severity = _get_value(defect, "severity", "Unknown") or "Unknown"
        priority = _get_value(defect, "priority", "unknown") or "unknown"

        severity_counts[severity] = severity_counts.get(severity, 0) + 1
        priority_counts[priority] = priority_counts.get(priority, 0) + 1

        created_at = _get_value(defect, "created_at")
        resolved_at = _get_resolution_timestamp(defect)

        created_date = _to_date(created_at)
        resolved_date = _to_date(resolved_at)

        if created_date:
            daily[created_date.isoformat()]["reported"] += 1

        if resolved_date and status in ("resolved", "closed"):
            daily[resolved_date.isoformat()]["resolved"] += 1

        created_datetime = _to_datetime(created_at)
        resolved_datetime = _to_datetime(resolved_at)

        if created_datetime and resolved_datetime:
            if created_datetime.tzinfo is not None:
                created_datetime = created_datetime.astimezone(
                    timezone.utc
                ).replace(tzinfo=None)

            if resolved_datetime.tzinfo is not None:
                resolved_datetime = resolved_datetime.astimezone(
                    timezone.utc
                ).replace(tzinfo=None)

            duration_hours = (
                resolved_datetime - created_datetime
            ).total_seconds() / 3600

            if duration_hours >= 0:
                resolution_hours.append(duration_hours)
                resolution_days.append(duration_hours / 24)

    resolved_defects = status_counts["resolved"]
    closed_defects = status_counts["closed"]

    resolution_rate = (
        (resolved_defects + closed_defects) / total_defects * 100
        if total_defects else 0
    )

    average_resolution_hours = (
        sum(resolution_hours) / len(resolution_hours)
        if resolution_hours else None
    )

    average_fix_time = (
        sum(resolution_days) / len(resolution_days)
        if resolution_days else None
    )

    daily_trends = [
        {
            "date": day,
            "reported": daily[day]["reported"],
            "resolved": daily[day]["resolved"],
        }
        for day in sorted(daily)
    ]

    return {
        "total_defects": total_defects,
        "open_defects": status_counts["open"],
        "in_progress_defects": status_counts["in_progress"],
        "resolved_defects": resolved_defects,
        "closed_defects": closed_defects,
        "resolution_rate": round(resolution_rate, 2),
        "bug_fix_rate": round(resolution_rate, 2),
        "severity_counts": severity_counts,
        "priority_counts": priority_counts,
        "status_counts": status_counts,
        "average_fix_time_days": (
            round(average_fix_time, 2)
            if average_fix_time is not None else None
        ),
        "resolution_time_sample_count": len(resolution_days),
        "average_resolution_hours": (
            round(average_resolution_hours, 2)
            if average_resolution_hours is not None else None
        ),
        "daily_trends": daily_trends,
    }
