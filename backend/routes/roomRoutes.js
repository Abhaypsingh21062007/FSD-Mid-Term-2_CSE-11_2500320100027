import express from "express";
import Room from "../models/Room.js";

const router = express.Router();

// Only allow fields the administrator can edit.
function roomData(req, res, next) {
  const data = {};
  for (const field of ["roomNumber", "roomType", "pricePerNight", "capacity", "amenities", "status"]) {
    if (req.body?.[field] !== undefined) data[field] = req.body[field];
  }
  if (Object.keys(data).length === 0) {
    return res.status(400).json({ message: "Enter room details" });
  }
  if (data.amenities !== undefined && !Array.isArray(data.amenities)) {
    return res.status(400).json({ message: "Amenities must be a list" });
  }
  req.roomData = data;
  next();
}

router.post("/", roomData, async (req, res) => {
  const room = await Room.create(req.roomData);
  res.status(201).json(room);
});

router.get("/", async (req, res) => {
  const rooms = await Room.find();
  res.json(rooms);
});

router.get("/:id", async (req, res) => {
  const room = await Room.findById(req.params.id);
  if (!room) return res.status(404).json({ message: "Room not found" });
  res.json(room);
});

router.put("/:id", roomData, async (req, res) => {
  const room = await Room.findByIdAndUpdate(req.params.id, req.roomData, {
    returnDocument: "after",
    runValidators: true
  });
  if (!room) return res.status(404).json({ message: "Room not found" });
  res.json(room);
});

router.delete("/:id", async (req, res) => {
  const room = await Room.findByIdAndDelete(req.params.id);
  if (!room) return res.status(404).json({ message: "Room not found" });
  res.json({ message: "Room deleted successfully" });
});

export default router;
