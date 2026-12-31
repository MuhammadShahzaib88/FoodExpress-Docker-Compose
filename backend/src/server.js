const cors = require("cors");
const express = require("express");
const mongoose = require("mongoose");
const Food = require("./models/Food");
const Order = require("./models/Order");
const Review = require("./models/Review");
const admin = require("./admin");
const seedFoodsIfEmpty = require("./seedFoods");

const app = express();
const port = Number(process.env.PORT) || 3000;
const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error("MONGODB_URI must be configured.");
}

app.use(
  cors({
    origin: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
      : true
  })
);
app.use(express.json({ limit: "32kb" }));

app.use("/api/admin", admin.router);

app.get("/api/health", (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected"
  });
});

app.get("/api/foods", async (_req, res, next) => {
  try {
    const foods = await Food.find().sort({ featured: -1, name: 1 }).lean();
    res.json(foods);
  } catch (error) {
    next(error);
  }
});

app.get("/api/reviews", async (_req, res, next) => {
  try {
    res.json(await Review.find().sort({ createdAt: -1 }).limit(30).lean());
  } catch (error) {
    next(error);
  }
});

// At most 10 new reviews per minute, to slow down spam
let recentReviews = [];

app.post("/api/reviews", async (req, res, next) => {
  try {
    recentReviews = recentReviews.filter((time) => time > Date.now() - 60000);
    if (recentReviews.length >= 10) {
      return res.status(429).json({ error: "Too many reviews. Please try again in a minute." });
    }
    const { name, rating, comment } = req.body ?? {};
    if (typeof name !== "string" || !name.trim() || name.length > 60 ||
        typeof comment !== "string" || !comment.trim() || comment.length > 500 ||
        !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({ error: "Enter your name, a rating from 1 to 5 and a short comment." });
    }
    recentReviews.push(Date.now());
    res.status(201).json(await Review.create({ name, rating, comment }));
  } catch (error) {
    next(error);
  }
});

app.post("/api/orders", async (req, res, next) => {
  try {
    const { customer, items } = req.body ?? {};
    const name = typeof customer?.name === "string" ? customer.name.trim() : "";
    const phone = typeof customer?.phone === "string" ? customer.phone.trim() : "";
    const address = typeof customer?.address === "string" ? customer.address.trim() : "";

    if (!name || name.length > 100) {
      return res.status(400).json({ error: "Enter a customer name (up to 100 characters)." });
    }
    if (!/^[+()\d\s.-]{7,30}$/.test(phone)) {
      return res.status(400).json({ error: "Enter a valid phone number." });
    }
    if (!address || address.length > 500) {
      return res.status(400).json({ error: "Enter a delivery address (up to 500 characters)." });
    }
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return res.status(400).json({ error: "An order must contain between 1 and 50 items." });
    }

    const requestedItems = new Map();
    for (const item of items) {
      if (
        !item ||
        typeof item.foodId !== "string" ||
        !mongoose.isValidObjectId(item.foodId) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 99
      ) {
        return res.status(400).json({ error: "Each item needs a valid foodId and quantity from 1 to 99." });
      }
      const foodId = item.foodId;
      requestedItems.set(foodId, (requestedItems.get(foodId) ?? 0) + item.quantity);
      if (requestedItems.get(foodId) > 99) {
        return res.status(400).json({ error: "The quantity for each food item cannot exceed 99." });
      }
    }

    const foods = await Food.find({ _id: { $in: [...requestedItems.keys()] } }).lean();
    if (foods.length !== requestedItems.size) {
      return res.status(400).json({ error: "One or more selected foods are no longer available." });
    }

    const orderItems = foods.map((food) => ({
      foodId: food._id,
      name: food.name,
      price: food.price,
      quantity: requestedItems.get(food._id.toString())
    }));
    const total = Number(
      orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
    );
    const order = await Order.create({
      customer: { name, phone, address },
      items: orderItems,
      total
    });

    res.status(201).json({
      message: "Your order has been received.",
      order: {
        id: order.id,
        customer: order.customer,
        items: order.items,
        total: order.total,
        status: order.status,
        createdAt: order.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/orders", admin.requireAdmin, async (_req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 }).lean();
    res.json(orders);
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  console.error(error);
  if (error instanceof SyntaxError && "body" in error) {
    return res.status(400).json({ error: "Request body must be valid JSON." });
  }
  if (error.name === "ValidationError") {
    return res.status(400).json({ error: "The order details are invalid." });
  }
  res.status(500).json({ error: "An unexpected server error occurred." });
});

async function start() {
  await mongoose.connect(mongoUri);
  await seedFoodsIfEmpty();
  app.listen(port, "0.0.0.0", () => {
    console.log(`FoodExpress API listening on port ${port}.`);
  });
}

start().catch((error) => {
  console.error("Failed to start FoodExpress API:", error);
  process.exitCode = 1;
});
