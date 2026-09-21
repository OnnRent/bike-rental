import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import Home from "./pages/Home";
import { ScrollToTop } from "./components/ScrollToTop";
import { UserAreaGuard } from "./components/UserAreaGuard";

// Everything except Home is lazy — a rider landing on "/" should only ever
// download Home's code plus shared vendor chunks, not the entire admin panel
// and shop-owner panel bundled into the same file (was one 450KB chunk).
const SearchResults = lazy(() => import("./pages/SearchResults"));
const VehicleDetails = lazy(() => import("./pages/VehicleDetails"));
const BookingPayment = lazy(() => import("./pages/BookingPayment"));
const BookingConfirmed = lazy(() => import("./pages/BookingConfirmed"));
const MyBookings = lazy(() => import("./pages/MyBookings"));
const Profile = lazy(() => import("./pages/Profile"));
const Login = lazy(() => import("./pages/Login"));
const CompleteProfile = lazy(() => import("./pages/CompleteProfile"));
const HowItWorks = lazy(() => import("./pages/HowItWorks"));
const Support = lazy(() => import("./pages/Support"));
const TermsOfService = lazy(() => import("./pages/TermsOfService"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const RefundPolicy = lazy(() => import("./pages/RefundPolicy"));
const ContactUs = lazy(() => import("./pages/ContactUs"));
const AboutUs = lazy(() => import("./pages/AboutUs"));

const AdminLayout = lazy(() => import("./layouts/AdminLayout"));
const AdminLocations = lazy(() => import("./pages/admin/AdminLocations"));
const AdminShopOwners = lazy(() => import("./pages/admin/AdminShopOwners"));
const AdminVehicles = lazy(() => import("./pages/admin/AdminVehicles"));
const AdminAnalytics = lazy(() => import("./pages/admin/AdminAnalytics"));

const ShopLayout = lazy(() => import("./layouts/ShopLayout"));
const ShopBookings = lazy(() => import("./pages/shop/ShopBookings"));
const ShopBookingDetail = lazy(() => import("./pages/shop/ShopBookingDetail"));
const ShopPickupInspection = lazy(() => import("./pages/shop/ShopPickupInspection"));
const ShopReturnInspection = lazy(() => import("./pages/shop/ShopReturnInspection"));
const ShopReturnSettlement = lazy(() => import("./pages/shop/ShopReturnSettlement"));
const ShopWalkInUserDetails = lazy(() => import("./pages/shop/ShopWalkInUserDetails"));
// ShopWalkInOtpVerify isn't routed — see the file for why (mirrors Login's
// SKIP_OTP_SCREEN bypass while MSG91 is disabled).
const ShopWalkInPayment = lazy(() => import("./pages/shop/ShopWalkInPayment"));
const ShopFleet = lazy(() => import("./pages/shop/ShopFleet"));
const ShopFleetSelectVehicle = lazy(() => import("./pages/shop/ShopFleetSelectVehicle"));
const ShopFleetSetCharges = lazy(() => import("./pages/shop/ShopFleetSetCharges"));
const ShopAnalytics = lazy(() => import("./pages/shop/ShopAnalytics"));

function RouteFallback() {
  return <div style={{ padding: 40, textAlign: "center", color: "#747686" }}>Loading...</div>;
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Public legal/info pages — accessible to every role (rider, shop
              owner, admin), so they sit outside UserAreaGuard entirely. */}
          <Route path="/terms" element={<TermsOfService />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/refund-policy" element={<RefundPolicy />} />
          <Route path="/contact" element={<ContactUs />} />
          <Route path="/about" element={<AboutUs />} />

          <Route element={<UserAreaGuard />}>
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<SearchResults />} />
            <Route path="/vehicles/:vehicleId" element={<VehicleDetails />} />
            <Route path="/vehicles/:vehicleId/pay" element={<BookingPayment />} />
            <Route path="/booking-confirmed" element={<BookingConfirmed />} />
            <Route path="/my-bookings" element={<MyBookings />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/complete-profile" element={<CompleteProfile />} />
            <Route path="/how-it-works" element={<HowItWorks />} />
            <Route path="/support" element={<Support />} />
          </Route>

          <Route path="/admin" element={<AdminLayout />}>
            <Route path="home" element={<Navigate to="/admin/locations" replace />} />
            <Route path="locations" element={<AdminLocations />} />
            <Route path="shop-owners" element={<AdminShopOwners />} />
            <Route path="vehicles" element={<AdminVehicles />} />
            <Route path="analytics" element={<AdminAnalytics />} />
          </Route>

          <Route path="/shop" element={<ShopLayout />}>
            <Route path="home" element={<Navigate to="/shop/bookings" replace />} />
            <Route path="bookings" element={<ShopBookings />} />
            <Route path="bookings/:bookingId" element={<ShopBookingDetail />} />
            <Route path="bookings/:bookingId/pickup" element={<ShopPickupInspection />} />
            <Route path="bookings/:bookingId/return" element={<ShopReturnInspection />} />
            <Route path="bookings/:bookingId/return/settlement" element={<ShopReturnSettlement />} />
            <Route path="walkin/user-details" element={<ShopWalkInUserDetails />} />
            <Route path="walkin/payment" element={<ShopWalkInPayment />} />
            <Route path="fleet" element={<ShopFleet />} />
            <Route path="fleet/add" element={<ShopFleetSelectVehicle />} />
            <Route path="fleet/add/charges" element={<ShopFleetSetCharges />} />
            <Route path="analytics" element={<ShopAnalytics />} />
          </Route>
        </Routes>
      </Suspense>
      <Analytics />
      <SpeedInsights />
    </BrowserRouter>
  );
}

export default App;
