import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./MembershipSuccess.css";

const DEFAULT_STATE = {
  flowType: "immediate", // "immediate" | "scheduled"
  planId: "diamond",
  planShortName: "Diamond",
  planName: "Annapurna Diamond",
  billingCycle: "yearly", // "monthly" | "yearly"
  validTill: "1 Dec 2027",
  amountPaid: 857,
  paymentId: "PAY_98A4F21C",
  discountText: "15% discount",
};

const MembershipSuccess = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const data = { ...DEFAULT_STATE, ...(location.state || {}) };

  const cycleLabel = data.billingCycle === "yearly" ? "Yearly" : "Monthly";
  const isScheduled = data.flowType === "scheduled";

  const headlineText = isScheduled
    ? `Scheduled switch to ${data.planShortName}!`
    : `You're now a ${data.planShortName} member!`;

  const subtitleText = isScheduled
    ? `Your current benefits stay active until ${data.validTill}. Your ${data.planShortName} · ${cycleLabel} plan starts after that.`
    : `Your ${data.discountText || "member benefits"} and free delivery are active now. A receipt has been sent to your email and phone.`;

  const bannerMessage = isScheduled
    ? `No payment was charged today. Your ${data.planShortName} plan begins on ${data.validTill}.`
    : `Your cart already shows the new ${data.discountText || "member"} price.`;

  const handleShopNow = () => {
    navigate("/");
  };

  const handleViewMembership = () => {
    navigate("/user-membership");
  };

  return (
    <div className="success-page">
      <div className="container success-container">
        <div className="row justify-content-center text-center">
          <div className="col-12 col-sm-10 col-md-8 col-lg-7">
            {/* Green Check Icon */}
            <div className="success-icon-circle" aria-hidden="true">
              <span className="success-checkmark">✓</span>
            </div>

            <h1 className="success-title">{headlineText}</h1>
            <p className="success-subtitle">{subtitleText}</p>

            {/* Summary Card */}
            <section className="success-summary-card text-start">
              <div className="summary-row">
                <span className="summary-label">Plan</span>
                <span className="summary-value">
                  {data.planShortName} · {cycleLabel}
                </span>
              </div>

              <div className="summary-row">
                <span className="summary-label">
                  {isScheduled ? "Starts on" : "Valid till"}
                </span>
                <span className="summary-value">{data.validTill}</span>
              </div>

              <div className="summary-row">
                <span className="summary-label">Amount paid</span>
                <span className="summary-value">
                  ₹{Number(data.amountPaid || 0)}
                </span>
              </div>

              {!isScheduled && (
                <div className="summary-row">
                  <span className="summary-label">Payment ID</span>
                  <span className="summary-value summary-mono">
                    {data.paymentId || "[PAYMENT ID]"}
                  </span>
                </div>
              )}
            </section>

            {/* Green Callout Banner */}
            <div className="success-callout-banner">{bannerMessage}</div>

            {/* Action Buttons */}
            <div className="row g-3 justify-content-center success-actions-row">
              <div className="col-12 col-sm-auto">
                <button
                  type="button"
                  className="btn success-btn-primary w-100"
                  onClick={handleShopNow}
                >
                  Shop now
                </button>
              </div>

              <div className="col-12 col-sm-auto">
                <button
                  type="button"
                  className="btn success-btn-secondary w-100"
                  onClick={handleViewMembership}
                >
                  View my membership
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MembershipSuccess;