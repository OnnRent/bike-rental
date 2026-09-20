import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { CATEGORIES, VEHICLES } from "../data/dummyVehicles";
import "../styles/home-page.css";
import "../styles/search-results-page.css";

const SORTS = [
  { key: "price_asc", label: "Price: Low to High" },
  { key: "popularity", label: "Popularity" },
  { key: "rating", label: "Rating" },
  { key: "distance", label: "Distance" },
];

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
  const searchLocation = state.location || "Calangute, North Goa";
  const pickupAt = state.pickupAt;
  const returnAt = state.returnAt;

  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState("price_asc");
  const [favorites, setFavorites] = useState(() => new Set());

  useEffect(() => {
    if (!localStorage.getItem("accessToken")) {
      navigate("/login");
    }
  }, [navigate]);

  const durationDays = useMemo(() => {
    if (!pickupAt || !returnAt) return 2;
    const hours = (new Date(returnAt) - new Date(pickupAt)) / (1000 * 60 * 60);
    return Math.max(1, Math.ceil(hours / 24));
  }, [pickupAt, returnAt]);

  const filtered = useMemo(() => {
    let items = category === "all" ? VEHICLES : VEHICLES.filter((v) => v.category === category);
    items = [...items];
    if (sort === "price_asc") items.sort((a, b) => a.dailyRate - b.dailyRate);
    else if (sort === "rating") items.sort((a, b) => b.rating - a.rating);
    else if (sort === "distance") items.sort((a, b) => a.distanceKm - b.distanceKm);
    return items;
  }, [category, sort]);

  function toggleFavorite(id) {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function openVehicle(v) {
    navigate(`/vehicles/${v.id}`, { state: { vehicle: v, pickupAt, returnAt, location: searchLocation } });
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
                  <strong>{searchLocation}</strong>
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
              {CATEGORIES.map((c) => (
                <button
                  key={c.key}
                  type="button"
                  className={c.key === category ? "sr-cat-pill sr-cat-pill--active" : "sr-cat-pill"}
                  onClick={() => setCategory(c.key)}
                >
                  <span>{c.label}</span>
                  <span>{c.count}</span>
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
              <strong>48 two-wheelers</strong>
              <span>available in {searchLocation.split(",")[0]}</span>
            </div>
            <div className="sr-assurance">
              <span>
                <Icon name="verifiedUser" size={15} color="#004C1D" />
                Zero Security Deposit (Select)
              </span>
              <span>
                <Icon name="shield" size={15} color="#0034A8" />
                2 Free Helmets Included
              </span>
            </div>
          </div>
        </div>

        <div className="sr-grid">
          {filtered.map((v) => {
            const isFav = favorites.has(v.id);
            return (
              <article className="sr-card" key={v.id} onClick={() => openVehicle(v)}>
                <div className="sr-card__media">
                  <Icon name="twoWheeler" size={40} color="#869efd" />
                  <div className="sr-card__badges">
                    {v.availability.status === "available" ? (
                      <span className="sr-card__badge sr-card__badge--available">Available</span>
                    ) : (
                      <span className="sr-card__badge sr-card__badge--from">
                        <Icon name="clock" size={11} />
                        {v.availability.label}
                      </span>
                    )}
                    {v.tag && <span className="sr-card__badge sr-card__badge--ev">{v.tag}</span>}
                  </div>
                  <button
                    className={isFav ? "sr-card__fav sr-card__fav--active" : "sr-card__fav"}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(v.id);
                    }}
                  >
                    <Icon name="heart" size={16} />
                  </button>
                </div>

                <div className="sr-card__body">
                  <div className="sr-card__name-row">
                    <span className="sr-card__name">
                      {v.brand} {v.model}
                    </span>
                  </div>
                  <span className="sr-card__spec">{v.specLine}</span>

                  <div className="sr-card__meta">
                    <span className="sr-card__shop">
                      <Icon name="storefront" size={14} color="#0034A8" />
                      <span>{v.shop}</span>
                      <small>· {v.distanceKm} km</small>
                    </span>
                    <span className="sr-card__rating">
                      <Icon name="star" size={13} color="#0034A8" />
                      {v.rating}
                    </span>
                  </div>

                  <div className="sr-card__price">
                    <div className="sr-card__price-line">
                      <strong>₹{v.dailyRate}</strong>
                      <span>/day</span>
                      <span>· ₹{v.hourlyRate} /hour</span>
                    </div>
                    <span className="sr-card__total">
                      ₹{v.dailyRate * durationDays} total ({durationDays} days)
                    </span>
                  </div>

                  <button
                    className="sr-card__book-btn"
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openVehicle(v);
                    }}
                  >
                    Book now
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <div className="sr-pagination">
          <span className="sr-pagination__count">
            Showing <strong>1-{filtered.length}</strong> of <strong>48</strong> bikes
          </span>
          <div className="sr-pagination__pages">
            <button className="sr-page-btn" type="button" disabled>
              <Icon name="chevronLeft" size={16} />
            </button>
            <button className="sr-page-btn sr-page-btn--active" type="button">
              1
            </button>
            <button className="sr-page-btn" type="button">
              2
            </button>
            <button className="sr-page-btn" type="button">
              3
            </button>
            <span className="sr-page-ellipsis">...</span>
            <button className="sr-page-btn" type="button">
              6
            </button>
            <button className="sr-page-btn" type="button">
              <Icon name="chevronRight" size={16} />
            </button>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
