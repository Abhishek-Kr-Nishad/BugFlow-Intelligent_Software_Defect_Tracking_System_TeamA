
from analytics.reports import generate_defect_report
from analytics.metrics import calculate_defect_metrics


def test_generate_defect_report():
    metrics = {
        "total_defects": 3,
        "open_defects": 2,
        "resolved_defects": 1,
        "resolution_rate": 33.33,
        "severity_counts": {
            "High": 1,
            "Medium": 1,
            "Low": 1
        }
    }

    report = generate_defect_report(metrics)

    assert "BUGFLOW ANALYTICS REPORT" in report
    assert "Total Defects" in report
    assert "High: 1" in report


def test_calculate_defect_metrics():
    defects = [
        {"status": "open", "severity": "High"},
        {"status": "resolved", "severity": "Medium"},
        {"status": "open", "severity": "Low"}
    ]

    metrics = calculate_defect_metrics(defects)

    assert metrics["total_defects"] == 3
    assert metrics["open_defects"] == 2
    assert metrics["resolved_defects"] == 1
    assert metrics["resolution_rate"] == 33.33


def test_empty_defect_list():
    metrics = calculate_defect_metrics([])

    assert metrics["total_defects"] == 0
    assert metrics["open_defects"] == 0
    assert metrics["resolved_defects"] == 0
    assert metrics["resolution_rate"] == 0
    assert metrics["severity_counts"] == {}


def test_all_defects_resolved():
    defects = [
        {"status": "resolved", "severity": "High"},
        {"status": "resolved", "severity": "Low"}
    ]

    metrics = calculate_defect_metrics(defects)

    assert metrics["resolved_defects"] == 2
    assert metrics["open_defects"] == 0
    assert metrics["resolution_rate"] == 100


def test_missing_severity():
    defects = [
        {"status": "open"},
        {"status": "resolved"}
    ]

    metrics = calculate_defect_metrics(defects)

    assert metrics["severity_counts"] == {"Unknown": 2}


def test_average_resolution_time():
    defects = [
        {
            "status": "resolved",
            "severity": "High",
            "created_at": "2026-12-01T10:00:00",
            "resolved_at": "2026-12-03T10:00:00"
        },
        {
            "status": "resolved",
            "severity": "Low",
            "created_at": "2026-12-01T10:00:00",
            "resolved_at": "2026-12-02T10:00:00"
        }
    ]

    metrics = calculate_defect_metrics(defects)

    assert metrics["average_fix_time_days"] == 1.5
    assert metrics["resolution_time_sample_count"] == 2


def test_invalid_resolution_timestamp():
    defects = [
        {
            "status": "resolved",
            "severity": "High",
            "created_at": "invalid-date",
            "resolved_at": "invalid-date"
        }
    ]

    metrics = calculate_defect_metrics(defects)

    assert metrics["average_fix_time_days"] is None
    assert metrics["resolution_time_sample_count"] == 0


def test_report_without_severity_data():
    metrics = {
        "total_defects": 0,
        "open_defects": 0,
        "resolved_defects": 0,
        "resolution_rate": 0,
        "severity_counts": {}
    }

    report = generate_defect_report(metrics)

    assert "No severity data available." in report


def test_report_with_average_fix_time():
    metrics = {
        "total_defects": 2,
        "open_defects": 0,
        "resolved_defects": 2,
        "resolution_rate": 100,
        "average_fix_time_days": 1.5,
        "resolution_time_sample_count": 2,
        "severity_counts": {"High": 2}
    }

    report = generate_defect_report(metrics)

    assert "1.5 days" in report
    assert "Resolution Samples" in report
