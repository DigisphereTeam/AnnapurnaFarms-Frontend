import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "./PlanCheckout.css";

const DEFAULT_STATE = {
  currentPlan: {
    id: "gold",
    name: "Annapurna Gold",
    shortName: "Gold",
    pricing: {
      monthly: { price: 59, suffix: "/month", label: "₹59" },
      yearly: { price: 499, suffix: "/year", label: "₹499" },
    },
    features: [
      { text: "10% off every order", included: true },
      { text: "Free delivery above ₹499", included: true },
      { text: "Early access to new launches", included: true },
    ],
  },
  currentBillingCycle: "yearly",
  targetPlan: {
    id: "diamond",
    name: "Annapurna Diamond",
    shortName: "Diamond",
    pricing: {
      monthly: { price: 119, suffix: "/month", label: "₹119" },
      yearly: { price: 999, suffix: "/year", label: "₹999" },
    },
    features: [
      { text: "15% off every order", included: true },
      { text: "Free delivery on all orders", included: true },
      { text: "Early access to new launches", included: true },
      { text: "Priority support", included: true },
    ],
  },
  targetBillingCycle: "yearly",
  switchKind: "tier_upgrade",
  activeUntil: "15 Mar 2027",
};

const PAYMENT_METHODS = [
  {
    id: "upi",
    title: "UPI",
    subtitle: "Google Pay, PhonePe, Paytm",
  },
  {
    id: "card",
    title: "Debit / Credit card",
    subtitle: "Visa, Mastercard, RuPay",
  },
  {
    id: "netbanking",
    title: "Net banking",
    subtitle: "All major banks",
  },
];

const PlanCheckout = () => {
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

  const [selectedPayment, setSelectedPayment] = useState("upi");
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setAgreedToTerms(false);
    setIsSubmitting(false);
  }, [currentPlan?.id, targetPlan?.id, targetBillingCycle]);

  const currentCycleLabel =
    currentBillingCycle === "yearly" ? "Yearly" : "Monthly";
  const targetCycleLabel =
    targetBillingCycle === "yearly" ? "Yearly" : "Monthly";

  const targetPriceObj =
    targetPlan.pricing[targetBillingCycle] || targetPlan.pricing.yearly;
  const currentPriceObj =
    currentPlan.pricing[currentBillingCycle] || currentPlan.pricing.yearly;

  const grossAmount = targetPriceObj.price || 0;
  const unusedCredit =
    currentPriceObj.price > 0
      ? Math.min(grossAmount, Math.round(currentPriceObj.price * 0.28))
      : 0;
  const payTodayAmount = Math.max(0, grossAmount - unusedCredit);

  const isCycleUpgradeSameTier =
    switchKind === "cycle_to_yearly" || currentPlan.id === targetPlan.id;

  const headingText = isCycleUpgradeSameTier
    ? `Switch to ${targetPlan.shortName} ${targetCycleLabel}`
    : `Upgrade to ${targetPlan.shortName}`;

  const ctaButtonText = isCycleUpgradeSameTier
    ? `Pay ₹${payTodayAmount} & switch`
    : `Pay ₹${payTodayAmount} & upgrade`;

  const whatChangesItems = isCycleUpgradeSameTier
    ? [
        `Keep all ${targetPlan.shortName} benefits without interruption`,
        "Save 15% with yearly billing compared to monthly",
        `New ${targetCycleLabel.toLowerCase()} term starts immediately today`,
        "Benefits start right after payment",
      ]
    : [
        ...(targetPlan.features || [])
          .filter((f) => f.included)
          .map((f) => `${f.text} with ${targetPlan.shortName}`),
        "Benefits start right after payment",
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

  const handleConfirmPayment = (e) => {
    e.preventDefault();
    if (!agreedToTerms || isSubmitting) return;

    setIsSubmitting(true);
    setTimeout(() => {
      navigate("/user-membership/success", {
        state: {
          flowType: "immediate",
          planId: targetPlan.id,
          planShortName: targetPlan.shortName,
          planName: targetPlan.name,
          billingCycle: targetBillingCycle,
          validTill: activeUntil,
          amountPaid: payTodayAmount,
          paymentId: `PAY_${Date.now().toString().slice(-8)}`,
          discountText:
            targetPlan.id === "diamond"
              ? "15% discount"
              : targetPlan.id === "gold"
                ? "10% discount"
                : "member benefits",
        },
      });
    }, 350);
  };

  return (
    <div className="checkout-page">
      <div className="container checkout-container">
        {/* Top Back Link */}
        <div className="row">
          <div className="col-12">
            <button
              type="button"
              className="btn btn-link checkout-back-link p-0"
              onClick={handleBackToPlans}
            >
              <span aria-hidden="true">←</span> Back to plans
            </button>
          </div>
        </div>

        {/* Stepper Row */}
        <div className="row">
          <div className="col-12">
            <div className="stepper-bar" aria-label="Checkout progress">
              <div className="stepper-item is-complete">
                <span className="stepper-circle">✓</span>
                <span className="stepper-label">Choose plan</span>
              </div>
              <span className="stepper-divider" />
              <div className="stepper-item is-active">
                <span className="stepper-circle">2</span>
                <span className="stepper-label">Review &amp; pay</span>
              </div>
              <span className="stepper-divider" />
              <div className="stepper-item">
                <span className="stepper-circle">3</span>
                <span className="stepper-label">Done</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main 2-Column Content */}
        <form onSubmit={handleConfirmPayment}>
          <div className="row g-4 align-items-start">
            {/* Left Column: Summary + Payment Method */}
            <div className="col-12 col-md-8">
              <div className="d-flex flex-column gap-4">
                {/* Plan Switch Summary Card */}
                <section className="checkout-card">
                  <h1 className="checkout-heading">{headingText}</h1>

                  <div className="row g-3 align-items-center from-to-row">
                    <div className="col-12 col-sm-5">
                      <div className="direction-box direction-box-from">
                        <span className="direction-tag">From</span>
                        <div className="direction-title">
                          {currentPlan.shortName} · {currentCycleLabel}
                        </div>
                        <div className="direction-sub">Ends today</div>
                      </div>
                    </div>

                    <div className="col-12 col-sm-2 text-center">
                      <span className="direction-arrow" aria-hidden="true">
                        →
                      </span>
                    </div>

                    <div className="col-12 col-sm-5">
                      <div className="direction-box direction-box-to">
                        <span className="direction-tag">To</span>
                        <div className="direction-title">
                          {targetPlan.shortName} · {targetCycleLabel}
                        </div>
                        <div className="direction-sub">
                          Starts today · Active until {activeUntil}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="changes-section">
                    <h2 className="checkout-subheading">
                      What changes for you
                    </h2>
                    <ul className="checkout-bullets">
                      {whatChangesItems.map((item, idx) => (
                        <li key={idx}>
                          <span className="bullet-check" aria-hidden="true">
                            ✓
                          </span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </section>

                {/* Payment Method Card */}
                <section className="checkout-card">
                  <h2 className="checkout-subheading mb-3">Payment method</h2>

                  <div className="d-flex flex-column gap-2">
                    {PAYMENT_METHODS.map((method) => {
                      const isSelected = selectedPayment === method.id;
                      return (
                        <label
                          key={method.id}
                          className={`payment-option-card ${
                            isSelected ? "is-selected" : ""
                          }`}
                        >
                          <input
                            type="radio"
                            name="paymentMethod"
                            value={method.id}
                            checked={isSelected}
                            onChange={() => setSelectedPayment(method.id)}
                            className="payment-radio-input"
                          />
                          <span className="payment-radio-custom" />
                          <span className="payment-option-title">
                            {method.title}
                          </span>
                          <span className="payment-option-sub">
                            {method.subtitle}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </section>
              </div>
            </div>

            {/* Right Column: Price Details Card */}
            <div className="col-12 col-md-4">
              <aside className="checkout-card price-summary-card">
                <h2 className="checkout-subheading mb-3">Price details</h2>

                <div className="price-line">
                  <span className="price-line-label">
                    {targetPlan.shortName} · {targetCycleLabel}
                  </span>
                  <span className="price-line-value">₹{grossAmount}</span>
                </div>

                {unusedCredit > 0 && (
                  <div className="price-line price-line-credit">
                    <div>
                      <div className="credit-title">
                        Credit for unused {currentPlan.shortName}
                      </div>
                      <div className="credit-sub">
                        Prorated from {currentPlan.shortName}{" "}
                        {currentCycleLabel}
                      </div>
                    </div>
                    <span className="credit-amount">− ₹{unusedCredit}</span>
                  </div>
                )}

                <hr className="price-divider" />

                <div className="price-total-row">
                  <span className="price-total-label">Pay today</span>
                  <span className="price-total-value">₹{payTodayAmount}</span>
                </div>

                <p className="price-renewal-note">
                  {targetPriceObj.price > 0
                    ? `Renews at ${targetPriceObj.label}${targetPriceObj.suffix} on ${activeUntil}.`
                    : `Free plan active until ${activeUntil}.`}
                </p>

                <label className="terms-checkbox-row">
                  <input
                    type="checkbox"
                    checked={agreedToTerms}
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    className="terms-checkbox-input"
                    required
                  />
                  <span>
                    I agree to the{" "}
                    <a
                      href="#membership-terms"
                      onClick={(e) => e.preventDefault()}
                      className="terms-link"
                    >
                      membership terms
                    </a>
                  </span>
                </label>

                <button
                  type="submit"
                  className="btn checkout-submit-btn"
                  disabled={!agreedToTerms || isSubmitting}
                >
                  {isSubmitting ? "Processing..." : ctaButtonText}
                </button>

                <button
                  type="button"
                  className="btn btn-link checkout-keep-btn"
                  onClick={handleKeepCurrentPlan}
                >
                  Keep my {currentPlan.shortName} plan
                </button>
              </aside>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PlanCheckout;
