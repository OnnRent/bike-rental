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

const TABS = ["Today", "Upcoming", "Active", "Completed"];

// Upcoming/Active/Completed tabs each show one fixed action for every row.
// "Today" mixes all statuses, so it falls back to a per-booking status check.
function actionLabelFor(tab, status) {
  if (tab === "Upcoming") return "Start pickup";
  if (tab === "Active") return "Start return";
  if (tab === "Completed") return "View detail";
  if (status === "Confirmed") return "Start pickup";
  if (status === "Due Return") return "Start return";
  return "View detail";
}

const BOOKINGS = {
  Today: [
    {
      id: "BKG-8812",
      renter: "Kurnia Lee",
      phone: "+91 98234 11092",
      verified: true,
      vehicle: "Honda Activa 6G",
      plate: "GA 07 AB 2026",
      vehicleNote: "110cc",
      pickup: "24 Oct, 09:00 AM",
      pickupNote: "Slot window 15 min",
      pickupBadge: "TODAY",
      dropoff: "26 Oct, 09:00 AM",
      dropoffNote: "2 days duration",
      amount: "₹900",
      amountNote: "Paid online",
      amountTone: "good",
      status: "Confirmed",
    },
    {
      id: "BKG-8809",
      renter: "Arjun Mehta",
      phone: "+91 98450 21980",
      verified: true,
      vehicle: "Yamaha NMAX 155",
      plate: "GA 07 AB 4419",
      vehicleNote: "Maxi",
      pickup: "24 Oct, 10:30 AM",
      pickupNote: "Handover completed",
      dropoff: "27 Oct, 10:30 AM",
      dropoffNote: "3 days duration",
      amount: "₹3,600",
      amountNote: "Deposit held",
      amountTone: "good",
      status: "Active",
    },
    {
      id: "BKG-8805",
      renter: "Rohit Sharma",
      phone: "+91 97112 34509",
      verified: false,
      vehicle: "Royal Enfield Classic 350",
      plate: "GA 07 AB 9021",
      vehicleNote: "Cruiser",
      pickup: "24 Oct, 02:00 PM",
      pickupNote: "Slot window 30 min",
      dropoff: "25 Oct, 02:00 PM",
      dropoffNote: "1 day (24 hrs)",
      amount: "₹1,500",
      amountNote: "Pay on pickup",
      amountTone: "neutral",
      status: "Confirmed",
    },
    {
      id: "BKG-8798",
      renter: "Priya Nair",
      phone: "+91 99012 88412",
      verified: true,
      vehicle: "Ather 450X",
      plate: "GA 07 EV 8912",
      vehicleNote: "78% SoC",
      ev: true,
      pickup: "22 Oct, 11:00 AM",
      pickupNote: "Original pickup",
      dropoff: "24 Oct, 11:00 AM",
      dropoffNote: "Overdue by 42m",
      overdue: true,
      amount: "₹1,800",
      amountNote: "Paid (Deposit active)",
      amountTone: "good",
      status: "Due Return",
    },
  ],
  Upcoming: [
    {
      id: "BKG-8830",
      renter: "Sneha Kulkarni",
      phone: "+91 90211 34410",
      verified: true,
      vehicle: "TVS Ntorq 125",
      plate: "GA 07 AB 5581",
      vehicleNote: "125cc",
      pickup: "28 Oct, 09:00 AM",
      pickupNote: "Slot window 15 min",
      dropoff: "29 Oct, 09:00 AM",
      dropoffNote: "1 day duration",
      amount: "₹500",
      amountNote: "Pay on pickup",
      amountTone: "neutral",
      status: "Confirmed",
    },
    {
      id: "BKG-8834",
      renter: "Owais Ahmad",
      phone: "+91 96501 22087",
      verified: true,
      vehicle: "Bajaj Pulsar NS200",
      plate: "GA 07 AB 7723",
      vehicleNote: "Premium",
      pickup: "30 Oct, 04:00 PM",
      pickupNote: "Slot window 30 min",
      dropoff: "01 Nov, 04:00 PM",
      dropoffNote: "2 days duration",
      amount: "₹1,300",
      amountNote: "Paid online",
      amountTone: "good",
      status: "Confirmed",
    },
  ],
  Active: [
    {
      id: "BKG-8809",
      renter: "Arjun Mehta",
      phone: "+91 98450 21980",
      verified: true,
      vehicle: "Yamaha NMAX 155",
      plate: "GA 07 AB 4419",
      vehicleNote: "Maxi",
      pickup: "24 Oct, 10:30 AM",
      pickupNote: "Handover completed",
      dropoff: "27 Oct, 10:30 AM",
      dropoffNote: "3 days duration",
      amount: "₹3,600",
      amountNote: "Deposit held",
      amountTone: "good",
      status: "Active",
    },
    {
      id: "BKG-8798",
      renter: "Priya Nair",
      phone: "+91 99012 88412",
      verified: true,
      vehicle: "Ather 450X",
      plate: "GA 07 EV 8912",
      vehicleNote: "78% SoC",
      ev: true,
      pickup: "22 Oct, 11:00 AM",
      pickupNote: "Original pickup",
      dropoff: "24 Oct, 11:00 AM",
      dropoffNote: "Overdue by 42m",
      overdue: true,
      amount: "₹1,800",
      amountNote: "Paid (Deposit active)",
      amountTone: "good",
      status: "Due Return",
    },
  ],
  Completed: [
    {
      id: "BKG-8770",
      renter: "Meera Pillai",
      phone: "+91 93441 02298",
      verified: true,
      vehicle: "Honda Dio 110",
      plate: "GA 07 AB 3390",
      vehicleNote: "110cc",
      pickup: "18 Oct, 09:00 AM",
      pickupNote: "Handover completed",
      dropoff: "19 Oct, 09:00 AM",
      dropoffNote: "Returned on time",
      amount: "₹450",
      amountNote: "Paid online",
      amountTone: "good",
      status: "Completed",
    },
    {
      id: "BKG-8761",
      renter: "Karthik Subramaniam",
      phone: "+91 91234 55810",
      verified: true,
      vehicle: "TVS iQube",
      plate: "GA 07 EV 1187",
      vehicleNote: "Electric",
      ev: true,
      pickup: "16 Oct, 01:00 PM",
      pickupNote: "Handover completed",
      dropoff: "17 Oct, 01:00 PM",
      dropoffNote: "Returned on time",
      amount: "₹700",
      amountNote: "Paid online",
      amountTone: "good",
      status: "Completed",
    },
    {
      id: "BKG-8755",
      renter: "Nisha Shah",
      phone: "+91 90045 67721",
      verified: false,
      vehicle: "Suzuki Access 125",
      plate: "GA 07 AB 6642",
      vehicleNote: "125cc",
      pickup: "14 Oct, 10:00 AM",
      pickupNote: "Handover completed",
      dropoff: "15 Oct, 10:00 AM",
      dropoffNote: "Returned late",
      amount: "₹500",
      amountNote: "Pay on pickup",
      amountTone: "neutral",
      status: "Completed",
    },
  ],
};

const TAB_COUNTS = { Today: 8, Upcoming: 14, Active: 18, Completed: 42 };

const DATE_PRESETS = ["Today", "Tomorrow", "This Weekend"];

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
function defaultReturn(pickupLocal) {
  const d = new Date(pickupLocal);
  d.setDate(d.getDate() + 1);
  return toDatetimeLocal(d);
}

export default function ShopBookings() {
  const navigate = useNavigate();
  const token = localStorage.getItem("accessToken");
  const [tab, setTab] = useState("Today");
  const [preset, setPreset] = useState("Today");
  const [search, setSearch] = useState("");

  const rows = BOOKINGS[tab];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((b) => `${b.renter} ${b.phone} ${b.vehicle} ${b.plate}`.toLowerCase().includes(q));
  }, [rows, search]);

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
      setReturnAt(toDatetimeLocal(new Date(new Date(nextPickup).getTime() + preservedDurationMs)));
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
              <span className="sb-stat-card__value">82</span>
              <span className="sb-stat-card__trend">
                <Icon name="trendingUp" size={13} />
                +12%
              </span>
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
              <span className="sb-stat-card__value">18</span>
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
              <span className="sb-stat-card__value">8</span>
              <span className="sb-stat-card__sub-inline sb-stat-card__sub-inline--secondary">3 completed</span>
            </div>
            <span className="sb-stat-card__sub">Calangute Hub Depot</span>
          </div>
          <div className="sb-stat-card__icon sb-stat-card__icon--secondary">
            <Icon name="key" size={22} />
          </div>
        </div>

        <div className="sb-stat-card">
          <div className="sb-stat-card__text">
            <span className="sb-stat-card__label">Pending Returns</span>
            <div className="sb-stat-card__value-row">
              <span className="sb-stat-card__value sb-stat-card__value--error">5</span>
              <span className="sb-stat-card__sub-inline sb-stat-card__sub-inline--error">1 overdue</span>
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
                <span>24 Oct 2026 – 26 Oct 2026</span>
                <Icon name="expandMore" size={16} color="#747686" />
              </div>
              <div className="sb-picker">
                <Icon name="clock" size={18} color="#0034A8" />
                <span>08:00 AM – 08:00 PM</span>
                <Icon name="expandMore" size={16} color="#747686" />
              </div>
              <div className="sb-preset-row">
                {DATE_PRESETS.map((p) => (
                  <button key={p} className={preset === p ? "sb-preset sb-preset--active" : "sb-preset"} onClick={() => setPreset(p)}>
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
                  <span className="sb-tab__count">{TAB_COUNTS[t]}</span>
                </button>
              ))}
            </div>
            <div className="sb-search">
              <Icon name="search" size={18} />
              <input placeholder="Search by user name or phone" value={search} onChange={(e) => setSearch(e.target.value)} />
              {search && (
                <button className="sb-search__clear" onClick={() => setSearch("")} title="Clear">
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
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="sb-empty-cell">
                    <div className="sb-empty-state">
                      <Icon name="twoWheeler" size={28} color="#747686" />
                      <div className="sb-empty-state__title">No bookings matching filter</div>
                      <p className="sb-empty-state__desc">Try clearing your search query or selecting a broader date range.</p>
                      <button className="sb-empty-state__reset" onClick={() => setSearch("")}>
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
                              {b.status === "Confirmed" ? (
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
            Showing <strong>{filtered.length}</strong> of <strong>{TAB_COUNTS[tab]}</strong> {tab.toLowerCase()} reservations
          </div>
          <div className="sb-footer__pagination">
            <div className="sb-rows-select">
              <span>Rows per page:</span>
              <select defaultValue="10">
                <option>10</option>
                <option>20</option>
                <option>50</option>
              </select>
            </div>
            <button className="sb-pagination__arrow" disabled>
              <Icon name="chevronLeft" size={16} />
            </button>
            <span className="sb-pagination__page">1 / 2</span>
            <button className="sb-pagination__arrow">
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
              <DateTimePicker label="Return date & time" value={returnAt} onChange={setReturnAt} min={pickupAt} />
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
                          <Icon name={v.category === "E-Bike" ? "bolt" : "twoWheeler"} size={28} color="#3f58b2" />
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
