import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { ADMIN_MEMBERSHIP_API } from "../../../api/api";


const DEFAULT_BENEFIT = {
  text: "",
  benefitTypeId: "",
  numberValue: "",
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
  status: "ACTIVE",
};

const NUMBER_REQUIRED_CODES = new Set([
  "PERCENTAGE_DISCOUNT",
  "FIXED_DISCOUNT",
  "FIRST_ORDER_DISCOUNT",
  "FREE_PRODUCT",
  "CASHBACK",
]);

const getHeaders = () => {
  const token =
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token") ||
    "";

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

const mapApiBenefitsToForm = (apiBenefits = []) => {
  if (!Array.isArray(apiBenefits) || apiBenefits.length === 0) {
    return [{ ...DEFAULT_BENEFIT }];
  }

  return apiBenefits.map((b) => {
    const numericMatch = String(b.benefit_value ?? "").match(/[\d.]+/);
    return {
      text: b.benefit_description || "",
      benefitTypeId:
        b.benefit_type_id !== null && b.benefit_type_id !== undefined
          ? String(b.benefit_type_id)
          : "",
      numberValue: numericMatch ? Number(numericMatch[0]) : "",
    };
  });
};

const PlanForm = () => {
  const { planId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const isEditMode = Boolean(planId);
  const editCycle = searchParams.get("cycle") === "yearly" ? "yearly" : "monthly";

  const [formData, setFormData] = useState(EMPTY_PLAN);
  const [benefitTab, setBenefitTab] = useState("monthly");
  const [saving, setSaving] = useState(false);
  const [planLoading, setPlanLoading] = useState(isEditMode);

  const [benefitTypes, setBenefitTypes] = useState([]);
  const [benefitTypesLoading, setBenefitTypesLoading] = useState(true);
  const [benefitTypesError, setBenefitTypesError] = useState(null);

  const activeCycle = isEditMode ? editCycle : benefitTab;
  const activeBenefitsKey =
    activeCycle === "monthly" ? "monthlyBenefits" : "yearlyBenefits";
  const cycleLabel = activeCycle === "monthly" ? "Monthly" : "Yearly";

  // 1. GET benefit types for dropdown
  useEffect(() => {
    const loadBenefitTypes = async () => {
      const apiTag = "[GET /membership-plans/membership-benefit-types]";
      try {
        setBenefitTypesLoading(true);
        setBenefitTypesError(null);

        const res = await fetch(ADMIN_MEMBERSHIP_API.GET_BENEFIT_TYPES, {
          method: "GET",
          headers: getHeaders(),
        });
        const json = await res.json();

        if (!res.ok || !json.success) {
          throw new Error(`${apiTag} ${json.message || `HTTP ${res.status}`}`);
        }

        const activeTypes = (json.data || []).filter(
          (item) => !item.status || item.status === "ACTIVE"
        );
        setBenefitTypes(activeTypes);
      } catch (err) {
        const msg = err.message.startsWith("[GET")
          ? err.message
          : `${apiTag} ${err.message}`;
        console.error(msg);
        setBenefitTypesError(msg);
      } finally {
        setBenefitTypesLoading(false);
      }
    };

    loadBenefitTypes();
  }, []);

  // 2. GET plan details in Edit mode
  useEffect(() => {
    if (!isEditMode) {
      setFormData(EMPTY_PLAN);
      setPlanLoading(false);
      return;
    }

    const loadPlanDetails = async () => {
      const apiTag = `[GET /membership-plans] (id=${planId})`;
      try {
        setPlanLoading(true);

        const res = await fetch(ADMIN_MEMBERSHIP_API.GET_ALL_PLANS, {
          method: "GET",
          headers: getHeaders(),
        });
        const json = await res.json();

        if (!res.ok || !json.success) {
          throw new Error(`${apiTag} ${json.message || `HTTP ${res.status}`}`);
        }

        const existing = (json.data || []).find(
          (p) => String(p.id) === String(planId)
        );

        if (!existing) {
          toast.error(`${apiTag} Plan not found`);
          setFormData(EMPTY_PLAN);
          return;
        }

        const monthlyNum = Number(existing.monthly_price || 0);
        const yearlyNum = Number(existing.yearly_price || 0);

        setFormData({
          name: existing.plan_name || "",
          shortDescription: existing.plan_description || "",
          isFree: monthlyNum === 0 && yearlyNum === 0,
          monthlyPrice: monthlyNum,
          yearlyPrice: yearlyNum,
          monthlyBenefits: mapApiBenefitsToForm(existing.monthly_benefits),
          yearlyBenefits: mapApiBenefitsToForm(existing.yearly_benefits),
          buttonText: existing.button_text || "",
          badgeText: existing.badge_text || "",
          status: existing.status || "ACTIVE",
        });
      } catch (err) {
        const msg = err.message.startsWith("[GET")
          ? err.message
          : `${apiTag} ${err.message}`;
        console.error(msg);
        toast.error(msg);
      } finally {
        setPlanLoading(false);
      }
    };

    loadPlanDetails();
  }, [planId, isEditMode]);

  const requiresNumberValue = (benefitTypeId) => {
    if (!benefitTypeId) return false;
    const matched = benefitTypes.find(
      (item) => String(item.id) === String(benefitTypeId)
    );
    return matched ? NUMBER_REQUIRED_CODES.has(matched.benefit_code) : false;
  };

  const formatBenefitValueForApi = (benefit) => {
    if (!benefit.benefitTypeId) {
      return null;
    }

    const matched = benefitTypes.find(
      (item) => String(item.id) === String(benefit.benefitTypeId)
    );
    const raw = benefit.numberValue;

    if (!matched || !NUMBER_REQUIRED_CODES.has(matched.benefit_code)) {
      return "Free";
    }

    if (raw === "" || raw === null || raw === undefined) {
      return "";
    }

    const str = String(raw).trim();
    if (matched.benefit_code === "PERCENTAGE_DISCOUNT") {
      return str.endsWith("%") ? str : `${str}%`;
    }
    return str;
  };

  // Keeps any row with benefit description even if no benefit type is selected
  const normalizeBenefitsForApi = (list) =>
    list
      .filter((b) => (b.text || "").trim().length > 0)
      .map((b) => ({
        benefit_type_id: b.benefitTypeId ? Number(b.benefitTypeId) : null,
        benefit_value: formatBenefitValueForApi(b),
        benefit_description: (b.text || "").trim(),
      }));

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

  // 3. POST (create) or PATCH (update) plan
  const handleSavePlan = async (e) => {
    e.preventDefault();
    const method = isEditMode ? "PATCH" : "POST";
    const apiTag = isEditMode
      ? `[PATCH /membership-plans/${planId}]`
      : "[POST /membership-plans]";

    setSaving(true);

    const payload = {
      plan_name: formData.name.trim(),
      plan_description: formData.shortDescription.trim(),
      monthly_price: formData.isFree ? 0 : Number(formData.monthlyPrice) || 0,
      yearly_price: formData.isFree ? 0 : Number(formData.yearlyPrice) || 0,
      monthly_benefits: normalizeBenefitsForApi(formData.monthlyBenefits),
      yearly_benefits: normalizeBenefitsForApi(formData.yearlyBenefits),
      button_text: formData.buttonText.trim() || null,
      badge_text: formData.badgeText.trim() || null,
      ...(isEditMode ? { status: formData.status || "ACTIVE" } : {}),
    };

    try {
      const url = isEditMode
        ? ADMIN_MEMBERSHIP_API.UPDATE_PLAN(planId)
        : ADMIN_MEMBERSHIP_API.CREATE_PLAN;

      const res = await fetch(url, {
        method,
        headers: getHeaders(),
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok || !json.success) {
        throw new Error(`${apiTag} ${json.message || `HTTP ${res.status}`}`);
      }

      toast.success(
        json.message ||
          (isEditMode
            ? `${formData.name || "Membership"} (${editCycle}) plan updated`
            : "New membership plan created")
      );
      navigate("/admin-dashboard/membership/plans");
    } catch (err) {
      const msg = err.message.startsWith("[POST") || err.message.startsWith("[PATCH")
        ? err.message
        : `${apiTag} ${err.message}`;
      console.error(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  if (planLoading) {
    return (
      <div className="plan-editor-page py-5 text-center text-muted">
        Loading plan details...
      </div>
    );
  }

  return (
    <form onSubmit={handleSavePlan} className="plan-editor-page">
      <div className="admin-breadcrumb mb-3">
        <span>Dashboard</span> / <span>Membership</span> / <span>Plans</span> /{" "}
        <span className="text-dark fw-medium">
          {isEditMode ? `Edit (${cycleLabel})` : "Add"}
        </span>
      </div>

      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-start gap-3 mb-3">
        <div>
          <h2 className="admin-page-title mb-1">
            {isEditMode
              ? `Edit ${formData.name || "Plan"} - ${cycleLabel}`
              : "Add new plan"}
          </h2>
          <p className="admin-page-subtitle mb-0">
            {isEditMode
              ? `Editing ${cycleLabel.toLowerCase()} pricing and benefits.`
              : "Every field here maps to one part of the plan card on the website."}
          </p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <button
            type="button"
            className="btn btn-admin-outline"
            onClick={handleBackToPlans}
            disabled={saving}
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
                <label className="form-label editor-label">
                  Short description
                </label>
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
                  The grey line under the name, e.g. &ldquo;For regular home
                  kitchens&rdquo;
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

            {benefitTypesError && (
              <div className="alert alert-warning py-2 small mb-3" role="alert">
                {benefitTypesError}
              </div>
            )}

            <div className="d-flex flex-column gap-2 mb-3">
              {formData[activeBenefitsKey].map((benefit, index) => {
                const showNumber = requiresNumberValue(benefit.benefitTypeId);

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
                      value={benefit.benefitTypeId ?? ""}
                      disabled={benefitTypesLoading}
                      onChange={(e) => {
                        const nextTypeId = e.target.value;
                        const needsNum = requiresNumberValue(nextTypeId);
                        handleBenefitChange(index, "benefitTypeId", nextTypeId);
                        handleBenefitChange(
                          index,
                          "numberValue",
                          needsNum ? "" : null
                        );
                      }}
                    >
                      <option value="">
                        {benefitTypesLoading
                          ? "Loading benefit types..."
                          : "Select a benefit (optional)"}
                      </option>
                      {benefitTypes.map((typeItem) => (
                        <option
                          key={typeItem.id}
                          value={typeItem.id}
                          title={typeItem.description}
                        >
                          {typeItem.benefit_name}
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
            <h6 className="editor-section-title mb-3">
              4. Button &amp; highlight
            </h6>

            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label className="form-label editor-label">Button text</label>
                <input
                  type="text"
                  className="form-control editor-input"
                  placeholder="Become a Gold Member"
                  value={formData.buttonText}
                  onChange={(e) =>
                    handleFieldChange("buttonText", e.target.value)
                  }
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
                  onChange={(e) =>
                    handleFieldChange("badgeText", e.target.value)
                  }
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