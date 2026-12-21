
def generate_defect_report(metrics):
    """
    Generate an advanced BugFlow defect analytics report.
    """

    total_defects = metrics.get("total_defects", 0)
    open_defects = metrics.get("open_defects", 0)
    resolved_defects = metrics.get("resolved_defects", 0)
    resolution_rate = metrics.get("resolution_rate", 0)

    average_fix_time = metrics.get("average_fix_time_days")
    resolution_samples = metrics.get(
        "resolution_time_sample_count", 0
    )

    severity_counts = metrics.get("severity_counts", {})

    report = f"""
================================================
             BUGFLOW ANALYTICS REPORT
================================================

DEFECT SUMMARY
------------------------------------------------

Total Defects       : {total_defects}
Open Defects        : {open_defects}
Resolved Defects    : {resolved_defects}
Bug Fix Rate        : {resolution_rate}%

PRODUCTIVITY ANALYTICS
------------------------------------------------
"""

    if average_fix_time is not None:
        report += f"Average Fix Time    : {average_fix_time} days\n"
        report += f"Resolution Samples  : {resolution_samples}\n"
    else:
        report += "Average Fix Time    : Data unavailable\n"

    report += """
DEFECTS BY SEVERITY
------------------------------------------------
"""

    if severity_counts:
        for severity, count in severity_counts.items():
            report += f"{severity}: {count}\n"
    else:
        report += "No severity data available.\n"

    report += f"""
------------------------------------------------
REPORT SUMMARY
------------------------------------------------
Total Issues Tracked : {total_defects}
Successfully Fixed  : {resolved_defects}
Currently Open      : {open_defects}

================================================
              END OF BUGFLOW REPORT
================================================
"""

    return report
