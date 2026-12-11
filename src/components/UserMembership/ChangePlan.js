import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./ChangePlan.css";
import { ADMIN_MEMBERSHIP_API, User_MEMBERSHIP_API } from "../../api/api";

const TIER_RANK = {
  basic: 1,
  gold: 2,
  diamond: 3,
};

const CYCLE_RANK = {
  monthly: 1,
  yearly: 2,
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

const formatPriceLabel = (priceNum) => {
  if (priceNum === 0) return "Free";
  return `₹${priceNum.toLocaleString("en-IN", {
    minimumFractionDigits: priceNum % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
};

const deriveTierKey = (planName) => {
  const short = String(planName || "")
    .replace(/^Annapurna\s+/i, "")
    .trim()
    .toLowerCase();
  if (short.includes("diamond")) return "diamond";
  if (short.includes("gold")) return "gold";
  if (short.includes("basic")) return "basic";
  return short || "gold";
};

const cleanBenefitText = (text) =>
  String(text || "")
    .replace(/^[✓✔—-]\s*/, "")
    .trim();

const ChangePlan = () => {
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [currentMembership, setCurrentMembership] = useState({
    planId: null,
    tierKey: "gold",
    shortName: "Gold",
    billingCycle: "yearly",
    activeUntil: "—",
  });
  const [billingCycle, setBillingCycle] = useState("yearly");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchPlansAndMembership = async () => {
      try {
        setLoading(true);
        setError(null);

        const token =
          localStorage.getItem("accessToken") ||
          localStorage.getItem("token") ||
          "";

        const headers = {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };

        const [plansRes, myMembershipRes] = await Promise.all([
          fetch(ADMIN_MEMBERSHIP_API.GET_ALL_PLANS, {
            method: "GET",
            headers,
          }),
          token
            ? fetch(User_MEMBERSHIP_API.GET_MY_MEMBERSHIP(), {
                method: "GET",
                headers,
              })
            : Promise.resolve(null),
        ]);

        const plansJson = await plansRes.json();
        if (!plansRes.ok || !plansJson.success) {
          throw new Error(plansJson.message || `HTTP ${plansRes.status}`);
        }

        const activePlans = (plansJson.data || [])
          .filter((p) => String(p.status || "").toUpperCase() === "ACTIVE")
          .map((p) => {
            const tierKey = deriveTierKey(p.plan_name);
            const shortName =
              String(p.plan_name || "")
                .replace(/^Annapurna\s+/i, "")
                .trim() || p.plan_name;

            const monthlyPrice = Number(p.monthly_price) || 0;
            const yearlyPrice = Number(p.yearly_price) || 0;

            return {
              dbId: p.id,
              id: tierKey,
              name: p.plan_name || "—",
              shortName,
              badgeText: p.badge_text ? p.badge_text.toUpperCase() : null,
              topPillText: "Your current plan",
              description: p.plan_description || "",
              yearlyDiscountPct: Number(p.yearly_discount_percentage) || 0,
              yearlySavings: Number(p.yearly_savings) || 0,
              pricing: {
                monthly: {
                  price: monthlyPrice,
                  suffix: "/month",
                  label: formatPriceLabel(monthlyPrice),
                },
                yearly: {
                  price: yearlyPrice,
                  suffix: "/year",
                  label: formatPriceLabel(yearlyPrice),
                },
              },
              featuresByCycle: {
                monthly: (p.monthly_benefits || []).map((b) => ({
                  text: cleanBenefitText(b.benefit_description),
                  included: true,
                })),
                yearly: (p.yearly_benefits || []).map((b) => ({
                  text: cleanBenefitText(b.benefit_description),
                  included: true,
                })),
              },
            };
          })
          .sort((a, b) => (TIER_RANK[a.id] || 99) - (TIER_RANK[b.id] || 99));

        let nextMembership = {
          planId: null,
          tierKey: "gold",
          shortName: "Gold",
          billingCycle: "yearly",
          activeUntil: "—",
        };

        if (myMembershipRes) {
          const myJson = await myMembershipRes.json();
          if (myMembershipRes.ok && myJson.success && myJson.data?.current_membership) {
            const cur = myJson.data.current_membership;
            const tierKey = deriveTierKey(cur.plan_name);
            const shortName =
              String(cur.plan_name || "")
                .replace(/^Annapurna\s+/i, "")
                .trim() || cur.plan_name;
            const cycle =
              String(cur.subscription_type || "").toLowerCase() === "monthly"
                ? "monthly"
                : "yearly";

            nextMembership = {
              planId: cur.plan_id,
              tierKey,
              shortName,
              billingCycle: cycle,
              activeUntil: formatDate(cur.expiry_date),
            };
          }
        }

        if (isMounted) {
          setPlans(activePlans);
          setCurrentMembership(nextMembership);
          setBillingCycle(nextMembership.billingCycle);
        }
      } catch (err) {
        console.error("Error loading membership plans:", err);
        if (isMounted) {
          setError(err.message || "Failed to load membership plans.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchPlansAndMembership();

    return () => {
      isMounted = false;
    };
  }, []);

  const currentPlanObj = useMemo(() => {
    return (
      plans.find(
        (p) =>
          (currentMembership.planId && p.dbId === currentMembership.planId) ||
          p.id === currentMembership.tierKey,
      ) ||
      plans[0] || {
        id: currentMembership.tierKey,
        shortName: currentMembership.shortName,
      }
    );
  }, [plans, currentMembership]);

  const maxYearlyDiscount = useMemo(() => {
    if (!plans.length) return 15;
    const maxPct = Math.max(...plans.map((p) => p.yearlyDiscountPct || 0));
    return Math.round(maxPct) || 15;
  }, [plans]);

  const formattedCurrentCycle =
    currentMembership.billingCycle === "yearly" ? "Yearly" : "Monthly";
  const formattedSelectedCycle =
    billingCycle === "yearly" ? "Yearly" : "Monthly";

  const isSamePlanAsCurrent = (plan) =>
    (currentMembership.planId && plan.dbId === currentMembership.planId) ||
    plan.id === currentMembership.tierKey;

  const classifySwitch = (targetPlan) => {
    const currentTierRank = TIER_RANK[currentMembership.tierKey] || 2;
    const targetTierRank = TIER_RANK[targetPlan.id] || 2;
    const currentCycleRank = CYCLE_RANK[currentMembership.billingCycle] || 2;
    const targetCycleRank = CYCLE_RANK[billingCycle] || 2;

    if (targetTierRank > currentTierRank) {
      return {
        mode: "immediate",
        switchKind: "tier_upgrade",
        ctaLabel: `Upgrade to ${targetPlan.shortName}`,
        badgeText: "UPGRADE",
        badgeVariant: "green",
        infoText: `Starts today. Unused ${currentPlanObj.shortName} days are credited.`,
        infoVariant: "green",
      };
    }

    if (
      targetTierRank === currentTierRank &&
      targetCycleRank > currentCycleRank
    ) {
      const pct = Math.round(targetPlan.yearlyDiscountPct || maxYearlyDiscount);
      return {
        mode: "immediate",
        switchKind: "cycle_to_yearly",
        ctaLabel: `Switch to ${targetPlan.shortName} Yearly`,
        badgeText: `SAVE ${pct}%`,
        badgeVariant: "green",
        infoText: `Starts today with prorated credit from your ${currentPlanObj.shortName} Monthly plan.`,
        infoVariant: "green",
      };
    }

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
        infoText: `Starts ${currentMembership.activeUntil}. You keep ${targetPlan.shortName} Yearly until then.`,
        infoVariant: "gray",
      };
    }

    return {
      mode: "scheduled",
      switchKind: "tier_downgrade",
      ctaLabel: `Switch to ${targetPlan.shortName}`,
      badgeText: "DOWNGRADE",
      badgeVariant: "muted",
      infoText: `Starts ${currentMembership.activeUntil}. You keep ${currentPlanObj.shortName} until then.`,
      infoVariant: "gray",
    };
  };

  const handlePlanSelect = (targetPlan, switchMeta) => {
    const isExactCurrent =
      isSamePlanAsCurrent(targetPlan) &&
      billingCycle === currentMembership.billingCycle;
    if (isExactCurrent) return;

    const payload = {
      currentPlan: currentPlanObj,
      currentBillingCycle: currentMembership.billingCycle,
      targetPlan: {
        ...targetPlan,
        features: targetPlan.featuresByCycle[billingCycle] || [],
      },
      targetBillingCycle: billingCycle,
      switchKind: switchMeta.switchKind,
      activeUntil: currentMembership.activeUntil,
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
              onClick={() => navigate("/user-membership")}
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
              <strong>{currentMembership.activeUntil}</strong>.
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
                  Yearly · save {maxYearlyDiscount}%
                </button>
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger py-2 small mb-0" role="alert">
            {error}
          </div>
        )}

        {/* Plans Row */}
        {loading ? (
          <div className="explainer-card text-center py-5 text-muted">
            Loading membership plans...
          </div>
        ) : (
          <div className="row g-4 align-items-stretch plans-grid-row">
            {plans.map((plan) => {
              const isExactCurrentPlan =
                isSamePlanAsCurrent(plan) &&
                billingCycle === currentMembership.billingCycle;
              const currentPriceObj = plan.pricing[billingCycle];
              const isFree = currentPriceObj.price === 0;
              const switchMeta = classifySwitch(plan);
              const features = plan.featuresByCycle[billingCycle] || [];

              return (
                <div
                  key={plan.dbId || plan.id}
                  className="col-12 col-sm-6 col-md-4 d-flex"
                >
                  <div
                    className={`plan-card w-100 ${
                      isExactCurrentPlan ? "is-current-plan" : ""
                    }`}
                  >
                    {isExactCurrentPlan && (
                      <span className="current-plan-top-pill">
                        {plan.topPillText}
                      </span>
                    )}

                    <div className="plan-card-body">
                      <div className="plan-top-label-row">
                        {isExactCurrentPlan ? (
                          <span className="tier-label tier-label-green">
                            ACTIVE ({formattedSelectedCycle.toUpperCase()})
                          </span>
                        ) : plan.badgeText ? (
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
                        {features.map((feat, idx) => (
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
                            Active until {currentMembership.activeUntil}.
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
        )}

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