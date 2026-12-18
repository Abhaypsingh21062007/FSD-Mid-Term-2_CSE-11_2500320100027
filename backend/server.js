import express from "express";
import mongoose from "mongoose";
import "dotenv/config";
import roomRoutes from "./routes/roomRoutes.js";
import customerRoutes from "./routes/customerRoutes.js";
import Room from "./models/Room.js";
import Booking from "./models/Booking.js";
import bookingRoutes from "./routes/bookingRoutes.js";

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.use("/api/rooms", roomRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/bookings", bookingRoutes);

// Express 5 sends errors from async routes here.
app.use((err, req, res, next) => {
  if (err.code === 11000) {
    if (req.path.startsWith("/api/bookings")) {
      return res.status(409).json({ message: "Room already booked for these dates" });
    }
    return res.status(409).json({ message: "Room number already exists" });
  }
  if (err.name === "CastError") {
    if (req.path.startsWith("/api/bookings")) {
      return res.status(400).json({ message: "Invalid booking, room or customer ID" });
    }
    const item = req.path.startsWith("/api/customers/") ? "customer" : "room";
    return res.status(400).json({ message: "Invalid " + item + " ID" });
  }
  if (err.name === "ValidationError") {
    return res.status(400).json({ message: err.message });
  }
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Invalid JSON" });
  }
  res.status(500).json({ message: "Server error" });
});

try {
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017", {
    dbName: "hotel"
  });
  await Room.init(); // Wait for the unique room number index.
  await Booking.init();
  console.log("MongoDB connected");
  app.listen(port, () => console.log("Server running on port " + port));
} catch (error) {
  console.error("MongoDB startup failed:", error.message);
  process.exit(1);
}
