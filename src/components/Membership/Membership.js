import React, { useEffect, useMemo, useState } from "react";
import "bootstrap/dist/css/bootstrap.min.css";
import "./Membership.css";
import {
  ADMIN_MEMBERSHIP_API,
  MEMBERSHIP_PAYMENT_API,
  User_MEMBERSHIP_API,
} from "../../api/api";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";

const TIER_ORDER = {
  basic: 1,
  gold: 2,
  diamond: 3,
};

const deriveTierKey = (planName) => {
  const lower = String(planName || "").toLowerCase();
  if (lower.includes("diamond")) return "diamond";
  if (lower.includes("gold")) return "gold";
  if (lower.includes("basic")) return "basic";
  return lower.trim() || "basic";
};

const formatRupeeAmount = (numVal) => {
  const num = Number(numVal);
  if (Number.isNaN(num) || num === 0) return "Free";
  const formatted = num.toLocaleString("en-IN", {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `Rs. ${formatted}/-`;
};

const cleanBenefitText = (text) =>
  String(text || "")
    .replace(/^[✓✔—-]\s*/, "")
    .trim();

const getAuthToken = () =>
  localStorage.getItem("token") || localStorage.getItem("accessToken") || "";

const Membership = () => {
  const navigate = useNavigate();
  const [billingCycle, setBillingCycle] = useState("yearly");
  const [openFaqIndex, setOpenFaqIndex] = useState(0);
  const [apiPlans, setApiPlans] = useState([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [plansError, setPlansError] = useState(null);
  const [processingPlanId, setProcessingPlanId] = useState(null);
  const [currentPlan, setCurrentPlan] = useState(null);

  useEffect(() => {
    let isMounted = true;

    const fetchPlans = async () => {
      try {
        setLoadingPlans(true);
        setPlansError(null);

        const res = await fetch(ADMIN_MEMBERSHIP_API.GET_ALL_PLANS, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        });

        const json = await res.json();
        if (!res.ok || !json.success) {
          throw new Error(json.message || `HTTP ${res.status}`);
        }

        const activePlans = (json.data || [])
          .filter((p) => String(p.status || "").toUpperCase() === "ACTIVE")
          .map((p) => {
            const tierKey = deriveTierKey(p.plan_name);
            return {
              dbId: p.id,
              id: tierKey,
              name: p.plan_name || "—",
              subtitle: p.plan_description || "",
              monthlyPriceNum: Number(p.monthly_price) || 0,
              yearlyPriceNum: Number(p.yearly_price) || 0,
              badgeText: p.badge_text ? String(p.badge_text).trim() : "",
              buttonText: p.button_text
                ? String(p.button_text).trim()
                : "Select Plan",
              yearlySavingsNum: Number(p.yearly_savings) || 0,
              yearlyDiscountPct: Number(p.yearly_discount_percentage) || 0,
              monthlyBenefits: (p.monthly_benefits || []).map((b) =>
                cleanBenefitText(b.benefit_description),
              ),
              yearlyBenefits: (p.yearly_benefits || []).map((b) =>
                cleanBenefitText(b.benefit_description),
              ),
            };
          })
          .sort((a, b) => (TIER_ORDER[a.id] || 99) - (TIER_ORDER[b.id] || 99));

        if (isMounted) {
          setApiPlans(activePlans);
        }
      } catch (err) {
        console.error("Error fetching membership plans:", err);
        if (isMounted) {
          setPlansError(err.message || "Failed to load membership plans.");
        }
      } finally {
        if (isMounted) {
          setLoadingPlans(false);
        }
      }
    };

    fetchPlans();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const token = getAuthToken();
    const userId = localStorage.getItem("userId");

    if (!token || !userId) {
      setCurrentPlan(null);
      return;
    }

    const fetchCurrentPlan = async () => {
      try {
        const res = await fetch(User_MEMBERSHIP_API.GET_CURRENT_PLAN(), {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        const json = await res.json();
        const planData = json?.data;

        if (
          isMounted &&
          res.ok &&
          planData &&
          String(planData.status || "").toUpperCase() === "ACTIVE"
        ) {
          setCurrentPlan(planData);
        } else if (isMounted) {
          setCurrentPlan(null);
        }
      } catch (err) {
        console.error("Error fetching current membership plan:", err);
        if (isMounted) {
          setCurrentPlan(null);
        }
      }
    };

    fetchCurrentPlan();

    return () => {
      isMounted = false;
    };
  }, []);

  const isCurrentPlan = (plan) => {
    if (!currentPlan) return false;

    const matchesPlan =
      (currentPlan.plan_id !== undefined &&
        currentPlan.plan_id !== null &&
        Number(currentPlan.plan_id) === Number(plan.dbId)) ||
      (currentPlan.plan_name &&
        deriveTierKey(currentPlan.plan_name) === plan.id);

    if (!matchesPlan) return false;

    const activeCycle = String(
      currentPlan.subscription_type || "",
    ).toLowerCase();
    if (plan.id === "basic" || activeCycle === "free") {
      return true;
    }

    return activeCycle === billingCycle.toLowerCase();
  };

  const handlePlanCheckout = async (plan) => {
    if (isCurrentPlan(plan)) return;

    const token = getAuthToken();
    const userId = localStorage.getItem("userId");
    const subscriptionType = billingCycle.toUpperCase(); // "MONTHLY" | "YEARLY"
    const selectedPriceNum =
      billingCycle === "yearly" ? plan.yearlyPriceNum : plan.monthlyPriceNum;

    if (!token || !userId) {
      sessionStorage.setItem(
        "pendingMembershipSelection",
        JSON.stringify({ planId: plan.dbId, subscriptionType }),
      );
      toast.info("Please sign in to choose a membership plan.");
      navigate("/signin");
      return;
    }

    if (selectedPriceNum === 0) {
      try {
        setProcessingPlanId(plan.dbId);

        const res = await fetch(User_MEMBERSHIP_API.ACTIVATE_FREE_PLAN(), {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        });

        const json = await res.json();

        if (
          res.ok &&
          (res.status === 201 ||
            res.status === 200 ||
            json.statusCode === 201 ||
            json.statusCode === 200)
        ) {
          toast.success(
            json.message || "Free membership activated successfully",
          );
          navigate("/user-membership");
          return;
        }

        if (res.status === 400 || json.statusCode === 400) {
          toast.error(json.message || "You already have an active membership");
          navigate("/user-membership");
          return;
        }

        throw new Error(json.message || "Unable to activate free membership.");
      } catch (err) {
        console.error("Free plan activation error:", err);
        toast.error(err.message || "Unable to activate free membership.");
      } finally {
        setProcessingPlanId(null);
      }
      return;
    }

    try {
      setProcessingPlanId(plan.dbId);

      const res = await fetch(MEMBERSHIP_PAYMENT_API.CREATE_ORDER, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          plan_id: plan.dbId,
          subscription_type: subscriptionType,
        }),
      });

      const json = await res.json();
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
      const planLabel = membershipInfo.plan_name || plan.name;
      const cycleLabel = (
        membershipInfo.subscription_type || subscriptionType
      ).toLowerCase();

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
          try {
            // Call your backend verification endpoint here if available:
            // await fetch(MEMBERSHIP_PAYMENT_API.VERIFY_PAYMENT, { ... })
            toast.success("Payment completed! Updating your membership...");
            navigate("/user-membership");
          } catch (verifyErr) {
            console.error("Payment post-processing error:", verifyErr);
            toast.error(verifyErr.message || "Payment verification failed.");
          }
        },
        modal: {
          ondismiss: () => {
            toast.info("Payment window closed.");
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (failureResponse) => {
        toast.error(
          failureResponse?.error?.description ||
            "Payment failed. Please try again.",
        );
      });
      rzp.open();
    } catch (err) {
      console.error("Razorpay order creation error:", err);
      toast.error(err.message || "Unable to initiate payment.");
    } finally {
      setProcessingPlanId(null);
    }
  };

  const plans = useMemo(() => {
    return apiPlans.map((plan) => {
      const priceNum =
        billingCycle === "yearly" ? plan.yearlyPriceNum : plan.monthlyPriceNum;
      const isFree = priceNum === 0;

      return {
        ...plan,
        price: formatRupeeAmount(priceNum),
        period: isFree ? "" : billingCycle === "yearly" ? "/year" : "/month",
        features:
          billingCycle === "yearly"
            ? plan.yearlyBenefits
            : plan.monthlyBenefits,
      };
    });
  }, [apiPlans, billingCycle]);

  const yearlySaveBadgeText = useMemo(() => {
    if (!apiPlans.length) return "Save 16%";
    const maxPct = Math.max(...apiPlans.map((p) => p.yearlyDiscountPct || 0));
    return maxPct > 0 ? `Save ${Math.round(maxPct)}%` : "Save 16%";
  }, [apiPlans]);

  const comparisonData = useMemo(() => {
    const basicPlan = plans.find((p) => p.id === "basic");
    const goldPlan = plans.find((p) => p.id === "gold");
    const diamondPlan = plans.find((p) => p.id === "diamond");

    const allBenefits = [];
    [basicPlan, goldPlan, diamondPlan].forEach((plan) => {
      (plan?.features || []).forEach((benefit) => {
        if (benefit && !allBenefits.includes(benefit)) {
          allBenefits.push(benefit);
        }
      });
    });

    const dynamicRows = allBenefits.map((benefit) => ({
      benefit,
      basic: basicPlan?.features?.includes(benefit) ? "✓" : "—",
      gold: goldPlan?.features?.includes(benefit) ? "✓" : "—",
      diamond: diamondPlan?.features?.includes(benefit) ? "✓" : "—",
    }));

    return [
      ...dynamicRows,
      {
        benefit:
          billingCycle === "yearly" ? "Price (yearly)" : "Price (monthly)",
        basic: basicPlan ? basicPlan.price : "Free",
        gold: goldPlan ? goldPlan.price : "—",
        diamond: diamondPlan ? diamondPlan.price : "—",
        isPriceRow: true,
      },
    ];
  }, [plans, billingCycle]);

  const faqs = [
    {
      question: "How do I become a member?",
      answer:
        "Choose a plan on this page, sign in to your account and complete the payment. Your membership is active right away.",
    },
    {
      question: "When do member discounts apply?",
      answer:
        "Once signed in with an active membership, your eligible tier discount is automatically calculated and applied at checkout.",
    },
    {
      question: "Can I cancel or change my plan?",
      answer:
        "Yes, you can upgrade, downgrade, or cancel your membership anytime from your Annapurna account settings without any cancellation fees.",
    },
    {
      question: "Do discounts work on Special Sale products?",
      answer:
        "Yes! Member discounts stack with our Special Sale offers, and Gold/diamond members also get early access before the sale goes live to the public.",
    },
    {
      question: "Where do you deliver the monthly spice box?",
      answer:
        "We deliver monthly sample packs and curated spice boxes across all serviceable pin codes in India along with your regular orders or as a standalone dispatch.",
    },
  ];

  const toggleFaq = (index) => {
    setOpenFaqIndex(openFaqIndex === index ? null : index);
  };

  const isLoggedIn = Boolean(getAuthToken() && localStorage.getItem("userId"));

  return (
    <div className="annapurna-membership-page">
      {/* =========================================================
          SECTION 1: HERO & HIGHLIGHTS
      ========================================================= */}
      <section className="hero-section py-4 py-md-5">
        <div className="container">
          <div className="row align-items-center g-4">
            {/* Left Content */}
            <div className="col-lg-6">
              <span className="badge-pill-green mb-3 d-inline-block">
                Annapurna Membership
              </span>
              <h1 className="hero-title mb-3">
                Pure spices,{" "}
                <span className="text-brand-green">bigger savings</span>
              </h1>
              <p className="hero-subtitle mb-4">
                Join the Annapurna family and save on herbal, floral, karam,
                masala and vegetable powders every time you shop, with free
                delivery and a monthly sample pack.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <a href="#plans-section" className="btn btn-brand-solid">
                  See Plans
                </a>
                <a href="#faq-section" className="btn btn-brand-outline">
                  Have questions?
                </a>
              </div>
            </div>

            {/* Right 2x2 Feature Cards */}
            <div className="col-lg-6">
              <div className="row g-3">
                <div className="col-6">
                  <div className="hero-stat-card">
                    <h4 className="stat-title">Up to 15%</h4>
                    <p className="stat-desc mb-0">off on every order</p>
                  </div>
                </div>
                <div className="col-6">
                  <div className="hero-stat-card">
                    <h4 className="stat-title">Free</h4>
                    <p className="stat-desc mb-0">delivery for members</p>
                  </div>
                </div>
                <div className="col-6">
                  <div className="hero-stat-card">
                    <h4 className="stat-title">Monthly</h4>
                    <p className="stat-desc mb-0">sample pack / spice box</p>
                  </div>
                </div>
                <div className="col-6">
                  <div className="hero-stat-card">
                    <h4 className="stat-title">Anytime</h4>
                    <p className="stat-desc mb-0">cancel or upgrade</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          SECTION 2: HOW IT WORKS
      ========================================================= */}
      <section className="how-it-works-section py-5 bg-white">
        <div className="container">
          <div className="text-center mb-5">
            <h2 className="section-heading">
              How it <span className="text-brand-green">Works</span>
            </h2>
          </div>

          <div className="row g-4">
            <div className="col-md-4">
              <div className="step-card text-center h-100">
                <div className="step-circle mx-auto mb-3">1</div>
                <h5 className="step-title">Choose a plan</h5>
                <p className="step-desc mb-0">
                  Pick Basic, Gold or diamond, monthly or yearly
                </p>
              </div>
            </div>

            <div className="col-md-4">
              <div className="step-card text-center h-100">
                <div className="step-circle mx-auto mb-3">2</div>
                <h5 className="step-title">Sign in &amp; activate</h5>
                <p className="step-desc mb-0">
                  Log in to your Annapurna account and complete payment
                </p>
              </div>
            </div>

            <div className="col-md-4">
              <div className="step-card text-center h-100">
                <div className="step-circle mx-auto mb-3">3</div>
                <h5 className="step-title">Save on every order</h5>
                <p className="step-desc mb-0">
                  Member discounts apply automatically at checkout
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          SECTION 3: OUR MEMBERSHIP (PRICING CARDS)
      ========================================================= */}
      <section id="plans-section" className="pricing-section py-5">
        <div className="container">
          <div className="text-center mb-4">
            <h2 className="section-heading">
              Our <span className="text-brand-green">Membership</span>
            </h2>
            <p className="section-subheading mx-auto">
              Join the Annapurna family and save on pure, natural powders every
              time you shop.
            </p>

            {/* Monthly / Yearly Billing Toggle */}
            <div className="billing-toggle-wrapper d-inline-flex align-items-center mt-2">
              <button
                type="button"
                className={`toggle-btn ${billingCycle === "monthly" ? "active" : ""}`}
                onClick={() => setBillingCycle("monthly")}
              >
                Monthly
              </button>
              <button
                type="button"
                className={`toggle-btn ${billingCycle === "yearly" ? "active" : ""}`}
                onClick={() => setBillingCycle("yearly")}
              >
                Yearly <span className="save-badge">{yearlySaveBadgeText}</span>
              </button>
            </div>
          </div>

          {plansError && (
            <div
              className="alert alert-danger py-2 small text-center mb-4"
              role="alert"
            >
              {plansError}
            </div>
          )}

          {/* 3 Plan Cards */}
          {loadingPlans ? (
            <div className="text-center py-5 text-muted">
              Loading membership plans...
            </div>
          ) : (
            <div className="row g-4 align-items-stretch mt-2">
              {plans.map((plan) => {
                const isCurrent = isLoggedIn && isCurrentPlan(plan);
                const buttonLabel = isCurrent
                  ? "Current Plan"
                  : plan.buttonText;

                return (
                  <div key={plan.dbId || plan.id} className="col-lg-4 col-md-6">
                    <div
                      className={`plan-card h-100 d-flex flex-column ${
                        plan.badgeText ? "plan-card-popular" : ""
                      }`}
                    >
                      {plan.badgeText && (
                        <div className="popular-ribbon">{plan.badgeText}</div>
                      )}

                      <div className="plan-header mb-3">
                        <h4 className="plan-name mb-1">{plan.name}</h4>
                        <p className="plan-subtitle mb-3">{plan.subtitle}</p>
                        <div className="plan-price-box">
                          <span className="mplan-price">{plan.price}</span>
                          {plan.period && (
                            <span className="plan-period"> {plan.period}</span>
                          )}
                        </div>
                      </div>

                      <ul className="plan-features list-unstyled mb-4 flex-grow-1">
                        {plan.features.map((feature, idx) => (
                          <li
                            key={idx}
                            className="d-flex align-items-start mb-2"
                          >
                            <span className="check-icon me-2">✓</span>
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>

                      <button
                        type="button"
                        disabled={isCurrent || processingPlanId === plan.dbId}
                        onClick={() => handlePlanCheckout(plan)}
                        className={`btn w-100 plan-cta-btn ${
                          plan.badgeText
                            ? "btn-brand-solid"
                            : "btn-brand-outline"
                        }`}
                      >
                        {processingPlanId === plan.dbId
                          ? "Processing..."
                          : buttonLabel}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <p className="text-center footer-note mt-4 mb-0">
            Cancel anytime. Member discounts apply automatically at checkout
            once you’re signed in.
          </p>
        </div>
      </section>

      {/* =========================================================
          SECTION 4: COMPARE PLANS TABLE
      ========================================================= */}
      <section className="compare-section py-5 bg-white">
        <div className="container">
          <div className="text-center mb-4">
            <h2 className="section-heading">
              Compare <span className="text-brand-green">Plans</span>
            </h2>
          </div>

          <div className="table-responsive compare-table-wrapper">
            <table className="table compare-table mb-0 align-middle">
              <thead>
                <tr>
                  <th className="text-start benefits-col">Benefits</th>
                  <th className="text-center plan-col">Basic</th>
                  <th className="text-center plan-col gold-col-header">Gold</th>
                  <th className="text-center plan-col">diamond</th>
                </tr>
              </thead>
              <tbody>
                {comparisonData.map((row, idx) => (
                  <tr
                    key={idx}
                    className={row.isPriceRow ? "price-summary-row" : ""}
                  >
                    <td className="text-start benefit-label">{row.benefit}</td>
                    <td className="text-center">
                      {row.basic === "✓" ? (
                        <span className="table-check">✓</span>
                      ) : (
                        <span
                          className={
                            row.isPriceRow ? "text-brand-green fw-bold" : ""
                          }
                        >
                          {row.basic}
                        </span>
                      )}
                    </td>
                    <td className="text-center gold-col-cell">
                      {row.gold === "✓" ? (
                        <span className="table-check">✓</span>
                      ) : (
                        <span
                          className={
                            row.isPriceRow ? "text-brand-green fw-bold" : ""
                          }
                        >
                          {row.gold}
                        </span>
                      )}
                    </td>
                    <td className="text-center">
                      {row.diamond === "✓" ? (
                        <span className="table-check">✓</span>
                      ) : (
                        <span
                          className={
                            row.isPriceRow ? "text-brand-green fw-bold" : ""
                          }
                        >
                          {row.diamond}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* =========================================================
          SECTION 5: MEMBERSHIP FAQS
      ========================================================= */}
      <section id="faq-section" className="faq-section py-5 bg-white">
        <div className="container">
          <div className="text-center mb-4">
            <h2 className="section-heading">
              Membership <span className="text-brand-green">FAQs</span>
            </h2>
          </div>

          <div className="row justify-content-center">
            <div className="col-lg-8">
              <div className="faq-list d-flex flex-column gap-3">
                {faqs.map((faq, index) => {
                  const isOpen = openFaqIndex === index;
                  return (
                    <div
                      key={index}
                      className={`faq-item ${isOpen ? "faq-item-open" : ""}`}
                    >
                      <button
                        type="button"
                        className="faq-question-btn d-flex justify-content-between align-items-center w-100 text-start"
                        onClick={() => toggleFaq(index)}
                        aria-expanded={isOpen}
                      >
                        <span>{faq.question}</span>
                        <span className="faq-toggle-icon">
                          {isOpen ? "−" : "+"}
                        </span>
                      </button>
                      {isOpen && (
                        <div className="faq-answer">
                          <p className="mb-0">{faq.answer}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* =========================================================
          SECTION 6: BOTTOM CALL-TO-ACTION BANNER
      ========================================================= */}
      <section className="cta-banner-section py-4 pb-5 bg-white">
        <div className="container">
          <div className="cta-banner-box d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div>
              <h4 className="cta-title mb-1">Ready to save on every order?</h4>
              <p className="cta-subtitle mb-0">
                Join free today or upgrade to Gold for 10% off and free
                delivery.
              </p>
            </div>
            <div>
              <a href="#plans-section" className="btn btn-cta-white">
                Choose Your Plan
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Membership;
