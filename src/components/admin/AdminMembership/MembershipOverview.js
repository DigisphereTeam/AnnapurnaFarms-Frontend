import { useState, useMemo, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ADMIN_MEMBERSHIP_API } from "../../../api/api";

const MembershipOverview = () => {
  const navigate = useNavigate();
  
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [planCycleFilter, setPlanCycleFilter] = useState("ALL"); // 'MONTHLY' | 'YEARLY'
  const [plansData, setPlansData] = useState([]);
  const [plansLoading, setPlansLoading] = useState(true);
  const [plansError, setPlansError] = useState(null);

useEffect(() => {
    let isMounted = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError(null);

        const token = localStorage.getItem("accessToken");
        const response = await fetch(ADMIN_MEMBERSHIP_API.GET_DASHBOARD, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });

        const json = await response.json();

        if (!response.ok || !json.success) {
          throw new Error(json.message || "Unable to fetch dashboard data");
        }

        if (isMounted) {
          setDashboardData(json.data);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadDashboard();

    return () => {
      isMounted = false;
    };
}, []);

useEffect(() => {
    let isMounted = true;

    const loadMembersByPlan = async () => {
      try {
        setPlansLoading(true);
        setPlansError(null);

        const token = localStorage.getItem("accessToken");
        const res = await fetch(
          ADMIN_MEMBERSHIP_API.GET_MEMBERS_BY_PLAN(planCycleFilter),
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          }
        );

        const json = await res.json();

        if (!res.ok || !json.success) {
          throw new Error(json.message || "Failed to load members by plan");
        }

        if (isMounted) {
          setPlansData(json.data?.plans || []);
        }
      } catch (err) {
        if (isMounted) {
          setPlansError(err.message);
        }
      } finally {
        if (isMounted) {
          setPlansLoading(false);
        }
      }
    };

    loadMembersByPlan();

    return () => {
      isMounted = false;
    };
}, [planCycleFilter]);

  const formatDate = (isoDate) => {
    if (!isoDate) return "-";
    return new Date(isoDate).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatRupees = (val) => {
    const num = Number(val || 0);
    return `₹${num.toLocaleString("en-IN", {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // 1. Top 4 KPI Cards (from data.overview)
  const kpiStats = useMemo(() => {
    const overview = dashboardData?.overview || {};
    return [
      { label: "Active members", value: overview.active_members ?? "0" },
      { label: "New this month", value: overview.new_this_month ?? "0" },
      {
        label: "Expiring in 7 days",
        value: overview.expiring_in_7_days ?? "0",
      },
      {
        label: "Membership revenue",
        value: formatRupees(overview.membership_revenue),
      },
    ];
  }, [dashboardData]);

  // 2. Expiring Soon Table (from data.expiring_soon)
  const expiringSoon = useMemo(() => {
    return (dashboardData?.expiring_soon || []).map((item) => ({
      id: item.membership_id,
      name: `${item.first_name || ""} ${item.last_name || ""}`.trim(),
      phone: item.phone_number,
      plan: item.plan_name, // or item.subscription_type if you prefer "MONTHLY"
      expires: formatDate(item.expiry_date),
    }));
  }, [dashboardData]);

  // 3. Recent Sign-ups Table (from data.recent_signups)
  const recentSignups = useMemo(() => {
    return (dashboardData?.recent_signups || []).map((row) => ({
      id: row.membership_id,
      name: (row.member_name || "").trim(),
      plan: row.plan_name, // or row.subscription_type
      started: formatDate(row.start_date),
      paid: formatRupees(row.paid_amount),
      status: row.status, // e.g. "ACTIVE", "EXPIRED" (getStatusClass already uses .toLowerCase())
    }));
  }, [dashboardData]);

  const currentPlanBreakdown = useMemo(() => {
    const normalized = plansData.map((plan) => ({
      id: plan.plan_id,
      label: plan.plan_name,
      count: Number(plan.members_count) || 0,
    }));

    const total = normalized.reduce((sum, item) => sum + item.count, 0);

    return normalized.map((item) => ({
      ...item,
      percentage: total > 0 ? Math.round((item.count / total) * 100) : 0,
    }));
  }, [plansData]);


  const getStatusClass = (status) => {
    switch (status.toLowerCase()) {
      case "active":
        return "status-active";
      case "paused":
        return "status-paused";
      case "expired":
        return "status-expired";
      default:
        return "status-expiring";
    }
  };

  return (
    <div className="membership-overview">
      {error && (
        <div className="alert alert-danger mb-3" role="alert">
          {error}
        </div>
      )}
      {/* Row 1: 4 KPI Cards */}
      <div className="row g-3 mb-4">
        {kpiStats.map((stat, idx) => (
          <div key={idx} className="col-12 col-sm-6 col-xl-3">
            <div className="admin-card h-100">
              <div className="kpi-label mb-2">{stat.label}</div>
              <div className="kpi-value mb-1">{stat.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Row 2: Expiring Soon + Members by Plan */}
      <div className="row g-3 mb-4">
        {/* Expiring Soon */}
        <div className="col-12 col-lg-6">
          <div className="admin-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="card-section-title mb-0">Expiring soon</h5>
              <Link
                to="/admin-dashboard/membership/members"
                className="admin-text-link"
              >
                View all
              </Link>
            </div>

            <div className="table-responsive">
              <table className="table admin-clean-table mb-0 align-middle">
                <thead>
                  <tr>
                    <th>Member</th>
                    <th>Plan</th>
                    <th>Expires</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan="3" className="text-center text-muted py-3">
                        Loading expiring memberships...
                      </td>
                    </tr>
                  ) : expiringSoon.length === 0 ? (
                    <tr>
                      <td colSpan="3" className="text-center text-muted py-3">
                        No memberships expiring in the next 7 days.
                      </td>
                    </tr>
                  ) : (
                    expiringSoon.map((item) => (
                      <tr
                        key={item.id}
                        className="clickable-row"
                        onClick={() =>
                          navigate(
                            `/admin-dashboard/membership/members/${item.id}`,
                          )
                        }
                      >
                        <td>
                          <div className="fw-semibold text-dark">
                            {item.name}
                          </div>
                          <div className="small text-muted">{item.phone}</div>
                        </td>
                        <td>{item.plan}</td>
                        <td>{item.expires}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Members by Plan */}
      <div className="col-12 col-lg-6">
        <div className="admin-card h-100">
          <div className="d-flex justify-content-between align-items-center gap-2 mb-3">
            <h5 className="card-section-title mb-0">Members by plan</h5>

            <select
              aria-label="Filter members by billing cycle"
              className="form-select form-select-sm"
              style={{ width: "auto", minWidth: "110px" }}
              value={planCycleFilter}
              onChange={(e) => setPlanCycleFilter(e.target.value)}
            >
              <option value="ALL">All</option>
              <option value="MONTHLY">Monthly</option>
              <option value="YEARLY">Yearly</option>
            </select>
          </div>

          {plansError ? (
            <div className="alert alert-danger py-2 small mb-0" role="alert">
              {plansError}
            </div>
          ) : plansLoading ? (
            <div className="text-center text-muted small py-4">
              Loading plan breakdown...
            </div>
          ) : currentPlanBreakdown.length === 0 ? (
            <div className="text-center text-muted small py-4">
              No plans found for {planCycleFilter.toLowerCase()}.
            </div>
          ) : (
            <div className="d-flex flex-column gap-3 mt-2">
              {currentPlanBreakdown.map((item) => (
                <div key={item.id}>
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="fw-semibold small text-dark">
                      {item.label}
                    </span>
                    <span className="small text-muted">
                      {item.count} members
                    </span>
                  </div>
                  <div className="plan-progress-track">
                    <div
                      className="plan-progress-fill"
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Row 3: Recent Sign-ups */}
      <div className="admin-card">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h5 className="card-section-title mb-0">Recent sign-ups</h5>
          <Link
            to="/admin-dashboard/membership/members"
            className="admin-text-link"
          >
            All members
          </Link>
        </div>

        <div className="table-responsive">
          <table className="table admin-clean-table mb-0 align-middle">
            <thead>
              <tr>
                <th>Member</th>
                <th>Plan</th>
                <th>Started</th>
                <th>Paid</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="5" className="text-center text-muted py-3">
                    Loading recent sign-ups...
                  </td>
                </tr>
              ) : recentSignups.length === 0 ? (
                <tr>
                  <td colSpan="5" className="text-center text-muted py-3">
                    No recent sign-ups found.
                  </td>
                </tr>
              ) : (
                recentSignups.map((row) => (
                  <tr
                    key={row.id}
                    className="clickable-row"
                    onClick={() =>
                      navigate(`/admin-dashboard/membership/members/${row.id}`)
                    }
                  >
                    <td className="fw-semibold text-dark">{row.name}</td>
                    <td>{row.plan}</td>
                    <td>{row.started}</td>
                    <td className="fw-medium">{row.paid}</td>
                    <td>
                      <span
                        className={`status-pill ${getStatusClass(row.status)}`}
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
  );
};

export default MembershipOverview;
