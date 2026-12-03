import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./SchedulePlanSwitch.css";

const DEFAULT_STATE = {
  currentPlan: {
    id: "gold",
    name: "Annapurna Gold",
    shortName: "Gold",
    pricing: {
      monthly: { price: 59, suffix: "/month", label: "₹59" },
      yearly: { price: 499, suffix: "/year", label: "₹499" },
    },
    lostBenefitsOnDowngrade: [
      "10% off every order (you've saved ₹620 this year)",
      "Free delivery above ₹499",
      "Early access to new launches",
    ],
  },
  currentBillingCycle: "yearly",
  targetPlan: {
    id: "basic",
    name: "Annapurna Basic",
    shortName: "Basic",
    pricing: {
      monthly: { price: 0, suffix: "/month", label: "Free" },
      yearly: { price: 0, suffix: "/year", label: "Free" },
    },
    lostBenefitsOnDowngrade: [],
  },
  targetBillingCycle: "monthly",
  switchKind: "tier_downgrade",
  activeUntil: "15 Mar 2027",
};

const SWITCH_REASONS = [
  "Too expensive",
  "I don't order often",
  "Benefits not useful",
  "Other",
];

const SchedulePlanSwitch = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const flowData = location.state || DEFAULT_STATE;

  const {
    currentPlan,
    currentBillingCycle,
    targetPlan,
    targetBillingCycle,
    switchKind,
    activeUntil,
  } = flowData;

  const [selectedReason, setSelectedReason] = useState("");
  const [isConfirming, setIsConfirming] = useState(false);

  const currentCycleLabel =
    currentBillingCycle === "yearly" ? "Yearly" : "Monthly";
  const targetCycleLabel =
    targetBillingCycle === "yearly" ? "Yearly" : "Monthly";

  const targetPriceObj =
    targetPlan.pricing[targetBillingCycle] || targetPlan.pricing.monthly;
  const isCycleChangeSameTier =
    switchKind === "cycle_to_monthly" || currentPlan.id === targetPlan.id;
  const isSwitchingToBasic = targetPlan.id === "basic";

  const titleText = isCycleChangeSameTier
    ? `Switch to ${targetPlan.shortName} ${targetCycleLabel}?`
    : `Switch to ${targetPlan.shortName}?`;

  const subtitleText = isCycleChangeSameTier
    ? `Your ${currentPlan.shortName} ${currentCycleLabel} benefits stay active until ${activeUntil}. After that, you'll be billed ${targetPriceObj.label}${targetPriceObj.suffix}.`
    : targetPriceObj.price === 0
      ? `Your ${currentPlan.shortName} benefits stay active until ${activeUntil}. After that you'll move to ${targetPlan.shortName} (${targetPriceObj.label.toLowerCase()}) and won't be charged again.`
      : `Your ${currentPlan.shortName} benefits stay active until ${activeUntil}. After that you'll move to ${targetPlan.shortName} (${targetPriceObj.label}${targetPriceObj.suffix}).`;

  const targetPillLabel = isCycleChangeSameTier
    ? `${targetPlan.shortName} · ${targetCycleLabel} (${targetPriceObj.label}${targetPriceObj.suffix})`
    : targetPriceObj.price === 0
      ? `${targetPlan.shortName} - ${targetPriceObj.label}`
      : `${targetPlan.shortName} · ${targetCycleLabel}`;

  const lostBenefits =
    currentPlan.lostBenefitsOnDowngrade &&
    currentPlan.lostBenefitsOnDowngrade.length > 0
      ? currentPlan.lostBenefitsOnDowngrade
      : [
          "Higher tier order discounts",
          "Expanded free delivery perks",
          "Additional plan features",
        ];

  const handleBackToPlans = () => {
    navigate("/user-membership/change-plan", {
      state: {
        currentPlanTier: currentPlan.id,
        currentBillingCycle,
        activeUntil,
      },
    });
  };

  const handleKeepCurrentPlan = () => {
    navigate("/user-membership");
  };

  // Switch dynamically from Basic downgrade to Monthly Gold on the scheduled screen
  const handleTryMonthlyGold = () => {
    navigate("/user-membership/schedule-switch", {
      state: {
        currentPlan,
        currentBillingCycle,
        targetPlan: {
          id: "gold",
          name: "Annapurna Gold",
          shortName: "Gold",
          pricing: {
            monthly: { price: 59, suffix: "/month", label: "₹59" },
            yearly: { price: 499, suffix: "/year", label: "₹499" },
          },
        },
        targetBillingCycle: "monthly",
        switchKind:
          currentPlan.id === "gold" ? "cycle_to_monthly" : "tier_downgrade",
        activeUntil,
      },
    });
  };

  const handleConfirmSwitch = () => {
    if (isConfirming) return;
    setIsConfirming(true);
    setTimeout(() => {
      navigate("/user-membership/success", {
        state: {
          flowType: "scheduled",
          planId: targetPlan.id,
          planShortName: targetPlan.shortName,
          planName: targetPlan.name,
          billingCycle: targetBillingCycle,
          validTill: activeUntil,
          amountPaid: 0,
          discountText:
            targetPlan.id === "diamond"
              ? "15% discount"
              : targetPlan.id === "gold"
                ? "10% discount"
                : "member benefits",
        },
      });
    }, 300);
  };

  return (
    <div className="schedule-page">
      <div className="container schedule-container">
        {/* Back Link */}
        <div className="row">
          <div className="col-12">
            <button
              type="button"
              className="btn btn-link schedule-back-link p-0"
              onClick={handleBackToPlans}
            >
              <span aria-hidden="true">←</span> Back to plans
            </button>
          </div>
        </div>

        {/* Main Card */}
        <div className="row justify-content-center">
          <div className="col-12 col-md-10 col-lg-9">
            <section className="schedule-card">
              <h1 className="schedule-title">{titleText}</h1>
              <p className="schedule-subtitle">{subtitleText}</p>

              {/* Timeline Comparison */}
              <div className="row g-2 align-items-center timeline-row">
                <div className="col-12 col-sm-5">
                  <div className="timeline-box timeline-box-active">
                    <span className="timeline-date">Now → {activeUntil}</span>
                    <div className="timeline-plan">
                      {currentPlan.shortName} · {currentCycleLabel}
                    </div>
                  </div>
                </div>

                <div className="col-12 col-sm-2 text-center">
                  <span className="timeline-arrow" aria-hidden="true">
                    →
                  </span>
                </div>

                <div className="col-12 col-sm-5">
                  <div className="timeline-box timeline-box-next">
                    <span className="timeline-date">From {activeUntil}</span>
                    <div className="timeline-plan">{targetPillLabel}</div>
                  </div>
                </div>
              </div>

              {/* Impact Box: Cycle change vs Tier downgrade */}
              {isCycleChangeSameTier ? (
                <div className="impact-box impact-box-neutral">
                  <div className="impact-heading">
                    What changes from {activeUntil}
                  </div>
                  <ul className="impact-list">
                    <li>
                      You keep your {currentPlan.shortName} benefits through{" "}
                      {activeUntil}
                    </li>
                    <li>
                      Billing switches from {currentCycleLabel} to{" "}
                      {targetCycleLabel} ({targetPriceObj.label}
                      {targetPriceObj.suffix})
                    </li>
                    <li>No payment is required today</li>
                  </ul>
                </div>
              ) : (
                <div className="impact-box impact-box-warning">
                  <div className="impact-heading">
                    You&apos;ll lose from {activeUntil}
                  </div>
                  <ul className="impact-list">
                    {lostBenefits.map((benefit, idx) => (
                      <li key={idx}>{benefit}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Optional Reason */}
              <div className="reason-section">
                <div className="reason-label">
                  Why are you switching? <span>(optional)</span>
                </div>

                <div className="reason-chips">
                  {SWITCH_REASONS.map((reason) => {
                    const active = selectedReason === reason;
                    return (
                      <button
                        key={reason}
                        type="button"
                        className={`reason-chip ${active ? "is-selected" : ""}`}
                        onClick={() => setSelectedReason(active ? "" : reason)}
                      >
                        {reason}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional Monthly Gold Nudge when switching to Basic */}
              {isSwitchingToBasic && (
                <div className="nudge-box">
                  <div className="row align-items-center g-2">
                    <div className="col-12 col-sm-8">
                      <div className="nudge-title">
                        Try monthly Gold instead?
                      </div>
                      <div className="nudge-sub">
                        Keep Gold benefits for ₹59/month from {activeUntil}.
                      </div>
                    </div>
                    <div className="col-12 col-sm-4 text-sm-end">
                      <button
                        type="button"
                        className="btn btn-sm nudge-btn"
                        onClick={handleTryMonthlyGold}
                      >
                        Switch to monthly
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Footer Actions */}
              <div className="row g-3 schedule-actions-row">
                <div className="col-12 col-sm-6">
                  <button
                    type="button"
                    className="btn schedule-keep-btn w-100"
                    onClick={handleKeepCurrentPlan}
                  >
                    Keep {currentPlan.shortName}
                  </button>
                </div>

                <div className="col-12 col-sm-6">
                  <button
                    type="button"
                    className="btn schedule-confirm-btn w-100"
                    onClick={handleConfirmSwitch}
                    disabled={isConfirming}
                  >
                    {isConfirming
                      ? "Saving..."
                      : isCycleChangeSameTier
                        ? `Confirm switch to ${targetCycleLabel}`
                        : `Confirm switch to ${targetPlan.shortName}`}
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SchedulePlanSwitch;
