import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import Home from "./pages/Home";
import SearchResults from "./pages/SearchResults";
import VehicleDetails from "./pages/VehicleDetails";
import BookingPayment from "./pages/BookingPayment";
import BookingConfirmed from "./pages/BookingConfirmed";
import MyBookings from "./pages/MyBookings";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import CompleteProfile from "./pages/CompleteProfile";
import HowItWorks from "./pages/HowItWorks";
import Support from "./pages/Support";
import AdminLayout from "./layouts/AdminLayout";
import AdminLocations from "./pages/admin/AdminLocations";
import AdminShopOwners from "./pages/admin/AdminShopOwners";
import AdminVehicles from "./pages/admin/AdminVehicles";
import AdminAnalytics from "./pages/admin/AdminAnalytics";
import ShopLayout from "./layouts/ShopLayout";
import ShopBookings from "./pages/shop/ShopBookings";
import ShopBookingDetail from "./pages/shop/ShopBookingDetail";
import ShopPickupInspection from "./pages/shop/ShopPickupInspection";
import ShopReturnInspection from "./pages/shop/ShopReturnInspection";
import ShopReturnSettlement from "./pages/shop/ShopReturnSettlement";
import ShopWalkInUserDetails from "./pages/shop/ShopWalkInUserDetails";
import ShopWalkInOtpVerify from "./pages/shop/ShopWalkInOtpVerify";
import ShopWalkInPayment from "./pages/shop/ShopWalkInPayment";
import ShopFleet from "./pages/shop/ShopFleet";
import ShopFleetSelectVehicle from "./pages/shop/ShopFleetSelectVehicle";
import ShopFleetSetCharges from "./pages/shop/ShopFleetSetCharges";
import ShopAnalytics from "./pages/shop/ShopAnalytics";
import { ScrollToTop } from "./components/ScrollToTop";

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/search" element={<SearchResults />} />
        <Route path="/vehicles/:vehicleId" element={<VehicleDetails />} />
        <Route path="/vehicles/:vehicleId/pay" element={<BookingPayment />} />
        <Route path="/booking-confirmed" element={<BookingConfirmed />} />
        <Route path="/my-bookings" element={<MyBookings />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/login" element={<Login />} />
        <Route path="/complete-profile" element={<CompleteProfile />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route path="/support" element={<Support />} />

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
          <Route path="walkin/otp" element={<ShopWalkInOtpVerify />} />
          <Route path="walkin/payment" element={<ShopWalkInPayment />} />
          <Route path="fleet" element={<ShopFleet />} />
          <Route path="fleet/add" element={<ShopFleetSelectVehicle />} />
          <Route path="fleet/add/charges" element={<ShopFleetSetCharges />} />
          <Route path="analytics" element={<ShopAnalytics />} />
        </Route>
      </Routes>
      <Analytics />
      <SpeedInsights />
    </BrowserRouter>
  );
}

export default App;
