import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";

const BENEFIT_OPTIONS = [
  { value: "none", label: "Select a benefit", needsNumber: false },
  { value: "discount_percent", label: "Discount (%)", needsNumber: true },
  { value: "min_order_amount", label: "Min order amount (Rs.)", needsNumber: true },
  { value: "sample_grams", label: "Sample pack (gm)", needsNumber: true },
  { value: "free_delivery", label: "Free delivery", needsNumber: false },
  { value: "priority_support", label: "Priority support", needsNumber: false },
];

const DEFAULT_BENEFIT = { text: "", type: "none", numberValue: "" };

const INITIAL_PLANS = {
  basic: {
    name: "Annapurna Basic",
    shortDescription: "For first-time buyers",
    isFree: true,
    monthlyPrice: "0",
    yearlyPrice: "0",
    monthlyBenefits: [
      { text: "5% off on your first order", type: "discount_percent", numberValue: 5 },
      { text: "Early access to Special Sale", type: "none", numberValue: null },
      { text: "Order tracking & purchase history", type: "none", numberValue: null },
    ],
    yearlyBenefits: [
      { text: "5% off on your first order", type: "discount_percent", numberValue: 5 },
      { text: "Early access to Special Sale", type: "none", numberValue: null },
      { text: "Order tracking & purchase history", type: "none", numberValue: null },
    ],
    buttonText: "Join Free",
    badgeText: "",
  },
  gold: {
    name: "Annapurna Gold",
    shortDescription: "For regular home kitchens",
    isFree: false,
    monthlyPrice: "49",
    yearlyPrice: "499",
    monthlyBenefits: [
      { text: "10% off on all powders & masalas", type: "discount_percent", numberValue: 10 },
      { text: "Free delivery on orders above Rs. 299", type: "min_order_amount", numberValue: 299 },
      { text: "1 free 100 gm sample pack every month", type: "sample_grams", numberValue: 100 },
      { text: "Priority customer support", type: "priority_support", numberValue: null },
    ],
    yearlyBenefits: [
      { text: "10% off on all powders & masalas", type: "discount_percent", numberValue: 10 },
      { text: "Free delivery on orders above Rs. 299", type: "min_order_amount", numberValue: 299 },
      { text: "1 free 100 gm sample pack every month", type: "sample_grams", numberValue: 100 },
      { text: "Priority customer support", type: "priority_support", numberValue: null },
    ],
    buttonText: "Become a Gold Member",
    badgeText: "Most Popular",
  },
  platinum: {
    name: "Annapurna Platinum",
    shortDescription: "For families & bulk buyers",
    isFree: false,
    monthlyPrice: "99",
    yearlyPrice: "999",
    monthlyBenefits: [
      { text: "15% off on every order", type: "discount_percent", numberValue: 15 },
      { text: "Free delivery on all orders", type: "free_delivery", numberValue: null },
      { text: "Monthly curated spice box", type: "none", numberValue: null },
      { text: "First access to new launches", type: "none", numberValue: null },
      { text: "Birthday & festival special offers", type: "none", numberValue: null },
    ],
    yearlyBenefits: [
      { text: "15% off on every order", type: "discount_percent", numberValue: 15 },
      { text: "Free delivery on all orders", type: "free_delivery", numberValue: null },
      { text: "Monthly curated spice box", type: "none", numberValue: null },
      { text: "First access to new launches", type: "none", numberValue: null },
      { text: "Birthday & festival special offers", type: "none", numberValue: null },
    ],
    buttonText: "Go Platinum",
    badgeText: "",
  },
};

const EMPTY_PLAN = {
  name: "",
  shortDescription: "",
  isFree: false,
  monthlyPrice: "",
  yearlyPrice: "",
  monthlyBenefits: [{ ...DEFAULT_BENEFIT }],
  yearlyBenefits: [{ ...DEFAULT_BENEFIT }],
  buttonText: "",
  badgeText: "",
};

const PlanForm = () => {
  const { planId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const isEditMode = Boolean(planId);
  const editCycle = searchParams.get("cycle") === "yearly" ? "yearly" : "monthly";

  const [formData, setFormData] = useState(EMPTY_PLAN);
  const [benefitTab, setBenefitTab] = useState("monthly"); // Used only in Add mode
  const [saving, setSaving] = useState(false);

  // In Edit mode, lock to the cycle passed in URL (?cycle=monthly or ?cycle=yearly)
  const activeCycle = isEditMode ? editCycle : benefitTab;
  const activeBenefitsKey =
    activeCycle === "monthly" ? "monthlyBenefits" : "yearlyBenefits";

  useEffect(() => {
    if (isEditMode) {
      const existing = INITIAL_PLANS[planId];
      if (existing) {
        setFormData({
          ...EMPTY_PLAN,
          ...existing,
          monthlyBenefits: existing.monthlyBenefits?.length
            ? existing.monthlyBenefits.map((b) => ({ ...b }))
            : [{ ...DEFAULT_BENEFIT }],
          yearlyBenefits: existing.yearlyBenefits?.length
            ? existing.yearlyBenefits.map((b) => ({ ...b }))
            : [{ ...DEFAULT_BENEFIT }],
        });
      } else {
        setFormData(EMPTY_PLAN);
      }
    } else {
      setFormData(EMPTY_PLAN);
    }
  }, [planId, isEditMode]);

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleBenefitChange = (index, key, value) => {
    setFormData((prev) => {
      const updated = [...prev[activeBenefitsKey]];
      updated[index] = { ...updated[index], [key]: value };
      return { ...prev, [activeBenefitsKey]: updated };
    });
  };

  const handleAddBenefit = () => {
    setFormData((prev) => ({
      ...prev,
      [activeBenefitsKey]: [...prev[activeBenefitsKey], { ...DEFAULT_BENEFIT }],
    }));
  };

  const handleRemoveBenefit = (index) => {
    setFormData((prev) => {
      const filtered = prev[activeBenefitsKey].filter((_, i) => i !== index);
      return {
        ...prev,
        [activeBenefitsKey]:
          filtered.length > 0 ? filtered : [{ ...DEFAULT_BENEFIT }],
      };
    });
  };

  const handleBackToPlans = () => {
    navigate("/admin-dashboard/membership/plans");
  };

  const normalizeBenefits = (list) =>
    list
      .map((b) => {
        const opt = BENEFIT_OPTIONS.find((o) => o.value === b.type);
        const needsNum = Boolean(opt?.needsNumber);
        return {
          text: (b.text || "").trim(),
          type: b.type || "none",
          numberValue:
            needsNum && b.numberValue !== "" && b.numberValue !== null
              ? Number(b.numberValue)
              : null,
        };
      })
      .filter((b) => b.text);

  const handleSavePlan = (e) => {
    e.preventDefault();
    setSaving(true);

    let payload;

    if (isEditMode) {
      // Only update the active cycle (monthly OR yearly), leaving the other cycle untouched
      payload = {
        name: formData.name.trim(),
        shortDescription: formData.shortDescription.trim(),
        isFree: formData.isFree,
        cycle: editCycle,
        ...(editCycle === "monthly"
          ? {
              monthlyPrice: formData.isFree ? 0 : Number(formData.monthlyPrice) || 0,
              monthlyBenefits: normalizeBenefits(formData.monthlyBenefits),
            }
          : {
              yearlyPrice: formData.isFree ? 0 : Number(formData.yearlyPrice) || 0,
              yearlyBenefits: normalizeBenefits(formData.yearlyBenefits),
            }),
        buttonText: formData.buttonText.trim(),
        badgeText: formData.badgeText.trim(),
      };
    } else {
      // Add mode saves both monthly and yearly prices & benefits
      payload = {
        name: formData.name.trim(),
        shortDescription: formData.shortDescription.trim(),
        isFree: formData.isFree,
        monthlyPrice: formData.isFree ? 0 : Number(formData.monthlyPrice) || 0,
        yearlyPrice: formData.isFree ? 0 : Number(formData.yearlyPrice) || 0,
        monthlyBenefits: normalizeBenefits(formData.monthlyBenefits),
        yearlyBenefits: normalizeBenefits(formData.yearlyBenefits),
        buttonText: formData.buttonText.trim(),
        badgeText: formData.badgeText.trim(),
      };
    }

    console.log(
      isEditMode ? `Updating ${editCycle} plan ${planId}:` : "Creating new plan:",
      payload
    );

    setTimeout(() => {
      setSaving(false);
      toast.success(
        isEditMode
          ? `${formData.name || "Membership"} (${editCycle}) plan updated`
          : "New membership plan created"
      );
      navigate("/admin-dashboard/membership/plans");
    }, 300);
  };

  const cycleLabel = activeCycle === "monthly" ? "Monthly" : "Yearly";

  return (
    <form onSubmit={handleSavePlan} className="plan-editor-page">
      {/* Top Breadcrumb */}
      <div className="admin-breadcrumb mb-3">
        <span>Dashboard</span> / <span>Membership</span> / <span>Plans</span> /{" "}
        <span className="text-dark fw-medium">
          {isEditMode ? `Edit (${cycleLabel})` : "Add"}
        </span>
      </div>

      {/* Page Header & Save/Cancel Buttons */}
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-start gap-3 mb-3">
        <div>
          <h2 className="admin-page-title mb-1">
            {isEditMode
              ? `Edit ${formData.name || "Plan"} - ${cycleLabel}`
              : "Add new plan"}
          </h2>
          <p className="admin-page-subtitle mb-0">
            {isEditMode
              ? `Editing ${cycleLabel.toLowerCase()} pricing and benefits only.`
              : "Every field here maps to one part of the plan card on the website."}
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-admin-outline"
            onClick={handleBackToPlans}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn btn-admin-solid"
            disabled={saving}
          >
            {saving ? "Saving..." : "✓ Save plan"}
          </button>
        </div>
      </div>

      {/* Back Link */}
      <div className="mb-4">
        <button
          type="button"
          className="back-nav-link"
          onClick={handleBackToPlans}
        >
          &lt; Back to plans
        </button>
      </div>

      <div className="row">
        <div className="col-12 col-xl-10 d-flex flex-column gap-3">
          {/* 1. Plan Name */}
          <div className="admin-card">
            <h6 className="editor-section-title mb-3">1. Plan name</h6>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label editor-label">Plan name</label>
                <input
                  type="text"
                  className="form-control editor-input"
                  placeholder="e.g. Annapurna Gold"
                  value={formData.name}
                  onChange={(e) => handleFieldChange("name", e.target.value)}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label editor-label">Short description</label>
                <input
                  type="text"
                  className="form-control editor-input"
                  placeholder="For regular home kitchens"
                  value={formData.shortDescription}
                  onChange={(e) =>
                    handleFieldChange("shortDescription", e.target.value)
                  }
                />
                <div className="form-text editor-helper">
                  The grey line under the name, e.g. &ldquo;For regular home kitchens&rdquo;
                </div>
              </div>
            </div>
          </div>

          {/* 2. Price */}
          <div className="admin-card">
            <h6 className="editor-section-title mb-3">
              2. Price {isEditMode ? `(${cycleLabel})` : ""}
            </h6>

            <div className="form-check form-switch mb-3">
              <input
                className="form-check-input editor-switch"
                type="checkbox"
                id="freePlanSwitch"
                checked={formData.isFree}
                onChange={(e) => handleFieldChange("isFree", e.target.checked)}
              />
              <label
                className="form-check-label editor-switch-label"
                htmlFor="freePlanSwitch"
              >
                Free plan (shows &ldquo;Free&rdquo; instead of a price)
              </label>
            </div>

            {!formData.isFree && (
              <>
                <div className="row g-3">
                  {/* Show Monthly Price in Add Mode OR Edit Monthly Mode */}
                  {(!isEditMode || editCycle === "monthly") && (
                    <div className="col-md-6">
                      <label className="form-label editor-label">
                        Monthly price (Rs.)
                      </label>
                      <input
                        type="number"
                        min="0"
                        className="form-control editor-input"
                        placeholder="49"
                        value={formData.monthlyPrice}
                        onChange={(e) =>
                          handleFieldChange(
                            "monthlyPrice",
                            e.target.value === "" ? "" : Number(e.target.value)
                          )
                        }
                      />
                    </div>
                  )}

                  {/* Show Yearly Price in Add Mode OR Edit Yearly Mode */}
                  {(!isEditMode || editCycle === "yearly") && (
                    <div className="col-md-6">
                      <label className="form-label editor-label">
                        Yearly price (Rs.)
                      </label>
                      <input
                        type="number"
                        min="0"
                        className="form-control editor-input"
                        placeholder="499"
                        value={formData.yearlyPrice}
                        onChange={(e) =>
                          handleFieldChange(
                            "yearlyPrice",
                            e.target.value === "" ? "" : Number(e.target.value)
                          )
                        }
                      />
                    </div>
                  )}
                </div>

                {!isEditMode && (
                  <div className="form-text editor-helper mt-2">
                    Yearly saves about 15% compared with paying monthly
                  </div>
                )}
              </>
            )}
          </div>

          {/* 3. Benefits */}
          <div className="admin-card">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <h6 className="editor-section-title mb-0">
                3. Benefits {isEditMode ? `(${cycleLabel})` : ""}
              </h6>

              {/* Show Monthly/Yearly toggle ONLY in Add mode */}
              {!isEditMode && (
                <div className="benefit-cycle-toggle">
                  <button
                    type="button"
                    className={`benefit-cycle-btn ${
                      benefitTab === "monthly" ? "active" : ""
                    }`}
                    onClick={() => setBenefitTab("monthly")}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    className={`benefit-cycle-btn ${
                      benefitTab === "yearly" ? "active" : ""
                    }`}
                    onClick={() => setBenefitTab("yearly")}
                  >
                    Yearly
                  </button>
                </div>
              )}
            </div>

            <p className="editor-helper mb-3">
              Shown when the customer picks {cycleLabel}. Each line shows with a
              green tick.
            </p>

            <div className="d-flex flex-column gap-2 mb-3">
              {formData[activeBenefitsKey].map((benefit, index) => {
                const selectedOpt = BENEFIT_OPTIONS.find(
                  (o) => o.value === benefit.type
                );
                const showNumber = Boolean(selectedOpt?.needsNumber);

                return (
                  <div key={index} className="benefit-row">
                    <span className="admin-feat-check">✓</span>

                    <input
                      type="text"
                      className="form-control editor-input benefit-text-input"
                      placeholder="Enter benefit text..."
                      value={benefit.text}
                      onChange={(e) =>
                        handleBenefitChange(index, "text", e.target.value)
                      }
                    />

                    <select
                      className="form-select editor-input benefit-type-select"
                      value={benefit.type}
                      onChange={(e) => {
                        const nextType = e.target.value;
                        const nextNeedsNum = BENEFIT_OPTIONS.find(
                          (o) => o.value === nextType
                        )?.needsNumber;
                        handleBenefitChange(index, "type", nextType);
                        handleBenefitChange(
                          index,
                          "numberValue",
                          nextNeedsNum ? "" : null
                        );
                      }}
                    >
                      {BENEFIT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    {showNumber && (
                      <input
                        type="number"
                        min="0"
                        className="form-control editor-input benefit-number-input"
                        placeholder="0"
                        value={benefit.numberValue ?? ""}
                        onChange={(e) =>
                          handleBenefitChange(
                            index,
                            "numberValue",
                            e.target.value === "" ? "" : Number(e.target.value)
                          )
                        }
                      />
                    )}

                    <button
                      type="button"
                      className="btn-remove-benefit"
                      title="Remove benefit"
                      onClick={() => handleRemoveBenefit(index)}
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              className="btn btn-admin-outline btn-sm"
              onClick={handleAddBenefit}
            >
              + Add benefit
            </button>
          </div>

          {/* 4. Button & Highlight */}
          <div className="admin-card">
            <h6 className="editor-section-title mb-3">4. Button &amp; highlight</h6>

            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label className="form-label editor-label">Button text</label>
                <input
                  type="text"
                  className="form-control editor-input"
                  placeholder="Become a Gold Member"
                  value={formData.buttonText}
                  onChange={(e) => handleFieldChange("buttonText", e.target.value)}
                />
              </div>
            </div>

            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label editor-label">Badge text</label>
                <input
                  type="text"
                  className="form-control editor-input"
                  placeholder="Most Popular"
                  value={formData.badgeText}
                  onChange={(e) => handleFieldChange("badgeText", e.target.value)}
                />
                <div className="form-text editor-helper">
                  Only one plan should be highlighted at a time
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};

export default PlanForm;