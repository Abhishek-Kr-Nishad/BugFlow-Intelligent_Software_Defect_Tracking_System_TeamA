
from datetime import datetime


def calculate_defect_metrics(defects):
    """
    Calculate advanced defect tracking metrics.

    Each defect should contain:
    status and severity.

    Optional fields:
    created_at and resolved_at.
    """

    total_defects = len(defects)

    open_defects = sum(
        1 for defect in defects
        if defect.get("status", "").lower() == "open"
    )

    resolved_defects = sum(
        1 for defect in defects
        if defect.get("status", "").lower() == "resolved"
    )

    resolution_rate = (
        (resolved_defects / total_defects) * 100
        if total_defects > 0 else 0
    )

    severity_counts = {}

    for defect in defects:
        severity = defect.get("severity", "Unknown")
        severity_counts[severity] = (
            severity_counts.get(severity, 0) + 1
        )

    # Calculate average resolution time
    resolution_times = []

    for defect in defects:
        created_at = defect.get("created_at")
        resolved_at = defect.get("resolved_at")

        if created_at and resolved_at:
            try:
                if isinstance(created_at, str):
                    created_at = datetime.fromisoformat(created_at)

                if isinstance(resolved_at, str):
                    resolved_at = datetime.fromisoformat(resolved_at)

                duration = (resolved_at - created_at).total_seconds()

                if duration >= 0:
                    resolution_times.append(duration / 86400)

            except (ValueError, TypeError):
                continue

    average_fix_time = (
        sum(resolution_times) / len(resolution_times)
        if resolution_times else None
    )

    return {
        "total_defects": total_defects,
        "open_defects": open_defects,
        "resolved_defects": resolved_defects,
        "resolution_rate": round(resolution_rate, 2),
        "bug_fix_rate": round(resolution_rate, 2),
        "severity_counts": severity_counts,
        "average_fix_time_days": (
            round(average_fix_time, 2)
            if average_fix_time is not None else None
        ),
        "resolution_time_sample_count": len(resolution_times)
    }
