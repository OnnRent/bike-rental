import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import "../../styles/shop-fleet-add.css";

const emptyForm = { dailyRate: "", deposit: "", quantity: "1", minDuration: "4", extraHourRate: "" };

export default function ShopFleetSetCharges() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem("accessToken");
  // { vehicleId, name, sub, editing?, initial? } | undefined
  const vehicle = location.state;
  const isEditing = Boolean(vehicle?.editing);

  const [form, setForm] = useState(() =>
    vehicle?.initial
      ? {
          dailyRate: String(vehicle.initial.dailyRate ?? ""),
          deposit: String(vehicle.initial.deposit ?? ""),
          quantity: String(vehicle.initial.quantity ?? "1"),
          minDuration: String(vehicle.initial.minDurationHours ?? "4"),
          extraHourRate: String(vehicle.initial.extraHourRate ?? ""),
        }
      : emptyForm,
  );
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  function update(field, value) {
    setForm((f) => ({ ...f, [field]: value }));
  }

  async function handlePublish(e) {
    e.preventDefault();
    if (!vehicle) return setFormError("No vehicle selected — go back to Step 1 first.");
    if (!form.dailyRate || Number(form.dailyRate) <= 0) return setFormError("Enter a valid daily rental rate.");
    if (!form.deposit || Number(form.deposit) < 0) return setFormError("Enter a valid security deposit.");
    if (!form.quantity || Number(form.quantity) < 1) return setFormError("Enter at least 1 unit.");
    if (form.extraHourRate && Number(form.extraHourRate) < 0) return setFormError("Enter a valid extra hour charge.");

    setFormError(null);
    setSaving(true);
    try {
      await apiFetch(`/admin/vehicles/${vehicle.vehicleId}/shops`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          dailyRate: Number(form.dailyRate),
          deposit: Number(form.deposit),
          quantity: Number(form.quantity),
          minDurationHours: Number(form.minDuration) || 4,
          extraHourRate: Number(form.extraHourRate) || 0,
        }),
      });
      navigate("/shop/fleet");
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fa-page">
      <div className="fa-breadcrumb">
        <Link to="/shop/fleet" className="fa-breadcrumb__link">
          <Icon name="twoWheeler" size={14} />
          Fleet
        </Link>
        <span>/</span>
        <span>{isEditing ? "Edit Listing" : "Add Fleet"}</span>
        <span>/</span>
        <span className="fa-breadcrumb__current">{isEditing ? "Update charges" : "Step 2: Set charges"}</span>
      </div>

      {!isEditing && (
        <div className="fa-progress">
          <div className="fa-progress__inner">
            <div className="fa-progress__step">
              <div className="fa-progress__circle fa-progress__circle--done">
                <Icon name="check" size={16} />
              </div>
              <div>
                <div className="fa-progress__step-label fa-progress__step-label--active">Step 1</div>
                <div className="fa-progress__step-title">Select Vehicle</div>
              </div>
            </div>
            <div className="fa-progress__bar">
              <div className="fa-progress__bar-fill" style={{ width: "100%" }} />
            </div>
            <div className="fa-progress__step">
              <div className="fa-progress__circle fa-progress__circle--active">2</div>
              <div>
                <div className="fa-progress__step-label fa-progress__step-label--active">Step 2</div>
                <div className="fa-progress__step-title">Set Charges</div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="fa-header">
        <div>
          <div className="fa-header__eyebrow">
            <Icon name="checkCircle" size={13} />
            Standardized Fleet Onboarding
          </div>
          <h1>{isEditing ? "Edit Rental Charges" : "Set Rental Charges"}</h1>
          <p>Set the pricing and availability for this vehicle at your shop. You can update these anytime from the Fleet list.</p>
        </div>
      </div>

      {vehicle ? (
        <div className="fa-selected-vehicle">
          <div className="fa-sticky-bar__icon">
            <Icon name="twoWheeler" size={22} color="#0034A8" />
          </div>
          <div>
            <div className="fa-sticky-bar__label">{isEditing ? "Editing" : "Adding to fleet"}</div>
            <div className="fa-sticky-bar__value">
              {vehicle.name}
              <span className="fa-sticky-bar__sub">({vehicle.sub})</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="fa-error">No vehicle was selected. Please go back to Step 1 and pick a model.</div>
      )}

      <form className="fa-charges-card" onSubmit={handlePublish}>
        {formError && <div className="fa-error">{formError}</div>}

        <div className="fa-charges-grid">
          <div>
            <label>Daily Rental Rate (₹)</label>
            <div className="fa-input-wrap">
              <Icon name="database" size={16} />
              <input type="number" min="0" placeholder="e.g. 450" value={form.dailyRate} onChange={(e) => update("dailyRate", e.target.value)} />
            </div>
          </div>
          <div>
            <label>Security Deposit (₹)</label>
            <div className="fa-input-wrap">
              <Icon name="shield" size={16} />
              <input type="number" min="0" placeholder="e.g. 2000" value={form.deposit} onChange={(e) => update("deposit", e.target.value)} />
            </div>
          </div>
          <div>
            <label>Available Quantity</label>
            <div className="fa-input-wrap">
              <Icon name="twoWheeler" size={16} />
              <input type="number" min="1" value={form.quantity} onChange={(e) => update("quantity", e.target.value)} />
            </div>
          </div>
          <div>
            <label>Minimum Rental Duration (hrs)</label>
            <div className="fa-input-wrap">
              <Icon name="clock" size={16} />
              <input type="number" min="1" value={form.minDuration} onChange={(e) => update("minDuration", e.target.value)} />
            </div>
          </div>
          <div>
            <label>Extra HR Charge (₹/hr)</label>
            <div className="fa-input-wrap">
              <Icon name="clock" size={16} />
              <input
                type="number"
                min="0"
                placeholder="e.g. 20"
                value={form.extraHourRate}
                onChange={(e) => update("extraHourRate", e.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="fa-charges-footer">
          <button type="button" className="fa-cancel-btn" onClick={() => navigate(isEditing ? "/shop/fleet" : "/shop/fleet/add")}>
            <Icon name="chevronLeft" size={16} />
            Back
          </button>
          <button type="submit" className="fa-continue-btn" disabled={saving}>
            <Icon name="checkCircle" size={18} />
            {saving ? "Saving..." : isEditing ? "Save Changes" : "Publish to Fleet"}
          </button>
        </div>
      </form>
    </div>
  );
}
