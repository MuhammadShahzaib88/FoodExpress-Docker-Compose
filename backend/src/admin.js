const crypto = require("crypto");
const express = require("express");
const mongoose = require("mongoose");
const Food = require("./models/Food");
const Order = require("./models/Order");
const Review = require("./models/Review");

const password = process.env.ADMIN_PASSWORD;
if (!password || password.length < 8) {
  throw new Error("ADMIN_PASSWORD (8+ characters) must be configured.");
}

// Signed token, valid for 8 hours. Keep the secret stable across restarts and tasks.
const secretValue = process.env.ADMIN_TOKEN_SECRET;
if (!secretValue || secretValue.length < 32) {
  throw new Error("ADMIN_TOKEN_SECRET (at least 32 characters) must be configured.");
}
const secret = Buffer.from(secretValue, "utf8");
const sign = (value) => crypto.createHmac("sha256", secret).update(value).digest("hex");
const hash = (value) => crypto.createHash("sha256").update(value).digest();

function requireAdmin(req, res, next) {
  const [expires, signature = ""] = (req.headers.authorization || "").replace("Bearer ", "").split(".");
  const valid = Number(expires) > Date.now() && signature.length === 64 &&
    crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(sign(expires)));
  if (!valid) return res.status(401).json({ error: "Admin login required." });
  next();
}

const router = express.Router();
let failures = [];

router.post("/login", (req, res) => {
  failures = failures.filter((time) => time > Date.now() - 60000);
  if (failures.length >= 10) return res.status(429).json({ error: "Too many attempts. Wait one minute." });
  if (!crypto.timingSafeEqual(hash(String(req.body?.password ?? "")), hash(password))) {
    failures.push(Date.now());
    return res.status(401).json({ error: "Wrong password." });
  }
  const expires = String(Date.now() + 8 * 60 * 60 * 1000);
  res.json({ token: `${expires}.${sign(expires)}` });
});

router.use(requireAdmin);

const pickFood = ({ name, description, price, image, category } = {}) =>
  ({ name, description, price, image, category });

router.param("id", (req, res, next, id) =>
  mongoose.isValidObjectId(id) ? next() : res.status(400).json({ error: "Invalid id." }));

router.post("/foods", async (req, res, next) => {
  try {
    res.status(201).json(await Food.create(pickFood(req.body)));
  } catch (error) { next(error); }
});

router.put("/foods/:id", async (req, res, next) => {
  try {
    const food = await Food.findByIdAndUpdate(req.params.id, pickFood(req.body), { returnDocument: "after", runValidators: true });
    if (!food) return res.status(404).json({ error: "Product not found." });
    res.json(food);
  } catch (error) { next(error); }
});

router.delete("/foods/:id", async (req, res, next) => {
  try {
    await Food.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (error) { next(error); }
});

router.patch("/orders/:id", async (req, res, next) => {
  try {
    const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body?.status }, { returnDocument: "after", runValidators: true });
    if (!order) return res.status(404).json({ error: "Order not found." });
    res.json(order);
  } catch (error) { next(error); }
});

router.delete("/reviews/:id", async (req, res, next) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (error) { next(error); }
});

module.exports = { router, requireAdmin };
