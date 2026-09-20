import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import { VEHICLES, FREE_KM_PER_DAY } from "../data/dummyVehicles";
import "../styles/home-page.css";
import "../styles/vehicle-detail-page.css";

function formatWindow(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  const dateStr = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
  const timeStr = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  return `${dateStr}, ${timeStr}`;
}

export default function VehicleDetails() {
  const navigate = useNavigate();
  const location = useLocation();
  const { vehicleId } = useParams();
  const state = location.state || {};

  useEffect(() => {
    if (!localStorage.getItem("accessToken")) navigate("/login");
  }, [navigate]);

  const vehicle = state.vehicle || VEHICLES.find((v) => v.id === vehicleId) || VEHICLES[0];
  const searchLocation = state.location || "Calangute, North Goa";
  const pickupAt = state.pickupAt;
  const returnAt = state.returnAt;

  const [isFav, setIsFav] = useState(false);

  const durationDays = useMemo(() => {
    if (!pickupAt || !returnAt) return 2;
    const hours = (new Date(returnAt) - new Date(pickupAt)) / (1000 * 60 * 60);
    return Math.max(1, Math.ceil(hours / 24));
  }, [pickupAt, returnAt]);

  const baseRental = vehicle.dailyRate * durationDays;
  const totalPayable = baseRental + vehicle.deposit;
  const freeKm = FREE_KM_PER_DAY * durationDays;

  function handleProceedToPay() {
    navigate(`/vehicles/${vehicle.id}/pay`, {
      state: { vehicle, pickupAt, returnAt, location: searchLocation, durationDays, baseRental, totalPayable },
    });
  }

  return (
    <div className="hm-page">
      <SiteHeader />

      <main className="hm-main">
        <div className="vd-container">
          <nav className="vd-breadcrumb">
            <Link to="/">Home</Link>
            <Icon name="chevronRight" size={14} />
            <Link to="/search" state={{ location: searchLocation, pickupAt, returnAt }}>
              Goa
            </Link>
            <Icon name="chevronRight" size={14} />
            <span>{searchLocation.split(",")[0]}</span>
            <Icon name="chevronRight" size={14} />
            <span className="vd-breadcrumb__current">
              {vehicle.brand} {vehicle.model}
            </span>
          </nav>

          <div className="vd-grid">
            <div className="vd-col-left">
              <div className="vd-card">
                <div className="vd-hero">
                  <span className="vd-hero__badge">
                    <Icon name="checkCircle" size={15} color="#004C1D" />
                    Safe &amp; Inspected (42-Point Check)
                  </span>
                  <button
                    className={isFav ? "vd-hero__fav vd-hero__fav--active" : "vd-hero__fav"}
                    type="button"
                    onClick={() => setIsFav((v) => !v)}
                    aria-label="Add to wishlist"
                  >
                    <Icon name="heart" size={18} />
                  </button>
                  <Icon name="twoWheeler" size={72} color="#869efd" />
                </div>
              </div>

              <div className="vd-card">
                <div className="vd-headline">
                  <div>
                    <div className="vd-headline__badges">
                      <span className="vd-badge-chip">{vehicle.typeLabel}</span>
                      {vehicle.badges?.map((b) => (
                        <span className="vd-badge-chip" key={b}>
                          {b}
                        </span>
                      ))}
                    </div>
                    <h1>
                      {vehicle.brand} {vehicle.model}
                    </h1>
                  </div>
                  <div className="vd-headline__price">
                    <div className="vd-headline__price-row">
                      <strong>₹{vehicle.dailyRate}</strong>
                      <span>/day</span>
                      <span className="vd-hr-sep">·</span>
                      <span className="vd-hourly">₹{vehicle.hourlyRate}</span>
                      <span>/hour</span>
                    </div>
                    <span className="vd-headline__price-sub">Taxes included · refundable deposit applies</span>
                  </div>
                </div>
              </div>

              <div className="vd-card">
                <h2 className="vd-spec-title">
                  <Icon name="tune" size={18} color="#0034A8" />
                  Technical Specifications
                </h2>
                <div className="vd-spec-grid">
                  <div className="vd-spec-cell">
                    <div className="vd-spec-cell__head">
                      <span className="vd-spec-cell__label">Engine</span>
                      <Icon name="gauge" size={16} color="#0034A8" />
                    </div>
                    <span className="vd-spec-cell__value">{vehicle.engine.value}</span>
                    <span className="vd-spec-cell__note">{vehicle.engine.note}</span>
                  </div>
                  <div className="vd-spec-cell">
                    <div className="vd-spec-cell__head">
                      <span className="vd-spec-cell__label">Transmission</span>
                      <Icon name="tune" size={16} color="#0034A8" />
                    </div>
                    <span className="vd-spec-cell__value">{vehicle.transmission.value}</span>
                    <span className="vd-spec-cell__note">{vehicle.transmission.note}</span>
                  </div>
                  <div className="vd-spec-cell">
                    <div className="vd-spec-cell__head">
                      <span className="vd-spec-cell__label">Type &amp; ABS</span>
                      <Icon name="shield" size={16} color="#0034A8" />
                    </div>
                    <span className="vd-spec-cell__value">{vehicle.typeAbs.value}</span>
                    <span className="vd-spec-cell__note">{vehicle.typeAbs.note}</span>
                  </div>
                  <div className="vd-spec-cell">
                    <div className="vd-spec-cell__head">
                      <span className="vd-spec-cell__label">Fleet Batch</span>
                      <Icon name="calendar" size={16} color="#0034A8" />
                    </div>
                    <span className="vd-spec-cell__value">{vehicle.fleetBatch.value}</span>
                    <span className="vd-spec-cell__note">{vehicle.fleetBatch.note}</span>
                  </div>
                </div>
              </div>

              <div className="vd-card">
                <div className="vd-shop">
                  <div className="vd-shop__left">
                    <div className="vd-shop__icon">
                      <Icon name="storefront" size={24} />
                    </div>
                    <div>
                      <div className="vd-shop__name-row">
                        <span className="vd-shop__name">{vehicle.fullShop.name}</span>
                        <span className="vd-shop__instant">
                          <Icon name="bolt" size={13} />
                          Instant Confirmation
                        </span>
                      </div>
                      <span className="vd-shop__addr">
                        <Icon name="pinDrop" size={14} />
                        {vehicle.fullShop.address}
                      </span>
                      <div className="vd-shop__meta">
                        <strong>
                          <Icon name="star" size={14} color="#0034A8" />
                          {vehicle.fullShop.rating}
                          <span>({vehicle.fullShop.reviews} verified reviews)</span>
                        </strong>
                        <span className="vd-shop__dot">·</span>
                        <span className="vd-shop__open">
                          <span className="vd-shop__dot-sm" />
                          {vehicle.fullShop.hours}
                        </span>
                      </div>
                    </div>
                  </div>
                  <a className="vd-call-btn" href={`tel:+${vehicle.fullShop.phone}`}>
                    <Icon name="phone" size={16} />
                    Call Shop
                  </a>
                </div>
              </div>
            </div>

            <div className="vd-col-right">
              <div className="vd-card">
                <div className="vd-widget-head">
                  <h2>Selected Trip Window</h2>
                  <button className="vd-modify-link" type="button" onClick={() => navigate("/")}>
                    <Icon name="pencil" size={13} />
                    Modify dates
                  </button>
                </div>

                <div className="vd-alert">
                  <Icon name="checkCircle" size={16} color="#004C1D" />
                  <span>Available for selected dates</span>
                </div>

                <div className="vd-timeline">
                  <div className="vd-timeline__point">
                    <div className="vd-timeline__dot vd-timeline__dot--pickup">
                      <Icon name="key" size={13} />
                    </div>
                    <div>
                      <span className="vd-timeline__label">Pickup</span>
                      <div className="vd-timeline__value">{formatWindow(pickupAt)}</div>
                      <span className="vd-timeline__sub">{vehicle.fullShop.name}</span>
                    </div>
                  </div>
                  <div className="vd-timeline__point">
                    <div className="vd-timeline__dot vd-timeline__dot--drop">
                      <Icon name="assignmentReturn" size={13} />
                    </div>
                    <div>
                      <span className="vd-timeline__label">Drop-off</span>
                      <div className="vd-timeline__value">{formatWindow(returnAt)}</div>
                      <span className="vd-timeline__sub">{vehicle.fullShop.name}</span>
                    </div>
                  </div>
                  <div className="vd-timeline__footer">
                    <strong>
                      <Icon name="clock" size={13} />
                      {durationDays} Day{durationDays > 1 ? "s" : ""} ({durationDays * 24} Hours Total)
                    </strong>
                    <span>{freeKm} km included</span>
                  </div>
                </div>

                <div className="vd-price-breakdown">
                  <span className="vd-price-breakdown__title">Price Breakdown</span>
                  <div className="vd-price-line">
                    <span className="vd-price-line__label">
                      Base rental ({durationDays} day{durationDays > 1 ? "s" : ""} × ₹{vehicle.dailyRate}/day)
                    </span>
                    <span className="vd-price-line__value">₹{baseRental.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="vd-price-line">
                    <span className="vd-price-line__label">
                      GST &amp; RTO road cess
                      <Icon name="info" size={13} color="#747686" />
                    </span>
                    <span className="vd-price-line__value vd-price-line__value--good">Included</span>
                  </div>
                  <div className="vd-price-line">
                    <span className="vd-price-line__label">Refundable security deposit</span>
                    <span className="vd-price-line__value">₹{vehicle.deposit.toLocaleString("en-IN")}</span>
                  </div>

                  <div className="vd-total-bar">
                    <div className="vd-total-bar__label">
                      <span>Total Payable</span>
                      <span>No hidden yard surcharges</span>
                    </div>
                    <span className="vd-total-bar__value">₹{totalPayable.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                <button className="vd-pay-btn" type="button" onClick={handleProceedToPay}>
                  Proceed To Pay
                  <Icon name="arrowRight" size={18} color="#FFFFFF" />
                </button>
                <div className="vd-cancel-note">
                  <Icon name="verifiedUser" size={14} color="#004C1D" />
                  Free cancellation up to 4 hrs before pickup.
                </div>
              </div>

              <div className="vd-card">
                <div className="vd-trust-row">
                  <div className="vd-trust-item">
                    <Icon name="idCard" size={20} color="#0034A8" />
                    <span>Valid DL Only</span>
                    <span>Learner DL not accepted</span>
                  </div>
                  <div className="vd-trust-divider" />
                  <div className="vd-trust-item">
                    <Icon name="twoWheeler" size={20} color="#0034A8" />
                    <span>Yellow Plate</span>
                    <span>100% Commercial RTO</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
