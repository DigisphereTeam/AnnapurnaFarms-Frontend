import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./UserMembership.css";
import { toast } from "react-toastify";
import { User_MEMBERSHIP_API } from "../../api/api";

const ITEMS_PER_PAGE = 5;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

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

const formatCycle = (cycle) => {
  if (!cycle) return "—";
  const lower = String(cycle).toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};

const formatStatus = (status) => {
  if (!status) return "—";
  const lower = String(status).toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
};

const UserMembership = () => {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  // const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  // const [isMembershipCancelled, setIsMembershipCancelled] = useState(false);
  const [membershipData, setMembershipData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchMyMembership = async () => {
      try {
        setLoading(true);
        setError(null);

        const token =
          localStorage.getItem("accessToken") ||
          localStorage.getItem("token") ||
          "";

        const res = await fetch(User_MEMBERSHIP_API.GET_MY_MEMBERSHIP(), {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });

        const json = await res.json();

        if (!res.ok || !json.success || !json.data) {
          throw new Error(json.message || `HTTP ${res.status}`);
        }

        const current = json.data.current_membership;
        const payments = json.data.payment_history || [];

        if (!current) {
          if (isMounted) {
            setMembershipData(null);
            setCurrentPage(1);
          }
          return;
        }

        const startDateObj = current.start_date
          ? new Date(current.start_date)
          : null;
        const expiryDateObj = current.expiry_date
          ? new Date(current.expiry_date)
          : null;
        const now = new Date();

        const totalDays =
          startDateObj &&
          expiryDateObj &&
          !Number.isNaN(startDateObj.getTime()) &&
          !Number.isNaN(expiryDateObj.getTime())
            ? Math.max(
                1,
                Math.round((expiryDateObj - startDateObj) / MS_PER_DAY),
              )
            : 1;

        const daysUsed =
          startDateObj && !Number.isNaN(startDateObj.getTime())
            ? Math.min(
                totalDays,
                Math.max(0, Math.round((now - startDateObj) / MS_PER_DAY)),
              )
            : 0;

        const daysLeft =
          expiryDateObj && !Number.isNaN(expiryDateObj.getTime())
            ? Math.max(0, Math.round((expiryDateObj - now) / MS_PER_DAY))
            : 0;

        const planName = current.plan_name || "—";
        const tierShortName =
          planName.replace(/^Annapurna\s+/i, "") || planName;

        const mappedBenefits = Array.isArray(current.benefits)
          ? current.benefits.map((b) => ({
              title: b.benefit_value || "",
              subtitle: b.benefit_description || "",
            }))
          : [];

        const mappedBillingHistory = Array.isArray(payments)
          ? payments.map((p) => {
              const planLabel = p.plan_name || "—";
              const cycleLabel = formatCycle(p.subscription_type);
              return {
                id: p.payment_id,
                date: formatDate(p.paid_at || p.created_at),
                plan:
                  cycleLabel !== "—"
                    ? `${planLabel} · ${cycleLabel}`
                    : planLabel,
                amount: p.amount ?? "—",
                method: p.payment_method || "—",
                status: formatStatus(p.payment_status),
                validTill: formatDate(p.membership_expiry_date),
              };
            })
          : [];

        if (isMounted) {
          setMembershipData({
            planName,
            tierShortName,
            status: formatStatus(current.status),
            price: current.amount_paid ?? "—",
            billingCycle: formatCycle(current.subscription_type),
            memberSince: formatDate(current.start_date),
            renewsOn: formatDate(current.expiry_date),
            daysUsed,
            totalDays,
            daysLeft,
            benefits: mappedBenefits,
            billingHistory: mappedBillingHistory,
          });
          setCurrentPage(1);
        }
      } catch (err) {
        console.error("Error fetching my membership:", err);
        if (isMounted) {
          setError(err.message || "Failed to load membership details.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchMyMembership();

    return () => {
      isMounted = false;
    };
  }, []);

  const billingHistory = membershipData?.billingHistory || [];
  const totalTransactions = billingHistory.length;
  const totalPages = Math.max(1, Math.ceil(totalTransactions / ITEMS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const progressPercentage = membershipData
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            (membershipData.daysUsed / membershipData.totalDays) * 100,
          ),
        ),
      )
    : 0;

  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentTransactions = billingHistory.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  );

  // const handleCloseCancelDialog = () => {
  //   setIsCancelModalOpen(false);
  //   toast.success("You are continued your membership");
  // };

  // const handleConfirmCancelMembership = () => {
  //   setIsMembershipCancelled(true);
  //   toast.success("Membership cancelled successfully");
  //   setIsCancelModalOpen(false);
  // };

  return (
    <div className="membership-page">
      <div className="container membership-container">
        <div className="row">
          <div className="col-12">
            <h1 className="membership-title">My Membership</h1>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger py-2 small mb-3" role="alert">
            {error}
          </div>
        )}

        {loading ? (
          <div className="membership-card text-center py-5 text-muted">
            Loading membership details...
          </div>
        ) : !membershipData ? (
          <div className="membership-card text-center py-5 text-muted">
            No membership details found.
          </div>
        ) : (
          <>
            {/* {isMembershipCancelled && (
              <div className="row">
                <div className="col-12">
                  <div className="cancel-status-banner" role="status">
                    Your {membershipData.planName} cancellation is confirmed.
                    Your benefits remain active until{" "}
                    <strong>{membershipData.renewsOn}</strong>.
                  </div>
                </div>
              </div>
            )} */}

            {/* 1. Active Plan Hero Card */}
            <section className="plan-hero-card">
              <div className="row align-items-start g-3">
                <div className="col-12 col-sm-8 col-md-9">
                  <span className="current-plan-badge">
                    {membershipData.status.toUpperCase()}
                  </span>
                  <h2 className="plan-name">{membershipData.planName}</h2>
                </div>

                <div className="col-12 col-sm-4 col-md-3 d-flex justify-content-sm-end">
                  <button
                    type="button"
                    className="btn btn-change-plan"
                    onClick={() => navigate("/user-membership/change-plan")}
                  >
                    Change plan
                  </button>
                </div>
              </div>

              <div className="row g-3 plan-meta-row">
                <div className="col-6 col-sm-4 col-md-3">
                  <div className="plan-meta-item">
                    <span className="meta-label">Plan start date</span>
                    <span className="meta-value">
                      {membershipData.memberSince}
                    </span>
                  </div>
                </div>

                <div className="col-6 col-sm-4 col-md-3">
                  <div className="plan-meta-item">
                    <span className="meta-label">Plan expiry date</span>
                    <span className="meta-value">{membershipData.renewsOn}</span>
                  </div>
                </div>

                <div className="col-6 col-sm-4 col-md-3">
                  <div className="plan-meta-item">
                    <span className="meta-label">Price</span>
                    <span className="meta-value">₹{membershipData.price}</span>
                  </div>
                </div>

                <div className="col-6 col-sm-4 col-md-3">
                  <div className="plan-meta-item">
                    <span className="meta-label">Subscription type</span>
                    <span className="meta-value">
                      {membershipData.billingCycle}
                    </span>
                  </div>
                </div>
              </div>

              <div className="row mt-4">
                <div className="col-12">
                  <div className="progress-labels">
                    <span>Plan period used</span>
                    <span>{membershipData.daysLeft} days left</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${progressPercentage}%` }}
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* 2. Benefits Card */}
            <section className="membership-card">
              <div className="row align-items-center g-2 mb-3">
                <div className="col-12">
                  <h3 className="card-heading mb-0">
                    Your {membershipData.tierShortName} benefits
                  </h3>
                </div>
              </div>

              <div className="row g-3">
                {membershipData.benefits.length > 0 ? (
                  membershipData.benefits.map((benefit, index) => (
                    <div key={index} className="col-12 col-sm-6 col-md-4">
                      <div className="benefit-box">
                        {benefit.title && (
                          <div className="benefit-title">{benefit.title}</div>
                        )}
                        <div className="benefit-subtitle">
                          {benefit.subtitle}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="col-12 text-muted">
                    No benefits listed for this plan.
                  </div>
                )}
              </div>
            </section>

            {/* 3. Billing History Table Card */}
            <section className="membership-card">
              <div className="row align-items-center g-2 mb-3">
                <div className="col-12 col-sm-6">
                  <h3 className="card-heading mb-0">Billing history</h3>
                </div>
                <div className="col-12 col-sm-6 text-sm-end">
                  <span className="billing-count-text">
                    Showing {totalTransactions === 0 ? 0 : startIndex + 1}–
                    {Math.min(startIndex + ITEMS_PER_PAGE, totalTransactions)}{" "}
                    of {totalTransactions}
                  </span>
                </div>
              </div>

              <div className="table-responsive billing-table-wrapper">
                <table className="table billing-table mb-0 align-middle">
                  <thead>
                    <tr>
                      <th scope="col">Date</th>
                      <th scope="col">Plan</th>
                      <th scope="col">Amount</th>
                      <th scope="col">Method</th>
                      <th scope="col">Status</th>
                      <th scope="col" className="text-end">
                        Plan valid till
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentTransactions.length > 0 ? (
                      currentTransactions.map((item) => (
                        <tr key={item.id}>
                          <td>{item.date}</td>
                          <td>{item.plan}</td>
                          <td>₹{item.amount}</td>
                          <td>{item.method}</td>
                          <td>
                            <span className="status-badge-paid">
                              {item.status}
                            </span>
                          </td>
                          <td className="text-end">{item.validTill}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="6" className="text-center text-muted py-4">
                          No transactions found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {totalTransactions > ITEMS_PER_PAGE && (
                <div className="row align-items-center g-2 pagination-bar">
                  <div className="col-12 col-sm-6">
                    <span className="pagination-info">
                      Page {currentPage} of {totalPages}
                    </span>
                  </div>
                  <div className="col-12 col-sm-6 d-flex justify-content-sm-end gap-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-page"
                      onClick={() =>
                        setCurrentPage((prev) => Math.max(1, prev - 1))
                      }
                      disabled={currentPage === 1}
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-page"
                      onClick={() =>
                        setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                      }
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* 4. Footer Cancel Link */}
            {/* <footer className="row membership-footer">
              <div className="col-12">
                <span>
                  Don&apos;t need {membershipData.tierShortName} anymore?{" "}
                </span>
                <button
                  type="button"
                  className="btn btn-link btn-cancel-membership p-0 align-baseline"
                  onClick={() => setIsCancelModalOpen(true)}
                >
                  Cancel membership
                </button>
              </div>
            </footer> */}
          </>
        )}
      </div>

      {/* Cancel Membership Dialog */}
      {/* {isCancelModalOpen && membershipData && (
        <div
          className="cancel-dialog-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancelDialogTitle"
        >
          <div className="cancel-dialog-box">
            <h2 id="cancelDialogTitle" className="cancel-dialog-title">
              Cancel {membershipData.planName}?
            </h2>
            <p className="cancel-dialog-text">
              Your benefits will stay active until{" "}
              <strong>{membershipData.renewsOn}</strong>, and you won&apos;t be
              charged again after that.
            </p>

            <div className="row g-2 cancel-dialog-actions">
              <div className="col-12 col-sm-6">
                <button
                  type="button"
                  className="btn btn-keep-membership w-100"
                  onClick={handleCloseCancelDialog}
                >
                  Keep membership
                </button>
              </div>
              <div className="col-12 col-sm-6">
                <button
                  type="button"
                  className="btn btn-confirm-cancel w-100"
                  onClick={handleConfirmCancelMembership}
                >
                  Confirm cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )} */}
    </div>
  );
};

export default UserMembership;