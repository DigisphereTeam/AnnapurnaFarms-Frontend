import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

const MembershipOverview = () => {
  const navigate = useNavigate();

  // Mock data (ready to swap with API response)
  const kpiStats = [
    { label: 'Active members', value: '248', subtext: '+18 this month' },
    { label: 'New this month', value: '31', subtext: 'vs 24 last month' },
    { label: 'Expiring in 7 days', value: '12', subtext: 'Reminders scheduled' },
    { label: 'Membership revenue', value: '₹74,600', subtext: 'November 2026' },
  ];

  const expiringSoon = [
    { id: 'AF-M1043', name: 'Ravi Teja', phone: '90000 45612', plan: 'Monthly', expires: '23 Nov 2026' },
    { id: 'AF-M1044', name: 'Sravani K', phone: '91000 78123', plan: 'Quarterly', expires: '01 Dec 2026' },
  ];

  const membersByPlan = [
    { label: 'Yearly', count: 112, percentage: 65 },
    { label: 'Quarterly', count: 74, percentage: 42 },
    { label: 'Monthly', count: 62, percentage: 35 },
  ];

  const recentSignups = [
    { id: 'AF-M1049', name: 'Suresh Babu', plan: 'Yearly', started: '20 Nov 2026', paid: '₹1,499', status: 'Active' },
    { id: 'AF-M1048', name: 'Divya Sri', plan: 'Monthly', started: '18 Nov 2026', paid: '₹199', status: 'Active' },
    { id: 'AF-M1047', name: 'Kiran Kumar', plan: 'Quarterly', started: '15 Aug 2026', paid: '₹499', status: 'Paused' },
    { id: 'AF-M1046', name: 'Anitha Rao', plan: 'Monthly', started: '01 Sep 2026', paid: '₹199', status: 'Expired' },
  ];

  const getStatusClass = (status) => {
    switch (status.toLowerCase()) {
      case 'active':
        return 'status-active';
      case 'paused':
        return 'status-paused';
      case 'expired':
        return 'status-expired';
      default:
        return 'status-expiring';
    }
  };

  return (
    <div className="membership-overview">
      {/* Row 1: 4 KPI Cards */}
      <div className="row g-3 mb-4">
        {kpiStats.map((stat, idx) => (
          <div key={idx} className="col-12 col-sm-6 col-xl-3">
            <div className="admin-card h-100">
              <div className="kpi-label mb-2">{stat.label}</div>
              <div className="kpi-value mb-1">{stat.value}</div>
              <div className="kpi-subtext">{stat.subtext}</div>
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
                  {expiringSoon.map((item) => (
                    <tr
                      key={item.id}
                      className="clickable-row"
                      onClick={() => navigate(`/admin-dashboard/membership/members/${item.id}`)}
                    >
                      <td>
                        <div className="fw-semibold text-dark">{item.name}</div>
                        <div className="small text-muted">{item.phone}</div>
                      </td>
                      <td>{item.plan}</td>
                      <td>{item.expires}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Members by Plan */}
        <div className="col-12 col-lg-6">
          <div className="admin-card h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="card-section-title mb-0">Members by plan</h5>
              <Link
                to="/admin-dashboard/membership/plans"
                className="admin-text-link"
              >
                Manage plans
              </Link>
            </div>

            <div className="d-flex flex-column gap-3 mt-2">
              {membersByPlan.map((item, idx) => (
                <div key={idx}>
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <span className="fw-semibold small text-dark">{item.label}</span>
                    <span className="small text-muted">{item.count} members</span>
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
          </div>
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
              {recentSignups.map((row) => (
                <tr
                  key={row.id}
                  className="clickable-row"
                  onClick={() => navigate(`/admin-dashboard/membership/members/${row.id}`)}
                >
                  <td className="fw-semibold text-dark">{row.name}</td>
                  <td>{row.plan}</td>
                  <td>{row.started}</td>
                  <td className="fw-medium">{row.paid}</td>
                  <td>
                    <span className={`status-pill ${getStatusClass(row.status)}`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default MembershipOverview;