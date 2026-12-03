import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ChangePlan.css";

const TIER_RANK = {
  basic: 1,
  gold: 2,
  diamond: 3,
};

const CYCLE_RANK = {
  monthly: 1,
  yearly: 2,
};

const ChangePlan = ({
  currentPlanTier = "gold", // "basic" | "gold" | "diamond"
  currentBillingCycle = "yearly", // "monthly" | "yearly"
  activeUntil = "15 Mar 2027",
  plans = [
    {
      id: "basic",
      name: "Annapurna Basic",
      shortName: "Basic",
      pricing: {
        monthly: { price: 0, suffix: "/month", label: "Free" },
        yearly: { price: 0, suffix: "/year", label: "Free" },
      },
      description: "For occasional shoppers.",
      features: [
        { text: "Member-only offers", included: true },
        { text: "Order tracking", included: true },
        { text: "No order discount", included: false },
        { text: "Standard delivery charges", included: false },
      ],
      lostBenefitsOnDowngrade: [
        "10% off every order (you've saved ₹620 this year)",
        "Free delivery above ₹499",
        "Early access to new launches",
      ],
    },
    {
      id: "gold",
      name: "Annapurna Gold",
      shortName: "Gold",
      badgeText: "MOST POPULAR",
      topPillText: "Your current plan",
      pricing: {
        monthly: { price: 59, suffix: "/month", label: "₹59" },
        yearly: { price: 499, suffix: "/year", label: "₹499" },
      },
      description: "For regular home cooks.",
      features: [
        { text: "10% off every order", included: true },
        { text: "Free delivery above ₹499", included: true },
        { text: "Early access to new launches", included: true },
        { text: "Standard support", included: false },
      ],
      upgradeCreditNote: {
        monthly: "Starts today with prorated credit from your current plan.",
        yearly: "Starts today. Unused days are credited toward Gold Yearly.",
      },
      lostBenefitsOnDowngrade: [
        "15% off every order",
        "Free delivery on all orders",
        "Priority support",
      ],
    },
    {
      id: "diamond",
      name: "Annapurna Diamond",
      shortName: "Diamond",
      topPillText: "Your current plan",
      pricing: {
        monthly: { price: 119, suffix: "/month", label: "₹119" },
        yearly: { price: 999, suffix: "/year", label: "₹999" },
      },
      description: "For families who order every month.",
      features: [
        { text: "15% off every order", included: true },
        { text: "Free delivery on all orders", included: true },
        { text: "Early access to new launches", included: true },
        { text: "Priority support", included: true },
      ],
      upgradeCreditNote: {
        monthly: "Starts today. Unused days are credited toward Diamond Monthly.",
        yearly: "Pay ₹857 today. ₹142 credit for your unused Gold days.",
      },
      lostBenefitsOnDowngrade: [
        "15% off every order",
        "Free delivery on all orders",
        "Priority support",
      ],
    },
  ],
}) => {
  const navigate = useNavigate();
  const [billingCycle, setBillingCycle] = useState(currentBillingCycle);

  const currentPlanObj =
    plans.find((p) => p.id === currentPlanTier) || plans[1];
  const formattedCurrentCycle =
    currentBillingCycle === "yearly" ? "Yearly" : "Monthly";
  const formattedSelectedCycle =
    billingCycle === "yearly" ? "Yearly" : "Monthly";

  const handleBackToMembership = () => {
    navigate("/user-membership");
  };

  const classifySwitch = (targetPlan) => {
    const currentTierRank = TIER_RANK[currentPlanTier] || 2;
    const targetTierRank = TIER_RANK[targetPlan.id] || 2;
    const currentCycleRank = CYCLE_RANK[currentBillingCycle] || 2;
    const targetCycleRank = CYCLE_RANK[billingCycle] || 2;

    // 1. Higher plan tier (e.g. Basic -> Gold/Diamond, Gold -> Diamond)
    if (targetTierRank > currentTierRank) {
      const creditMsg =
        typeof targetPlan.upgradeCreditNote === "object"
          ? targetPlan.upgradeCreditNote[billingCycle]
          : targetPlan.upgradeCreditNote;

      return {
        mode: "immediate",
        switchKind: "tier_upgrade",
        ctaLabel: `Upgrade to ${targetPlan.shortName}`,
        badgeText: "UPGRADE",
        badgeVariant: "green",
        infoText:
          creditMsg ||
          `Starts today. Unused ${currentPlanObj.shortName} days are credited.`,
        infoVariant: "green",
      };
    }

    // 2. Same plan tier, Monthly -> Yearly
    if (
      targetTierRank === currentTierRank &&
      targetCycleRank > currentCycleRank
    ) {
      return {
        mode: "immediate",
        switchKind: "cycle_to_yearly",
        ctaLabel: `Switch to ${targetPlan.shortName} Yearly`,
        badgeText: "SAVE 15%",
        badgeVariant: "green",
        infoText: `Starts today with prorated credit from your ${currentPlanObj.shortName} Monthly plan.`,
        infoVariant: "green",
      };
    }

    // 3. Same plan tier, Yearly -> Monthly
    if (
      targetTierRank === currentTierRank &&
      targetCycleRank < currentCycleRank
    ) {
      return {
        mode: "scheduled",
        switchKind: "cycle_to_monthly",
        ctaLabel: `Switch to ${targetPlan.shortName} Monthly`,
        badgeText: "BILLING CYCLE",
        badgeVariant: "muted",
        infoText: `Starts ${activeUntil}. You keep ${targetPlan.shortName} Yearly until then.`,
        infoVariant: "gray",
      };
    }

    // 4. Lower plan tier (e.g. Gold -> Basic, Diamond -> Gold/Basic)
    return {
      mode: "scheduled",
      switchKind: "tier_downgrade",
      ctaLabel: `Switch to ${targetPlan.shortName}`,
      badgeText: "DOWNGRADE",
      badgeVariant: "muted",
      infoText: `Starts ${activeUntil}. You keep ${currentPlanObj.shortName} until then.`,
      infoVariant: "gray",
    };
  };

  const handlePlanSelect = (targetPlan, switchMeta) => {
    const isExactCurrent =
      targetPlan.id === currentPlanTier && billingCycle === currentBillingCycle;
    if (isExactCurrent) return;

    const payload = {
      currentPlan: currentPlanObj,
      currentBillingCycle,
      targetPlan,
      targetBillingCycle: billingCycle,
      switchKind: switchMeta.switchKind,
      activeUntil,
    };

    if (switchMeta.mode === "immediate") {
      navigate("/user-membership/checkout", { state: payload });
    } else {
      navigate("/user-membership/schedule-switch", { state: payload });
    }
  };

  return (
    <div className="change-plan-page">
      <div className="container change-plan-container">
        {/* Top Back Navigation */}
        <div className="row">
          <div className="col-12">
            <button
              type="button"
              className="btn btn-link back-link p-0"
              onClick={handleBackToMembership}
            >
              <span aria-hidden="true">←</span> Back to My Membership
            </button>
          </div>
        </div>

        {/* Header & Billing Toggle */}
        <div className="row justify-content-center text-center">
          <div className="col-12 col-sm-10 col-md-8">
            <h1 className="change-plan-title">Change your plan</h1>
            <p className="change-plan-subtitle">
              You&apos;re on <strong>{currentPlanObj.shortName}</strong> ·{" "}
              <strong>{formattedCurrentCycle}</strong>, active until{" "}
              <strong>{activeUntil}</strong>.
            </p>

            <div className="billing-toggle-wrapper">
              <div
                className="billing-toggle-pill"
                role="group"
                aria-label="Billing frequency"
              >
                <button
                  type="button"
                  className={`billing-toggle-btn ${
                    billingCycle === "monthly" ? "is-active" : ""
                  }`}
                  onClick={() => setBillingCycle("monthly")}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  className={`billing-toggle-btn ${
                    billingCycle === "yearly" ? "is-active" : ""
                  }`}
                  onClick={() => setBillingCycle("yearly")}
                >
                  Yearly · save 15%
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Plans Row */}
        <div className="row g-4 align-items-stretch plans-grid-row">
          {plans.map((plan) => {
            const isExactCurrentPlan =
              plan.id === currentPlanTier &&
              billingCycle === currentBillingCycle;
            const currentPriceObj = plan.pricing[billingCycle];
            const isFree = currentPriceObj.price === 0;
            const switchMeta = classifySwitch(plan);

            const showPopularLabel =
              plan.id === "gold" && plan.badgeText && !isExactCurrentPlan;

            return (
              <div key={plan.id} className="col-12 col-sm-6 col-md-4 d-flex">
                <div
                  className={`plan-card w-100 ${
                    isExactCurrentPlan ? "is-current-plan" : ""
                  }`}
                >
                  {isExactCurrentPlan && (
                    <span className="current-plan-top-pill">
                      {plan.topPillText || "Your current plan"}
                    </span>
                  )}

                  <div className="plan-card-body">
                    <div className="plan-top-label-row">
                      {isExactCurrentPlan ? (
                        <span className="tier-label tier-label-green">
                          ACTIVE ({formattedSelectedCycle.toUpperCase()})
                        </span>
                      ) : showPopularLabel ? (
                        <span className="tier-label tier-label-green">
                          {plan.badgeText}
                        </span>
                      ) : (
                        <span
                          className={`tier-label ${
                            switchMeta.badgeVariant === "green"
                              ? "tier-label-green"
                              : "tier-label-muted"
                          }`}
                        >
                          {switchMeta.badgeText}
                        </span>
                      )}
                    </div>

                    <h2 className="plan-card-name">{plan.name}</h2>

                    <div className="plan-price-row">
                      {isFree ? (
                        <span className="plan-price-main">
                          {currentPriceObj.label}
                        </span>
                      ) : (
                        <>
                          <span className="plan-price-main">
                            {currentPriceObj.label}
                          </span>
                          <span className="plan-price-suffix">
                            {currentPriceObj.suffix}
                          </span>
                        </>
                      )}
                    </div>

                    <p className="plan-card-desc">{plan.description}</p>

                    <ul className="plan-features-list">
                      {plan.features.map((feat, idx) => (
                        <li
                          key={idx}
                          className={`plan-feature-item ${
                            feat.included ? "is-included" : "is-excluded"
                          }`}
                        >
                          <span className="feature-icon" aria-hidden="true">
                            {feat.included ? "✓" : "—"}
                          </span>
                          <span>{feat.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="plan-card-footer">
                    {isExactCurrentPlan ? (
                      <>
                        <div className="plan-info-box info-box-green">
                          Active until {activeUntil}.
                        </div>
                        <button
                          type="button"
                          className="btn plan-cta-btn btn-current-plan"
                          disabled
                        >
                          Current plan
                        </button>
                      </>
                    ) : (
                      <>
                        <div
                          className={`plan-info-box ${
                            switchMeta.infoVariant === "green"
                              ? "info-box-green"
                              : "info-box-gray"
                          }`}
                        >
                          {switchMeta.infoText}
                        </div>
                        <button
                          type="button"
                          className={`btn plan-cta-btn ${
                            switchMeta.mode === "immediate"
                              ? "btn-upgrade-plan"
                              : "btn-switch-plan"
                          }`}
                          onClick={() => handlePlanSelect(plan, switchMeta)}
                        >
                          {switchMeta.ctaLabel}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Explainer Card */}
        <div className="row">
          <div className="col-12">
            <section className="explainer-card">
              <h3 className="explainer-title">What happens when I change?</h3>

              <div className="row g-4 mt-1">
                <div className="col-12 col-sm-6 col-md-4">
                  <div className="explainer-col-heading">Upgrade</div>
                  <p className="explainer-col-text mb-0">
                    Starts today. Your unused days are credited, so you only pay
                    the difference.
                  </p>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div className="explainer-col-heading">Downgrade</div>
                  <p className="explainer-col-text mb-0">
                    Starts when your current plan ends. No refund, and no charge
                    after that.
                  </p>
                </div>

                <div className="col-12 col-sm-12 col-md-4">
                  <div className="explainer-col-heading">
                    Monthly ↔ Yearly
                  </div>
                  <p className="explainer-col-text mb-0">
                    Monthly-to-Yearly starts today with credit; Yearly-to-Monthly
                    starts from your next renewal date.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChangePlan;