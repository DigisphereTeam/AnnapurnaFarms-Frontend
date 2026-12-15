import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { MEMBERSHIP_PAYMENT_API } from "../../api/api";
import "./PlanSwitchScreen.css";

const DEFAULT_STATE = {
  currentPlan: {
    dbId: 2,
    id: "gold",
    name: "Annapurna Gold",
    shortName: "Gold",
    pricing: {
      monthly: { price: 1, suffix: "/month", label: "₹1" },
      yearly: { price: 499, suffix: "/year", label: "₹499" },
    },
    features: [],
  },
  currentBillingCycle: "yearly",
  targetPlan: {
    dbId: 1,
    id: "diamond",
    name: "Annapurna Diamond",
    shortName: "Diamond",
    pricing: {
      monthly: { price: 99, suffix: "/month", label: "₹99" },
      yearly: { price: 999, suffix: "/year", label: "₹999" },
    },
    features: [],
  },
  targetBillingCycle: "yearly",
  switchKind: "tier_upgrade",
  activeUntil: null,
};

const getAuthToken = () =>
  localStorage.getItem("token") || localStorage.getItem("accessToken") || "";

const getDiscountLabel = (planId) => {
  if (planId === "diamond") return "20% off benefits";
  if (planId === "gold") return "10% off benefits";
  return "member benefits";
};

const parseJsonSafely = async (response) => {
  const text = await response.text();
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Invalid server response (HTTP ${response.status})`);
  }
};

const PlanSwitchScreen = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const {
    currentPlan,
    currentBillingCycle,
    targetPlan,
    targetBillingCycle,
    activeUntil,
  } = location.state || DEFAULT_STATE;

  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setAgreedToTerms(false);
    setIsSubmitting(false);
  }, [currentPlan?.id, targetPlan?.id, targetBillingCycle]);

  const currentCycleLabel =
    currentBillingCycle === "monthly"
      ? "Monthly"
      : currentBillingCycle === "free"
        ? "Free"
        : "Yearly";
  const targetCycleLabel =
    targetBillingCycle === "yearly" ? "Yearly" : "Monthly";

  const targetPriceObj =
    targetPlan.pricing?.[targetBillingCycle] ||
    targetPlan.pricing?.yearly ||
    targetPlan.pricing?.monthly || { price: 0, suffix: "", label: "Free" };

  const planAmount = Number(targetPriceObj.price) || 0;

  const benefitItems = useMemo(() => {
    const featureTexts = (targetPlan.features || [])
      .filter((f) => f.included)
      .map((f) => f.text);

    return [
      ...featureTexts,
      "Switches right away after payment; backend handles any remaining balance or credit",
    ];
  }, [targetPlan]);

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

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!agreedToTerms || isSubmitting) return;

    const token = getAuthToken();
    const userId = localStorage.getItem("userId");
    const subscriptionType = String(targetBillingCycle || "yearly").toUpperCase();

    if (!token || !userId) {
      toast.info("Please sign in to continue.");
      navigate("/signin");
      return;
    }

    try {
      setIsSubmitting(true);

      const res = await fetch(MEMBERSHIP_PAYMENT_API.CREATE_ORDER, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          plan_id: targetPlan.dbId,
          subscription_type: subscriptionType,
        }),
      });

      const json = await parseJsonSafely(res);
      const orderData = json?.data;

      if (
        !res.ok ||
        (json.statusCode &&
          json.statusCode !== 200 &&
          json.statusCode !== 201) ||
        !orderData?.razorpay_order_id ||
        !orderData?.razorpay_key_id
      ) {
        throw new Error(json.message || "Failed to create Razorpay order.");
      }

      if (!window.Razorpay) {
        throw new Error("Razorpay checkout SDK is not loaded.");
      }

      const membershipInfo = orderData.membership || {};
      const planLabel = membershipInfo.plan_name || targetPlan.name;
      const cycleLabel = (
        membershipInfo.subscription_type || subscriptionType
      ).toLowerCase();
      const payableRupees = orderData.amount
        ? Number(orderData.amount) / 100
        : planAmount;

      const options = {
        key: orderData.razorpay_key_id,
        amount: orderData.amount,
        currency: orderData.currency || "INR",
        name: "Annapurna Farms",
        description: `${planLabel} (${cycleLabel})`,
        order_id: orderData.razorpay_order_id,
        theme: {
          color: "#15803d",
        },
        handler: async (paymentResponse) => {
          toast.success("Payment completed! Updating your membership...");
          navigate("/user-membership/success", {
            state: {
              flowType: "immediate",
              planId: targetPlan.id,
              planShortName: targetPlan.shortName,
              planName: targetPlan.name,
              billingCycle: targetBillingCycle,
              validTill: activeUntil,
              amountPaid: payableRupees,
              paymentId: paymentResponse?.razorpay_payment_id || "",
              orderId:
                paymentResponse?.razorpay_order_id ||
                orderData.razorpay_order_id,
              discountText: getDiscountLabel(targetPlan.id),
            },
          });
        },
        modal: {
          ondismiss: () => {
            setIsSubmitting(false);
            toast.info("Payment window closed.");
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (failureResponse) => {
        setIsSubmitting(false);
        toast.error(
          failureResponse?.error?.description ||
            "Payment failed. Please try again.",
        );
      });
      rzp.open();
    } catch (err) {
      console.error("Razorpay order creation error:", err);
      toast.error(err.message || "Unable to initiate payment.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="plan-switch-page">
      <div className="container plan-switch-container">
        <div>
          <button
            type="button"
            className="btn btn-link plan-switch-back-link p-0"
            onClick={handleBackToPlans}
          >
            <span aria-hidden="true">←</span> Back to plans
          </button>
        </div>

        <div className="stepper-bar" aria-label="Plan switch progress">
          <div className="stepper-item is-complete">
            <span className="stepper-circle">✓</span>
            <span className="stepper-label">Choose plan</span>
          </div>
          <span className="stepper-divider is-complete" />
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

        <form onSubmit={handleConfirm}>
          <section className="plan-switch-card">
            <h1 className="plan-switch-title">
              Switch to {targetPlan.shortName} · {targetCycleLabel}
            </h1>
            <p className="plan-switch-subtitle">
              {currentPlan.shortName} ({currentCycleLabel}) →{" "}
              {targetPlan.shortName} ({targetCycleLabel}). Takes effect right
              after payment.
            </p>

            <div className="row g-3 align-items-center comparison-boxes-row">
              <div className="col-12 col-sm">
                <div className="comparison-box comparison-box-now">
                  <span className="comparison-tag">Current</span>
                  <div className="comparison-main">
                    {currentPlan.shortName} · {currentCycleLabel}
                  </div>
                </div>
              </div>

              <div className="col-12 col-sm-auto text-center">
                <span className="comparison-arrow" aria-hidden="true">
                  →
                </span>
              </div>

              <div className="col-12 col-sm">
                <div className="comparison-box comparison-box-next">
                  <span className="comparison-tag">After payment</span>
                  <div className="comparison-main">
                    {targetPlan.shortName} · {targetCycleLabel}
                  </div>
                </div>
              </div>
            </div>

            <ul className="benefits-checklist">
              {benefitItems.map((item, idx) => (
                <li key={idx}>
                  <span className="checklist-tick" aria-hidden="true">
                    ✓
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="breakdown-box">
              <div className="breakdown-row">
                <span className="breakdown-label">
                  {targetPlan.shortName} · {targetCycleLabel}
                </span>
                <span className="breakdown-value">₹{planAmount}</span>
              </div>

              <hr className="breakdown-divider" />

              <div className="breakdown-total-row">
                <span className="breakdown-total-label">Pay via Razorpay</span>
                <span className="breakdown-total-value">₹{planAmount}</span>
              </div>
            </div>

            <button
              type="submit"
              className="btn primary-action-btn w-100"
              disabled={!agreedToTerms || isSubmitting}
            >
              {isSubmitting
                ? "Processing..."
                : `Proceed to Pay · ${targetPlan.shortName} ${targetCycleLabel}`}
            </button>

            <label className="terms-agree-row">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="terms-agree-checkbox"
                required
              />
              <span>
                I agree to the{" "}
                <a
                  href="#membership-terms"
                  onClick={(e) => e.preventDefault()}
                  className="terms-agree-link"
                >
                  membership terms
                </a>
                .
              </span>
            </label>

            <div className="text-center mt-2">
              <button
                type="button"
                className="btn btn-link keep-current-link"
                onClick={handleKeepCurrentPlan}
              >
                Keep my {currentPlan.shortName} plan
              </button>
            </div>
          </section>
        </form>
      </div>
    </div>
  );
};

export default PlanSwitchScreen;