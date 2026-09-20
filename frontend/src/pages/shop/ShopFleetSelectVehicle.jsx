import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import "../../styles/shop-fleet-add.css";

const CATEGORIES = [
  { key: "all", label: "All" },
  { key: "Scooter", label: "Scooter" },
  { key: "Cruiser / Geared", label: "Cruiser" },
  { key: "E-Bike", label: "EV" },
  { key: "Premium", label: "Premium" },
];

export default function ShopFleetSelectVehicle() {
  const navigate = useNavigate();
  const token = localStorage.getItem("accessToken");

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [total, setTotal] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");

  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    loadVehicles();
  }, [search, category]);

  async function loadVehicles() {
    setLoading(true);
    setListError(null);
    try {
      const params = new URLSearchParams({ page: "1", limit: "100" });
      if (search) params.set("search", search);
      if (category !== "all") params.set("category", category);

      const data = await apiFetch(`/admin/vehicles?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setVehicles(data.items);
      setTotal(data.total);
      setSelectedId((prev) => (data.items.some((v) => v._id === prev) ? prev : data.items[0]?._id || null));
    } catch (err) {
      setListError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const selected = vehicles.find((v) => v._id === selectedId) || null;

  function handleContinue() {
    if (!selected) return;
    navigate("/shop/fleet/add/charges", { state: { vehicleId: selected._id, name: selected.name, sub: selected.spec } });
  }

  return (
    <div className="fa-page">
      <div className="fa-breadcrumb">
        <Link to="/shop/fleet" className="fa-breadcrumb__link">
          <Icon name="twoWheeler" size={14} />
          Fleet
        </Link>
        <span>/</span>
        <span>Add Fleet</span>
        <span>/</span>
        <span className="fa-breadcrumb__current">Step 1: Select vehicle</span>
      </div>

      <div className="fa-progress">
        <div className="fa-progress__inner">
          <div className="fa-progress__step">
            <div className="fa-progress__circle fa-progress__circle--active">1</div>
            <div>
              <div className="fa-progress__step-label fa-progress__step-label--active">Step 1</div>
              <div className="fa-progress__step-title">Select Vehicle</div>
            </div>
          </div>
          <div className="fa-progress__bar">
            <div className="fa-progress__bar-fill" style={{ width: "50%" }} />
          </div>
          <div className="fa-progress__step fa-progress__step--pending">
            <div className="fa-progress__circle">2</div>
            <div>
              <div className="fa-progress__step-label">Step 2</div>
              <div className="fa-progress__step-title fa-progress__step-title--pending">Set Charges</div>
            </div>
          </div>
        </div>
      </div>

      <div className="fa-header">
        <div>
          <div className="fa-header__eyebrow">
            <Icon name="checkCircle" size={13} />
            Standardized Fleet Onboarding
          </div>
          <h1>Select Vehicle Model</h1>
          <p>
            Choose from the master vehicle catalogue uploaded by Super Admin. Official specs are assigned
            automatically.
          </p>
        </div>
        <div className="fa-header__count">
          <Icon name="database" size={18} color="#0034A8" />
          <span>
            <strong>{total}</strong> Verified Two-Wheelers in Catalog
          </span>
        </div>
      </div>

      {listError && <div className="fa-error">{listError}</div>}

      <div className="fa-toolbar">
        <div className="fa-search">
          <Icon name="search" size={18} />
          <input placeholder="Search brand or model (e.g. Activa, Classic 350)..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
        </div>
        <div className="fa-chip-row">
          {CATEGORIES.map((c) => (
            <button key={c.key} className={category === c.key ? "fa-chip fa-chip--active" : "fa-chip"} onClick={() => setCategory(c.key)}>
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="fa-grid">
        {loading ? (
          <div className="fa-empty">Loading catalogue...</div>
        ) : vehicles.length === 0 ? (
          <div className="fa-empty">No vehicles match this search.</div>
        ) : (
          vehicles.map((v) => {
            const isSelected = v._id === selectedId;
            const isEv = v.category === "E-Bike";
            return (
              <div key={v._id} className={isSelected ? "fa-card fa-card--selected" : "fa-card"} onClick={() => setSelectedId(v._id)}>
                <div className="fa-card__top">
                  <span className={isEv ? "fa-card__verified-badge fa-card__verified-badge--ev" : "fa-card__verified-badge"}>
                    <Icon name={isEv ? "bolt" : "checkCircle"} size={13} />
                    {isEv ? "Clean EV" : "Verified Specs"}
                  </span>
                  {isSelected && (
                    <span className="fa-card__selected-badge">
                      <Icon name="checkCircle" size={13} />
                      Selected
                    </span>
                  )}
                </div>

                <div className="fa-card__thumb">
                  {v.images?.[0] ? (
                    <img src={v.images[0]} alt={v.modelName} className="fa-card__thumb-img" />
                  ) : (
                    <Icon name={isEv ? "bolt" : "twoWheeler"} size={56} color="#3f58b2" />
                  )}
                  <div className="fa-card__thumb-label">{v.transmission}</div>
                </div>

                <div className="fa-card__brand">{v.brandKey}</div>
                <h2 className="fa-card__name">{v.modelName}</h2>

                <div className="fa-card__specs">
                  <div className="fa-card__spec">
                    <Icon name="gauge" size={14} color="#3f58b2" />
                    {v.spec}
                  </div>
                  {v.specSub && (
                    <div className="fa-card__spec">
                      <Icon name="database" size={14} color="#3f58b2" />
                      {v.specSub}
                    </div>
                  )}
                  <div className="fa-card__spec">
                    <Icon name="tune" size={14} color="#3f58b2" />
                    {v.transmission}
                  </div>
                </div>

                <div className="fa-card__footer">
                  <span>{v.brand}</span>
                  <span className="fa-card__footer-class">{v.category}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="fa-sticky-bar">
        <div className="fa-sticky-bar__left">
          <div className="fa-sticky-bar__icon">
            <Icon name="twoWheeler" size={22} color="#0034A8" />
          </div>
          <div>
            <div className="fa-sticky-bar__label">Active Selection</div>
            <div className="fa-sticky-bar__value">
              {selected ? `Selected: ${selected.name}` : "No vehicle selected"}
              {selected && <span className="fa-sticky-bar__sub">({selected.spec})</span>}
            </div>
          </div>
        </div>
        <div className="fa-sticky-bar__actions">
          <button className="fa-cancel-btn" onClick={() => navigate("/shop/fleet")}>
            Cancel
          </button>
          <button className="fa-continue-btn" disabled={!selected} onClick={handleContinue}>
            Continue to Charges
            <Icon name="arrowRight" size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
