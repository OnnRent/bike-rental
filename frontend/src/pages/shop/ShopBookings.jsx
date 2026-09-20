import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import { DateTimePicker } from "../../components/DateTimePicker";
import "../../styles/shop-bookings-page.css";

const CATEGORY_STYLE = {
  Scooter: { bg: "#e1e8fd", color: "#0034a8" },
  "Cruiser / Geared": { bg: "#dce1ff", color: "#3f58b2" },
  "E-Bike": { bg: "#dcfce3", color: "#004c1d" },
  Premium: { bg: "#e9edff", color: "#11308b" },
};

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

const STATUS_STYLE = {
  Confirmed: { bg: "#e9edff", color: "#0034a8", dot: "#0034a8" },
  Active: { bg: "#dcfce3", color: "#004c1d", dot: "#62df7d" },
  "Due Return": { bg: "#dce1ff", color: "#243f99", dot: "#243f99" },
  Completed: { bg: "#f1f3ff", color: "#747686", dot: "#747686" },
};

const TABS = ["All", "Upcoming", "Active", "Completed"];

// Upcoming/Active/Completed tabs each show one fixed action for every row.
// "All" mixes all statuses, so it falls back to a per-booking status check.
function actionLabelFor(tab, status) {
  if (tab === "Upcoming") return "Start pickup";
  if (tab === "Active") return "Start return";
  if (tab === "Completed") return "View detail";
  if (status === "Confirmed") return "Start pickup";
  if (status === "Due Return") return "Start return";
  return "View detail";
}

function formatWindow(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) + ", " + d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}
function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

// Maps a raw Booking document (backend/models/Booking.js) to the row shape
// this table renders. "Verified" reuses pickup.licenseVerified — accurate
// pre-pickup (always false, since it's only set at pickup) and post-pickup.
function toRow(b) {
  const now = new Date();
  const pickupAt = new Date(b.pickupAt);
  const returnAt = new Date(b.returnAt);
  const overdue = b.status === "active" && returnAt < now;
  const durationDays = Math.max(1, Math.round((returnAt - pickupAt) / (1000 * 60 * 60 * 24)));

  let status = "Confirmed";
  if (b.status === "active") status = overdue || isSameDay(returnAt, now) ? "Due Return" : "Active";
  else if (b.status === "completed") status = "Completed";

  const paid = b.payment?.status === "paid";
  return {
    id: b._id,
    renter: b.userSnapshot?.name || "—",
    phone: b.userSnapshot?.phone || "—",
    verified: Boolean(b.pickup?.licenseVerified),
    vehicle: b.vehicleSnapshot?.name || "—",
    plate: b.vehicleSnapshot?.plate,
    vehicleNote: b.vehicleSnapshot?.spec || b.vehicleSnapshot?.category,
    ev: b.vehicleSnapshot?.category === "E-Bike",
    pickup: formatWindow(b.pickupAt),
    pickupNote: b.pickup?.completedAt ? "Handover completed" : "Awaiting pickup",
    pickupBadge: isSameDay(pickupAt, now) ? "TODAY" : null,
    dropoff: formatWindow(b.returnAt),
    dropoffNote: overdue
      ? `Overdue by ${Math.max(1, Math.round((now - returnAt) / (1000 * 60)))}m`
      : b.status === "completed"
        ? "Returned"
        : `${durationDays} day${durationDays > 1 ? "s" : ""} duration`,
    overdue,
    amount: `₹${(b.pricing?.estimatedAmount || 0).toLocaleString("en-IN")}`,
    amountNote: paid ? "Paid online" : b.payment?.method === "cash" ? "Paid in cash" : "Pay on pickup",
    amountTone: paid || b.payment?.method === "cash" ? "good" : "neutral",
    status,
  };
}

const DATE_PRESETS = ["Today", "Tomorrow", "This Weekend"];

function startOfDayLocal(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}
function endOfDayLocal(d) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}
function formatDay(d) {
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

// Independent from the status tabs — this is purely a pickupAt window.
// "This Weekend" is the upcoming Sat–Sun (today itself if today is already
// Sat/Sun).
function computePresetRange(preset) {
  const now = new Date();
  if (preset === "Today") {
    return { from: startOfDayLocal(now), to: endOfDayLocal(now) };
  }
  if (preset === "Tomorrow") {
    const t = new Date(now);
    t.setDate(t.getDate() + 1);
    return { from: startOfDayLocal(t), to: endOfDayLocal(t) };
  }
  if (preset === "This Weekend") {
    const day = now.getDay(); // 0 = Sun, 6 = Sat
    if (day === 0) {
      // Sunday — Saturday's already gone, so "this weekend" is just today.
      return { from: startOfDayLocal(now), to: endOfDayLocal(now) };
    }
    const satOffset = 6 - day; // 0 if today is Saturday
    const sat = new Date(now);
    sat.setDate(sat.getDate() + satOffset);
    const sun = new Date(sat);
    sun.setDate(sat.getDate() + 1);
    return { from: startOfDayLocal(sat), to: endOfDayLocal(sun) };
  }
  return null;
}

// Rounds up to the next 30-minute mark and formats for <input type="datetime-local">.
function toDatetimeLocal(date) {
  const d = new Date(date);
  const offsetMs = d.getTimezoneOffset() * 60 * 1000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}
function defaultPickup() {
  const d = new Date();
  d.setMinutes(Math.ceil(d.getMinutes() / 30) * 30, 0, 0);
  return toDatetimeLocal(d);
}
// Drop-off time is always fixed at 7:00 AM — only the date is user-chosen,
// same as the customer-facing search on Home.jsx.
const RETURN_HOUR = 7;
const RETURN_MINUTE = 0;

function defaultReturn(pickupLocal) {
  const d = new Date(pickupLocal);
  d.setDate(d.getDate() + 1);
  d.setHours(RETURN_HOUR, RETURN_MINUTE, 0, 0);
  return toDatetimeLocal(d);
}

export default function ShopBookings() {
  const navigate = useNavigate();
  const token = localStorage.getItem("accessToken");
  const [tab, setTab] = useState("All");
  const [preset, setPreset] = useState(null);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState(null);
  const [tabCounts, setTabCounts] = useState({ All: 0, Upcoming: 0, Active: 0, Completed: 0 });

  const filtered = useMemo(() => bookings.map(toRow), [bookings]);
  const dateRange = useMemo(() => computePresetRange(preset), [preset]);

  // Clicking an already-active preset clears it back to "all dates".
  function togglePreset(p) {
    setPreset((cur) => (cur === p ? null : p));
  }

  useEffect(() => {
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    setPage(1);
  }, [tab, search, pageSize, preset]);

  useEffect(() => {
    async function loadBookings() {
      setLoading(true);
      setListError(null);
      try {
        const params = new URLSearchParams({ tab: tab.toLowerCase(), page: String(page), limit: String(pageSize) });
        if (search) params.set("search", search);
        if (dateRange) {
          params.set("pickupFrom", dateRange.from.toISOString());
          params.set("pickupTo", dateRange.to.toISOString());
        }
        const data = await apiFetch(`/bookings?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` } });
        setBookings(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
      } catch (err) {
        setListError(err.message);
      } finally {
        setLoading(false);
      }
    }
    loadBookings();
  }, [tab, search, page, pageSize, dateRange]);

  useEffect(() => {
    async function loadTabCounts() {
      const tabs = ["all", "upcoming", "active", "completed"];
      const params = (t) => {
        const p = new URLSearchParams({ tab: t, page: "1", limit: "1" });
        if (search) p.set("search", search);
        if (dateRange) {
          p.set("pickupFrom", dateRange.from.toISOString());
          p.set("pickupTo", dateRange.to.toISOString());
        }
        return p.toString();
      };
      const results = await Promise.allSettled(
        tabs.map((t) => apiFetch(`/bookings?${params(t)}`, { headers: { Authorization: `Bearer ${token}` } })),
      );
      setTabCounts({
        All: results[0].status === "fulfilled" ? results[0].value.total : 0,
        Upcoming: results[1].status === "fulfilled" ? results[1].value.total : 0,
        Active: results[2].status === "fulfilled" ? results[2].value.total : 0,
        Completed: results[3].status === "fulfilled" ? results[3].value.total : 0,
      });
    }
    loadTabCounts();
  }, [search, dateRange]);

  useEffect(() => {
    async function loadStats() {
      try {
        const data = await apiFetch("/bookings/stats", { headers: { Authorization: `Bearer ${token}` } });
        setStats(data);
      } catch {
        // Non-critical — the stat cards just show 0s if this fails.
      }
    }
    loadStats();
  }, []);

  // Walk-in Rent modal
  const [walkInOpen, setWalkInOpen] = useState(false);
  const [fleetSearchInput, setFleetSearchInput] = useState("");
  const [fleetSearch, setFleetSearch] = useState("");
  const [pickupAt, setPickupAt] = useState(defaultPickup());
  const [returnAt, setReturnAt] = useState(defaultReturn(defaultPickup()));
  const [fleetItems, setFleetItems] = useState([]);
  const [fleetLoading, setFleetLoading] = useState(false);
  const [fleetError, setFleetError] = useState(null);
  const [selectedFleetId, setSelectedFleetId] = useState(null);

  useEffect(() => {
    const t = setTimeout(() => setFleetSearch(fleetSearchInput), 300);
    return () => clearTimeout(t);
  }, [fleetSearchInput]);

  const windowValid = pickupAt && returnAt && new Date(returnAt) > new Date(pickupAt);

  // Moving pickup past the current return would otherwise leave a
  // return < pickup window silently selectable — push return forward by the
  // same amount so the duration already chosen is kept.
  function handlePickupChange(nextPickup) {
    setPickupAt(nextPickup);
    if (new Date(returnAt) <= new Date(nextPickup)) {
      const preservedDurationMs = Math.max(new Date(returnAt) - new Date(pickupAt), 4 * 60 * 60 * 1000);
      const nextReturn = new Date(new Date(nextPickup).getTime() + preservedDurationMs);
      nextReturn.setHours(RETURN_HOUR, RETURN_MINUTE, 0, 0);
      // Forcing the fixed 7 AM drop-off time can land it back at/before the
      // new pickup on the same day — bump a day forward when that happens.
      if (nextReturn <= new Date(nextPickup)) nextReturn.setDate(nextReturn.getDate() + 1);
      setReturnAt(toDatetimeLocal(nextReturn));
    }
  }

  useEffect(() => {
    if (!walkInOpen || !windowValid) return;
    loadFleet();
  }, [walkInOpen, fleetSearch, pickupAt, returnAt]);

  async function loadFleet() {
    setFleetLoading(true);
    setFleetError(null);
    setSelectedFleetId(null);
    try {
      const params = new URLSearchParams({
        pickupAt: new Date(pickupAt).toISOString(),
        returnAt: new Date(returnAt).toISOString(),
      });
      if (fleetSearch) params.set("search", fleetSearch);
      const data = await apiFetch(`/bookings/availability?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setFleetItems(data.items);
    } catch (err) {
      setFleetError(err.message);
    } finally {
      setFleetLoading(false);
    }
  }

  function openWalkInModal() {
    setWalkInOpen(true);
    setSelectedFleetId(null);
    setFleetSearchInput("");
    setFleetSearch("");
    const p = defaultPickup();
    setPickupAt(p);
    setReturnAt(defaultReturn(p));
  }
  function closeWalkInModal() {
    setWalkInOpen(false);
    setSelectedFleetId(null);
  }

  const selectedFleetVehicle = fleetItems.find((v) => v._id === selectedFleetId) || null;

  function handleStartWalkIn() {
    if (!selectedFleetVehicle) return;
    const vehicle = selectedFleetVehicle;
    closeWalkInModal();
    navigate("/shop/walkin/user-details", { state: { vehicle, pickupAt, returnAt } });
  }

  return (
    <div className="sb-page">
      <div className="sb-stats-grid">
        <div className="sb-stat-card">
          <div className="sb-stat-card__text">
            <span className="sb-stat-card__label">Total Bookings</span>
            <div className="sb-stat-card__value-row">
              <span className="sb-stat-card__value">{stats?.totalBookings?.value ?? "—"}</span>
              {stats && (
                <span className="sb-stat-card__trend">
                  <Icon name={stats.totalBookings.trendPercent < 0 ? "trendingDown" : "trendingUp"} size={13} />
                  {stats.totalBookings.trendPercent > 0 ? "+" : ""}
                  {stats.totalBookings.trendPercent}%
                </span>
              )}
            </div>
            <span className="sb-stat-card__sub">Across all fleet tiers</span>
          </div>
          <div className="sb-stat-card__icon">
            <Icon name="ticket" size={22} />
          </div>
        </div>

        <div className="sb-stat-card">
          <div className="sb-stat-card__text">
            <span className="sb-stat-card__label">Active Rentals</span>
            <div className="sb-stat-card__value-row">
              <span className="sb-stat-card__value">{stats?.activeRentals?.value ?? "—"}</span>
              <span className="sb-stat-card__sub-inline">on tarmac</span>
            </div>
            <span className="sb-stat-card__sub sb-stat-card__sub--live">
              <span className="sb-live-dot" />
              Live GPS tracking
            </span>
          </div>
          <div className="sb-stat-card__icon">
            <Icon name="twoWheeler" size={22} />
          </div>
        </div>

        <div className="sb-stat-card">
          <div className="sb-stat-card__text">
            <span className="sb-stat-card__label">Today's Pickups</span>
            <div className="sb-stat-card__value-row">
              <span className="sb-stat-card__value">{stats?.todaysPickups?.value ?? "—"}</span>
              <span className="sb-stat-card__sub-inline sb-stat-card__sub-inline--secondary">{stats?.todaysPickups?.completed ?? 0} completed</span>
            </div>
            <span className="sb-stat-card__sub">Your shop hub</span>
          </div>
          <div className="sb-stat-card__icon sb-stat-card__icon--secondary">
            <Icon name="key" size={22} />
          </div>
        </div>

        <div className="sb-stat-card">
          <div className="sb-stat-card__text">
            <span className="sb-stat-card__label">Pending Returns</span>
            <div className="sb-stat-card__value-row">
              <span className="sb-stat-card__value sb-stat-card__value--error">{stats?.pendingReturns?.value ?? "—"}</span>
              <span className="sb-stat-card__sub-inline sb-stat-card__sub-inline--error">{stats?.pendingReturns?.overdue ?? 0} overdue</span>
            </div>
            <span className="sb-stat-card__sub">Requires helmet check</span>
          </div>
          <div className="sb-stat-card__icon sb-stat-card__icon--error">
            <Icon name="assignmentReturn" size={22} />
          </div>
        </div>
      </div>

      <div className="sb-main-card">
        <div className="sb-controls">
          <div className="sb-controls__row">
            <div className="sb-controls__pickers">
              <div className="sb-picker">
                <Icon name="calendar" size={18} color="#0034A8" />
                <span>
                  {dateRange
                    ? dateRange.from.toDateString() === dateRange.to.toDateString()
                      ? formatDay(dateRange.from)
                      : `${formatDay(dateRange.from)} – ${formatDay(dateRange.to)}`
                    : "All dates"}
                </span>
              </div>
              <div className="sb-preset-row">
                {DATE_PRESETS.map((p) => (
                  <button key={p} className={preset === p ? "sb-preset sb-preset--active" : "sb-preset"} onClick={() => togglePreset(p)}>
                    {p}
                  </button>
                ))}
              </div>
            </div>
            <button className="sb-walkin-btn" onClick={openWalkInModal}>
              <Icon name="addCircle" size={18} />
              Walk-in Rent
            </button>
          </div>

          <div className="sb-controls__row sb-controls__row--secondary">
            <div className="sb-tabs">
              {TABS.map((t) => (
                <button key={t} className={tab === t ? "sb-tab sb-tab--active" : "sb-tab"} onClick={() => setTab(t)}>
                  {t}
                  <span className="sb-tab__count">{tabCounts[t]}</span>
                </button>
              ))}
            </div>
            <div className="sb-search">
              <Icon name="search" size={18} />
              <input placeholder="Search by user name or phone" value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
              {searchInput && (
                <button className="sb-search__clear" onClick={() => setSearchInput("")} title="Clear">
                  <Icon name="close" size={14} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="sb-table-scroll">
          <table className="sb-table">
            <thead>
              <tr>
                <th>Renter</th>
                <th>Vehicle &amp; Plate</th>
                <th>Pickup Schedule</th>
                <th>Drop-Off Schedule</th>
                <th>Amount</th>
                <th>Status</th>
                <th className="sb-table__actions-head">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="sb-empty-cell">
                    Loading bookings...
                  </td>
                </tr>
              ) : listError ? (
                <tr>
                  <td colSpan={7} className="sb-empty-cell">
                    Couldn't load bookings — {listError}
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="sb-empty-cell">
                    <div className="sb-empty-state">
                      <Icon name="twoWheeler" size={28} color="#747686" />
                      <div className="sb-empty-state__title">No bookings matching filter</div>
                      <p className="sb-empty-state__desc">Try clearing your search query or selecting a broader date range.</p>
                      <button className="sb-empty-state__reset" onClick={() => setSearchInput("")}>
                        Reset filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((b) => {
                  const statusStyle = STATUS_STYLE[b.status];
                  return (
                    <tr key={b.id}>
                      <td data-label="Renter">
                        <div className="sb-renter-cell">
                          <div className="sb-avatar" style={{ background: colorFor(b.id) }}>
                            {initialsFor(b.renter)}
                          </div>
                          <div>
                            <div className="sb-renter-name-row">
                              <span className="sb-renter-name">{b.renter}</span>
                              {b.verified ? (
                                <span className="sb-verified-badge">
                                  <Icon name="checkCircle" size={11} />
                                  Verified
                                </span>
                              ) : (
                                <span className="sb-unverified-badge">
                                  <Icon name="clock" size={11} />
                                  Not verified
                                </span>
                              )}
                            </div>
                            <div className="sb-renter-phone">{b.phone}</div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Vehicle & Plate">
                        <div className="sb-vehicle-cell">
                          <div className="sb-vehicle-thumb">
                            <Icon name={b.ev ? "bolt" : "twoWheeler"} size={18} color="#3f58b2" />
                          </div>
                          <div>
                            <div className="sb-vehicle-name">{b.vehicle}</div>
                            <div className="sb-vehicle-meta">
                              {!b.plate ? (
                                <span className="sb-plate sb-plate--pending">Assigned at pickup</span>
                              ) : (
                                <span className="sb-plate">{b.plate}</span>
                              )}
                              <span>• {b.vehicleNote}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td data-label="Pickup Schedule">
                        <div className="sb-schedule-main">
                          {b.pickup}
                          {b.pickupBadge && <span className="sb-today-badge">{b.pickupBadge}</span>}
                        </div>
                        <div className="sb-schedule-sub">{b.pickupNote}</div>
                      </td>
                      <td data-label="Drop-Off Schedule">
                        <div className={b.overdue ? "sb-schedule-main sb-schedule-main--error" : "sb-schedule-main"}>
                          {b.dropoff}
                          {b.overdue && <Icon name="alert" size={13} />}
                        </div>
                        <div className={b.overdue ? "sb-schedule-sub sb-schedule-sub--error" : "sb-schedule-sub"}>{b.dropoffNote}</div>
                      </td>
                      <td data-label="Amount">
                        <div className="sb-amount-main">{b.amount}</div>
                        <div className={`sb-amount-sub sb-amount-sub--${b.amountTone}`}>{b.amountNote}</div>
                      </td>
                      <td data-label="Status">
                        <span className="sb-status-pill" style={{ background: statusStyle.bg, color: statusStyle.color }}>
                          <span className="sb-status-dot" style={{ background: statusStyle.dot }} />
                          {b.status}
                        </span>
                      </td>
                      <td data-label="Actions">
                        <div className="sb-row-actions">
                          <button
                            className="sb-action-btn"
                            onClick={() =>
                              actionLabelFor(tab, b.status) === "Start pickup"
                                ? navigate(`/shop/bookings/${b.id}/pickup`)
                                : navigate(`/shop/bookings/${b.id}`, { state: { status: b.status } })
                            }
                          >
                            {actionLabelFor(tab, b.status)}
                          </button>
                          <button
                            className="sb-chevron-btn"
                            title="View details"
                            onClick={() => navigate(`/shop/bookings/${b.id}`, { state: { status: b.status } })}
                          >
                            <Icon name="chevronRight" size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="sb-footer">
          <div className="sb-footer__summary">
            Showing <strong>{filtered.length}</strong> of <strong>{total}</strong> {tab === "All" ? "" : `${tab.toLowerCase()} `}reservations
          </div>
          <div className="sb-footer__pagination">
            <div className="sb-rows-select">
              <span>Rows per page:</span>
              <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
            <button className="sb-pagination__arrow" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
              <Icon name="chevronLeft" size={16} />
            </button>
            <span className="sb-pagination__page">
              {page} / {totalPages}
            </span>
            <button className="sb-pagination__arrow" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
              <Icon name="chevronRight" size={16} />
            </button>
          </div>
        </div>
      </div>

      {walkInOpen && (
        <div className="sb-walkin-overlay" onClick={closeWalkInModal}>
          <div className="sb-walkin-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sb-walkin-modal__header">
              <div>
                <h2>Walk-in Rent</h2>
                <p>Select a vehicle from your shop's fleet to start a walk-in booking</p>
              </div>
              <button className="sb-walkin-modal__close" onClick={closeWalkInModal}>
                <Icon name="close" size={18} />
              </button>
            </div>

            <div className="sb-walkin-modal__window">
              <DateTimePicker label="Pickup date & time" value={pickupAt} onChange={handlePickupChange} min={toDatetimeLocal(new Date())} />
              <DateTimePicker
                label="Return date & time"
                value={returnAt}
                onChange={setReturnAt}
                min={pickupAt}
                lockedTime={{ hour24: RETURN_HOUR, minute: RETURN_MINUTE }}
              />
            </div>
            {!windowValid && <div className="sb-error sb-walkin-modal__window-error">Return must be after pickup.</div>}

            <div className="sb-walkin-modal__search">
              <Icon name="search" size={18} />
              <input
                placeholder="Search your fleet by model or brand..."
                value={fleetSearchInput}
                onChange={(e) => setFleetSearchInput(e.target.value)}
                disabled={!windowValid}
              />
            </div>

            <div className="sb-walkin-modal__body">
              {fleetError && <div className="sb-error">{fleetError}</div>}
              {!windowValid ? (
                <div className="sb-walkin-empty">Set a valid pickup and return time to check availability.</div>
              ) : fleetLoading ? (
                <div className="sb-walkin-empty">Checking availability...</div>
              ) : fleetItems.length === 0 ? (
                <div className="sb-walkin-empty">No vehicles match this search.</div>
              ) : (
                <div className="sb-walkin-grid">
                  {fleetItems.map((v) => {
                    const isSelected = v._id === selectedFleetId;
                    const isAvailable = v.availableUnits > 0;
                    const style = CATEGORY_STYLE[v.category] || CATEGORY_STYLE.Scooter;
                    return (
                      <button
                        key={v._id}
                        className={[
                          "sb-fleet-card",
                          isSelected ? "sb-fleet-card--selected" : "",
                          !isAvailable ? "sb-fleet-card--disabled" : "",
                        ].join(" ")}
                        disabled={!isAvailable}
                        onClick={() => setSelectedFleetId(v._id)}
                      >
                        <div className="sb-fleet-card__top">
                          <span className="sb-category-badge" style={{ background: style.bg, color: style.color }}>
                            {v.category}
                          </span>
                          {isSelected && (
                            <span className="sb-fleet-card__check">
                              <Icon name="checkCircle" size={14} />
                            </span>
                          )}
                        </div>
                        <div className="sb-fleet-card__thumb">
                          {v.images?.[0] ? (
                            <img src={v.images[0]} alt={v.name} className="sb-fleet-card__thumb-img" />
                          ) : (
                            <Icon name={v.category === "E-Bike" ? "bolt" : "twoWheeler"} size={28} color="#3f58b2" />
                          )}
                        </div>
                        <div className="sb-fleet-card__name">{v.name}</div>
                        <div className="sb-fleet-card__meta">
                          <span>{v.spec}</span>
                          <span>₹{v.dailyRate}/day</span>
                        </div>
                        <div className={isAvailable ? "sb-fleet-card__units" : "sb-fleet-card__units sb-fleet-card__units--none"}>
                          {isAvailable ? `${v.availableUnits}/${v.totalUnits} units available` : "Fully booked for this window"}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="sb-walkin-modal__footer">
              {selectedFleetVehicle ? (
                <div className="sb-walkin-modal__selected">
                  <Icon name={selectedFleetVehicle.category === "E-Bike" ? "bolt" : "twoWheeler"} size={18} color="#0034A8" />
                  <span>
                    Selected: <strong>{selectedFleetVehicle.name}</strong>
                  </span>
                </div>
              ) : (
                <span className="sb-walkin-modal__hint">Select a vehicle to continue</span>
              )}
              <div className="sb-walkin-modal__actions">
                <button className="sb-walkin-modal__cancel-btn" onClick={closeWalkInModal}>
                  Cancel
                </button>
                {selectedFleetVehicle && (
                  <button className="sb-walkin-modal__start-btn" onClick={handleStartWalkIn}>
                    <Icon name="addCircle" size={18} color="#FFFFFF" />
                    Start Walk-in
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
