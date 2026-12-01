import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const INITIAL_PLANS = {
  basic: {
    name: 'Annapurna Basic',
    shortDescription: 'For first-time buyers',
    isFree: true,
    monthlyPrice: '0',
    yearlyPrice: '0',
    monthlyBenefits: [
      '5% off on your first order',
      'Early access to Special Sale',
      'Order tracking & purchase history',
    ],
    yearlyBenefits: [
      '5% off on your first order',
      'Early access to Special Sale',
      'Order tracking & purchase history',
    ],
    buttonText: 'Join Free',
    buttonStyle: 'outline',
    badgeText: '',
    isVisible: true,
    position: 1,
  },
  gold: {
    name: 'Annapurna Gold',
    shortDescription: 'For regular home kitchens',
    isFree: false,
    monthlyPrice: '49',
    yearlyPrice: '499',
    monthlyBenefits: [
      '10% off on all powders & masalas',
      'Free delivery on orders above Rs. 299',
      '1 free 100 gm sample pack every month',
      'Priority customer support',
    ],
    yearlyBenefits: [
      '10% off on all powders & masalas',
      'Free delivery on orders above Rs. 299',
      '1 free 100 gm sample pack every month',
      'Priority customer support',
    ],
    buttonText: 'Become a Gold Member',
    buttonStyle: 'filled',
    badgeText: 'Most Popular',
    isVisible: true,
    position: 2,
  },
  platinum: {
    name: 'Annapurna Platinum',
    shortDescription: 'For families & bulk buyers',
    isFree: false,
    monthlyPrice: '99',
    yearlyPrice: '999',
    monthlyBenefits: [
      '15% off on every order',
      'Free delivery on all orders',
      'Monthly curated spice box',
      'First access to new launches',
      'Birthday & festival special offers',
    ],
    yearlyBenefits: [
      '15% off on every order',
      'Free delivery on all orders',
      'Monthly curated spice box',
      'First access to new launches',
      'Birthday & festival special offers',
    ],
    buttonText: 'Go Platinum',
    buttonStyle: 'outline',
    badgeText: '',
    isVisible: true,
    position: 3,
  },
};

const EMPTY_PLAN = {
  name: '',
  shortDescription: '',
  isFree: false,
  monthlyPrice: '',
  yearlyPrice: '',
  monthlyBenefits: [''],
  yearlyBenefits: [''],
  buttonText: '',
  buttonStyle: 'filled',
  badgeText: '',
  isVisible: true,
  position: 1,
};

const PlanForm = () => {
  const { planId } = useParams();
  const navigate = useNavigate();
  const isEditMode = Boolean(planId);

  const [formData, setFormData] = useState(EMPTY_PLAN);
  const [benefitTab, setBenefitTab] = useState('monthly'); // 'monthly' | 'yearly'
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isEditMode) {
      // Replace with GET /api/admin/membership/plans/:planId later
      const existing = INITIAL_PLANS[planId];
      if (existing) {
        setFormData({
          ...existing,
          monthlyBenefits: [...existing.monthlyBenefits],
          yearlyBenefits: [...existing.yearlyBenefits],
        });
      }
    } else {
      setFormData(EMPTY_PLAN);
    }
  }, [planId, isEditMode]);

  const activeBenefitsKey =
    benefitTab === 'monthly' ? 'monthlyBenefits' : 'yearlyBenefits';

  const handleFieldChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleBenefitChange = (index, value) => {
    setFormData((prev) => {
      const updated = [...prev[activeBenefitsKey]];
      updated[index] = value;
      return { ...prev, [activeBenefitsKey]: updated };
    });
  };

  const handleAddBenefit = () => {
    setFormData((prev) => ({
      ...prev,
      [activeBenefitsKey]: [...prev[activeBenefitsKey], ''],
    }));
  };

  const handleRemoveBenefit = (index) => {
    setFormData((prev) => {
      const filtered = prev[activeBenefitsKey].filter((_, i) => i !== index);
      return {
        ...prev,
        [activeBenefitsKey]: filtered.length > 0 ? filtered : [''],
      };
    });
  };

  const handleBackToPlans = () => {
    navigate('/admin-dashboard/membership/plans');
  };

  const handleSavePlan = (e) => {
    e.preventDefault();
    setSaving(true);

    // Clean empty benefit lines before sending to API
    const payload = {
      ...formData,
      monthlyBenefits: formData.monthlyBenefits.map((b) => b.trim()).filter(Boolean),
      yearlyBenefits: formData.yearlyBenefits.map((b) => b.trim()).filter(Boolean),
    };

    // Replace with POST /api/admin/membership/plans or PUT /api/admin/membership/plans/:planId
    console.log(isEditMode ? `Updating plan ${planId}:` : 'Creating new plan:', payload);

    setTimeout(() => {
      setSaving(false);
      navigate('/admin-dashboard/membership/plans');
    }, 300);
  };

  return (
    <form onSubmit={handleSavePlan} className="plan-editor-page">
      {/* Top Breadcrumb */}
      <div className="admin-breadcrumb mb-3">
        <span>Dashboard</span> / <span>Membership</span> / <span>Plans</span> /{' '}
        <span className="text-dark fw-medium">{isEditMode ? 'Edit' : 'Add'}</span>
      </div>

      {/* Page Header & Save/Cancel Buttons */}
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-start gap-3 mb-3">
        <div>
          <h2 className="admin-page-title mb-1">
            {isEditMode ? `Edit plan - ${formData.name || 'Plan'}` : 'Add new plan'}
          </h2>
          <p className="admin-page-subtitle mb-0">
            Every field here maps to one part of the plan card on the website.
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
            {saving ? 'Saving...' : '✓ Save plan'}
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
                  onChange={(e) => handleFieldChange('name', e.target.value)}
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
                    handleFieldChange('shortDescription', e.target.value)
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
            <h6 className="editor-section-title mb-3">2. Price</h6>

            <div className="form-check form-switch mb-3">
              <input
                className="form-check-input editor-switch"
                type="checkbox"
                id="freePlanSwitch"
                checked={formData.isFree}
                onChange={(e) => handleFieldChange('isFree', e.target.checked)}
              />
              <label className="form-check-label editor-switch-label" htmlFor="freePlanSwitch">
                Free plan (shows &ldquo;Free&rdquo; instead of a price)
              </label>
            </div>

            {!formData.isFree && (
              <>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label editor-label">Monthly price (Rs.)</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control editor-input"
                      placeholder="49"
                      value={formData.monthlyPrice}
                      onChange={(e) =>
                        handleFieldChange('monthlyPrice', e.target.value)
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label editor-label">Yearly price (Rs.)</label>
                    <input
                      type="number"
                      min="0"
                      className="form-control editor-input"
                      placeholder="499"
                      value={formData.yearlyPrice}
                      onChange={(e) =>
                        handleFieldChange('yearlyPrice', e.target.value)
                      }
                    />
                  </div>
                </div>
                <div className="form-text editor-helper mt-2">
                  Yearly saves about 15% compared with paying monthly
                </div>
              </>
            )}
          </div>

          {/* 3. Benefits */}
          <div className="admin-card">
            <div className="d-flex justify-content-between align-items-center mb-1">
              <h6 className="editor-section-title mb-0">3. Benefits</h6>

              <div className="benefit-cycle-toggle">
                <button
                  type="button"
                  className={`benefit-cycle-btn ${
                    benefitTab === 'monthly' ? 'active' : ''
                  }`}
                  onClick={() => setBenefitTab('monthly')}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  className={`benefit-cycle-btn ${
                    benefitTab === 'yearly' ? 'active' : ''
                  }`}
                  onClick={() => setBenefitTab('yearly')}
                >
                  Yearly
                </button>
              </div>
            </div>

            <p className="editor-helper mb-3">
              Shown when the customer picks {benefitTab === 'monthly' ? 'Monthly' : 'Yearly'}.
              Each line shows with a green tick.
            </p>

            <div className="d-flex flex-column gap-2 mb-3">
              {formData[activeBenefitsKey].map((benefit, index) => (
                <div key={index} className="d-flex align-items-center gap-2">
                  <span className="admin-feat-check">✓</span>
                  <input
                    type="text"
                    className="form-control editor-input"
                    placeholder="Enter plan benefit..."
                    value={benefit}
                    onChange={(e) => handleBenefitChange(index, e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-remove-benefit"
                    title="Remove benefit"
                    onClick={() => handleRemoveBenefit(index)}
                  >
                    ×
                  </button>
                </div>
              ))}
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
                  onChange={(e) => handleFieldChange('buttonText', e.target.value)}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label editor-label">Button style</label>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className={`style-choice-btn ${
                      formData.buttonStyle === 'filled' ? 'active' : ''
                    }`}
                    onClick={() => handleFieldChange('buttonStyle', 'filled')}
                  >
                    Filled green
                  </button>
                  <button
                    type="button"
                    className={`style-choice-btn ${
                      formData.buttonStyle === 'outline' ? 'active' : ''
                    }`}
                    onClick={() => handleFieldChange('buttonStyle', 'outline')}
                  >
                    Outline
                  </button>
                </div>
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
                  onChange={(e) => handleFieldChange('badgeText', e.target.value)}
                />
                <div className="form-text editor-helper">
                  Only one plan should be highlighted at a time
                </div>
              </div>
            </div>
          </div>

          {/* 5. Visibility */}
          <div className="admin-card">
            <h6 className="editor-section-title mb-3">5. Visibility</h6>

            <div className="form-check form-switch mb-3">
              <input
                className="form-check-input editor-switch"
                type="checkbox"
                id="visibilitySwitch"
                checked={formData.isVisible}
                onChange={(e) => handleFieldChange('isVisible', e.target.checked)}
              />
              <label className="form-check-label editor-switch-label" htmlFor="visibilitySwitch">
                Show this plan on the website
              </label>
            </div>

            <div className="row g-3">
              <div className="col-sm-4 col-md-3">
                <label className="form-label editor-label">
                  Position on the page (1 = left)
                </label>
                <input
                  type="number"
                  min="1"
                  className="form-control editor-input"
                  value={formData.position}
                  onChange={(e) =>
                    handleFieldChange('position', Number(e.target.value) || 1)
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};

export default PlanForm;