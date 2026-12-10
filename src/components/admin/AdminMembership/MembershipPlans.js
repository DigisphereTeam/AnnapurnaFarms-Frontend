import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ADMIN_MEMBERSHIP_API } from "../../../api/api";


const MembershipPlans = () => {
  const navigate = useNavigate();
  const [billingCycle, setBillingCycle] = useState("yearly");

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isMounted = true;    

    const fetchPlans = async () => {
      try {
        setLoading(true);
        setError(null);

        const token = localStorage.getItem("accessToken");
        const res = await fetch(ADMIN_MEMBERSHIP_API.GET_ALL_PLANS, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });

        const json = await res.json();

        if (!res.ok || !json.success) {
          throw new Error(json.message || "Failed to fetch membership plans");
        }

        if (isMounted) {
          setPlans(json.data || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchPlans();

    return () => {
      isMounted = false;
    };
  }, []);

  const formatPrice = (amount) => {
    const num = Number(amount);
    if (Number.isNaN(num)) return amount || "₹0";
    if (num === 0) return "Free";
    return `₹${num.toLocaleString("en-IN", {
      minimumFractionDigits: num % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const formattedPlans = useMemo(() => {
    return plans
      .filter((plan) => !plan.status || plan.status === "ACTIVE")
      .map((plan) => {
        const monthlyPriceNum = Number(plan.monthly_price || 0);
        const yearlyPriceNum = Number(plan.yearly_price || 0);

        return {
          id: plan.id,
          name: plan.plan_name,
          subtitle: plan.plan_description || "",
          isFree: monthlyPriceNum === 0 && yearlyPriceNum === 0,
          monthlyPrice: formatPrice(plan.monthly_price),
          yearlyPrice: formatPrice(plan.yearly_price),
          isPopular: Boolean(plan.badge_text),
          badgeText: plan.badge_text || "Most Popular",
          yearlyDiscount: plan.yearly_discount_percentage,
          monthlyFeatures: (plan.monthly_benefits || []).map(
            (b) => b.benefit_description
          ),
          yearlyFeatures: (plan.yearly_benefits || []).map(
            (b) => b.benefit_description
          ),
        };
      });
  }, [plans]);

  return (
    <div className="membership-plans-tab">
      {/* Billing Cycle Toggle */}
      <div className="d-flex justify-content-center mb-4">
        <div className="admin-billing-toggle d-inline-flex align-items-center">
          <button
            type="button"
            className={`admin-toggle-btn ${billingCycle === "monthly" ? "active" : ""}`}
            onClick={() => setBillingCycle("monthly")}
          >
            Monthly
          </button>
          <button
            type="button"
            className={`admin-toggle-btn ${billingCycle === "yearly" ? "active" : ""}`}
            onClick={() => setBillingCycle("yearly")}
          >
            Yearly <span className="admin-save-pill">Save ~15%</span>
          </button>
        </div>
      </div>

      {/* Plan Cards Grid */}
      {error && (
        <div className="alert alert-danger mb-4" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="text-center text-muted py-5">
          Loading membership plans...
        </div>
      ) : formattedPlans.length === 0 ? (
        <div className="text-center text-muted py-5">
          No active membership plans available.
        </div>
      ) : (
        <div className="row g-4 align-items-stretch">
          {formattedPlans.map((plan) => {
            const displayedFeatures =
              billingCycle === "yearly"
                ? plan.yearlyFeatures
                : plan.monthlyFeatures;

            const displayedPrice =
              billingCycle === "yearly" ? plan.yearlyPrice : plan.monthlyPrice;

            const isFreePlan =
              plan.isFree || String(displayedPrice).toLowerCase() === "free";

            return (
              <div key={plan.id} className="col-12 col-md-6 col-lg-4">
                <div
                  className={`admin-plan-card h-100 d-flex flex-column ${
                    plan.isPopular ? "admin-plan-card-popular" : ""
                  }`}
                >
                  {plan.isPopular && (
                    <span className="admin-popular-badge">
                      {plan.badgeText}
                    </span>
                  )}

                  <div className="mb-3">
                    <h5 className="admin-plan-name mb-1">{plan.name}</h5>
                    <p className="admin-plan-subtitle mb-3">{plan.subtitle}</p>
                    <div className="d-flex align-items-baseline gap-1">
                      <span className="admin-plan-price">
                        {isFreePlan ? "Free" : displayedPrice}
                      </span>
                      {!isFreePlan && (
                        <span className="admin-plan-period">
                          /{billingCycle === "yearly" ? "year" : "month"}
                        </span>
                      )}
                    </div>
                  </div>

                  <ul className="admin-plan-features list-unstyled mb-4 flex-grow-1">
                    {displayedFeatures.map((feat, idx) => (
                      <li key={idx} className="d-flex align-items-start gap-2 mb-2">
                        <span className="admin-feat-check">✓</span>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    type="button"
                    className={`btn w-100 ${
                      plan.isPopular
                        ? "btn-admin-solid"
                        : "btn-admin-green-outline"
                    }`}
                    onClick={() =>
                      navigate(
                        `/admin-dashboard/membership/plans/edit/${plan.id}?cycle=${billingCycle}`
                      )
                    }
                  >
                    Edit plan
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default MembershipPlans;