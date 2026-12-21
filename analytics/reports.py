
import csv
import io


def generate_defect_report(metrics):
    """Generate a comprehensive BugFlow defect analytics report."""

    total_defects = metrics.get("total_defects", 0)
    open_defects = metrics.get("open_defects", 0)
    in_progress = metrics.get("in_progress_defects", 0)
    resolved_defects = metrics.get("resolved_defects", 0)
    closed_defects = metrics.get("closed_defects", 0)
    resolution_rate = metrics.get("resolution_rate", 0)

    severity_counts = metrics.get("severity_counts", {})
    priority_counts = metrics.get("priority_counts", {})

    average_fix_time = metrics.get("average_fix_time_days")
    resolution_samples = metrics.get("resolution_time_sample_count", 0)
    average_hours = metrics.get("average_resolution_hours")

    report = f"""
================================================
             BUGFLOW ANALYTICS REPORT
================================================

DEFECT SUMMARY
------------------------------------------------
Total Defects       : {total_defects}
Open Defects        : {open_defects}
In Progress         : {in_progress}
Resolved Defects    : {resolved_defects}
Closed Defects      : {closed_defects}
Resolution Rate     : {resolution_rate}%
Bug Fix Rate        : {metrics.get("bug_fix_rate", resolution_rate)}%

PRODUCTIVITY ANALYTICS
------------------------------------------------
"""

    if average_fix_time is not None:
        report += f"Average Fix Time    : {average_fix_time} days\n"
        report += f"Resolution Samples  : {resolution_samples}\n"
    else:
        report += "Average Fix Time    : Data unavailable\n"

    if average_hours is not None:
        report += f"Average Resolution Hours: {average_hours}\n"
    else:
        report += "Average Resolution Hours: Not available\n"

    report += """
DEFECTS BY SEVERITY
------------------------------------------------
"""

    if severity_counts:
        for severity, count in severity_counts.items():
            report += f"{severity}: {count}\n"
    else:
        report += "No severity data available.\n"

    report += """
DEFECTS BY PRIORITY
------------------------------------------------
"""

    if priority_counts:
        for priority, count in priority_counts.items():
            report += f"{priority}: {count}\n"
    else:
        report += "No priority data available.\n"

    report += f"""
------------------------------------------------
REPORT SUMMARY
------------------------------------------------
Total Issues Tracked : {total_defects}
Successfully Fixed  : {resolved_defects + closed_defects}
Currently Open      : {open_defects}

================================================
              END OF BUGFLOW REPORT
================================================
"""

    return report


def _value(item, key, default=""):
    """Read dictionary or ORM object fields."""
    if isinstance(item, dict):
        return item.get(key, default)

    return getattr(item, key, default)


def generate_csv_report(defects):
    """Generate a downloadable CSV report from defects."""

    output = io.StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "Issue ID",
        "Title",
        "Status",
        "Severity",
        "Priority",
        "Created At",
        "Updated At",
        "Resolved At",
        "Assigned To",
    ])

    for defect in defects:
        resolution = _value(defect, "resolution")
        resolved_at = (
            _value(resolution, "resolved_at")
            if resolution is not None else None
        )

        resolved_at = resolved_at or _value(defect, "resolved_at")

        status = str(_value(defect, "status", "")).lower()

        if not resolved_at and status in ("resolved", "closed"):
            resolved_at = _value(defect, "updated_at")

        writer.writerow([
            _value(defect, "issue_id"),
            _value(defect, "title"),
            _value(defect, "status"),
            _value(defect, "severity"),
            _value(defect, "priority"),
            _value(defect, "created_at"),
            _value(defect, "updated_at"),
            resolved_at or "",
            _value(defect, "assigned_to"),
        ])

    return output.getvalue()
