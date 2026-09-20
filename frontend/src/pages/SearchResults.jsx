import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { apiFetch } from "../services/api";
import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";
import "../styles/search-results-page.css";

const CATEGORY_LABELS = [
  { key: "", label: "All" },
  { key: "Scooter", label: "Scooters" },
  { key: "Cruiser / Geared", label: "Cruisers / Geared" },
  { key: "E-Bike", label: "E-Bikes" },
  { key: "Premium", label: "Premium" },
];

const SORTS = [
  { key: "price_asc", label: "Price: Low to High" },
  { key: "price_desc", label: "Price: High to Low" },
  { key: "year_desc", label: "Newest Model" },
];

const BADGE_LABELS = {
  verified: "Verified",
  fastCharge: "Fast Charge",
  speed: "High Performance",
};

function formatWindow(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }) + ", " + d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

export default function SearchResults() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || {};
  const searchLocation = state.location || "";
  const pickupAt = state.pickupAt;
  const returnAt = state.returnAt;

  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("price_asc");
  const [favorites, setFavorites] = useState(() => new Set());
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [allCount, setAllCount] = useState(0);
  const [categoryCounts, setCategoryCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!localStorage.getItem("accessToken")) {
      navigate("/login");
    }
  }, [navigate]);

  const durationDays = useMemo(() => {
    if (!pickupAt || !returnAt) return 1;
    const hours = (new Date(returnAt) - new Date(pickupAt)) / (1000 * 60 * 60);
    return Math.max(1, Math.ceil(hours / 24));
  }, [pickupAt, returnAt]);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (searchLocation) params.set("city", searchLocation.split(",")[0].trim());
    if (pickupAt && returnAt) {
      params.set("pickupAt", new Date(pickupAt).toISOString());
      params.set("returnAt", new Date(returnAt).toISOString());
    }
    if (category) params.set("category", category);

    apiFetch(`/admin/vehicles/search?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((data) => {
        if (cancelled) return;
        setItems(data.items);
        setTotal(data.total);
        setTotalPages(data.totalPages);
        setAllCount(data.allCount);
        setCategoryCounts(data.categoryCounts || {});
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [searchLocation, pickupAt, returnAt, category, page]);

  const sorted = useMemo(() => {
    const copy = [...items];
    if (sort === "price_asc") copy.sort((a, b) => a.dailyRate - b.dailyRate);
    else if (sort === "price_desc") copy.sort((a, b) => b.dailyRate - a.dailyRate);
    else if (sort === "year_desc") copy.sort((a, b) => b.year - a.year);
    return copy;
  }, [items, sort]);

  function toggleFavorite(id) {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function rowKey(v) {
    return `${v.vehicleId}-${v.shopId}`;
  }

  function openVehicle(v) {
    navigate(`/vehicles/${v.vehicleId}?shopId=${v.shopId}`, { state: { vehicle: v, pickupAt, returnAt, location: searchLocation } });
  }

  function changeCategory(key) {
    setCategory(key);
    setPage(1);
  }

  return (
    <div className="hm-page">
      <SiteHeader />

      <main className="hm-main">
        <section className="sr-ribbon">
          <div className="sr-ribbon__inner">
            <div className="sr-ribbon__loc">
              <div className="sr-ribbon__icon">
                <Icon name="pinDrop" size={20} />
              </div>
              <div>
                <div className="sr-ribbon__title-row">
                  <strong>{searchLocation || "All cities"}</strong>
                  <span className="sr-ribbon__dot">·</span>
                  <span className="sr-ribbon__dates">
                    {formatWindow(pickupAt)} – {formatWindow(returnAt)}
                  </span>
                  <span className="sr-ribbon__badge">
                    {durationDays} Day{durationDays > 1 ? "s" : ""}
                  </span>
                </div>
                <span className="sr-ribbon__sub">Doorstep handover &amp; self-pickup available within 5 km radius</span>
              </div>
            </div>
            <button className="sr-modify-btn" type="button" onClick={() => navigate("/")}>
              <Icon name="tune" size={16} />
              Modify Search
            </button>
          </div>
        </section>

        <div className="sr-toolbar">
          <div className="sr-toolbar__row">
            <div className="sr-cat-pills">
              {CATEGORY_LABELS.map((c) => (
                <button
                  key={c.key || "all"}
                  type="button"
                  className={c.key === category ? "sr-cat-pill sr-cat-pill--active" : "sr-cat-pill"}
                  onClick={() => changeCategory(c.key)}
                >
                  <span>{c.label}</span>
                  <span>{c.key ? categoryCounts[c.key] || 0 : allCount}</span>
                </button>
              ))}
            </div>
            <div className="sr-sort">
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {SORTS.map((s) => (
                  <option key={s.key} value={s.key}>
                    Sort by: {s.label}
                  </option>
                ))}
              </select>
              <Icon name="expandMore" size={16} />
            </div>
          </div>

          <div className="sr-count-row">
            <div className="sr-count-row__main">
              <strong>{total} two-wheeler{total !== 1 ? "s" : ""}</strong>
              <span>{searchLocation ? `available in ${searchLocation.split(",")[0]}` : "available"}</span>
            </div>
            <div className="sr-assurance">
              <span>
                <Icon name="verifiedUser" size={15} color="#004C1D" />
                RTO Registered Fleet
              </span>
              <span>
                <Icon name="shield" size={15} color="#0034A8" />
                Live Availability
              </span>
            </div>
          </div>
        </div>

        {loading && <div className="sr-empty">Loading vehicles...</div>}
        {!loading && error && <div className="sr-empty">Couldn't load vehicles — {error}</div>}
        {!loading && !error && sorted.length === 0 && <div className="sr-empty">No vehicles match this search. Try a different city or dates.</div>}

        {!loading && !error && sorted.length > 0 && (
          <div className="sr-grid">
            {sorted.map((v) => {
              const key = rowKey(v);
              const isFav = favorites.has(key);
              const isAvailable = v.availableUnits === undefined || v.availableUnits > 0;
              return (
                <article className={isAvailable ? "sr-card" : "sr-card sr-card--soldout"} key={key} onClick={() => openVehicle(v)}>
                  <div className="sr-card__media">
                    {v.images?.[0] ? (
                      <img src={v.images[0]} alt={v.name} className="sr-card__media-img" />
                    ) : (
                      <Icon name="twoWheeler" size={40} color="#869efd" />
                    )}
                    {!isAvailable && (
                      <div className="sr-card__soldout-overlay">
                        <span className="sr-card__soldout-stamp">Out of Stock</span>
                      </div>
                    )}
                    <div className="sr-card__badges">
                      {isAvailable ? (
                        <span className="sr-card__badge sr-card__badge--available">Available</span>
                      ) : (
                        <span className="sr-card__badge sr-card__badge--soldout">
                          <Icon name="clock" size={11} />
                          Out of Stock
                        </span>
                      )}
                      {v.badge && <span className="sr-card__badge sr-card__badge--ev">{BADGE_LABELS[v.badge] || v.badge}</span>}
                    </div>
                    <button
                      className={isFav ? "sr-card__fav sr-card__fav--active" : "sr-card__fav"}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavorite(key);
                      }}
                    >
                      <Icon name="heart" size={16} />
                    </button>
                  </div>

                  <div className="sr-card__body">
                    <div className="sr-card__name-row">
                      <span className="sr-card__name">{v.name}</span>
                    </div>
                    <span className="sr-card__spec">
                      {v.spec}
                      {v.specSub ? ` · ${v.specSub}` : ""} · {v.transmission}
                    </span>

                    <div className="sr-card__meta">
                      <span className="sr-card__shop">
                        <Icon name="storefront" size={14} color="#0034A8" />
                        <span>{v.shopName}</span>
                      </span>
                      <span className="sr-card__rating">{v.year}</span>
                    </div>

                    <div className="sr-card__price">
                      <div className="sr-card__price-line">
                        <strong>₹{v.dailyRate}</strong>
                        <span>/day</span>
                      </div>
                      <span className="sr-card__total">
                        ₹{v.dailyRate * durationDays} total ({durationDays} day{durationDays > 1 ? "s" : ""})
                      </span>
                    </div>

                    <button
                      className="sr-card__book-btn"
                      type="button"
                      disabled={!isAvailable}
                      onClick={(e) => {
                        e.stopPropagation();
                        openVehicle(v);
                      }}
                    >
                      {isAvailable ? "Book now" : "Out of Stock"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && !error && total > 0 && (
          <div className="sr-pagination">
            <span className="sr-pagination__count">
              Showing <strong>{(page - 1) * 20 + 1}-{Math.min(page * 20, total)}</strong> of <strong>{total}</strong> bikes
            </span>
            <div className="sr-pagination__pages">
              <button className="sr-page-btn" type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                <Icon name="chevronLeft" size={16} />
              </button>
              <span className="sr-page-ellipsis">
                Page {page} of {totalPages}
              </span>
              <button className="sr-page-btn" type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                <Icon name="chevronRight" size={16} />
              </button>
            </div>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
