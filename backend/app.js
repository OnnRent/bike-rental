const express = require("express");
const cors = require("cors");
const bikeRoutes = require("./routes/bikeRoutes");
const userRoutes = require("./routes/userRoutes");
const authRoutes = require("./routes/authRoutes");
const locationRoutes = require("./routes/locationRoutes");
const shopOwnerRoutes = require("./routes/shopOwnerRoutes");
const adminStatsRoutes = require("./routes/adminStatsRoutes");
const vehicleRoutes = require("./routes/vehicleRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const diagnosticsRoutes = require("./routes/diagnosticsRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const seoRoutes = require("./routes/seoRoutes");
const errorHandler = require("./middleware/errorHandler");
const requestLogger = require("./middleware/requestLogger");

const app = express();

// First middleware in the chain — logs every request on every route,
// including the raw-body payment webhook mounted below.
app.use(requestLogger);

app.use(cors());

// Liveness probe for Railway (no DB/auth).
app.get("/health", (req, res) => res.json({ ok: true }));

// Mounted before express.json() — the Razorpay webhook route needs the raw
// request body to verify its signature.
app.use("/api/payments", paymentRoutes);

app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/bikes", bikeRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin/locations", locationRoutes);
app.use("/api/admin/shop-owners", shopOwnerRoutes);
app.use("/api/admin/stats", adminStatsRoutes);
app.use("/api/admin/vehicles", vehicleRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/analytics", analyticsRoutes);
// Temporary — see controllers/diagnosticsController.js header comment.
app.use("/api/diagnostics", diagnosticsRoutes);
app.use("/api/seo", seoRoutes);

app.use(errorHandler);

module.exports = app;
