import { useEffect, useState } from "react";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import { getPageList } from "../../utils/pagination";
import vehicleCatalog from "../../data/indianVehicles.json";
import vehicleImages from "../../data/vehicleImages.json";
import "../../styles/admin-vehicles-page.css";

const PAGE_SIZE = 6;

const CATEGORIES = ["Scooter", "Cruiser / Geared", "E-Bike", "Premium"];

const CATEGORY_STYLE = {
  Scooter: { bg: "#e1e8fd", color: "#0034a8" },
  "Cruiser / Geared": { bg: "#dce1ff", color: "#3f58b2" },
  "E-Bike": { bg: "#dcfce3", color: "#004c1d" },
  Premium: { bg: "#e9edff", color: "#11308b" },
};

// The catalogue JSON only powers the Brand -> Model -> Year picker UI.
// The backend independently looks up the same file to derive every spec, so
// nothing typed or selected here is trusted as-is by the API.
const BRANDS = Object.keys(vehicleCatalog);
const YEAR_OPTIONS = [2026, 2025, 2024, 2023, 2022, 2021];

function findModel(brand, modelName) {
  return vehicleCatalog[brand]?.models.find((m) => m.name === modelName) || null;
}

const emptyForm = { brand: "", modelName: "", year: "" };

export default function AdminVehicles() {
  const token = localStorage.getItem("accessToken");

  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [stats, setStats] = useState(null); // { approvedModels, hubAdoptionShops, evFleetSharePercent, categoryCounts }

  const [view, setView] = useState("table"); // "table" | "grid"
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [modalMode, setModalMode] = useState(null); // null | "add" | "edit"
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter]);

  useEffect(() => {
    loadVehicles();
  }, [page, search, categoryFilter]);

  useEffect(() => {
    loadStats();
  }, []);

  async function loadVehicles() {
    setLoading(true);
    setListError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (search) params.set("search", search);
      if (categoryFilter !== "all") params.set("category", categoryFilter);

      const data = await apiFetch(`/admin/vehicles?${params.toString()}`, {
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
      const data = await apiFetch("/admin/vehicles/stats", { headers: { Authorization: `Bearer ${token}` } });
      setStats(data);
    } catch {
      // Non-critical — the page still works without the stat pills populated.
    }
  }

  function openAddModal() {
    setModalMode("add");
    setEditingId(null);
    setForm(emptyForm);
    setFormError(null);
  }

  function openEditModal(v) {
    setModalMode("edit");
    setEditingId(v._id);
    setForm({ brand: v.brandKey, modelName: v.modelName, year: String(v.year) });
    setFormError(null);
  }

  function closeModal() {
    setModalMode(null);
    setEditingId(null);
  }

  const selectedModel = form.brand && form.modelName ? findModel(form.brand, form.modelName) : null;
  const modelsForBrand = form.brand ? vehicleCatalog[form.brand].models : [];

  function handleBrandChange(brand) {
    setForm({ brand, modelName: "", year: "" });
  }

  function handleModelChange(modelName) {
    const model = findModel(form.brand, modelName);
    setForm((f) => ({ ...f, modelName, year: model ? String(model.launchYear) : "" }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.brand) return setFormError("Select a brand.");
    if (!form.modelName) return setFormError("Select a model.");
    if (!form.year) return setFormError("Select a release year.");

    setSaving(true);
    setFormError(null);
    const body = JSON.stringify({ brandKey: form.brand, modelName: form.modelName, year: Number(form.year) });
    try {
      if (modalMode === "edit") {
        await apiFetch(`/admin/vehicles/${editingId}`, {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
          body,
        });
        closeModal();
        await loadVehicles();
      } else {
        const created = await apiFetch("/admin/vehicles", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body,
        });
        // Auto-fill the 4 photo slots from the local vehicle-images catalogue
        // when this model has a matching entry — no manual upload needed.
        // Non-fatal: the vehicle is already created, so an images hiccup
        // shouldn't surface as a failed "add vehicle" to the admin.
        const images = vehicleImages[form.modelName];
        if (images && created?._id) {
          try {
            await apiFetch(`/admin/vehicles/${created._id}/images`, {
              method: "PATCH",
              headers: { Authorization: `Bearer ${token}` },
              body: JSON.stringify({ images }),
            });
          } catch (imgErr) {
            console.error("Couldn't auto-fill vehicle images:", imgErr.message);
          }
        }
        closeModal();
        if (page !== 1) {
          setPage(1);
        } else {
          await loadVehicles();
        }
      }
      loadStats();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(v) {
    if (!window.confirm(`Remove "${v.name}" from the master catalogue?`)) return;
    setDeletingId(v._id);
    try {
      await apiFetch(`/admin/vehicles/${v._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (vehicles.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await loadVehicles();
      }
      loadStats();
    } catch (err) {
      setListError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  const categoryCounts = stats?.categoryCounts || {};

  return (
    <div>
      <div className="vh-header">
        <div>
          <div className="vh-header__eyebrow">
            <Icon name="checkCircle" size={14} />
            HQ Fleet Master Database
          </div>
          <h1>Master Vehicle Catalogue</h1>
          <p>Central fleet specifications available to all registered partner rental shops.</p>
        </div>
        <div className="vh-stat-pills">
          <div className="vh-stat-pill">
            <div className="vh-stat-pill__icon" style={{ background: "#e1e8fd", color: "#0034a8" }}>
              <Icon name="twoWheeler" size={18} />
            </div>
            <div>
              <div className="vh-stat-pill__label">Approved Models</div>
              <div className="vh-stat-pill__value">{stats ? `${stats.approvedModels} SKUs` : "..."}</div>
            </div>
          </div>
          <div className="vh-stat-pill">
            <div className="vh-stat-pill__icon" style={{ background: "#dcfce3", color: "#004c1d" }}>
              <Icon name="storefront" size={18} />
            </div>
            <div>
              <div className="vh-stat-pill__label">Hub Adoption</div>
              <div className="vh-stat-pill__value">{stats ? `${stats.hubAdoptionShops} Shops` : "..."}</div>
            </div>
          </div>
          <div className="vh-stat-pill">
            <div className="vh-stat-pill__icon" style={{ background: "#e9edff", color: "#11308b" }}>
              <Icon name="bolt" size={18} />
            </div>
            <div>
              <div className="vh-stat-pill__label">EV Fleet Share</div>
              <div className="vh-stat-pill__value">{stats ? `${stats.evFleetSharePercent}%` : "..."}</div>
            </div>
          </div>
        </div>
      </div>

      {listError && (
        <div className="vh-error" style={{ marginBottom: 16 }}>
          {listError}
        </div>
      )}

      <div className="vh-toolbar">
        <div className="vh-toolbar__row">
          <div className="vh-search">
            <Icon name="search" size={18} />
            <input
              placeholder="Search vehicle model, brand, or spec..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <div className="vh-toolbar__actions">
            <div className="vh-view-toggle">
              <button className={view === "table" ? "vh-view-btn vh-view-btn--active" : "vh-view-btn"} onClick={() => setView("table")}>
                <Icon name="tableRows" size={16} />
                Table
              </button>
              <button className={view === "grid" ? "vh-view-btn vh-view-btn--active" : "vh-view-btn"} onClick={() => setView("grid")}>
                <Icon name="gridView" size={16} />
                Grid
              </button>
            </div>
            <button className="vh-add-btn" onClick={openAddModal}>
              <Icon name="addCircle" size={18} />
              Add Vehicle
            </button>
          </div>
        </div>

        <div className="vh-chip-row">
          <button className={categoryFilter === "all" ? "vh-chip vh-chip--active" : "vh-chip"} onClick={() => setCategoryFilter("all")}>
            All ({stats?.approvedModels ?? 0})
          </button>
          {CATEGORIES.map((c) => (
            <button
              key={c}
              className={categoryFilter === c ? "vh-chip vh-chip--active" : "vh-chip"}
              onClick={() => setCategoryFilter(c)}
            >
              {c} ({categoryCounts[c] || 0})
            </button>
          ))}
        </div>
      </div>

      {view === "table" ? (
        <div className="vh-table-card">
          <div className="vh-table-scroll">
            <table className="vh-table">
              <thead>
                <tr>
                  <th>Model &amp; Brand</th>
                  <th>Category</th>
                  <th>Displacement / Battery</th>
                  <th>Transmission</th>
                  <th>Year</th>
                  <th>Partner Fleet Reach</th>
                  <th className="vh-table__actions-head">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={7} className="vh-empty-cell">
                      Loading vehicles...
                    </td>
                  </tr>
                ) : vehicles.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="vh-empty-cell">
                      No vehicles match this filter.
                    </td>
                  </tr>
                ) : (
                  vehicles.map((v) => (
                    <tr key={v._id}>
                      <td data-label="Model & Brand">
                        <div className="vh-model-cell">
                          <div className="vh-thumb">
                            {v.images?.[0] ? (
                              <img src={v.images[0]} alt={v.name} className="vh-thumb__img" />
                            ) : (
                              <Icon name={v.category === "E-Bike" ? "bolt" : "twoWheeler"} size={22} color="#3f58b2" />
                            )}
                          </div>
                          <div>
                            <div className="vh-model-name">
                              {v.name}
                              {v.badge === "verified" && <Icon name="checkCircle" size={13} color="#0034a8" />}
                              {v.badge === "fastCharge" && <span className="vh-badge-chip">Fast Charge</span>}
                              {v.badge === "speed" && <Icon name="gauge" size={14} color="#3f58b2" />}
                            </div>
                            <div className="vh-model-brand">{v.brand}</div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Category">
                        <span className="vh-category-badge" style={{ background: CATEGORY_STYLE[v.category].bg, color: CATEGORY_STYLE[v.category].color }}>
                          {v.category}
                        </span>
                      </td>
                      <td data-label="Displacement / Battery">
                        <div className="vh-spec-main">{v.spec}</div>
                        <div className="vh-spec-sub">{v.specSub}</div>
                      </td>
                      <td data-label="Transmission">
                        <div className="vh-spec-main">{v.transmission}</div>
                        <div className="vh-spec-sub">{v.transmissionSub}</div>
                      </td>
                      <td data-label="Year">{v.year}</td>
                      <td data-label="Partner Fleet Reach">
                        <div className="vh-reach-label">
                          <Icon name="storefront" size={14} />
                          {v.shops.length} {v.shops.length === 1 ? "Shop" : "Shops"} listing this
                        </div>
                        <div className="vh-reach-bar">
                          <div className="vh-reach-bar__fill" style={{ width: `${Math.min(v.shops.length * 20, 100)}%` }} />
                        </div>
                      </td>
                      <td data-label="Actions">
                        <div className="vh-row-actions">
                          <button className="vh-icon-btn" title="Photos">
                            <Icon name="photoLibrary" size={16} />
                            <span className="vh-icon-btn__count">{v.images.filter(Boolean).length}</span>
                          </button>
                          <button className="vh-icon-btn" title="Edit" onClick={() => openEditModal(v)}>
                            <Icon name="pencil" size={16} />
                          </button>
                          <button
                            className="vh-icon-btn vh-icon-btn--danger"
                            title="Remove"
                            disabled={deletingId === v._id}
                            onClick={() => handleDelete(v)}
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

          <div className="vh-footer">
            <div>
              Showing <strong>{vehicles.length}</strong> of <strong>{total}</strong> master models
            </div>
            {totalPages > 1 && (
              <div className="vh-pagination__pages">
                <button className="vh-pagination__arrow" disabled={page <= 1} onClick={() => setPage((p) => Math.max(p - 1, 1))}>
                  <Icon name="chevronLeft" size={16} />
                </button>
                {getPageList(page, totalPages).map((item, i) =>
                  item === "..." ? (
                    <span className="vh-pagination__ellipsis" key={`e-${i}`}>
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      className={item === page ? "vh-pagination__num vh-pagination__num--active" : "vh-pagination__num"}
                      onClick={() => setPage(item)}
                    >
                      {item}
                    </button>
                  ),
                )}
                <button className="vh-pagination__arrow" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(p + 1, totalPages))}>
                  <Icon name="chevronRight" size={16} />
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="vh-grid">
            {loading ? (
              <div className="vh-empty-cell">Loading vehicles...</div>
            ) : vehicles.length === 0 ? (
              <div className="vh-empty-cell">No vehicles match this filter.</div>
            ) : (
              vehicles.map((v) => (
                <div className="vh-card" key={v._id}>
                  <div className="vh-card__top">
                    <span className="vh-category-badge" style={{ background: CATEGORY_STYLE[v.category].bg, color: CATEGORY_STYLE[v.category].color }}>
                      {v.category}
                    </span>
                    <span className="vh-card__year">MY {v.year}</span>
                  </div>
                  <div className="vh-card__thumb">
                    {v.images?.[0] ? (
                      <img src={v.images[0]} alt={v.name} className="vh-card__thumb-img" />
                    ) : (
                      <Icon name={v.category === "E-Bike" ? "bolt" : "twoWheeler"} size={48} color="#3f58b2" />
                    )}
                  </div>
                  <div className="vh-card__brand">{v.brand}</div>
                  <h3 className="vh-card__name">{v.name}</h3>
                  <div className="vh-card__specs">
                    <div>
                      <div className="vh-spec-label">Displacement / Battery</div>
                      <div className="vh-spec-val">{v.spec}</div>
                    </div>
                    <div>
                      <div className="vh-spec-label">Transmission</div>
                      <div className="vh-spec-val">{v.transmission}</div>
                    </div>
                  </div>
                  <div className="vh-card__footer">
                    <div className="vh-reach-label">
                      <Icon name="storefront" size={14} />
                      {v.shops.length} {v.shops.length === 1 ? "Shop" : "Shops"}
                    </div>
                    <div className="vh-row-actions">
                      <button className="vh-icon-btn" title="Photos">
                        <Icon name="photoLibrary" size={16} />
                      </button>
                      <button className="vh-icon-btn" title="Edit" onClick={() => openEditModal(v)}>
                        <Icon name="pencil" size={16} />
                      </button>
                      <button
                        className="vh-icon-btn vh-icon-btn--danger"
                        title="Remove"
                        disabled={deletingId === v._id}
                        onClick={() => handleDelete(v)}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="vh-footer vh-footer--standalone">
            <div>
              Showing <strong>{vehicles.length}</strong> of <strong>{total}</strong> master models
            </div>
            {totalPages > 1 && (
              <div className="vh-pagination__pages">
                <button className="vh-pagination__arrow" disabled={page <= 1} onClick={() => setPage((p) => Math.max(p - 1, 1))}>
                  <Icon name="chevronLeft" size={16} />
                </button>
                {getPageList(page, totalPages).map((item, i) =>
                  item === "..." ? (
                    <span className="vh-pagination__ellipsis" key={`e-${i}`}>
                      …
                    </span>
                  ) : (
                    <button
                      key={item}
                      className={item === page ? "vh-pagination__num vh-pagination__num--active" : "vh-pagination__num"}
                      onClick={() => setPage(item)}
                    >
                      {item}
                    </button>
                  ),
                )}
                <button className="vh-pagination__arrow" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(p + 1, totalPages))}>
                  <Icon name="chevronRight" size={16} />
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {modalMode && (
        <div className="vh-modal-overlay" onClick={closeModal}>
          <div className="vh-modal" onClick={(e) => e.stopPropagation()}>
            <div className="vh-modal__header">
              <div>
                <span className="vh-modal__eyebrow">Master Catalogue</span>
                <h2 className="vh-modal__title">{modalMode === "edit" ? "Edit Vehicle" : "Add Vehicle to Master List"}</h2>
              </div>
              <button className="vh-modal__close" onClick={closeModal}>
                <Icon name="close" size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {formError && <div className="vh-error">{formError}</div>}

              <div className="vh-modal__grid">
                <div>
                  <label>Brand</label>
                  <div className="vh-modal__select-wrap">
                    <select value={form.brand} onChange={(e) => handleBrandChange(e.target.value)}>
                      <option value="">Select a brand</option>
                      {BRANDS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                    <Icon name="expandMore" size={18} />
                  </div>
                </div>
                <div>
                  <label>Model</label>
                  <div className="vh-modal__select-wrap">
                    <select value={form.modelName} onChange={(e) => handleModelChange(e.target.value)} disabled={!form.brand}>
                      <option value="">{form.brand ? "Select a model" : "Select a brand first"}</option>
                      {modelsForBrand.map((m) => (
                        <option key={m.name} value={m.name}>
                          {m.name}
                        </option>
                      ))}
                    </select>
                    <Icon name="expandMore" size={18} />
                  </div>
                </div>
                <div>
                  <label>Release Year</label>
                  <div className="vh-modal__select-wrap">
                    <select value={form.year} onChange={(e) => setForm((f) => ({ ...f, year: e.target.value }))} disabled={!form.modelName}>
                      <option value="">Select a year</option>
                      {YEAR_OPTIONS.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                    <Icon name="expandMore" size={18} />
                  </div>
                </div>
              </div>

              {selectedModel && (
                <div className="vh-modal__preview">
                  <div className="vh-modal__preview-title">Auto-filled from the vehicle catalogue</div>
                  <div className="vh-modal__preview-grid">
                    <div>
                      <div className="vh-spec-label">Category</div>
                      <div className="vh-spec-val">{selectedModel.category}</div>
                    </div>
                    <div>
                      <div className="vh-spec-label">Displacement / Battery</div>
                      <div className="vh-spec-val">{selectedModel.spec}</div>
                    </div>
                    <div>
                      <div className="vh-spec-label">Transmission</div>
                      <div className="vh-spec-val">{selectedModel.transmission}</div>
                    </div>
                    <div>
                      <div className="vh-spec-label">Manufacturer</div>
                      <div className="vh-spec-val">{vehicleCatalog[form.brand].fullName}</div>
                    </div>
                  </div>
                </div>
              )}

              <div className="vh-modal__footer">
                <button type="button" className="vh-modal__cancel-btn" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="vh-modal__save-btn" disabled={saving}>
                  <Icon name="checkCircle" size={18} color="#FFFFFF" />
                  {saving ? "Saving..." : modalMode === "edit" ? "Save Changes" : "Save to Catalogue"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
