import { useEffect, useState } from "react";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import { getPageList } from "../../utils/pagination";
import "../../styles/admin-shop-owners-page.css";

const PHONE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAGE_SIZE = 10;

const AVATAR_COLORS = ["#0034A8", "#3F58B2", "#004C1D", "#869EFD", "#BA1A1A", "#7C4A00"];

function initialsFor(name) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
}

function colorFor(id) {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) % AVATAR_COLORS.length;
  return AVATAR_COLORS[hash];
}

export default function AdminShopOwners() {
  const token = localStorage.getItem("accessToken");

  const [owners, setOwners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("desc"); // "desc" | "asc" — onboarding date

  const [stats, setStats] = useState(null);

  const [shops, setShops] = useState([]);

  const [modalMode, setModalMode] = useState(null); // null | "add" | "edit"
  const [editingId, setEditingId] = useState(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [shopId, setShopId] = useState("");
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);

  const [deletingId, setDeletingId] = useState(null);

  // Debounce search.
  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [search]);

  useEffect(() => {
    loadOwners();
  }, [page, search, sortOrder]);

  useEffect(() => {
    loadStats();
    loadShops();
  }, []);

  async function loadOwners() {
    setLoading(true);
    setListError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
        sort: `createdAt:${sortOrder}`,
      });
      if (search) params.set("search", search);
      const data = await apiFetch(`/admin/shop-owners?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setOwners(data.items);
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
      const data = await apiFetch("/admin/stats/customers", { headers: { Authorization: `Bearer ${token}` } });
      setStats(data);
    } catch {
      // Non-critical — the page still works without the stat card populated.
    }
  }

  async function loadShops() {
    try {
      const data = await apiFetch("/admin/locations?page=1&limit=100", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setShops(data.items);
    } catch {
      // Handled inline — the modal will just show an empty shop list.
    }
  }

  function openAddModal() {
    setModalMode("add");
    setEditingId(null);
    setFullName("");
    setPhone("");
    setEmail("");
    setShopId(shops[0]?._id || "");
    setFormError(null);
  }

  function openEditModal(owner) {
    setModalMode("edit");
    setEditingId(owner._id);
    setFullName(owner.name || "");
    setPhone(owner.phone || "");
    setEmail(owner.email || "");
    setShopId(owner.shopId?._id || "");
    setFormError(null);
  }

  function closeModal() {
    setModalMode(null);
    setEditingId(null);
  }

  function toggleSort() {
    setPage(1);
    setSortOrder((prev) => (prev === "desc" ? "asc" : "desc"));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!fullName.trim()) return setFormError("Enter the owner's full name.");
    if (!PHONE_REGEX.test(phone)) return setFormError("Enter a valid 10-digit mobile number.");
    if (email && !EMAIL_REGEX.test(email)) return setFormError("Enter a valid email address.");
    if (!shopId) return setFormError("Select a shop hub.");

    setSaving(true);
    setFormError(null);
    const body = JSON.stringify({ fullName: fullName.trim(), phone, email: email.trim() || "", shopId });
    try {
      if (modalMode === "edit") {
        await apiFetch(`/admin/shop-owners/${editingId}`, {
          method: "PATCH",
          headers: { Authorization: `Bearer ${token}` },
          body,
        });
        closeModal();
        await loadOwners();
      } else {
        await apiFetch("/admin/shop-owners", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body,
        });
        closeModal();
        if (page !== 1) {
          setPage(1);
        } else {
          await loadOwners();
        }
        loadStats();
      }
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(owner) {
    if (!window.confirm(`Delete "${owner.name}"? This can't be undone.`)) return;
    setDeletingId(owner._id);
    try {
      await apiFetch(`/admin/shop-owners/${owner._id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (owners.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        await loadOwners();
      }
    } catch (err) {
      setListError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  const weeklyChange = stats?.weeklyChange ?? 0;
  const isPositiveTrend = weeklyChange >= 0;

  return (
    <div>
      <div className="so-header">
        <div>
          <div className="so-header__eyebrow">
            <span className="so-eyebrow-badge">Shop Owners Directory</span>
            <span className="so-eyebrow-secondary">Region: Pan-India</span>
          </div>
          <h1>Shop Owners</h1>
          <p>Manage operator login credentials, store assignments, verification, and access controls.</p>
        </div>
        <button className="so-create-btn" onClick={openAddModal}>
          <Icon name="badge" size={18} />
          Create Shop Owner ID
        </button>
      </div>

      <div className="so-stat-card">
        <div>
          <div className="so-stat-card__label">Active Customers</div>
          <div className="so-stat-card__value">{stats ? stats.total.toLocaleString("en-IN") : "..."}</div>
          {stats && (
            <div className="so-stat-card__trend" style={{ color: isPositiveTrend ? "#004c1d" : "#ba1a1a" }}>
              <Icon name={isPositiveTrend ? "trendingUp" : "trendingDown"} size={13} />
              {isPositiveTrend ? "+" : ""}
              {weeklyChange} vs last week
            </div>
          )}
        </div>
        <div className="so-stat-card__icon">
          <Icon name="user" size={22} />
        </div>
      </div>

      {listError && (
        <div className="so-error" style={{ marginBottom: 16 }}>
          {listError}
        </div>
      )}

      <div className="so-toolbar">
        <div className="so-search">
          <Icon name="search" size={18} />
          <input
            placeholder="Search owner by name or phone..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
      </div>

      <div className="so-table-card">
        <div className="so-table-scroll">
          <table className="so-table">
            <thead>
              <tr>
                <th>Owner Name</th>
                <th>Phone (Login ID)</th>
                <th>Assigned Shop</th>
                <th>
                  <button
                    type="button"
                    className="so-sort-btn"
                    onClick={toggleSort}
                    aria-label={`Sort by onboarding date, currently ${sortOrder === "desc" ? "newest first" : "oldest first"}`}
                  >
                    Onboarding
                    <Icon
                      name="expandMore"
                      size={14}
                      style={{ transform: sortOrder === "asc" ? "rotate(180deg)" : "none" }}
                    />
                  </button>
                </th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "#747686", padding: "32px 16px" }}>
                    Loading shop owners...
                  </td>
                </tr>
              ) : owners.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: "center", color: "#747686", padding: "32px 16px" }}>
                    No shop owners match this search.
                  </td>
                </tr>
              ) : (
                owners.map((owner) => (
                  <tr key={owner._id}>
                    <td>
                      <div className="so-owner-cell">
                        <div className="so-avatar" style={{ background: colorFor(owner._id) }}>
                          {initialsFor(owner.name || owner.phone)}
                        </div>
                        <div>
                          <div className="so-owner-name">{owner.name || "—"}</div>
                          <div className="so-owner-role">Shop Owner</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="so-mobile-label">Phone (Login ID)</span>
                      <div className="so-phone-cell">
                        <span className="so-phone-value">+91 {owner.phone}</span>
                        <span className="so-login-badge">
                          <Icon name="key" size={11} />
                          Primary Login ID
                        </span>
                      </div>
                    </td>
                    <td>
                      <span className="so-mobile-label">Assigned Shop</span>
                      {owner.shopId ? (
                        <div className="so-shop-cell">
                          <Icon name="storefront" size={16} color="#0034A8" />
                          <div>
                            <div className="so-shop-name">{owner.shopId.shopName}</div>
                            <div className="so-shop-meta">
                              {owner.shopId.city}, {owner.shopId.state}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <span style={{ color: "#747686" }}>Unassigned</span>
                      )}
                    </td>
                    <td className="so-date-cell">
                      <span className="so-mobile-label">Onboarding</span>
                      {new Date(owner.createdAt).toLocaleDateString("en-IN")}
                    </td>
                    <td>
                      <span className="so-mobile-label">Actions</span>
                      <div className="so-row-actions">
                        <button className="so-icon-btn" title="Edit" onClick={() => openEditModal(owner)}>
                          <Icon name="pencil" size={16} />
                        </button>
                        <button
                          className="so-icon-btn so-icon-btn--danger"
                          title="Delete"
                          disabled={deletingId === owner._id}
                          onClick={() => handleDelete(owner)}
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
      </div>

      {!loading && totalPages > 1 && (
        <div className="so-pagination">
          <div className="so-pagination__summary">
            Showing{" "}
            <strong>
              {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, total)}
            </strong>{" "}
            of <strong>{total.toLocaleString("en-IN")}</strong> registered operators
          </div>
          <div className="so-pagination__pages">
            <button
              className="so-pagination__arrow"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              aria-label="Previous page"
            >
              <Icon name="chevronLeft" size={16} />
            </button>
            {getPageList(page, totalPages).map((item, i) =>
              item === "..." ? (
                <span className="so-pagination__ellipsis" key={`ellipsis-${i}`}>
                  …
                </span>
              ) : (
                <button
                  key={item}
                  className={`so-pagination__num ${item === page ? "so-pagination__num--active" : ""}`}
                  onClick={() => setPage(item)}
                >
                  {item}
                </button>
              ),
            )}
            <button
              className="so-pagination__arrow"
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
        <div className="so-modal-overlay" onClick={closeModal}>
          <div className="so-modal" onClick={(e) => e.stopPropagation()}>
            <div className="so-modal__header">
              <div className="so-modal__header-left">
                <div className="so-modal__icon">
                  <Icon name="badge" size={20} />
                </div>
                <div>
                  <h2 className="so-modal__title">
                    {modalMode === "edit" ? "Edit Shop Owner" : "Create Shop Owner ID"}
                  </h2>
                  <p className="so-modal__desc">
                    {modalMode === "edit"
                      ? "Update this partner's details or reassign their shop hub."
                      : "Register an authorized shop partner. The registered phone number will serve as their primary login credential."}
                  </p>
                </div>
              </div>
              <button className="so-modal__close" onClick={closeModal}>
                <Icon name="close" size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              {formError && <div className="so-error">{formError}</div>}

              <div className="so-modal__grid">
                <div className="so-modal__col">
                  <div>
                    <div className="so-field-label-row">
                      <span className="so-field-label">
                        Owner Full Name <span className="so-required">*</span>
                      </span>
                      <span className="so-field-hint">Per Government ID</span>
                    </div>
                    <div className="so-input-wrap">
                      <Icon name="user" size={16} />
                      <input
                        type="text"
                        placeholder="e.g. Rohan Sharma"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="so-field-label-row">
                      <span className="so-field-label">
                        Phone Number (Login ID) <span className="so-required">*</span>
                      </span>
                      <span className="so-field-hint so-field-hint--live">
                        <Icon name="send" size={11} />
                        SMS OTP Enabled
                      </span>
                    </div>
                    <div className="so-input-wrap">
                      <Icon name="phone" size={16} />
                      <input
                        type="tel"
                        placeholder="98234 88990"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                      />
                    </div>
                    <p className="so-field-note">
                      <Icon name="alert" size={13} />
                      This phone becomes the login for the Shop Owner portal.
                    </p>
                  </div>

                  <div>
                    <div className="so-field-label-row">
                      <span className="so-field-label">Email Address (Optional)</span>
                    </div>
                    <div className="so-input-wrap">
                      <Icon name="mail" size={16} />
                      <input
                        type="email"
                        placeholder="owner@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                    <p className="so-field-note" style={{ color: "#747686" }}>
                      Used solely for monthly revenue statements and audit logs.
                    </p>
                  </div>
                </div>

                <div className="so-modal__col">
                  <div>
                    <div className="so-field-label-row">
                      <span className="so-field-label">
                        Assign Shop Hub <span className="so-required">*</span>
                      </span>
                    </div>
                    <div className="so-input-wrap">
                      <Icon name="storefront" size={16} />
                      <select value={shopId} onChange={(e) => setShopId(e.target.value)}>
                        <option value="">Select a shop hub</option>
                        {shops.map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.shopName} ({s.city})
                          </option>
                        ))}
                      </select>
                      <Icon name="expandMore" size={16} className="so-input-wrap__chevron" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="so-modal__footer">
                <button type="button" className="so-modal__cancel-btn" onClick={closeModal}>
                  Cancel
                </button>
                <button type="submit" className="so-modal__save-btn" disabled={saving}>
                  <Icon name="lock" size={18} color="#FFFFFF" />
                  {saving ? "Saving..." : modalMode === "edit" ? "Save Changes" : "Create Owner ID & Send Credentials"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
