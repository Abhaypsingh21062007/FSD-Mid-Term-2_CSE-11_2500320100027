import express from "express";
import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Room from "../models/Room.js";
import Customer from "../models/Customer.js";

const router = express.Router();
const day = 86400000;

function validDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

router.post("/", async (req, res) => {
  const { customerId, roomId, checkInDate, checkOutDate, numberOfGuests } = req.body || {};
  if (!mongoose.isObjectIdOrHexString(roomId) || !mongoose.isObjectIdOrHexString(customerId)) {
    return res.status(400).json({ message: "Enter valid room and customer IDs" });
  }
  if (!validDate(checkInDate) || !validDate(checkOutDate) || checkOutDate <= checkInDate) {
    return res.status(400).json({ message: "Use YYYY-MM-DD dates with check-out after check-in" });
  }

  const room = await Room.findById(roomId);
  if (!room) return res.status(404).json({ message: "Room not found" });
  if (!await Customer.exists({ _id: customerId })) {
    return res.status(404).json({ message: "Customer not found" });
  }
  if (room.status !== "available") {
    return res.status(409).json({ message: "Room is under maintenance" });
  }
  if (!Number.isInteger(numberOfGuests) || numberOfGuests < 1 || numberOfGuests > room.capacity) {
    return res.status(400).json({ message: "Guests must be between 1 and " + room.capacity });
  }

  // Checkout day is free for the next guest.
  const nights = [];
  const end = Date.parse(checkOutDate);
  for (let time = Date.parse(checkInDate); time < end; time += day) {
    nights.push(new Date(time));
  }
  const booking = await Booking.create({
    customerId, roomId, checkInDate, checkOutDate, numberOfGuests, nights,
    totalAmount: Number((nights.length * room.pricePerNight).toFixed(2))
  });
  res.status(201).json(await Booking.findById(booking._id).populate("customerId roomId"));
});

router.get("/", async (req, res) => {
  res.json(await Booking.find().populate("customerId roomId").sort({ bookingDate: -1 }));
});

router.get("/customer/:customerId", async (req, res) => {
  const bookings = await Booking.find({ customerId: req.params.customerId }).populate("customerId roomId");
  res.json(bookings);
});

router.get("/:id", async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate("customerId roomId");
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  res.json(booking);
});

router.put("/:id/cancel", async (req, res) => {
  const booking = await Booking.findByIdAndUpdate(req.params.id,
    { bookingStatus: "Cancelled" }, { returnDocument: "after" }
  ).populate("customerId roomId");
  if (!booking) return res.status(404).json({ message: "Booking not found" });
  res.json(booking);
});

export default router;
