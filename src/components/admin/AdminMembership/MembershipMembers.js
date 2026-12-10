import React, { useState, useMemo, useEffect } from "react";
import { FaSearch } from "react-icons/fa";
import { useNavigate, useOutletContext } from "react-router-dom";
import { ADMIN_MEMBERSHIP_API } from "../../../api/api";

const ITEMS_PER_PAGE = 10;

const STATUS_TABS = [
  { key: "", label: "All" },
  { key: "ACTIVE", label: "Active" },
  { key: "EXPIRING_SOON", label: "Expiring soon" },
  { key: "EXPIRED", label: "Expired" },
  { key: "CANCELLED", label: "Cancelled" },
];

const formatStatusLabel = (status) => {
  switch (String(status || "").toUpperCase()) {
    case "ACTIVE":
      return "Active";
    case "EXPIRING_SOON":
      return "Expiring soon";
    case "EXPIRED":
      return "Expired";
    case "CANCELLED":
      return "Cancelled";
    default:
      return status || "Active";
  }
};

const formatDate = (isoString) => {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (val) => {
  const num = Number(val);
  if (Number.isNaN(num)) return "₹0";
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const MembershipMembers = () => {
  const navigate = useNavigate();
  const outletContext = useOutletContext();
  const setMembersData = outletContext?.setMembersData;

  const [selectedFilter, setSelectedFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const [members, setMembers] = useState([]);
  const [allCounts, setAllCounts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchMembers = async () => {
      const apiTag = `[GET /user-memberships] (filter=${selectedFilter})`;
      try {
        setLoading(true);
        setError(null);

        const token =
          localStorage.getItem("accessToken") ||
          localStorage.getItem("token") ||
          "";

        const res = await fetch(
          ADMIN_MEMBERSHIP_API.GET_USER_MEMBERSHIPS(selectedFilter),
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          },
        );

        const json = await res.json();

        if (!res.ok || !json.success) {
          throw new Error(`${apiTag} ${json.message || `HTTP ${res.status}`}`);
        }

        const mapped = (json.data || []).map((row) => {
          const fullName =
            `${row.first_name || ""} ${row.last_name || ""}`.trim();
          const cycleText = row.subscription_type
            ? ` (${row.subscription_type.charAt(0)}${row.subscription_type
                .slice(1)
                .toLowerCase()})`
            : "";

          const statusLabel =
            selectedFilter === "EXPIRING_SOON" &&
            String(row.status || "").toUpperCase() === "ACTIVE"
              ? "Expiring soon"
              : formatStatusLabel(row.status);

          return {
            id: row.id,
            userId: row.user_id,
            name: fullName || `User #${row.user_id || row.id}`,
            phone: row.phone_number || "—",
            plan: `${row.plan_name || "—"}${cycleText}`,
            start: formatDate(row.start_date),
            expiry: formatDate(row.expiry_date),
            saved: formatCurrency(row.amount),
            status: statusLabel,
          };
        });

        if (isMounted) {
          setMembers(mapped);

          if (selectedFilter === "") {
            let expiringCount = 0;
            try {
              const expRes = await fetch(
                ADMIN_MEMBERSHIP_API.GET_USER_MEMBERSHIPS("EXPIRING_SOON"),
                {
                  method: "GET",
                  headers: {
                    "Content-Type": "application/json",
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                  },
                },
              );
              const expJson = await expRes.json();
              if (expRes.ok && expJson.success) {
                expiringCount = (expJson.data || []).length;
              }
            } catch (e) {
              console.error(
                "[GET /user-memberships] (filter=EXPIRING_SOON) count failed",
                e,
              );
            }

            if (isMounted) {
              setAllCounts({
                "": mapped.length,
                ACTIVE: mapped.filter((m) => m.status === "Active").length,
                EXPIRING_SOON: expiringCount,
                EXPIRED: mapped.filter((m) => m.status === "Expired").length,
                CANCELLED: mapped.filter((m) => m.status === "Cancelled")
                  .length,
              });
            }
          }
        }
      } catch (err) {
        const msg = err.message.startsWith("[GET")
          ? err.message
          : `${apiTag} ${err.message}`;
        console.error(msg);
        if (isMounted) {
          setError(msg);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchMembers();

    return () => {
      isMounted = false;
    };
  }, [selectedFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [selectedFilter, searchQuery]);

  const filterOptions = useMemo(() => {
    return STATUS_TABS.map((tab) => {
      let count =
        allCounts && allCounts[tab.key] !== undefined
          ? allCounts[tab.key]
          : null;
      if (!loading && selectedFilter === tab.key) {
        count = members.length;
      }
      return { ...tab, count };
    });
  }, [allCounts, selectedFilter, members.length, loading]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return members;

    return members.filter(
      (member) =>
        member.name.toLowerCase().includes(q) ||
        String(member.id).toLowerCase().includes(q) ||
        String(member.userId || "")
          .toLowerCase()
          .includes(q) ||
        String(member.phone).includes(q) ||
        member.plan.toLowerCase().includes(q),
    );
  }, [members, searchQuery]);

  useEffect(() => {
    if (typeof setMembersData === "function") {
      setMembersData(filteredMembers);
    }
  }, [filteredMembers, setMembersData]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMembers.length / ITEMS_PER_PAGE),
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedMembers = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
    return filteredMembers.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredMembers, safeCurrentPage]);

  const startEntry =
    filteredMembers.length === 0
      ? 0
      : (safeCurrentPage - 1) * ITEMS_PER_PAGE + 1;
  const endEntry = Math.min(
    safeCurrentPage * ITEMS_PER_PAGE,
    filteredMembers.length,
  );

  const getStatusClass = (status) => {
    switch (String(status || "").toLowerCase()) {
      case "active":
        return "status-active";
      case "expiring soon":
      case "expiring_soon":
        return "status-expiring";
      case "cancelled":
        return "status-cancelled";
      case "expired":
        return "status-expired";
      default:
        return "status-active";
    }
  };

  return (
    <div className="membership-members-tab">
      {/* Top Filter Pills & Search Bar */}
      <div className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-3">
        <div className="d-flex flex-wrap gap-2">
          {filterOptions.map((pill) => (
            <button
              key={pill.key}
              type="button"
              className={`member-filter-pill ${
                selectedFilter === pill.key ? "active" : ""
              }`}
              onClick={() => setSelectedFilter(pill.key)}
            >
              {pill.label}
              {pill.count !== null ? ` · ${pill.count}` : ""}
            </button>
          ))}
        </div>

        <div className="member-search-box">
          <span className="search-icon">
            <FaSearch />
          </span>
          <input
            type="text"
            className="form-control"
            placeholder="Search name, ID or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="alert alert-danger py-2 small mb-3" role="alert">
          {error}
        </div>
      )}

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
                <th>Price</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-4 text-muted">
                    Loading members...
                  </td>
                </tr>
              ) : paginatedMembers.length > 0 ? (
                paginatedMembers.map((member) => (
                  <tr key={member.id}>
                    <td className="ps-4">
                      <div className="fw-semibold text-dark">{member.name}</div>
                    </td>
                    <td>{member.phone}</td>
                    <td>{member.plan}</td>
                    <td>{member.start}</td>
                    <td>{member.expiry}</td>
                    <td className="fw-medium">{member.saved}</td>
                    <td>
                      <span
                        className={`status-pill ${getStatusClass(member.status)}`}
                      >
                        {member.status}
                      </span>
                    </td>
                    <td className="pe-4 text-end">
                      <button
                        type="button"
                        className="btn-view-link"
                        onClick={() =>
                          navigate(
                            `/admin-dashboard/membership/members/${member.userId || member.id}`,
                          )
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

        {/* Table Footer / Pagination */}
        <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 px-4 py-3 border-top bg-white small text-muted">
          <span>
            Showing {startEntry}–{endEntry} of {filteredMembers.length} members
          </span>

          <div className="d-flex align-items-center gap-2">
            <span>
              Page {safeCurrentPage} of {totalPages}
            </span>

            <div
              className="btn-group btn-group-sm ms-1"
              role="group"
              aria-label="Pagination"
            >
              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={safeCurrentPage <= 1 || loading}
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              >
                Prev
              </button>

              <button
                type="button"
                className="btn btn-success active"
                aria-current="page"
              >
                {safeCurrentPage}
              </button>

              <button
                type="button"
                className="btn btn-outline-secondary"
                disabled={safeCurrentPage >= totalPages || loading}
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MembershipMembers;
