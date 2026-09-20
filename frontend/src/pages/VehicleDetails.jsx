import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { apiFetch } from "../services/api";
import { Icon } from "../components/Icon";
import { SiteHeader } from "../components/SiteHeader";
import { SiteFooter } from "../components/SiteFooter";
import "../styles/home-page.css";
import "../styles/vehicle-detail-page.css";

const FREE_KM_PER_DAY = 125; // matches the server default in completeReturn

const BADGE_LABELS = {
  verified: "RTO Verified Fleet",
  fastCharge: "Fast Charge",
  speed: "High Performance",
};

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
  const [searchParams] = useSearchParams();
  const shopId = searchParams.get("shopId");
  const state = location.state || {};

  useEffect(() => {
    if (!localStorage.getItem("accessToken")) navigate("/login");
  }, [navigate]);

  const searchLocation = state.location || "";
  const pickupAt = state.pickupAt;
  const returnAt = state.returnAt;

  const [vehicle, setVehicle] = useState(state.vehicle && state.vehicle.vehicleId ? state.vehicle : null);
  const [loading, setLoading] = useState(!vehicle);
  const [error, setError] = useState(null);
  const [isFav, setIsFav] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  const [bookingError, setBookingError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token || !vehicleId || !shopId) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    const params = new URLSearchParams({ vehicleId, shopId });
    if (pickupAt && returnAt) {
      params.set("pickupAt", new Date(pickupAt).toISOString());
      params.set("returnAt", new Date(returnAt).toISOString());
    }

    apiFetch(`/admin/vehicles/search?${params.toString()}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((data) => {
        if (cancelled) return;
        if (!data.items[0]) {
          setError("This listing is no longer available");
          return;
        }
        setVehicle(data.items[0]);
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
    // Re-fetch on date change to keep availability live; state.vehicle is only the initial hint.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicleId, shopId, pickupAt, returnAt]);

  const durationDays = useMemo(() => {
    if (!pickupAt || !returnAt) return 1;
    const hours = (new Date(returnAt) - new Date(pickupAt)) / (1000 * 60 * 60);
    return Math.max(1, Math.ceil(hours / 24));
  }, [pickupAt, returnAt]);

  if (loading) {
    return (
      <div className="hm-page">
        <SiteHeader />
        <main className="hm-main">
          <div className="vd-container">Loading vehicle details...</div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (error || !vehicle) {
    return (
      <div className="hm-page">
        <SiteHeader />
        <main className="hm-main">
          <div className="vd-container">{error || "Vehicle not found"}</div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const discountMultiplier = durationDays >= 7 && vehicle.weeklyDiscount ? 1 - vehicle.weeklyDiscount / 100 : 1;
  const baseRental = Math.round(vehicle.dailyRate * durationDays * discountMultiplier);
  const totalPayable = baseRental;
  const freeKm = FREE_KM_PER_DAY * durationDays;
  const isAvailable = vehicle.availableUnits === undefined || vehicle.availableUnits > 0;

  async function handleProceedToPay() {
    if (!pickupAt || !returnAt) {
      setBookingError("Pickup and drop-off dates are required — go back and search again.");
      return;
    }
    setBookingError(null);
    setSubmitting(true);
    try {
      const token = localStorage.getItem("accessToken");
      const booking = await apiFetch("/bookings", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          shopId: vehicle.shopId,
          vehicleId: vehicle.vehicleId,
          pickupAt: new Date(pickupAt).toISOString(),
          returnAt: new Date(returnAt).toISOString(),
        }),
      });
      navigate(`/vehicles/${vehicle.vehicleId}/pay`, {
        state: { booking, vehicle, location: searchLocation },
      });
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setSubmitting(false);
    }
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
              {searchLocation.split(",")[0] || "Search"}
            </Link>
            <Icon name="chevronRight" size={14} />
            <span className="vd-breadcrumb__current">{vehicle.name}</span>
          </nav>

          <div className="vd-grid">
            <div className="vd-col-left">
              <div className="vd-card">
                <div className="vd-hero">
                  {vehicle.badge && (
                    <span className="vd-hero__badge">
                      <Icon name="checkCircle" size={15} color="#004C1D" />
                      {BADGE_LABELS[vehicle.badge] || vehicle.badge}
                    </span>
                  )}
                  <button
                    className={isFav ? "vd-hero__fav vd-hero__fav--active" : "vd-hero__fav"}
                    type="button"
                    onClick={() => setIsFav((v) => !v)}
                    aria-label="Add to wishlist"
                  >
                    <Icon name="heart" size={18} />
                  </button>
                  {vehicle.images?.filter(Boolean)[selectedImage] ? (
                    <img
                      src={vehicle.images.filter(Boolean)[selectedImage]}
                      alt={vehicle.name}
                      className="vd-hero__img"
                    />
                  ) : (
                    <Icon name="twoWheeler" size={72} color="#869efd" />
                  )}
                </div>
                {vehicle.images?.filter(Boolean).length > 1 && (
                  <div className="vd-thumb-row">
                    {vehicle.images.filter(Boolean).map((img, i) => (
                      <button
                        key={img}
                        type="button"
                        className={i === selectedImage ? "vd-thumb vd-thumb--active" : "vd-thumb"}
                        onClick={() => setSelectedImage(i)}
                      >
                        <img src={img} alt={`${vehicle.name} ${i + 1}`} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="vd-card">
                <div className="vd-headline">
                  <div>
                    <div className="vd-headline__badges">
                      <span className="vd-badge-chip">{vehicle.category}</span>
                    </div>
                    <h1>{vehicle.name}</h1>
                  </div>
                  <div className="vd-headline__price">
                    <div className="vd-headline__price-row">
                      <strong>₹{vehicle.dailyRate}</strong>
                      <span>/day</span>
                    </div>
                    <span className="vd-headline__price-sub">Refundable deposit applies</span>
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
                    <span className="vd-spec-cell__value">{vehicle.spec}</span>
                    <span className="vd-spec-cell__note">{vehicle.specSub || "—"}</span>
                  </div>
                  <div className="vd-spec-cell">
                    <div className="vd-spec-cell__head">
                      <span className="vd-spec-cell__label">Transmission</span>
                      <Icon name="tune" size={16} color="#0034A8" />
                    </div>
                    <span className="vd-spec-cell__value">{vehicle.transmission}</span>
                    <span className="vd-spec-cell__note">{vehicle.transmissionSub || "—"}</span>
                  </div>
                  <div className="vd-spec-cell">
                    <div className="vd-spec-cell__head">
                      <span className="vd-spec-cell__label">Category</span>
                      <Icon name="shield" size={16} color="#0034A8" />
                    </div>
                    <span className="vd-spec-cell__value">{vehicle.category}</span>
                    <span className="vd-spec-cell__note">&nbsp;</span>
                  </div>
                  <div className="vd-spec-cell">
                    <div className="vd-spec-cell__head">
                      <span className="vd-spec-cell__label">Model Year</span>
                      <Icon name="calendar" size={16} color="#0034A8" />
                    </div>
                    <span className="vd-spec-cell__value">{vehicle.year}</span>
                    <span className="vd-spec-cell__note">&nbsp;</span>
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
                        <span className="vd-shop__name">{vehicle.shopName}</span>
                        <span className="vd-shop__instant">
                          <Icon name="bolt" size={13} />
                          Instant Confirmation
                        </span>
                      </div>
                      <span className="vd-shop__addr">
                        <Icon name="pinDrop" size={14} />
                        {vehicle.shopCity}, {vehicle.shopState}
                      </span>
                    </div>
                  </div>
                  {vehicle.googleMapLink && (
                    <a className="vd-call-btn" href={vehicle.googleMapLink} target="_blank" rel="noopener noreferrer">
                      <Icon name="pinDrop" size={16} />
                      View Map
                    </a>
                  )}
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
                  <Icon name={isAvailable ? "checkCircle" : "alert"} size={16} color={isAvailable ? "#004C1D" : "#BA1A1A"} />
                  <span>{isAvailable ? "Available for selected dates" : "Fully booked for these dates"}</span>
                </div>

                <div className="vd-timeline">
                  <div className="vd-timeline__point">
                    <div className="vd-timeline__dot vd-timeline__dot--pickup">
                      <Icon name="key" size={13} />
                    </div>
                    <div>
                      <span className="vd-timeline__label">Pickup</span>
                      <div className="vd-timeline__value">{formatWindow(pickupAt)}</div>
                      <span className="vd-timeline__sub">{vehicle.shopName}</span>
                    </div>
                  </div>
                  <div className="vd-timeline__point">
                    <div className="vd-timeline__dot vd-timeline__dot--drop">
                      <Icon name="assignmentReturn" size={13} />
                    </div>
                    <div>
                      <span className="vd-timeline__label">Drop-off</span>
                      <div className="vd-timeline__value">{formatWindow(returnAt)}</div>
                      <span className="vd-timeline__sub">{vehicle.shopName}</span>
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
                  <div className="vd-price-line vd-price-line--stacked">
                    <span className="vd-price-line__label vd-price-line__label--stacked">
                      Refundable security deposit
                      <span className="vd-price-line__note">Collected at pickup · not charged now</span>
                    </span>
                    <span className="vd-price-line__value vd-price-line__value--deposit">₹{vehicle.deposit.toLocaleString("en-IN")}</span>
                  </div>

                  <div className="vd-total-bar">
                    <div className="vd-total-bar__label">
                      <span>Total Payable</span>
                      <span>No hidden yard surcharges</span>
                    </div>
                    <span className="vd-total-bar__value">₹{totalPayable.toLocaleString("en-IN")}</span>
                  </div>
                </div>

                {bookingError && (
                  <div className="vd-alert" style={{ background: "rgba(186, 26, 26, 0.08)" }}>
                    <Icon name="alert" size={16} color="#BA1A1A" />
                    <span>{bookingError}</span>
                  </div>
                )}

                <button className="vd-pay-btn" type="button" disabled={!isAvailable || submitting} onClick={handleProceedToPay}>
                  {submitting ? "Holding your booking..." : "Proceed To Pay"}
                  {!submitting && <Icon name="arrowRight" size={18} color="#FFFFFF" />}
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
