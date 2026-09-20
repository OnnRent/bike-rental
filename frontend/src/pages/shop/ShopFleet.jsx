import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import { getPageList } from "../../utils/pagination";
import "../../styles/shop-fleet-list.css";

const PAGE_SIZE = 6;

const CATEGORY_STYLE = {
  Scooter: { bg: "#e1e8fd", color: "#0034a8" },
  "Cruiser / Geared": { bg: "#dce1ff", color: "#3f58b2" },
  "E-Bike": { bg: "#dcfce3", color: "#004c1d" },
  Premium: { bg: "#e9edff", color: "#11308b" },
};

export default function ShopFleet() {
  const navigate = useNavigate();
  const token = localStorage.getItem("accessToken");

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [stats, setStats] = useState(null); // { totalModels, totalUnits, brands, years }

  const [view, setView] = useState("table"); // "table" | "grid"
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [brandFilter, setBrandFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");

  const [deletingId, setDeletingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [search, brandFilter, yearFilter]);

  useEffect(() => {
    loadVehicles();
  }, [page, search, brandFilter, yearFilter]);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadVehicles() {
    setLoading(true);
    setListError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (search) params.set("search", search);
      if (brandFilter !== "all") params.set("brandKey", brandFilter);
      if (yearFilter !== "all") params.set("year", yearFilter);

      const data = await apiFetch(`/admin/vehicles/mine?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setVehicles(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      setListError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadStats() {
    try {
      const data = await apiFetch("/admin/vehicles/mine/stats", { headers: { Authorization: `Bearer ${token}` } });
      setStats(data);
    } catch {
      // Non-critical — the page still works without the summary bar populated.
    }
  }

  function openEdit(v) {
    navigate("/shop/fleet/add/charges", {
      state: {
        vehicleId: v._id,
        name: v.name,
        sub: v.spec,
        editing: true,
        initial: {
          dailyRate: v.dailyRate,
          weeklyDiscount: v.weeklyDiscount,
          deposit: v.deposit,
          quantity: v.quantity,
          minDurationHours: v.minDurationHours,
          extraHourRate: v.extraHourRate,
        },
      },
    });
  }

  async function confirmDelete() {
    const v = deleteTarget;
    if (!v) return;
    setDeletingId(v._id);
    try {
      await apiFetch(`/admin/vehicles/${v._id}/shops/self`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      setDeleteTarget(null);
      if (vehicles.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await loadVehicles();
      }
      loadStats();
    } catch (err) {
      setListError(err.message);
      setDeleteTarget(null);
    } finally {
      setDeletingId(null);
    }
  }

  const brands = stats?.brands || [];
  const years = stats?.years || [];

  return (
    <div className="sf-page">
      <div className="sf-summary">
        <div className="sf-summary__left">
          <div className="sf-summary__icon">
            <Icon name="twoWheeler" size={24} color="#0034A8" />
          </div>
          <div>
            <div className="sf-summary__label">Total Vehicles in Shop</div>
            <div className="sf-summary__value">
              {stats ? `${stats.totalModels} ${stats.totalModels === 1 ? "Model" : "Models"}` : "..."}
              {stats && <span className="sf-summary__sub">{stats.totalUnits} units total</span>}
            </div>
          </div>
        </div>
        <button className="sf-add-btn" onClick={() => navigate("/shop/fleet/add")}>
          <Icon name="addCircle" size={18} />
          Add Vehicle
        </button>
      </div>

      <div className="sf-header">
        <h1>Shop Vehicles</h1>
        <p>Vehicles you've listed at this hub, their rental rate, and available units.</p>
      </div>

      {listError && <div className="sf-error">{listError}</div>}

      <div className="sf-toolbar">
        <div className="sf-search">
          <Icon name="search" size={18} />
          <input placeholder="Search your fleet by model or brand..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
        </div>

        <div className="sf-filters">
          <div className="sf-select-wrap">
            <select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)}>
              <option value="all">All Brands</option>
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
            <Icon name="expandMore" size={16} />
          </div>
          <div className="sf-select-wrap">
            <select value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
              <option value="all">All Years</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <Icon name="expandMore" size={16} />
          </div>

          <div className="sf-view-toggle">
            <button className={view === "table" ? "sf-view-btn sf-view-btn--active" : "sf-view-btn"} onClick={() => setView("table")}>
              <Icon name="tableRows" size={16} />
            </button>
            <button className={view === "grid" ? "sf-view-btn sf-view-btn--active" : "sf-view-btn"} onClick={() => setView("grid")}>
              <Icon name="gridView" size={16} />
            </button>
          </div>
        </div>
      </div>

      {view === "table" ? (
        <div className="sf-table-card">
          <div className="sf-table-scroll">
            <table className="sf-table">
              <thead>
                <tr>
                  <th>Model &amp; Brand</th>
                  <th>Category</th>
                  <th>Displacement / Battery</th>
                  <th>Year</th>
                  <th>Daily Rate</th>
                  <th>Units</th>
                  <th className="sf-table__actions-head">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="sf-empty-cell">
                      Loading your fleet...
                    </td>
                  </tr>
                ) : vehicles.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="sf-empty-cell">
                      No vehicles in your fleet match this filter.
                    </td>
                  </tr>
                ) : (
                  vehicles.map((v) => (
                    <tr key={v._id}>
                      <td data-label="Model & Brand">
                        <div className="sf-model-cell">
                          <div className="sf-thumb">
                            {v.images?.[0] ? (
                              <img src={v.images[0]} alt={v.name} className="sf-thumb__img" />
                            ) : (
                              <Icon name={v.category === "E-Bike" ? "bolt" : "twoWheeler"} size={20} color="#3f58b2" />
                            )}
                          </div>
                          <div>
                            <div className="sf-model-name">{v.name}</div>
                            <div className="sf-model-brand">{v.brand}</div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Category">
                        <span className="sf-category-badge" style={{ background: CATEGORY_STYLE[v.category].bg, color: CATEGORY_STYLE[v.category].color }}>
                          {v.category}
                        </span>
                      </td>
                      <td data-label="Displacement / Battery">
                        <div className="sf-spec-main">{v.spec}</div>
                        <div className="sf-spec-sub">{v.specSub}</div>
                      </td>
                      <td data-label="Year">{v.year}</td>
                      <td data-label="Daily Rate">₹{v.dailyRate}/day</td>
                      <td data-label="Units">{v.quantity}</td>
                      <td data-label="Actions">
                        <div className="sf-row-actions">
                          <button className="sf-icon-btn" title="Edit charges" onClick={() => openEdit(v)}>
                            <Icon name="pencil" size={16} />
                          </button>
                          <button
                            className="sf-icon-btn sf-icon-btn--danger"
                            title="Remove from shop"
                            disabled={deletingId === v._id}
                            onClick={() => setDeleteTarget(v)}
                          >
                            <Icon name="trash" size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="sf-footer">
            <div>
              Showing <strong>{vehicles.length}</strong> of <strong>{total}</strong> vehicles
            </div>
            {totalPages > 1 && (
              <div className="sf-pagination__pages">
                <button className="sf-pagination__arrow" disabled={page <= 1} onClick={() => setPage((p) => Math.max(p - 1, 1))}>
                  <Icon name="chevronLeft" size={16} />
                </button>
                {getPageList(page, totalPages).map((item, i) =>
                  item === "..." ? (
                    <span className="sf-pagination__ellipsis" key={`e-${i}`}>
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      className={item === page ? "sf-pagination__num sf-pagination__num--active" : "sf-pagination__num"}
                      onClick={() => setPage(item)}
                    >
                      {item}
                    </button>
                  ),
                )}
                <button className="sf-pagination__arrow" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(p + 1, totalPages))}>
                  <Icon name="chevronRight" size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="sf-grid">
            {loading ? (
              <div className="sf-empty-cell">Loading your fleet...</div>
            ) : vehicles.length === 0 ? (
              <div className="sf-empty-cell">No vehicles in your fleet match this filter.</div>
            ) : (
              vehicles.map((v) => (
                <div className="sf-card" key={v._id}>
                  <div className="sf-card__top">
                    <span className="sf-category-badge" style={{ background: CATEGORY_STYLE[v.category].bg, color: CATEGORY_STYLE[v.category].color }}>
                      {v.category}
                    </span>
                    <span className="sf-card__year">MY {v.year}</span>
                  </div>
                  <div className="sf-card__thumb">
                    {v.images?.[0] ? (
                      <img src={v.images[0]} alt={v.name} className="sf-card__thumb-img" />
                    ) : (
                      <Icon name={v.category === "E-Bike" ? "bolt" : "twoWheeler"} size={44} color="#3f58b2" />
                    )}
                  </div>
                  <div className="sf-card__brand">{v.brand}</div>
                  <h3 className="sf-card__name">{v.name}</h3>
                  <div className="sf-card__specs">
                    <div>
                      <div className="sf-spec-label">Displacement / Battery</div>
                      <div className="sf-spec-val">{v.spec}</div>
                    </div>
                    <div>
                      <div className="sf-spec-label">Units Available</div>
                      <div className="sf-spec-val">{v.quantity}</div>
                    </div>
                  </div>
                  <div className="sf-card__footer">
                    <span className="sf-card__rate">₹{v.dailyRate}/day</span>
                    <div className="sf-row-actions">
                      <button className="sf-icon-btn" title="Edit charges" onClick={() => openEdit(v)}>
                        <Icon name="pencil" size={16} />
                      </button>
                      <button
                        className="sf-icon-btn sf-icon-btn--danger"
                        title="Remove from shop"
                        disabled={deletingId === v._id}
                        onClick={() => setDeleteTarget(v)}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="sf-footer sf-footer--standalone">
            <div>
              Showing <strong>{vehicles.length}</strong> of <strong>{total}</strong> vehicles
            </div>
            {totalPages > 1 && (
              <div className="sf-pagination__pages">
                <button className="sf-pagination__arrow" disabled={page <= 1} onClick={() => setPage((p) => Math.max(p - 1, 1))}>
                  <Icon name="chevronLeft" size={16} />
                </button>
                {getPageList(page, totalPages).map((item, i) =>
                  item === "..." ? (
                    <span className="sf-pagination__ellipsis" key={`e-${i}`}>
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      className={item === page ? "sf-pagination__num sf-pagination__num--active" : "sf-pagination__num"}
                      onClick={() => setPage(item)}
                    >
                      {item}
                    </button>
                  ),
                )}
                <button className="sf-pagination__arrow" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(p + 1, totalPages))}>
                  <Icon name="chevronRight" size={16} />
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {deleteTarget && (
        <div className="sf-confirm-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="sf-confirm-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sf-confirm-modal__icon">
              <Icon name="trash" size={22} color="#ba1a1a" />
            </div>
            <h2 className="sf-confirm-modal__title">Remove from fleet?</h2>
            <p className="sf-confirm-modal__desc">
              <strong>{deleteTarget.name}</strong> will be removed from your shop's fleet. This can't be undone.
            </p>
            <div className="sf-confirm-modal__actions">
              <button className="sf-confirm-modal__cancel-btn" onClick={() => setDeleteTarget(null)} disabled={deletingId === deleteTarget._id}>
                Cancel
              </button>
              <button className="sf-confirm-modal__delete-btn" onClick={confirmDelete} disabled={deletingId === deleteTarget._id}>
                <Icon name="trash" size={16} color="#FFFFFF" />
                {deletingId === deleteTarget._id ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
