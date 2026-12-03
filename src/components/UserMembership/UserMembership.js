import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./UserMembership.css";
import { toast } from "react-toastify";

const ITEMS_PER_PAGE = 5;

const UserMembership = ({
  membershipData = {
    planName: "Annapurna Gold",
    tierShortName: "Gold",
    price: 499,
    billingCycle: "Yearly",
    memberSince: "15 Mar 2026",
    renewsOn: "15 Mar 2027",
    daysUsed: 261,
    totalDays: 365,
    daysLeft: 104,
    totalSaved: 620,
    benefits: [
      { title: "10% off", subtitle: "on every order" },
      { title: "Free delivery", subtitle: "on orders above ₹499" },
      { title: "Early access", subtitle: "to new launches" },
    ],
    upgradeOffer: {
      headline: "Get 15% off with Diamond",
      subtext: "Your unused Gold days are credited. Pay only ₹857 today.",
    },
    billingHistory: [
      {
        id: "inv-007",
        date: "15 Mar 2026",
        plan: "Gold · Yearly",
        amount: 499,
        status: "Paid",
        validTill: "15 Mar 2027",
      },
      {
        id: "inv-006",
        date: "15 Mar 2025",
        plan: "Gold · Yearly",
        amount: 499,
        status: "Paid",
        validTill: "15 Mar 2026",
      },
      {
        id: "inv-005",
        date: "15 Feb 2025",
        plan: "Gold · Monthly",
        amount: 59,
        status: "Paid",
        validTill: "15 Mar 2025",
      },
      {
        id: "inv-004",
        date: "15 Jan 2025",
        plan: "Gold · Monthly",
        amount: 59,
        status: "Paid",
        validTill: "15 Feb 2025",
      },
      {
        id: "inv-003",
        date: "15 Dec 2024",
        plan: "Gold · Monthly",
        amount: 59,
        status: "Paid",
        validTill: "15 Jan 2025",
      },
      {
        id: "inv-002",
        date: "15 Nov 2024",
        plan: "Gold · Monthly",
        amount: 59,
        status: "Paid",
        validTill: "15 Dec 2024",
      },
      {
        id: "inv-001",
        date: "15 Oct 2024",
        plan: "Gold · Monthly",
        amount: 59,
        status: "Paid",
        validTill: "15 Nov 2024",
      },
    ],
  },
}) => {
  const navigate = useNavigate();
  const [currentPage, setCurrentPage] = useState(1);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [isMembershipCancelled, setIsMembershipCancelled] = useState(false);

  const progressPercentage = Math.min(
    100,
    Math.max(
      0,
      Math.round((membershipData.daysUsed / membershipData.totalDays) * 100)
    )
  );

  // Pagination logic (5 items per page)
  const totalTransactions = membershipData.billingHistory.length;
  const totalPages = Math.max(1, Math.ceil(totalTransactions / ITEMS_PER_PAGE));
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const currentTransactions = membershipData.billingHistory.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE
  );

  const handleGoToChangePlan = () => {
    navigate("/user-membership/change-plan");
  };

  const handleOpenCancelDialog = () => {
    setIsCancelModalOpen(true);
  };

  const handleCloseCancelDialog = () => {
    setIsCancelModalOpen(false);
    toast.success("You are continued your membership")
  };

  const handleConfirmCancelMembership = () => {
    setIsMembershipCancelled(true);
    toast.success('Membership cancelled successfully');
    setIsCancelModalOpen(false);
    // TODO: Connect cancel membership API call here
  };

  const handlePrevPage = () => {
    setCurrentPage((prev) => Math.max(1, prev - 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages, prev + 1));
  };

  return (
    <div className="membership-page">
      <div className="container membership-container">
        <div className="row">
          <div className="col-12">
            <h1 className="membership-title">My Membership</h1>
          </div>
        </div>

        {isMembershipCancelled && (
          <div className="row">
            <div className="col-12">
              <div className="cancel-status-banner" role="status">
                Your {membershipData.planName} cancellation is confirmed. Your
                benefits remain active until{" "}
                <strong>{membershipData.renewsOn}</strong>.
              </div>
            </div>
          </div>
        )}

        {/* 1. Active Plan Hero Card */}
        <section className="plan-hero-card">
          <div className="row align-items-start g-3">
            <div className="col-12 col-sm-8 col-md-9">
              <span className="current-plan-badge">CURRENT PLAN</span>
              <h2 className="plan-name">{membershipData.planName}</h2>
              <p className="plan-price mb-0">
                ₹{membershipData.price} / year · {membershipData.billingCycle}{" "}
                billing
              </p>
            </div>

            <div className="col-12 col-sm-4 col-md-3 d-flex justify-content-sm-end">
              <button
                type="button"
                className="btn btn-change-plan"
                onClick={handleGoToChangePlan}
              >
                Change plan
              </button>
            </div>
          </div>

          <div className="row g-3 plan-meta-row">
            <div className="col-6 col-sm-4 col-md-3">
              <div className="plan-meta-item">
                <span className="meta-label">Member since</span>
                <span className="meta-value">{membershipData.memberSince}</span>
              </div>
            </div>

            <div className="col-6 col-sm-4 col-md-3">
              <div className="plan-meta-item">
                <span className="meta-label">Renews on</span>
                <span className="meta-value">{membershipData.renewsOn}</span>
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
            <div className="col-12 col-sm-6 col-md-7">
              <h3 className="card-heading mb-0">
                Your {membershipData.tierShortName} benefits
              </h3>
            </div>
            <div className="col-12 col-sm-6 col-md-5 text-sm-end">
              <p className="savings-text mb-0">
                You&apos;ve saved{" "}
                <span className="savings-amount">
                  ₹{membershipData.totalSaved}
                </span>{" "}
                this year
              </p>
            </div>
          </div>

          <div className="row g-3">
            {membershipData.benefits.map((benefit, index) => (
              <div key={index} className="col-12 col-sm-6 col-md-4">
                <div className="benefit-box h-100">
                  <div className="benefit-title">{benefit.title}</div>
                  <div className="benefit-subtitle">{benefit.subtitle}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Upgrade Promo Banner */}
        <section className="upgrade-banner-card">
          <div className="row align-items-center g-3">
            <div className="col-12 col-sm-7 col-md-8">
              <h4 className="upgrade-title">
                {membershipData.upgradeOffer.headline}
              </h4>
              <p className="upgrade-subtext mb-0">
                {membershipData.upgradeOffer.subtext}
              </p>
            </div>

            <div className="col-12 col-sm-5 col-md-4 d-flex justify-content-sm-end">
              <button
                type="button"
                className="btn btn-compare-plans"
                onClick={handleGoToChangePlan}
              >
                Compare plans <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </section>

        {/* 4. Billing History Table Card */}
        <section className="membership-card">
          <div className="row align-items-center g-2 mb-3">
            <div className="col-12 col-sm-6">
              <h3 className="card-heading mb-0">Billing history</h3>
            </div>
            <div className="col-12 col-sm-6 text-sm-end">
              <span className="billing-count-text">
                Showing {startIndex + 1}–
                {Math.min(startIndex + ITEMS_PER_PAGE, totalTransactions)} of{" "}
                {totalTransactions}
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
                      <td>
                        <span className="status-badge-paid">{item.status}</span>
                      </td>
                      <td className="text-end">{item.validTill}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="text-center text-muted py-4">
                      No transactions found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Simple Pagination */}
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
                  onClick={handlePrevPage}
                  disabled={currentPage === 1}
                >
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-page"
                  onClick={handleNextPage}
                  disabled={currentPage === totalPages}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>

        {/* 5. Footer Cancel Link */}
        <footer className="row membership-footer">
          <div className="col-12">
            <span>Don&apos;t need {membershipData.tierShortName} anymore? </span>
            <button
              type="button"
              className="btn btn-link btn-cancel-membership p-0 align-baseline"
              onClick={handleOpenCancelDialog}
            >
              Cancel membership
            </button>
          </div>
        </footer>
      </div>

      {/* Simple Cancel Membership Dialog Box */}
      {isCancelModalOpen && (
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
      )}
    </div>
  );
};

export default UserMembership;