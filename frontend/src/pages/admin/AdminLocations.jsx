import { useEffect, useState } from "react";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import { ScrollableRow } from "../../components/ScrollableRow";
import { getPageList } from "../../utils/pagination";
import statesAndCities from "../../data/indianStatesCities.json";
import "../../styles/admin-locations-page.css";

const STATES = Object.keys(statesAndCities).sort();
const PAGE_SIZE = 10;

export default function AdminLocations() {
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);

  const [cityCounts, setCityCounts] = useState({});
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [cityFilter, setCityFilter] = useState("All Cities");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");

  const [modalMode, setModalMode] = useState(null); // null | "add" | "edit"
  const [editingId, setEditingId] = useState(null);
  const [shopName, setShopName] = useState("");
  const [state, setState] = useState("");
  const [city, setCity] = useState("");
  const [googleMapLink, setGoogleMapLink] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const [deletingId, setDeletingId] = useState(null);

  const token = localStorage.getItem("accessToken");

  // Debounce the search box so we don't hit the API on every keystroke.
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Any time the filter or search changes, go back to page 1.
  useEffect(() => {
    setPage(1);
  }, [cityFilter, search]);

  useEffect(() => {
    loadLocations();
  }, [page, cityFilter, search]);

  async function loadLocations() {
    setLoading(true);
    setListError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (cityFilter !== "All Cities") params.set("city", cityFilter);
      if (search) params.set("search", search);

      const data = await apiFetch(`/admin/locations?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setLocations(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
      setCityCounts(data.cityCounts);
    } catch (err) {
      setListError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const cityNames = Object.keys(cityCounts).sort();
  const totalCities = cityNames.length;
  const totalShops = Object.values(cityCounts).reduce((sum, n) => sum + n, 0);

  function openAddModal() {
    setModalMode("add");
    setEditingId(null);
    setShopName("");
    setState("");
    setCity("");
    setGoogleMapLink("");
    setFormError(null);
  }

  function openEditModal(loc) {
    setModalMode("edit");
    setEditingId(loc._id);
    setShopName(loc.shopName);
    setState(loc.state);
    setCity(loc.city);
    setGoogleMapLink(loc.googleMapLink);
    setFormError(null);
  }

  function closeModal() {
    setModalMode(null);
    setEditingId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!shopName.trim()) return setFormError("Enter a shop name.");
    if (!state) return setFormError("Select a state.");
    if (!city) return setFormError("Select a city.");
    if (!googleMapLink.trim()) return setFormError("Enter a Google Maps link.");

    setSaving(true);
    setFormError(null);
    const body = JSON.stringify({ shopName: shopName.trim(), state, city, googleMapLink: googleMapLink.trim() });
    try {
      if (modalMode === "edit") {
        await apiFetch(`/admin/locations/${editingId}`, {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
          body,
        });
      } else {
        await apiFetch("/admin/locations", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body,
        });
      }
      closeModal();
      // New locations sort to the top — jump to page 1 so it's visible.
      if (modalMode !== "edit" && page !== 1) {
        setPage(1);
      } else {
        await loadLocations();
      }
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(loc) {
    if (!window.confirm(`Delete "${loc.shopName}"? This can't be undone.`)) return;
    setDeletingId(loc._id);
    try {
      await apiFetch(`/admin/locations/${loc._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      // Deleting the last item on a page beyond the first should step back
      // a page instead of leaving the admin staring at an empty list.
      if (locations.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await loadLocations();
      }
    } catch (err) {
      setListError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div>
      <div className="loc-header">
        <div>
          <div className="loc-header__eyebrow">
            <span className="loc-header__eyebrow-primary">Network Architecture</span>
            <span className="loc-header__eyebrow-dot">•</span>
            <span className="loc-header__eyebrow-secondary">Pan-India Geofences</span>
          </div>
          <h1>City Locations &amp; Shops</h1>
          <p>Manage geographic zones, operating cities, and registered shop distribution.</p>
        </div>
        <button className="loc-add-btn" onClick={openAddModal}>
          <Icon name="pinDrop" size={18} />
          Add Location
        </button>
      </div>

      {listError && <div className="loc-error">{listError}</div>}

      <div className="loc-stats-grid">
        <div className="loc-stat-card">
          <div className="loc-stat-card__top">
            <span className="loc-stat-card__label">Active Coverage Cities</span>
            <div className="loc-stat-card__icon" style={{ background: "#e1e8fd", color: "#3f58b2" }}>
              <Icon name="building" size={20} />
            </div>
          </div>
          <div className="loc-stat-card__value-row">
            <span className="loc-stat-card__value">{totalCities}</span>
            <span className="loc-stat-card__unit">{totalCities === 1 ? "City" : "Cities"}</span>
          </div>
          {cityNames.length === 0 ? (
            <div className="loc-stat-card__chips">
              <span className="loc-chip">No cities yet</span>
            </div>
          ) : (
            <ScrollableRow className="loc-stat-card__chips">
              {cityNames.map((c) => (
                <span className="loc-chip" key={c}>
                  {c} ({cityCounts[c]})
                </span>
              ))}
            </ScrollableRow>
          )}
          <div className="loc-stat-card__glow" style={{ background: "rgba(63,88,178,0.06)" }} />
        </div>

        <div className="loc-stat-card">
          <div className="loc-stat-card__top">
            <span className="loc-stat-card__label">Total Associated Shops</span>
            <div className="loc-stat-card__icon" style={{ background: "#dcfce3", color: "#004c1d" }}>
              <Icon name="storefront" size={20} />
            </div>
          </div>
          <div className="loc-stat-card__value-row">
            <span className="loc-stat-card__value">{totalShops}</span>
            <span className="loc-stat-card__unit">{totalShops === 1 ? "Shop" : "Shops"}</span>
          </div>
          <div className="loc-stat-card__meta">
            <span>
              Across {totalCities} {totalCities === 1 ? "city" : "cities"}
            </span>
          </div>
          <div className="loc-stat-card__glow" style={{ background: "rgba(0,76,29,0.06)" }} />
        </div>
      </div>

      <div className="loc-toolbar">
        <div className="loc-search">
          <Icon name="search" size={18} />
          <input
            placeholder="Search by shop name..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <div className="loc-filter-row">
          <span className="loc-filter-label">City Filter:</span>
          <button
            className={`loc-filter-chip ${cityFilter === "All Cities" ? "loc-filter-chip--active" : ""}`}
            onClick={() => setCityFilter("All Cities")}
          >
            All Cities
          </button>
          <ScrollableRow className="loc-filter-scroll">
            {cityNames.map((c) => (
              <button
                key={c}
                className={`loc-filter-chip ${cityFilter === c ? "loc-filter-chip--active" : ""}`}
                onClick={() => setCityFilter(c)}
              >
                {c}
              </button>
            ))}
          </ScrollableRow>
        </div>
      </div>

      <div className="loc-hub-list">
        {loading ? (
          <div className="loc-empty">Loading locations...</div>
        ) : locations.length === 0 ? (
          <div className="loc-empty">No shops match this filter.</div>
        ) : (
          locations.map((loc) => (
            <div className="loc-hub-card" key={loc._id}>
              <div className="loc-hub-card__info">
                <div className="loc-hub-card__badges">
                  <span className="loc-hub-card__city-badge">{loc.city}</span>
                  <span className="loc-hub-card__status-badge">
                    <span className="loc-hub-card__status-dot" />
                    Active
                  </span>
                </div>
                <h2 className="loc-hub-card__title">{loc.shopName}</h2>
                <a className="loc-map-link" href={loc.googleMapLink} target="_blank" rel="noreferrer">
                  <Icon name="pinDrop" size={12} />
                  View on map
                </a>
              </div>

              <div className="loc-hub-card__stats">
                <div>
                  <div className="loc-hub-stat__label">State</div>
                  <div className="loc-hub-stat__value" style={{ color: "#0034a8" }}>
                    {loc.state}
                  </div>
                </div>
                <div>
                  <div className="loc-hub-stat__label">Live Fleet</div>
                  <div className="loc-hub-stat__value" style={{ color: "#141b2b" }}>
                    {loc.liveFleetUnits ?? 0} Units
                  </div>
                  <div className="loc-hub-stat__sub">Across all listed vehicles</div>
                </div>
                <div>
                  <div className="loc-hub-stat__label">Utilization</div>
                  <div className="loc-hub-stat__value" style={{ color: "#141b2b" }}>
                    {loc.utilizationPercent ?? 0}%
                  </div>
                  <div className="loc-hub-stat__sub">Trailing 30 days</div>
                </div>
              </div>

              <div className="loc-hub-card__actions">
                <button className="loc-edit-btn" onClick={() => openEditModal(loc)}>
                  <Icon name="pencil" size={16} />
                  Edit
                </button>
                <button
                  className="loc-delete-btn"
                  title="Delete"
                  disabled={deletingId === loc._id}
                  onClick={() => handleDelete(loc)}
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {!loading && totalPages > 1 && (
        <div className="loc-pagination">
          <div className="loc-pagination__summary">
            Showing{" "}
            <strong>
              {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, total)}
            </strong>{" "}
            of <strong>{total.toLocaleString("en-IN")}</strong> {total === 1 ? "shop" : "shops"}
          </div>

          <div className="loc-pagination__pages">
            <button
              className="loc-pagination__arrow"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              aria-label="Previous page"
            >
              <Icon name="chevronLeft" size={16} />
            </button>

            {getPageList(page, totalPages).map((item, i) =>
              item === "..." ? (
                <span className="loc-pagination__ellipsis" key={`ellipsis-${i}`}>
                  …
                </span>
              ) : (
                <button
                  key={item}
                  className={`loc-pagination__num ${item === page ? "loc-pagination__num--active" : ""}`}
                  onClick={() => setPage(item)}
                >
                  {item}
                </button>
              ),
            )}

            <button
              className="loc-pagination__arrow"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
              aria-label="Next page"
            >
              <Icon name="chevronRight" size={16} />
            </button>
          </div>
        </div>
      )}

      {modalMode && (
        <div className="loc-modal-overlay" onClick={closeModal}>
          <div className="loc-modal" onClick={(e) => e.stopPropagation()}>
            <div className="loc-modal__header">
              <div>
                <span className="loc-modal__eyebrow">Cluster Provisioning</span>
                <h2 className="loc-modal__title">
                  {modalMode === "edit" ? "Edit Location Hub" : "Add New Location Hub"}
                </h2>
              </div>
              <button className="loc-modal__close" onClick={closeModal}>
                <Icon name="close" size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {formError && <div className="loc-error">{formError}</div>}

              <div>
                <label>Shop Name</label>
                <input
                  type="text"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. ONNRENT Koramangala Hub"
                />
              </div>

              <div>
                <label>State</label>
                <div className="loc-modal__select-wrap">
                  <select
                    value={state}
                    onChange={(e) => {
                      setState(e.target.value);
                      setCity("");
                    }}
                  >
                    <option value="">Select state</option>
                    {STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <Icon name="expandMore" size={18} />
                </div>
              </div>

              <div>
                <label>City</label>
                <div className="loc-modal__select-wrap">
                  <select value={city} onChange={(e) => setCity(e.target.value)} disabled={!state}>
                    <option value="">{state ? "Select city" : "Select a state first"}</option>
                    {(statesAndCities[state] || []).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <Icon name="expandMore" size={18} />
                </div>
              </div>

              <div>
                <label>Google Maps Link</label>
                <input
                  type="text"
                  value={googleMapLink}
                  onChange={(e) => setGoogleMapLink(e.target.value)}
                  placeholder="https://maps.app.goo.gl/..."
                />
              </div>

              <div className="loc-modal__footer">
                <button type="button" className="loc-modal__cancel-btn" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="loc-modal__save-btn" disabled={saving}>
                  <Icon name="checkCircle" size={18} color="#FFFFFF" />
                  {saving ? "Saving..." : modalMode === "edit" ? "Save Changes" : "Save & Create Hub"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
