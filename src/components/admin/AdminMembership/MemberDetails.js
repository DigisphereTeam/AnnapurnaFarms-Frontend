import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ADMIN_MEMBERSHIP_API } from "../../../api/api";

const PAYMENTS_PER_PAGE = 5;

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
    case "SUCCESS":
    case "PAID":
      return "Paid";
    case "DUE":
    case "PENDING":
      return "Due";
    case "FAILED":
      return "Failed";
    default:
      return status || "—";
  }
};

const getStatusClass = (status) => {
  switch (String(status || "").toLowerCase()) {
    case "active":
    case "paid":
    case "success":
      return "status-active";
    case "expiring soon":
    case "expiring_soon":
    case "due":
    case "pending":
      return "status-expiring";
    case "cancelled":
    case "failed":
      return "status-cancelled";
    case "expired":
      return "status-expired";
    default:
      return "status-active";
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

const formatMonthYear = (isoString) => {
  if (!isoString) return "—";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (val) => {
  if (val === null || val === undefined || val === "") return "—";
  const num = Number(val);
  if (Number.isNaN(num)) return String(val);
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatCycle = (cycle) => {
  if (!cycle) return "—";
  const lower = String(cycle).toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};

const getInitials = (name) => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "MB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const MemberDetails = () => {
  const params = useParams();
  const routeMemberId = params.memberId || params.id || "";
  const navigate = useNavigate();

  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let isMounted = true;

    const fetchMemberDetails = async () => {
      if (!routeMemberId) {
        if (isMounted) {
          setError("Missing member ID in route.");
          setLoading(false);
        }
        return;
      }

      const apiTag = `[GET /user-memberships/${routeMemberId}/membership-details]`;
      try {
        setLoading(true);
        setError(null);

        const token =
          localStorage.getItem("accessToken") ||
          localStorage.getItem("token") || "";

        const res = await fetch(
          ADMIN_MEMBERSHIP_API.GET_MEMBERSHIP_DETAILS(routeMemberId),
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
          },
        );

        const json = await res.json();

        if (!res.ok || !json.success || !json.data) {
          throw new Error(`${apiTag} ${json.message || `HTTP ${res.status}`}`);
        }

        const { customer = {}, membership = {}, payments = [] } = json.data;
        const cycleLabel = formatCycle(membership.subscription_type);

        const mapped = {
          id: customer.user_id || membership.membership_id || routeMemberId,
          membershipId: membership.membership_id,
          name: customer.name || `User #${customer.user_id || routeMemberId}`,
          initials: getInitials(customer.name),
          phone: customer.phone || "—",
          email: customer.email || "—",
          address: customer.address || "—",
          customerSince: formatMonthYear(customer.customer_since),
          planName: membership.plan_name || "—",
          planSubtitle:
            cycleLabel !== "—"
              ? `${cycleLabel} plan · ${formatCurrency(membership.amount_paid)}`
              : formatCurrency(membership.amount_paid),
          billingCycle: cycleLabel,
          amountPaid: formatCurrency(membership.amount_paid),
          startDate: formatDate(membership.start_date),
          endDate: formatDate(membership.expiry_date),
          statusLabel: formatStatusLabel(membership.status),
          payments: (Array.isArray(payments) ? payments : []).map((pmt) => {
            const pmtCycle = formatCycle(pmt.subscription_type).toLowerCase();
            const planShort = (pmt.plan_name || "").replace(/^Annapurna\s+/i, "");
            const description = [planShort, pmtCycle]
              .filter(Boolean)
              .join(" · ") || "—";

            return {
              id: pmt.payment_id,
              date: formatDate(pmt.paid_at || pmt.created_at),
              description,
              amount: formatCurrency(pmt.amount),
              method: pmt.payment_method || "—",
              ref: pmt.transaction_reference || "—",
              expiry: formatDate(pmt.membership_expiry_date),
              statusLabel: formatStatusLabel(pmt.status),
            };
          }),
        };

        if (isMounted) {
          setDetails(mapped);
          setCurrentPage(1);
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

    fetchMemberDetails();

    return () => {
      isMounted = false;
    };
  }, [routeMemberId]);

  const paymentsList = details?.payments || [];
  const totalPayments = paymentsList.length;
  const totalPages = Math.max(1, Math.ceil(totalPayments / PAYMENTS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const startIndex = (currentPage - 1) * PAYMENTS_PER_PAGE;
  const paginatedPayments = paymentsList.slice(
    startIndex,
    startIndex + PAYMENTS_PER_PAGE,
  );

  const showingFrom = totalPayments === 0 ? 0 : startIndex + 1;
  const showingTo = Math.min(startIndex + PAYMENTS_PER_PAGE, totalPayments);

  return (
    <div className="member-details-page">
      {/* Top Breadcrumb */}
      <div className="admin-breadcrumb mb-3">
        <span>Dashboard</span> / <span>Membership</span> / <span>Members</span>{" "}
        / <span className="text-dark fw-medium">{details?.id || routeMemberId}</span>
      </div>

      {/* Header */}
      <div className="mb-3">
        <h2 className="admin-page-title mb-1">Member details</h2>
        <p className="admin-page-subtitle mb-0">
          {details
            ? `Membership record for #${details.id} · ${details.name}`
            : `Membership record for #${routeMemberId}`}
        </p>
      </div>

      {/* Back Link */}
      <div className="mb-4">
        <button
          type="button"
          className="back-nav-link"
          onClick={() => navigate("/admin-dashboard/membership/members")}
        >
          &lt; Back to members
        </button>
      </div>

      {error && (
        <div className="alert alert-danger py-2 small mb-3" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="admin-card text-center py-5 text-muted">
          Loading member details...
        </div>
      ) : !details ? (
        <div className="admin-card text-center py-5 text-muted">
          No membership details found.
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          {/* Row 1: Member Profile Details */}
          <div className="admin-card">
            <div className="member-profile-layout">
              <div className="member-profile-info">
                <div className="member-avatar-circle">{details.initials}</div>
                <h5 className="mb-0 fw-bold text-dark fs-4">{details.name}</h5>
              </div>

              <div className="member-details">
                <div className="member-meta-row">
                  <span className="meta-key">Phone</span>
                  <span className="meta-val">{details.phone}</span>
                </div>

                <div className="member-meta-row">
                  <span className="meta-key">Email</span>
                  <span className="meta-val">{details.email}</span>
                </div>

                <div className="member-meta-row">
                  <span className="meta-key">Address</span>
                  <span className="meta-val">{details.address}</span>
                </div>

                <div className="member-meta-row">
                  <span className="meta-key">Customer since</span>
                  <span className="meta-val">{details.customerSince}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: Membership Summary Card */}
          <div className="admin-card">
            <div className="d-flex align-items-center gap-2 mb-3">
              <h5 className="card-section-title mb-0">Membership</h5>
              <span
                className={`status-pill ${getStatusClass(details.statusLabel)}`}
              >
                {details.statusLabel}
              </span>
            </div>

            <div className="row g-3 pb-3 border-bottom">
              <div className="col-6 col-lg-4">
                <div className="detail-field-label">Plan</div>
                <div className="detail-field-val fw-semibold">
                  {details.planName}
                </div>
                <div className="detail-field-sub">{details.planSubtitle}</div>
              </div>
              <div className="col-6 col-lg-4">
                <div className="detail-field-label">Billing cycle</div>
                <div className="detail-field-val fw-semibold">
                  {details.billingCycle}
                </div>
              </div>
              <div className="col-6 col-lg-4">
                <div className="detail-field-label">Amount paid</div>
                <div className="detail-field-val fw-semibold">
                  {details.amountPaid}
                </div>
              </div>
            </div>

            <div className="row g-3 pt-3">
              <div className="col-6 col-lg-4">
                <div className="detail-field-label">Start date</div>
                <div className="detail-field-val fw-semibold">
                  {details.startDate}
                </div>
              </div>
              <div className="col-6 col-lg-4">
                <div className="detail-field-label">End date</div>
                <div className="detail-field-val fw-semibold">
                  {details.endDate}
                </div>
              </div>
              <div className="col-6 col-lg-4">
                <div className="detail-field-label">Joined Via</div>
                <div className="detail-field-val fw-semibold">
                  Website
                </div>
              </div>
            </div>
          </div>

          {/* Row 3: Membership Payments Card */}
          <div className="admin-card">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="card-section-title mb-0">Membership payments</h5>
            </div>

            <div className="table-responsive">
              <table className="table admin-clean-table mb-0 align-middle">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Method</th>
                    <th>Transaction id</th>
                    <th>Expiry date</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedPayments.length > 0 ? (
                    paginatedPayments.map((pmt) => (
                      <tr key={pmt.id ?? `${pmt.ref}-${pmt.date}`}>
                        <td>{pmt.date}</td>
                        <td>{pmt.description}</td>
                        <td>{pmt.amount}</td>
                        <td>{pmt.method}</td>
                        <td className="text-muted">{pmt.ref}</td>
                        <td>{pmt.expiry}</td>
                        <td>
                          <span
                            className={`status-pill ${getStatusClass(
                              pmt.statusLabel,
                            )}`}
                          >
                            {pmt.statusLabel}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="text-center text-muted py-3">
                        No payment records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 pt-3 mt-3 border-top">
              <span className="small text-muted">
                Showing {showingFrom}–{showingTo} of {totalPayments}
              </span>

              <div className="d-flex align-items-center gap-1">
                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  disabled={currentPage === 1}
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(1, prev - 1))
                  }
                >
                  Prev
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      className={`btn btn-sm ${
                        currentPage === pageNum
                          ? "btn-dark"
                          : "btn-outline-secondary"
                      }`}
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </button>
                  ),
                )}

                <button
                  type="button"
                  className="btn btn-sm btn-outline-secondary"
                  disabled={currentPage === totalPages}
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
      )}
    </div>
  );
};

export default MemberDetails;