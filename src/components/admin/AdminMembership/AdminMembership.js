import React from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import 'bootstrap/dist/css/bootstrap.min.css';
import './AdminMembership.css';

const AdminMembership = () => {
  const location = useLocation();
  const navigate = useNavigate();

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

  const handleExportCsv = () => {
    // Replace with actual CSV download logic when API is integrated
    toast.success('Members CSV exported successfully');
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
      <Outlet />
    </div>
  );
};

export default AdminMembership;