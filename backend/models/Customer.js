import mongoose from "mongoose";

const customerSchema = new mongoose.Schema({
  customerName: { type: String, required: true, trim: true },
  email: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email address"]
  },
  phone: {
    type: String,
    required: true,
    trim: true,
    match: [/^\+?\d[\d -]*$/, "Invalid phone number"]
  },
  address: { type: String, required: true, trim: true },
  idProofType: {
    type: String,
    required: true,
    trim: true,
    enum: ["Aadhaar", "Passport", "Driving Licence"]
  },
  createdAt: { type: Date, default: Date.now, immutable: true }
});

export default mongoose.model("Customer", customerSchema);
