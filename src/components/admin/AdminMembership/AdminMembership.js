import React, { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import 'bootstrap/dist/css/bootstrap.min.css';
import './AdminMembership.css';

const AdminMembership = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const [membersData, setMembersData] = useState([]);

  // Check if we are on one of the 3 main tabs vs a sub-page (Add/Edit Plan or Member Details)
  const path = location.pathname;
  const isOverviewTab = path.endsWith('/overview') || path.endsWith('/membership');
  const isPlansTab = path.endsWith('/plans');
  const isMembersTab = path.endsWith('/members');
  const isMainTab = isOverviewTab || isPlansTab || isMembersTab;

  // Dynamic breadcrumb label for active tab
  const getTabBreadcrumb = () => {
    if (isPlansTab) return ' / Plans';
    if (isMembersTab) return ' / Members';
    return '';
  };

  const escapeCsvCell = (value) =>
    `"${String(value ?? '').replace(/"/g, '""')}"`;

  const handleExportCsv = () => {
    if (!isMembersTab) return;

    if (!membersData || membersData.length === 0) {
      toast.warning('No member records available to export');
      return;
    }

    const headers = [
      'Membership ID',
      'User ID',
      'Member',
      'Phone',
      'Plan',
      'Start Date',
      'Expiry Date',
      'Price',
      'Status',
    ];

    const rows = membersData.map((member) => [
      member.id ?? '',
      member.userId ?? '',
      member.name ?? '',
      member.phone ?? '',
      member.plan ?? '',
      member.start ?? '',
      member.expiry ?? '',
      member.saved ?? '',
      member.status ?? '',
    ]);

    // UTF-8 BOM (\uFEFF) ensures ₹ and special characters open cleanly in Excel
    const csvString =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map(escapeCsvCell).join(','))
        .join('\r\n');

    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);

    link.href = url;
    link.setAttribute('download', `membership-members-${dateStamp}.csv`);
    document.body.appendChild(link);
    link.click();

    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast.success(`Exported ${membersData.length} members to CSV`);
  };

  return (
    <div className="admin-membership-wrapper p-3 p-md-4">
      {isMainTab ? (
        <>
          {/* Breadcrumb */}
          <div className="admin-breadcrumb mb-3">
            <span>Dashboard</span> / <span>Membership</span>
            <span className="text-dark fw-medium">{getTabBreadcrumb()}</span>
          </div>

          {/* Header & Context Action Buttons */}
          <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
            <div>
              <h2 className="admin-page-title mb-1">Membership</h2>
              <p className="admin-page-subtitle mb-0">
                Plans, members and the membership section of the website.
              </p>
            </div>

            <div className="d-flex align-items-center gap-2">
              {isMembersTab ? (
                <button
                  type="button"
                  className="btn btn-admin-solid"
                  onClick={handleExportCsv}
                >
                  Export CSV
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-admin-solid"
                  onClick={() => navigate('/admin-dashboard/membership/plans/add')}
                >
                  + Add plan
                </button>
              )}
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="membership-tabs-bar mb-4">
            <NavLink
              to="/admin-dashboard/membership/overview"
              className={({ isActive }) =>
                `membership-tab-link ${isActive ? 'active' : ''}`
              }
            >
              Overview
            </NavLink>
            <NavLink
              to="/admin-dashboard/membership/plans"
              className={({ isActive }) =>
                `membership-tab-link ${isActive ? 'active' : ''}`
              }
            >
              Plans
            </NavLink>
            <NavLink
              to="/admin-dashboard/membership/members"
              className={({ isActive }) =>
                `membership-tab-link ${isActive ? 'active' : ''}`
              }
            >
              Members
            </NavLink>
          </div>
        </>
      ) : null}

      {/* Renders Active Tab or Sub-Page (PlanForm / MemberDetails) */}
      <Outlet context={{ setMembersData }} />
    </div>
  );
};

export default AdminMembership;