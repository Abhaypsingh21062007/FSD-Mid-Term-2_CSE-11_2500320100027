import express from "express";
import mongoose from "mongoose";
import "dotenv/config";
import roomRoutes from "./routes/roomRoutes.js";
import Room from "./models/Room.js";

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json());

app.use("/api/rooms", roomRoutes);

// Express 5 sends errors from async routes here.
app.use((err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(409).json({ message: "Room number already exists" });
  }
  if (err.name === "CastError") {
    return res.status(400).json({ message: "Invalid room ID" });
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
  await mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/hotel");
  await Room.init(); // Wait for the unique room number index.
  console.log("MongoDB connected");
  app.listen(port, () => console.log("Server running on port " + port));
} catch (error) {
  console.error("MongoDB startup failed:", error.message);
  process.exit(1);
}
