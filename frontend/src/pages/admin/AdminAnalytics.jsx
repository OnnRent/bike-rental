import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../../services/api";
import { Icon } from "../../components/Icon";
import { getPageList } from "../../utils/pagination";
import "../../styles/shop-analytics-page.css";

const TABS = ["Revenue", "Fleet", "Customers"];
const DAY_MS = 24 * 60 * 60 * 1000;
const RANGE_PRESETS = [
  { label: "Last 7 Days", days: 7 },
  { label: "Last 30 Days", days: 30 },
  { label: "Last 90 Days", days: 90 },
];
const DOW_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const PAGE_SIZE = 8;
const CLASSIFICATION_LABEL = { high_idle: "High Idle", near_capacity: "Near Capacity", healthy: "Healthy" };
const IDLE_FILTERS = [
  { key: "all", label: "All" },
  { key: "high_idle", label: "High Idle" },
  { key: "near_capacity", label: "Near Capacity" },
  { key: "healthy", label: "Healthy" },
];

function toDateInput(d) {
  return d.toISOString().slice(0, 10);
}
function formatMoney(n) {
  return `₹${Math.round(n || 0).toLocaleString("en-IN")}`;
}
function formatDateShort(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}
function slotLabel(slotIdx, slotHours) {
  const startH = slotIdx * slotHours;
  const endH = startH + slotHours;
  const pad = (h) => String(h % 24).padStart(2, "0");
  return `${pad(startH)}-${pad(endH)}`;
}

export default function AdminAnalytics() {
  const token = localStorage.getItem("accessToken");
  const [tab, setTab] = useState("Revenue");

  const [rangeDays, setRangeDays] = useState(30);
  const [customFrom, setCustomFrom] = useState(null);
  const [customTo, setCustomTo] = useState(null);

  const { from, to } = useMemo(() => {
    if (customFrom && customTo) return { from: customFrom, to: customTo };
    const toDate = new Date();
    const fromDate = new Date(toDate.getTime() - rangeDays * DAY_MS);
    return { from: toDateInput(fromDate), to: toDateInput(toDate) };
  }, [rangeDays, customFrom, customTo]);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    const params = new URLSearchParams({ from, to: new Date(new Date(to).getTime() + DAY_MS).toISOString() });
    apiFetch(`/analytics/platform?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [from, to, token]);

  const [customerPage, setCustomerPage] = useState(1);
  const [customerData, setCustomerData] = useState(null);
  const [customerLoading, setCustomerLoading] = useState(false);

  useEffect(() => {
    if (tab !== "Customers") return;
    let cancelled = false;
    setCustomerLoading(true);
    apiFetch(`/analytics/platform/customers?page=${customerPage}&limit=${PAGE_SIZE}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (!cancelled) setCustomerData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setCustomerLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, customerPage, token]);

  function selectPreset(days) {
    setRangeDays(days);
    setCustomFrom(null);
    setCustomTo(null);
  }

  if (loading && !data) {
    return (
      <div className="an-page">
        <div className="an-loading-card">Loading analytics...</div>
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="an-page">
        <div className="an-loading-card an-loading-card--error">{loadError}</div>
      </div>
    );
  }
  if (!data) return null;

  const { revenue, fleet, customers, byShop } = data;
  const maxTrend = Math.max(1, ...revenue.trend.map((t) => t.amount));

  return (
    <div className="an-page">
      <div className="an-header">
        <div>
          <h1>Platform Analytics</h1>
          <p>Real performance data across every shop on the network — revenue, fleet utilization &amp; customers.</p>
        </div>
        <div className="an-range-controls">
          <div className="an-preset-group">
            {RANGE_PRESETS.map((p) => (
              <button
                key={p.days}
                className={!customFrom && rangeDays === p.days ? "an-preset-btn an-preset-btn--active" : "an-preset-btn"}
                onClick={() => selectPreset(p.days)}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="an-date-inputs">
            <input type="date" value={from} max={to} onChange={(e) => setCustomFrom(e.target.value)} />
            <span>to</span>
            <input type="date" value={to} min={from} max={toDateInput(new Date())} onChange={(e) => setCustomTo(e.target.value)} />
          </div>
        </div>
      </div>

      <div className="an-tabs">
        {TABS.map((t) => (
          <button key={t} className={tab === t ? "an-tab an-tab--active" : "an-tab"} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>

      {tab === "Revenue" && <RevenueTab revenue={revenue} maxTrend={maxTrend} byShop={byShop} />}
      {tab === "Fleet" && <FleetTab fleet={fleet} />}
      {tab === "Customers" && (
        <CustomersTab
          customers={customers}
          customerData={customerData}
          customerLoading={customerLoading}
          page={customerPage}
          setPage={setCustomerPage}
        />
      )}
    </div>
  );
}

function StatCard({ icon, iconVariant, label, value, sub, trend }) {
  return (
    <div className="an-stat-card">
      <div className="an-stat-card__text">
        <span className="an-stat-card__label">{label}</span>
        <div className="an-stat-card__value-row">
          <span className="an-stat-card__value">{value}</span>
          {trend !== undefined && trend !== null && (
            <span className={`an-stat-card__trend ${trend < 0 ? "an-stat-card__trend--down" : ""}`}>
              <Icon name={trend < 0 ? "trendingDown" : "trendingUp"} size={13} />
              {trend > 0 ? "+" : ""}
              {trend}%
            </span>
          )}
        </div>
        {sub && <span className="an-stat-card__sub">{sub}</span>}
      </div>
      <div className={`an-stat-card__icon ${iconVariant ? `an-stat-card__icon--${iconVariant}` : ""}`}>
        <Icon name={icon} size={22} />
      </div>
    </div>
  );
}

function RevenueTab({ revenue, maxTrend, byShop }) {
  const channel = revenue.bookingsByChannel;
  const maxShopRevenue = Math.max(1, ...(byShop || []).map((s) => s.revenue));
  return (
    <div className="an-section">
      <div className="an-stats-grid">
        <StatCard
          icon="cash"
          label="Gross Revenue"
          value={formatMoney(revenue.grossRevenue)}
          trend={revenue.revenueTrendPercent}
          sub={`${revenue.bookingsCount} paid bookings vs prior period`}
        />
        <StatCard icon="gauge" iconVariant="secondary" label="Revenue / Bike / Day" value={formatMoney(revenue.revPAB)} sub="RevPAB across the network" />
        <StatCard
          icon="receiptLong"
          iconVariant="tertiary"
          label="Avg. Booking Value"
          value={formatMoney(revenue.avgBookingValue)}
          sub={`${revenue.avgRentalDurationDays}d avg duration · ${formatMoney(revenue.avgDailyRateRealized)}/day`}
        />
        <StatCard icon="calculate" iconVariant="secondary" label="Ancillary Revenue" value={formatMoney(revenue.ancillaryRevenue)} sub="Late fees, damage & extras" />
      </div>

      <div className="an-card">
        <div className="an-card__head">
          <div>
            <h3>Revenue by Shop</h3>
            <p>Every shop on the network, ranked by gross revenue this window</p>
          </div>
        </div>
        {!byShop || byShop.length === 0 ? (
          <div className="an-empty">No shop has recorded revenue in this window yet.</div>
        ) : (
          <div className="an-bars-list">
            {byShop.map((s) => (
              <div className="an-bars-list__row" key={s.shopId}>
                <div className="an-bars-list__top">
                  <span>
                    {s.shopName}
                    {s.city && <span className="an-bars-list__util">{s.city}</span>}
                  </span>
                  <span className="an-bars-list__value">
                    {formatMoney(s.revenue)} · {s.bookings} bookings · {s.utilizationPercent}% util.
                  </span>
                </div>
                <div className="an-bars-list__track">
                  <div className="an-bars-list__fill" style={{ width: `${Math.max(4, (s.revenue / maxShopRevenue) * 100)}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="an-grid-2">
        <div className="an-card">
          <div className="an-card__head">
            <div>
              <h3>Revenue Trend</h3>
              <p>Gross revenue across the selected window</p>
            </div>
          </div>
          {revenue.trend.length === 0 ? (
            <div className="an-empty">No revenue in this window yet.</div>
          ) : (
            <div className="an-bar-chart">
              {revenue.trend.map((t) => (
                <div className="an-bar-chart__col" key={t.label} title={`${t.label}: ${formatMoney(t.amount)}`}>
                  <div className="an-bar-chart__bar" style={{ height: `${Math.max(4, (t.amount / maxTrend) * 100)}%` }} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="an-card">
          <div className="an-card__head">
            <div>
              <h3>Bookings by Channel</h3>
              <p>Online marketplace vs shop walk-in desks</p>
            </div>
          </div>
          <div className="an-channel-bar">
            <div className="an-channel-bar__online" style={{ width: `${channel.online.percent}%` }} />
            <div className="an-channel-bar__walkin" style={{ width: `${channel.walkIn.percent}%` }} />
          </div>
          <div className="an-list" style={{ marginTop: 14 }}>
            <div className="an-list__row">
              <span className="an-list__label">
                <span className="an-dot an-dot--primary" />
                Online Marketplace
              </span>
              <span className="an-list__value">
                {channel.online.percent}% · {channel.online.count} bookings · {formatMoney(channel.online.revenue)}
              </span>
            </div>
            <div className="an-list__row">
              <span className="an-list__label">
                <span className="an-dot an-dot--secondary" />
                Walk-in Counter Desk
              </span>
              <span className="an-list__value">
                {channel.walkIn.percent}% · {channel.walkIn.count} bookings · {formatMoney(channel.walkIn.revenue)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="an-grid-2">
        <div className="an-card">
          <div className="an-card__head">
            <div>
              <h3>Revenue by Vehicle Category</h3>
              <p>Contribution &amp; fleet utilization benchmark</p>
            </div>
          </div>
          {revenue.byCategory.length === 0 ? (
            <div className="an-empty">No completed bookings yet.</div>
          ) : (
            <div className="an-bars-list">
              {revenue.byCategory.map((c) => {
                const max = revenue.byCategory[0].revenue || 1;
                return (
                  <div className="an-bars-list__row" key={c.category}>
                    <div className="an-bars-list__top">
                      <span>
                        {c.category}
                        <span className="an-bars-list__util">{c.utilizationPercent}% util.</span>
                      </span>
                      <span className="an-bars-list__value">
                        {formatMoney(c.revenue)} · {c.bookings} bookings
                      </span>
                    </div>
                    <div className="an-bars-list__track">
                      <div className="an-bars-list__fill" style={{ width: `${Math.max(4, (c.revenue / max) * 100)}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="an-card">
          <div className="an-card__head">
            <div>
              <h3>Ancillary Charge Breakdown</h3>
              <p>Extra charges billed at return, network-wide</p>
            </div>
          </div>
          {revenue.ancillaryBreakdown.length === 0 ? (
            <div className="an-empty">No extra charges billed in this window.</div>
          ) : (
            <div className="an-pill-grid">
              {revenue.ancillaryBreakdown.map((c) => (
                <div className="an-pill" key={c.key}>
                  <span className="an-pill__amount">{formatMoney(c.amount)}</span>
                  <span className="an-pill__label">{c.label}</span>
                  <span className="an-pill__count">
                    {c.count} charge{c.count === 1 ? "" : "s"} · {c.percentOfAncillary}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="an-card">
        <div className="an-card__head">
          <div>
            <h3>Escrow &amp; Deposits</h3>
            <p>Live snapshot across every shop, not window-bound</p>
          </div>
        </div>
        <div className="an-list">
          <div className="an-list__row">
            <span className="an-list__label">
              <Icon name="lock" size={16} />
              Deposits Collected
            </span>
            <span className="an-list__value">{formatMoney(revenue.deposits.collected)}</span>
          </div>
          <div className="an-list__row">
            <span className="an-list__label">
              <Icon name="checkCircle" size={16} />
              Refunds Released
            </span>
            <span className="an-list__value an-list__value--good">{formatMoney(revenue.deposits.refunded)}</span>
          </div>
          <div className="an-list__row">
            <span className="an-list__label">
              <Icon name="alert" size={16} />
              Damage / Fines Deducted
            </span>
            <span className="an-list__value an-list__value--bad">{formatMoney(revenue.deposits.deducted)}</span>
          </div>
          <div className="an-list__row">
            <span className="an-list__label">
              <Icon name="clock" size={16} />
              Currently Held (Active Rentals)
            </span>
            <span className="an-list__value">{formatMoney(revenue.deposits.held)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function FleetTab({ fleet }) {
  const bandStyle = (pct) => Math.min(100, Math.max(0, pct));
  const [idleFilter, setIdleFilter] = useState("all");
  const filteredIdle = fleet.idleUnits.filter((u) => idleFilter === "all" || u.classification === idleFilter);

  return (
    <div className="an-section">
      <div className="an-stats-grid">
        <StatCard
          icon="gauge"
          iconVariant="secondary"
          label="Overall Fleet Rate"
          value={`${fleet.utilizationPercent}%`}
          sub={`${fleet.bookedUnitDays} / ${fleet.capacityUnitDays} unit-days`}
        />
        <StatCard icon="twoWheeler" label="Fleet Size" value={fleet.totalUnits} sub="Units listed network-wide" />
        <StatCard icon="calendar" iconVariant="tertiary" label="Avg. Rental Duration" value={`${fleet.avgRentalDurationDays}d`} sub="Per booking" />
        <StatCard
          icon="ban"
          iconVariant="error"
          label="High-Idle Units"
          value={fleet.idleSummary.highIdleCount}
          sub={`${fleet.idleSummary.cumulativeIdleDaysHigh}d cumulative idle`}
        />
      </div>

      <div className="an-grid-2">
        <div className="an-card">
          <div className="an-card__head">
            <div>
              <h3>Fleet Utilization Gauge</h3>
              <p>Current: {fleet.utilizationPercent}% (Slack &lt;40% · Optimal 40-75% · Surge &gt;75%)</p>
            </div>
          </div>
          <div className="an-gauge">
            <div className="an-gauge__band an-gauge__band--slack" style={{ width: "40%" }} />
            <div className="an-gauge__band an-gauge__band--optimal" style={{ width: "35%" }} />
            <div className="an-gauge__band an-gauge__band--peak" style={{ width: "25%" }} />
            <div className="an-gauge__marker" style={{ left: `${bandStyle(fleet.utilizationPercent)}%` }} />
          </div>
          {fleet.utilizationPercent > 75 && (
            <div className="an-callout an-callout--warn">
              <Icon name="alert" size={16} />
              <span>Network is in the surge zone — consider onboarding more fleet supply.</span>
            </div>
          )}
        </div>

        <div className="an-card">
          <div className="an-card__head">
            <div>
              <h3>Rental Duration Mix</h3>
              <p>Hourly vs daily vs weekly+ trips</p>
            </div>
          </div>
          <div className="an-duration-bar">
            {fleet.durationMix.map((d, i) => (
              <div
                key={d.key}
                className={`an-duration-bar__seg an-duration-bar__seg--${i}`}
                style={{ width: `${Math.max(d.percent, d.percent > 0 ? 2 : 0)}%` }}
                title={`${d.label}: ${d.percent}%`}
              />
            ))}
          </div>
          <div className="an-duration-legend">
            {fleet.durationMix.map((d, i) => (
              <div className="an-duration-legend__item" key={d.key}>
                <span className={`an-dot an-dot--seg${i}`} />
                <span>
                  {d.label} ({d.percent}%)
                </span>
                <span className="an-duration-legend__avg">avg {d.avgDays}d</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="an-card">
        <div className="an-card__head">
          <div>
            <h3>Occupancy Heatmap</h3>
            <p>Day-of-week × time-slot — real % of network fleet in use</p>
          </div>
        </div>
        <div className="an-heatmap">
          <div className="an-heatmap__row an-heatmap__row--head">
            <div className="an-heatmap__daylabel" />
            {fleet.heatmap[0].map((_, slotIdx) => (
              <div className="an-heatmap__slothead" key={slotIdx}>
                {slotLabel(slotIdx, fleet.heatmapSlotHours)}
              </div>
            ))}
          </div>
          {DOW_LABELS.map((day, dowIdx) => (
            <div className="an-heatmap__row" key={day}>
              <div className="an-heatmap__daylabel">{day}</div>
              {fleet.heatmap[dowIdx].map((pct, slotIdx) => (
                <div
                  key={slotIdx}
                  className="an-heatmap__cell"
                  title={`${day} ${slotLabel(slotIdx, fleet.heatmapSlotHours)}: ${pct}% occupied`}
                  style={{ background: `rgba(26, 75, 209, ${0.08 + (pct / 100) * 0.75})`, color: pct > 55 ? "#fff" : "#141b2b" }}
                >
                  {pct}%
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      <div className="an-card">
        <div className="an-card__head">
          <div>
            <h3>Utilization by Category</h3>
          </div>
        </div>
        {fleet.utilizationByCategory.length === 0 ? (
          <div className="an-empty">No fleet listed yet.</div>
        ) : (
          <div className="an-bars-list">
            {fleet.utilizationByCategory.map((c) => (
              <div className="an-bars-list__row" key={c.category}>
                <div className="an-bars-list__top">
                  <span>
                    {c.category}
                    <span className={c.status === "buy_more" ? "an-badge an-badge--warn" : "an-badge an-badge--good"}>
                      {c.status === "buy_more" ? "Buy More" : "Optimal"}
                    </span>
                  </span>
                  <span className="an-bars-list__value">
                    {c.utilizationPercent}% · {c.units} units
                  </span>
                </div>
                <div className="an-bars-list__track">
                  <div className="an-bars-list__fill" style={{ width: `${Math.max(4, c.utilizationPercent)}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="an-card">
        <div className="an-card__head">
          <div>
            <h3>Fleet Idle Audit</h3>
            <p>Every listed vehicle across every shop, classified by idle time this window</p>
          </div>
          <Link to="/admin/vehicles" className="an-manage-link">
            Manage Vehicles
            <Icon name="chevronRight" size={14} />
          </Link>
        </div>
        <div className="an-filter-row">
          {IDLE_FILTERS.map((f) => (
            <button
              key={f.key}
              className={idleFilter === f.key ? "an-filter-btn an-filter-btn--active" : "an-filter-btn"}
              onClick={() => setIdleFilter(f.key)}
            >
              {f.label} ({f.key === "all" ? fleet.idleUnits.length : fleet.idleUnits.filter((u) => u.classification === f.key).length})
            </button>
          ))}
        </div>
        {filteredIdle.length === 0 ? (
          <div className="an-empty">No vehicles in this bucket.</div>
        ) : (
          <div className="an-idle-table">
            {filteredIdle.map((u) => (
              <div className="an-idle-row" key={`${u.vehicleId}-${u.shopId}`}>
                <div className="an-idle-row__name">
                  <Icon name="twoWheeler" size={16} />
                  <div>
                    <span>{u.name}</span>
                    <span className="an-idle-row__sub">
                      {u.shopName || "Unknown Shop"} · {u.category} · {formatMoney(u.dailyRate)}/day
                    </span>
                  </div>
                </div>
                <div className="an-idle-row__stat">
                  <span
                    className={
                      u.classification === "high_idle" ? "an-badge an-badge--warn" : u.classification === "near_capacity" ? "an-badge an-badge--good" : "an-badge"
                    }
                  >
                    {CLASSIFICATION_LABEL[u.classification]}
                  </span>
                  <span className="an-idle-row__sub">
                    {u.idlePercent}% idle · {u.idleDays}d
                  </span>
                </div>
                <div className="an-idle-row__stat">
                  <span>{formatMoney(u.revenue)}</span>
                  <span className="an-idle-row__sub">{u.bookingsCount} bookings</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function CustomersTab({ customers, customerData, customerLoading, page, setPage }) {
  const pages = customerData ? getPageList(page, customerData.totalPages) : [];
  return (
    <div className="an-section">
      <div className="an-stats-grid">
        <StatCard icon="user" label="Active Riders" value={customers.activeRiders} sub="In this window, network-wide" />
        <StatCard
          icon="star"
          iconVariant="tertiary"
          label="Repeat Riders"
          value={customers.repeatRiders}
          sub={`Of ${customers.totalRidersAllTime} all-time riders`}
        />
        <StatCard icon="receiptLong" iconVariant="secondary" label="Avg. Lifetime Value" value={formatMoney(customers.avgLifetimeValue)} sub="Per rider, all-time" />
        <StatCard
          icon="ban"
          iconVariant="error"
          label="Cancellation Rate"
          value={`${customers.cancellationRatePercent}%`}
          sub={`${customers.cancelledInRange} cancelled · ${customers.expiredInRange} expired holds`}
        />
      </div>

      <div className="an-card">
        <div className="an-card__head">
          <div>
            <h3>Customer Directory</h3>
            <p>Every rider who has booked anywhere on the network</p>
          </div>
        </div>

        {customerLoading && !customerData ? (
          <div className="an-empty">Loading riders...</div>
        ) : !customerData || customerData.items.length === 0 ? (
          <div className="an-empty">No riders yet.</div>
        ) : (
          <>
            <div className="an-table-scroll">
              <table className="an-table">
                <thead>
                  <tr>
                    <th>Rider</th>
                    <th>Last Vehicle</th>
                    <th>Last Shop</th>
                    <th className="an-table__center">Trips</th>
                    <th className="an-table__right">Lifetime Spend</th>
                    <th>Last Booking</th>
                    <th>Segment</th>
                  </tr>
                </thead>
                <tbody>
                  {customerData.items.map((r) => (
                    <tr key={r.userId}>
                      <td>
                        <div className="an-table__rider">
                          <span className="an-table__rider-name">{r.name || "—"}</span>
                          <span className="an-table__rider-phone">{r.phone || "—"}</span>
                        </div>
                      </td>
                      <td>{r.lastVehicle || "—"}</td>
                      <td>{r.lastShop || "—"}</td>
                      <td className="an-table__center">{r.trips}</td>
                      <td className="an-table__right">{formatMoney(r.lifetimeSpend)}</td>
                      <td>{formatDateShort(r.lastBookingAt)}</td>
                      <td>
                        <span className={r.segment === "Repeat" ? "an-badge an-badge--repeat" : "an-badge"}>{r.segment}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {customerData.totalPages > 1 && (
              <div className="an-pagination">
                <span>
                  Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, customerData.total)} of {customerData.total} riders
                </span>
                <div className="an-pagination__buttons">
                  <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    <Icon name="chevronLeft" size={16} />
                  </button>
                  {pages.map((p, i) =>
                    p === "..." ? (
                      <span key={`e${i}`} className="an-pagination__ellipsis">
                        ...
                      </span>
                    ) : (
                      <button key={p} className={p === page ? "an-pagination__page an-pagination__page--active" : "an-pagination__page"} onClick={() => setPage(p)}>
                        {p}
                      </button>
                    ),
                  )}
                  <button disabled={page >= customerData.totalPages} onClick={() => setPage((p) => p + 1)}>
                    <Icon name="chevronRight" size={16} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
