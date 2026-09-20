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
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/bikes", bikeRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin/locations", locationRoutes);
app.use("/api/admin/shop-owners", shopOwnerRoutes);
app.use("/api/admin/stats", adminStatsRoutes);
app.use("/api/admin/vehicles", vehicleRoutes);
app.use("/api/bookings", bookingRoutes);

app.use(errorHandler);

module.exports = app;
