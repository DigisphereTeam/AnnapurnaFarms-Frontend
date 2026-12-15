import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "./ChangePlan.css";
import { ADMIN_MEMBERSHIP_API, User_MEMBERSHIP_API } from "../../api/api";

const TIER_RANK = {
  basic: 1,
  gold: 2,
  diamond: 3,
};

const CYCLE_RANK = {
  free: 0,
  monthly: 1,
  yearly: 2,
};

const DEFAULT_MEMBERSHIP = {
  membershipId: null,
  planId: null,
  tierKey: "gold",
  shortName: "Gold",
  billingCycle: "yearly",
  activeUntil: null,
};

const getAuthToken = () =>
  localStorage.getItem("token") || localStorage.getItem("accessToken") || "";

const formatDate = (isoString) => {
  if (!isoString) return null;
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

const getShortPlanName = (planName) =>
  String(planName || "")
    .replace(/^Annapurna\s+/i, "")
    .trim() || "Plan";

const deriveTierKey = (planName) => {
  const normalized = getShortPlanName(planName).toLowerCase();
  if (normalized.includes("diamond")) return "diamond";
  if (normalized.includes("gold")) return "gold";
  if (normalized.includes("basic")) return "basic";
  return normalized || "gold";
};

const cleanBenefitText = (text) =>
  String(text || "")
    .replace(/^[✓✔—-]\s*/, "")
    .trim();

const normalizeBenefits = (list) =>
  (Array.isArray(list) ? list : []).map((item) => ({
    text: cleanBenefitText(item?.benefit_description),
    included: true,
  }));

const normalizePlan = (rawPlan) => {
  const tierKey = deriveTierKey(rawPlan.plan_name);
  const shortName = getShortPlanName(rawPlan.plan_name);
  const monthlyPrice = Number(rawPlan.monthly_price) || 0;
  const yearlyPrice = Number(rawPlan.yearly_price) || 0;

  const apiDiscount = Number(rawPlan.yearly_discount_percentage) || 0;
  const computedDiscount =
    monthlyPrice > 0 && yearlyPrice > 0 && monthlyPrice * 12 > yearlyPrice
      ? Math.round(
          ((monthlyPrice * 12 - yearlyPrice) / (monthlyPrice * 12)) * 100,
        )
      : 0;

  return {
    dbId: rawPlan.id,
    id: tierKey,
    name: rawPlan.plan_name || "—",
    shortName,
    badgeText: rawPlan.badge_text
      ? String(rawPlan.badge_text).trim().toUpperCase()
      : null,
    topPillText: "Your current plan",
    description: rawPlan.plan_description || "",
    yearlyDiscountPct:
      apiDiscount > 0 ? Math.round(apiDiscount) : computedDiscount,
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
      monthly: normalizeBenefits(rawPlan.monthly_benefits),
      yearly: normalizeBenefits(rawPlan.yearly_benefits),
    },
  };
};

const normalizeCurrentMembership = (rawCurrent) => {
  if (!rawCurrent || typeof rawCurrent !== "object") {
    return DEFAULT_MEMBERSHIP;
  }

  const subType = String(rawCurrent.subscription_type || "").toLowerCase();
  const tierKey = deriveTierKey(rawCurrent.plan_name);
  const isLifetimeBasic =
    tierKey === "basic" || subType === "free" || !rawCurrent.expiry_date;

  const cycle =
    subType === "monthly"
      ? "monthly"
      : subType === "free"
        ? "free"
        : "yearly";

  return {
    membershipId: rawCurrent.membership_id ?? rawCurrent.id ?? null,
    planId: rawCurrent.plan_id ?? null,
    tierKey,
    shortName: getShortPlanName(rawCurrent.plan_name),
    billingCycle: cycle,
    activeUntil: isLifetimeBasic ? null : formatDate(rawCurrent.expiry_date),
  };
};

const parseJsonSafely = async (response) => {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Invalid server response (HTTP ${response.status})`);
  }
};

const ChangePlan = () => {
  const navigate = useNavigate();

  const [plans, setPlans] = useState([]);
  const [currentMembership, setCurrentMembership] = useState(DEFAULT_MEMBERSHIP);
  const [billingCycle, setBillingCycle] = useState("yearly");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activatingFreePlanId, setActivatingFreePlanId] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const loadMembershipData = async () => {
      try {
        setLoading(true);
        setError(null);

        const token = getAuthToken();
        const headers = {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        };

        const [plansRes, currentPlanRes] = await Promise.all([
          fetch(ADMIN_MEMBERSHIP_API.GET_ALL_PLANS, {
            method: "GET",
            headers: { "Content-Type": "application/json" },
          }),
          token
            ? fetch(User_MEMBERSHIP_API.GET_CURRENT_PLAN(), {
                method: "GET",
                headers,
              })
            : Promise.resolve(null),
        ]);

        const plansJson = await parseJsonSafely(plansRes);
        if (!plansRes.ok || !plansJson.success) {
          throw new Error(plansJson.message || `HTTP ${plansRes.status}`);
        }

        const activePlans = (plansJson.data || [])
          .filter((p) => String(p.status || "").toUpperCase() === "ACTIVE")
          .map(normalizePlan)
          .sort((a, b) => (TIER_RANK[a.id] || 99) - (TIER_RANK[b.id] || 99));

        let nextMembership = DEFAULT_MEMBERSHIP;

        if (currentPlanRes) {
          const currentJson = await parseJsonSafely(currentPlanRes);
          if (
            currentPlanRes.ok &&
            currentJson.success &&
            currentJson.data &&
            String(currentJson.data.status || "").toUpperCase() === "ACTIVE"
          ) {
            nextMembership = normalizeCurrentMembership(currentJson.data);
          }
        }

        if (!isMounted) return;

        setPlans(activePlans);
        setCurrentMembership(nextMembership);
        setBillingCycle(
          nextMembership.billingCycle === "monthly" ? "monthly" : "yearly",
        );
      } catch (err) {
        console.error("Failed to load membership plans:", err);
        if (isMounted) {
          setError(err.message || "Failed to load membership plans.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadMembershipData();

    return () => {
      isMounted = false;
    };
  }, []);

  const currentPlanObj = useMemo(() => {
    const matched = plans.find(
      (p) =>
        (currentMembership.planId != null &&
          Number(p.dbId) === Number(currentMembership.planId)) ||
        p.id === currentMembership.tierKey,
    );

    if (matched) return matched;
    if (plans[0]) return plans[0];

    return {
      dbId: currentMembership.planId,
      id: currentMembership.tierKey,
      name: `Annapurna ${currentMembership.shortName}`,
      shortName: currentMembership.shortName,
    };
  }, [plans, currentMembership]);

  const maxYearlyDiscount = useMemo(() => {
    if (!plans.length) return 0;
    return Math.max(...plans.map((p) => p.yearlyDiscountPct || 0));
  }, [plans]);

  const isSamePlanAsCurrent = (plan) =>
    (currentMembership.planId != null &&
      Number(plan.dbId) === Number(currentMembership.planId)) ||
    plan.id === currentMembership.tierKey;

  const isExactCurrentSelection = (plan) => {
    if (!isSamePlanAsCurrent(plan)) return false;
    if (plan.id === "basic") return true;
    return billingCycle === currentMembership.billingCycle;
  };

  const classifySwitch = (targetPlan) => {
    const currentTierRank = TIER_RANK[currentMembership.tierKey] || 2;
    const targetTierRank = TIER_RANK[targetPlan.id] || 2;
    const currentCycleRank = CYCLE_RANK[currentMembership.billingCycle] ?? 2;
    const targetCycleRank = CYCLE_RANK[billingCycle] ?? 2;
    const isLifetimeCurrent = currentMembership.tierKey === "basic" || !currentMembership.activeUntil;

    if (
      targetPlan.id === "basic" ||
      targetPlan.pricing[billingCycle]?.price === 0
    ) {
      return {
        mode: "free",
        switchKind: "switch_to_free",
        ctaLabel: `Switch to ${targetPlan.shortName}`,
        badgeText: "FREE PLAN",
        badgeVariant: "muted",
        infoText: "Free plan · lifetime access until you switch.",
        infoVariant: "gray",
      };
    }

    if (targetTierRank > currentTierRank) {
      return {
        mode: "immediate",
        switchKind: "tier_upgrade",
        ctaLabel: `Upgrade to ${targetPlan.shortName}`,
        badgeText: "UPGRADE",
        badgeVariant: "green",
        infoText: "Starts right away after payment.",
        infoVariant: "green",
      };
    }

    if (
      targetTierRank === currentTierRank &&
      targetCycleRank > currentCycleRank
    ) {
      const discountLabel =
        targetPlan.yearlyDiscountPct > 0
          ? `SAVE ${targetPlan.yearlyDiscountPct}%`
          : "BILLING CYCLE";

      return {
        mode: "immediate",
        switchKind: "cycle_to_yearly",
        ctaLabel: `Switch to ${targetPlan.shortName} Yearly`,
        badgeText: discountLabel,
        badgeVariant: "green",
        infoText: "Starts right away after payment.",
        infoVariant: "green",
      };
    }

    if (
      targetTierRank === currentTierRank &&
      targetCycleRank < currentCycleRank
    ) {
      return {
        mode: "immediate",
        switchKind: "cycle_to_monthly",
        ctaLabel: `Switch to ${targetPlan.shortName} Monthly`,
        badgeText: "BILLING CYCLE",
        badgeVariant: "green",
        infoText: isLifetimeCurrent
          ? "Starts right away after payment."
          : `Starts right away after payment (active until ${currentMembership.activeUntil}).`,
        infoVariant: "green",
      };
    }

    return {
      mode: "immediate",
      switchKind: "tier_downgrade",
      ctaLabel: `Switch to ${targetPlan.shortName}`,
      badgeText: "SWITCH PLAN",
      badgeVariant: "green",
      infoText: "Starts right away after payment.",
      infoVariant: "green",
    };
  };

  const handleActivateFreePlan = async (targetPlan) => {
    const token = getAuthToken();
    if (!token) {
      toast.info("Please sign in to switch plans.");
      navigate("/signin");
      return;
    }

    try {
      setActivatingFreePlanId(targetPlan.dbId);

      const res = await fetch(User_MEMBERSHIP_API.ACTIVATE_FREE_PLAN(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({}),
      });

      const json = await parseJsonSafely(res);

      if (
        res.ok &&
        (res.status === 200 ||
          res.status === 201 ||
          json.statusCode === 200 ||
          json.statusCode === 201 ||
          json.success)
      ) {
        toast.success(json.message || "Free membership activated successfully.");
        navigate("/user-membership");
        return;
      }

      toast.error(json.message || "Unable to switch to free plan.");
    } catch (err) {
      console.error("Free plan activation error:", err);
      toast.error(err.message || "Unable to switch to free plan.");
    } finally {
      setActivatingFreePlanId(null);
    }
  };

  const handlePlanSelect = (targetPlan, switchMeta) => {
    if (isExactCurrentSelection(targetPlan)) return;

    if (switchMeta.mode === "free") {
      handleActivateFreePlan(targetPlan);
      return;
    }

    navigate("/user-membership/schedule-switch", {
      state: {
        currentPlan: currentPlanObj,
        currentBillingCycle: currentMembership.billingCycle,
        targetPlan: {
          ...targetPlan,
          features: targetPlan.featuresByCycle[billingCycle] || [],
        },
        targetBillingCycle: billingCycle,
        switchKind: switchMeta.switchKind,
        switchMode: switchMeta.mode,
        activeUntil: currentMembership.activeUntil,
      },
    });
  };

  const formattedCurrentCycle =
    currentMembership.billingCycle === "monthly"
      ? "Monthly"
      : currentMembership.billingCycle === "free"
        ? "Free"
        : "Yearly";
  const formattedSelectedCycle =
    billingCycle === "yearly" ? "Yearly" : "Monthly";

  return (
    <div className="change-plan-page">
      <div className="container change-plan-container">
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

        <div className="row justify-content-center text-center">
          <div className="col-12 col-sm-10 col-md-8">
            <h1 className="change-plan-title">Change your plan</h1>
            <p className="change-plan-subtitle">
              You&apos;re on <strong>{currentPlanObj.shortName}</strong>
              {currentMembership.billingCycle !== "free" && (
                <>
                  {" "}· <strong>{formattedCurrentCycle}</strong>
                </>
              )}
              {currentMembership.activeUntil ? (
                <>
                  , active until <strong>{currentMembership.activeUntil}</strong>.
                </>
              ) : (
                " · Lifetime (no expiry)."
              )}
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
                  {maxYearlyDiscount > 0
                    ? `Yearly · save ${maxYearlyDiscount}%`
                    : "Yearly"}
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

        {loading ? (
          <div className="explainer-card text-center py-5 text-muted">
            Loading membership plans...
          </div>
        ) : (
          <div className="row g-4 align-items-stretch plans-grid-row">
            {plans.map((plan) => {
              const isCurrent = isExactCurrentSelection(plan);
              const currentPriceObj = plan.pricing[billingCycle];
              const isFree = currentPriceObj.price === 0;
              const isActivatingThis = activatingFreePlanId === plan.dbId;
              const switchMeta = classifySwitch(plan);
              const features = plan.featuresByCycle[billingCycle] || [];

              return (
                <div
                  key={plan.dbId}
                  className="col-12 col-sm-6 col-md-4 d-flex"
                >
                  <div
                    className={`plan-card w-100 ${
                      isCurrent ? "is-current-plan" : ""
                    }`}
                  >
                    {isCurrent && (
                      <span className="current-plan-top-pill">
                        {plan.topPillText}
                      </span>
                    )}

                    <div className="plan-card-body">
                      <div className="plan-top-label-row">
                        {isCurrent ? (
                          <span className="tier-label tier-label-green">
                            {plan.id === "basic"
                              ? "ACTIVE (LIFETIME)"
                              : `ACTIVE (${formattedSelectedCycle.toUpperCase()})`}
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
                          <li key={idx} className="plan-feature-item is-included">
                            <span className="feature-icon" aria-hidden="true">
                              ✓
                            </span>
                            <span>{feat.text}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="plan-card-footer">
                      {isCurrent ? (
                        <>
                          <div className="plan-info-box info-box-green">
                            {currentMembership.activeUntil
                              ? `Active until ${currentMembership.activeUntil}.`
                              : "Active for lifetime · No expiry."}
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
                            disabled={isActivatingThis}
                            className={`btn plan-cta-btn ${
                              switchMeta.mode === "immediate"
                                ? "btn-upgrade-plan"
                                : "btn-switch-plan"
                            }`}
                            onClick={() => handlePlanSelect(plan, switchMeta)}
                          >
                            {isActivatingThis
                              ? "Activating..."
                              : switchMeta.ctaLabel}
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

        <div className="row">
          <div className="col-12">
            <section className="explainer-card">
              <h3 className="explainer-title">What happens when I change?</h3>

              <div className="row g-4 mt-1">
                <div className="col-12 col-sm-6 col-md-4">
                  <div className="explainer-col-heading">Paid Plan Switch</div>
                  <p className="explainer-col-text mb-0">
                    Pay via Razorpay and switch right away; your backend handles
                    any remaining balance or credit.
                  </p>
                </div>

                <div className="col-12 col-sm-6 col-md-4">
                  <div className="explainer-col-heading">Free Plan</div>
                  <p className="explainer-col-text mb-0">
                    No expiry while on Basic; stays active until you switch to
                    another plan, subject to eligibility rules.
                  </p>
                </div>

                <div className="col-12 col-sm-12 col-md-4">
                  <div className="explainer-col-heading">
                    Monthly ↔ Yearly
                  </div>
                  <p className="explainer-col-text mb-0">
                    Choose Monthly or Yearly on the toggle and complete checkout
                    for your selected cycle.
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