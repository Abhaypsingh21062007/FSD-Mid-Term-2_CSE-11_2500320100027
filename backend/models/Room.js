import mongoose from "mongoose";

const roomSchema = new mongoose.Schema({
  roomNumber: { type: String, required: true, unique: true, trim: true },
  roomType: {
    type: String,
    required: true,
    lowercase: true,
    enum: ["single", "double", "triple"]
  },
  pricePerNight: { type: Number, required: true, min: 0 },
  capacity: {
    type: Number,
    required: true,
    min: 1,
    validate: { validator: Number.isInteger, message: "Capacity must be a whole number" }
  },
  amenities: [String],
  status: {
    type: String,
    required: true,
    lowercase: true,
    enum: ["available", "maintenance"],
    default: "available"
  },
  createdAt: { type: Date, default: Date.now, immutable: true }
});

export default mongoose.model("Room", roomSchema);
