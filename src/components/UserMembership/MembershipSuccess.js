import React, { useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./MembershipSuccess.css";

const DEFAULT_STATE = {
  flowType: "immediate",
  planId: "diamond",
  planShortName: "Diamond",
  planName: "Annapurna Diamond",
  billingCycle: "yearly",
  validTill: null,
  amountPaid: 0,
  paymentId: "",
  orderId: "",
  discountText: "member benefits",
};

const formatRupees = (value) => {
  const num = Number(value);
  if (Number.isNaN(num) || num <= 0) return "₹0";
  return `₹${num.toLocaleString("en-IN", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const MembershipSuccess = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const data = useMemo(
    () => ({ ...DEFAULT_STATE, ...(location.state || {}) }),
    [location.state],
  );

  const cycleLabel = data.billingCycle === "yearly" ? "Yearly" : "Monthly";
  const isScheduled = data.flowType === "scheduled";
  const benefitsText = data.discountText || "member benefits";

  const headlineText = isScheduled
    ? `Scheduled switch to ${data.planShortName}!`
    : `You're now a ${data.planShortName} member!`;

  const subtitleText = isScheduled
    ? `Your current benefits stay active until ${data.validTill || "your current cycle ends"}. Your ${data.planShortName} · ${cycleLabel} plan starts after that.`
    : `Your ${benefitsText} and member perks are active now. Your membership details have been updated.`;

  const bannerMessage = isScheduled
    ? `No payment was charged today. Your ${data.planShortName} plan begins on ${data.validTill || "your next cycle"}.`
    : `Your account is updated with ${data.planShortName} · ${cycleLabel} (${benefitsText}).`;

  const handleShopNow = () => {
    navigate("/");
  };

  const handleViewMembership = () => {
    navigate("/user-membership");
  };

  return (
    <div className="success-page">
      <div className="container success-container">
        <div className="stepper-bar" aria-label="Plan switch progress">
          <div className="stepper-item is-complete">
            <span className="stepper-circle">✓</span>
            <span className="stepper-label">Choose plan</span>
          </div>
          <span className="stepper-divider is-complete" />
          <div className="stepper-item is-complete">
            <span className="stepper-circle">✓</span>
            <span className="stepper-label">Review &amp; pay</span>
          </div>
          <span className="stepper-divider is-complete" />
          <div className="stepper-item is-active">
            <span className="stepper-circle">3</span>
            <span className="stepper-label">Done</span>
          </div>
        </div>

        <section className="success-card">
          <div className="success-header text-center">
            <div className="success-icon-circle" aria-hidden="true">
              <span className="success-checkmark">✓</span>
            </div>

            <h1 className="success-title">{headlineText}</h1>
            <p className="success-subtitle">{subtitleText}</p>
          </div>

          <div className="success-summary-box">
            <div className="summary-row">
              <span className="summary-label">Plan</span>
              <span className="summary-value">
                {data.planShortName} · {cycleLabel}
              </span>
            </div>

            {data.validTill && (
              <div className="summary-row">
                <span className="summary-label">
                  {isScheduled ? "Starts on" : "Valid till"}
                </span>
                <span className="summary-value">{data.validTill}</span>
              </div>
            )}

            <div className="summary-row">
              <span className="summary-label">Amount paid</span>
              <span className="summary-value">
                {formatRupees(data.amountPaid)}
              </span>
            </div>

            {!isScheduled && data.paymentId && (
              <div className="summary-row">
                <span className="summary-label">Payment ID</span>
                <span className="summary-value summary-mono">
                  {data.paymentId}
                </span>
              </div>
            )}
          </div>

          <div className="success-callout-banner">{bannerMessage}</div>

          <div className="row g-3 success-actions-row">
            <div className="col-12 col-sm-6">
              <button
                type="button"
                className="btn success-btn-primary w-100"
                onClick={handleShopNow}
              >
                Shop now
              </button>
            </div>

            <div className="col-12 col-sm-6">
              <button
                type="button"
                className="btn success-btn-secondary w-100"
                onClick={handleViewMembership}
              >
                View my membership
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default MembershipSuccess;