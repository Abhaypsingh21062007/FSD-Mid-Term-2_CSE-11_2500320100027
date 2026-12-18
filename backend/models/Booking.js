import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema({
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: "Customer", required: true },
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
  checkInDate: { type: Date, required: true },
  checkOutDate: { type: Date, required: true },
  numberOfGuests: { type: Number, required: true, min: 1 },
  totalAmount: { type: Number, required: true },
  bookingStatus: { type: String, enum: ["Confirmed", "Cancelled"], default: "Confirmed" },
  bookingDate: { type: Date, default: Date.now },
  nights: { type: [Date], select: false }
});

// Only one confirmed booking per room per night, even for simultaneous requests.
bookingSchema.index({ roomId: 1, nights: 1 }, {
  unique: true,
  partialFilterExpression: { bookingStatus: "Confirmed" }
});

export default mongoose.model("Booking", bookingSchema);
