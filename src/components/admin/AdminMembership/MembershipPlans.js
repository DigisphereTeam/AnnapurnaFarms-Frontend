import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

const MembershipPlans = () => {
  const navigate = useNavigate();
  const [billingCycle, setBillingCycle] = useState("yearly");

  // Mock plans list (ready to fetch from API)
  const plans = [
    {
      id: "basic",
      name: "Annapurna Basic",
      subtitle: "For regular home kitchens",
      isFree: true,
      monthlyPrice: "Free",
      yearlyPrice: "Free",
      isPopular: false,
      monthlyFeatures: [
        "10% off on all powders & masalas",
        "Free delivery on orders above Rs. 299",
        "1 free 100 gm sample pack every month",
        "Priority customer support",
      ],
      yearlyFeatures: [
        "10% off on all powders & masalas",
        "Free delivery on orders above Rs. 299",
        "1 free 100 gm sample pack every month",
        "Priority customer support",
      ],
    },
    {
      id: "gold",
      name: "Annapurna Gold",
      subtitle: "For regular home kitchens",
      isFree: false,
      monthlyPrice: "Rs. 49/-",
      yearlyPrice: "Rs. 499/-",
      isPopular: true,
      badgeText: "Most Popular",
      monthlyFeatures: [
        "10% off on all powders & masalas",
        "Free delivery on orders above Rs. 299",
        "1 free 100 gm sample pack every month",
        "Priority customer support",
      ],
      yearlyFeatures: [
        "10% off on all powders & masalas",
        "Free delivery on orders above Rs. 299",
        "1 free 100 gm sample pack every month",
        "Priority customer support",
      ],
    },
    {
      id: "platinum",
      name: "Annapurna Platinum",
      subtitle: "For regular home kitchens",
      isFree: false,
      monthlyPrice: "Rs. 99/-",
      yearlyPrice: "Rs. 999/-",
      isPopular: false,
      monthlyFeatures: [
        "10% off on all powders & masalas",
        "Free delivery on orders above Rs. 299",
        "1 free 100 gm sample pack every month",
        "Priority customer support",
      ],
      yearlyFeatures: [
        "10% off on all powders & masalas",
        "Free delivery on orders above Rs. 299",
        "1 free 100 gm sample pack every month",
        "Priority customer support",
      ],
    },
  ];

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
      <div className="row g-4 align-items-stretch">
        {plans.map((plan) => {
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
                    {plan.badgeText || "Most Popular"}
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
                    plan.isPopular ? "btn-admin-solid" : "btn-admin-green-outline"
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
    </div>
  );
};

export default MembershipPlans;