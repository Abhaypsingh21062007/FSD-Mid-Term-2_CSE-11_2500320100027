import express from "express";
import Customer from "../models/Customer.js";

const router = express.Router();

// Allow only the five editable customer fields.
function customerData(req, res, next) {
  const data = {};
  for (const field of ["customerName", "email", "phone", "address", "idProofType"]) {
    if (req.body?.[field] !== undefined) data[field] = req.body[field];
  }
  if (Object.keys(data).length === 0) {
    return res.status(400).json({ message: "Enter customer details" });
  }
  req.customerData = data;
  next();
}

router.post("/", customerData, async (req, res) => {
  const customer = await Customer.create(req.customerData);
  res.status(201).json(customer);
});

router.get("/", async (req, res) => {
  const customers = await Customer.find();
  res.json(customers);
});

router.get("/:id", async (req, res) => {
  const customer = await Customer.findById(req.params.id);
  if (!customer) return res.status(404).json({ message: "Customer not found" });
  res.json(customer);
});

router.put("/:id", customerData, async (req, res) => {
  const customer = await Customer.findByIdAndUpdate(req.params.id, req.customerData, {
    returnDocument: "after",
    runValidators: true
  });
  if (!customer) return res.status(404).json({ message: "Customer not found" });
  res.json(customer);
});

router.delete("/:id", async (req, res) => {
  const customer = await Customer.findByIdAndDelete(req.params.id);
  if (!customer) return res.status(404).json({ message: "Customer not found" });
  res.json({ message: "Customer deleted successfully" });
});

export default router;
