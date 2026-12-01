import React, { useState, useMemo } from 'react';
import { FaSearch } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';

const MembershipMembers = () => {
  const navigate = useNavigate();
  const [selectedFilter, setSelectedFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Mock members list (ready for API pagination & filtering)
  const members = [
    { id: 'AF-M1042', name: 'Lakshmi Prasanna', phone: '98480 12345', plan: 'Yearly', start: '12 Jan 2026', expiry: '11 Jan 2027', saved: '₹1,840', status: 'Active' },
    { id: 'AF-M1043', name: 'Ravi Teja', phone: '90000 45612', plan: 'Monthly', start: '24 Oct 2026', expiry: '23 Nov 2026', saved: '₹210', status: 'Expiring soon' },
    { id: 'AF-M1044', name: 'Sravani K', phone: '91000 78123', plan: 'Quarterly', start: '02 Sep 2026', expiry: '01 Dec 2026', saved: '₹560', status: 'Expiring soon' },
    { id: 'AF-M1045', name: 'Mahesh Reddy', phone: '98660 33421', plan: 'Yearly', start: '05 Mar 2026', expiry: '04 Mar 2027', saved: '₹1,320', status: 'Active' },
    { id: 'AF-M1046', name: 'Anitha Rao', phone: '99490 22118', plan: 'Monthly', start: '01 Sep 2026', expiry: '30 Sep 2026', saved: '₹150', status: 'Expired' },
    { id: 'AF-M1047', name: 'Kiran Kumar', phone: '97010 56789', plan: 'Quarterly', start: '15 Aug 2026', expiry: '14 Nov 2026', saved: '₹430', status: 'Paused' },
    { id: 'AF-M1048', name: 'Divya Sri', phone: '93910 11220', plan: 'Monthly', start: '18 Nov 2026', expiry: '17 Dec 2026', saved: '₹40', status: 'Active' },
    { id: 'AF-M1049', name: 'Suresh Babu', phone: '98850 90876', plan: 'Yearly', start: '20 Nov 2026', expiry: '19 Nov 2027', saved: '₹0', status: 'Active' },
  ];

  // Dynamic filter pill counts
  const filterOptions = useMemo(() => {
    return [
      { label: 'All', count: members.length },
      { label: 'Active', count: members.filter((m) => m.status === 'Active').length },
      { label: 'Expiring soon', count: members.filter((m) => m.status === 'Expiring soon').length },
      { label: 'Expired', count: members.filter((m) => m.status === 'Expired').length },
      { label: 'Paused', count: members.filter((m) => m.status === 'Paused').length },
    ];
  }, [members]);

  // Filtered + searched rows
  const filteredMembers = useMemo(() => {
    return members.filter((member) => {
      const matchesStatus =
        selectedFilter === 'All' || member.status === selectedFilter;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        member.name.toLowerCase().includes(q) ||
        member.id.toLowerCase().includes(q) ||
        member.phone.includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [members, selectedFilter, searchQuery]);

  const getStatusClass = (status) => {
    switch (status.toLowerCase()) {
      case 'active':
        return 'status-active';
      case 'expiring soon':
        return 'status-expiring';
      case 'paused':
        return 'status-paused';
      case 'expired':
        return 'status-expired';
      default:
        return 'status-active';
    }
  };

  return (
    <div className="membership-members-tab">
      {/* Top Filter Pills & Search Bar */}
      <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
        <div className="d-flex flex-wrap gap-2">
          {filterOptions.map((pill) => (
            <button
              key={pill.label}
              type="button"
              className={`member-filter-pill ${
                selectedFilter === pill.label ? 'active' : ''
              }`}
              onClick={() => setSelectedFilter(pill.label)}
            >
              {pill.label} · {pill.count}
            </button>
          ))}
        </div>

        <div className="member-search-box">
          <span className="search-icon"><FaSearch/></span>
          <input
            type="text"
            className="form-control"
            placeholder="Search name, ID or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Members Table Card */}
      <div className="admin-card p-0 overflow-hidden">
        <div className="table-responsive">
          <table className="table admin-clean-table mb-0 align-middle">
            <thead>
              <tr>
                <th className="ps-4">Member</th>
                <th>Phone</th>
                <th>Plan</th>
                <th>Start</th>
                <th>Expiry</th>
                <th>Saved so far</th>
                <th>Status</th>
                <th className="pe-4 text-end"></th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.length > 0 ? (
                filteredMembers.map((member) => (
                  <tr key={member.id}>
                    <td className="ps-4">
                      <div className="fw-semibold text-dark">{member.name}</div>
                      <div className="small text-muted">{member.id}</div>
                    </td>
                    <td>{member.phone}</td>
                    <td>{member.plan}</td>
                    <td>{member.start}</td>
                    <td>{member.expiry}</td>
                    <td className="fw-medium">{member.saved}</td>
                    <td>
                      <span className={`status-pill ${getStatusClass(member.status)}`}>
                        {member.status}
                      </span>
                    </td>
                    <td className="pe-4 text-end">
                      <button
                        type="button"
                        className="btn-view-link"
                        onClick={() =>
                          navigate(`/admin-dashboard/membership/members/${member.id}`)
                        }
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="text-center py-4 text-muted">
                    No members match your filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer / Pagination Info */}
        <div className="d-flex justify-content-between align-items-center px-4 py-3 border-top bg-white small text-muted">
          <span>Showing {filteredMembers.length} of 248 members</span>
          <span>Page 1 of 31</span>
        </div>
      </div>
    </div>
  );
};

export default MembershipMembers;