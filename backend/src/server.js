const crypto = require("crypto");
const cors = require("cors");
const express = require("express");
const { pool, initDb } = require("./db");
const admin = require("./admin");

const app = express();
const port = Number(process.env.PORT) || 3000;

const makeId = () => crypto.randomBytes(12).toString("hex");

app.use(cors({
  origin: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim())
    : true
}));

app.use(express.json({ limit: "32kb" }));
app.use("/api/admin", admin.router);

function foodResponse(row) {
  return {
    _id: row.id,
    name: row.name,
    description: row.description,
    price: Number(row.price),
    image: row.image,
    category: row.category,
    rating: Number(row.rating),
    prepTime: row.prep_time,
    featured: row.featured,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

function reviewResponse(row) {
  return {
    _id: row.id,
    name: row.name,
    rating: row.rating,
    comment: row.comment,
    createdAt: row.created_at
  };
}

function orderResponse(row, items) {
  return {
    _id: row.id,
    id: row.id,
    customer: {
      name: row.customer_name,
      phone: row.customer_phone,
      address: row.customer_address
    },
    items: items.map((item) => ({
      foodId: item.food_id,
      name: item.name,
      price: Number(item.price),
      quantity: item.quantity
    })),
    total: Number(row.total),
    status: row.status,
    createdAt: row.created_at
  };
}

app.get("/api/health", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", database: "connected" });
  } catch {
    res.status(503).json({ status: "unavailable", database: "disconnected" });
  }
});

app.get("/api/foods", async (_req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT * FROM foods ORDER BY featured DESC, name ASC"
    );
    res.json(result.rows.map(foodResponse));
  } catch (error) {
    next(error);
  }
});

app.get("/api/reviews", async (_req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT * FROM reviews ORDER BY created_at DESC LIMIT 30"
    );
    res.json(result.rows.map(reviewResponse));
  } catch (error) {
    next(error);
  }
});

let recentReviews = [];

app.post("/api/reviews", async (req, res, next) => {
  try {
    recentReviews = recentReviews.filter((time) => time > Date.now() - 60000);

    if (recentReviews.length >= 10) {
      return res.status(429).json({ error: "Too many reviews. Please try again in a minute." });
    }

    const { name, rating, comment } = req.body ?? {};

    if (
      typeof name !== "string" || !name.trim() || name.length > 60 ||
      typeof comment !== "string" || !comment.trim() || comment.length > 500 ||
      !Number.isInteger(rating) || rating < 1 || rating > 5
    ) {
      return res.status(400).json({
        error: "Enter your name, a rating from 1 to 5 and a short comment."
      });
    }

    const result = await pool.query(
      `INSERT INTO reviews (id, name, rating, comment)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [makeId(), name.trim(), rating, comment.trim()]
    );

    recentReviews.push(Date.now());
    res.status(201).json(reviewResponse(result.rows[0]));
  } catch (error) {
    next(error);
  }
});

app.post("/api/orders", async (req, res, next) => {
  const client = await pool.connect();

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
        !/^[a-f\d]{24}$/i.test(item.foodId) ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1 ||
        item.quantity > 99
      ) {
        return res.status(400).json({
          error: "Each item needs a valid foodId and quantity from 1 to 99."
        });
      }

      const foodId = item.foodId;
      requestedItems.set(foodId, (requestedItems.get(foodId) || 0) + item.quantity);

      if (requestedItems.get(foodId) > 99) {
        return res.status(400).json({
          error: "The quantity for each food item cannot exceed 99."
        });
      }
    }

    await client.query("BEGIN");

    const foodsResult = await client.query(
      "SELECT * FROM foods WHERE id = ANY($1::text[])",
      [[...requestedItems.keys()]]
    );

    const foods = foodsResult.rows;

    if (foods.length !== requestedItems.size) {
      await client.query("ROLLBACK");
      return res.status(400).json({
        error: "One or more selected foods are no longer available."
      });
    }

    const orderItems = foods.map((food) => ({
      foodId: food.id,
      name: food.name,
      price: Number(food.price),
      quantity: requestedItems.get(food.id)
    }));

    const total = Number(
      orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
    );

    const orderId = makeId();

    const orderResult = await client.query(
      `INSERT INTO orders
       (id, customer_name, customer_phone, customer_address, total)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [orderId, name, phone, address, total]
    );

    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items
         (id, order_id, food_id, name, price, quantity)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [makeId(), orderId, item.foodId, item.name, item.price, item.quantity]
      );
    }

    await client.query("COMMIT");

    res.status(201).json({
      message: "Your order has been received.",
      order: orderResponse(orderResult.rows[0], orderItems.map((item) => ({
        food_id: item.foodId,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      })))
    });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    next(error);
  } finally {
    client.release();
  }
});

app.get("/api/orders", admin.requireAdmin, async (_req, res, next) => {
  try {
    const ordersResult = await pool.query(
      "SELECT * FROM orders ORDER BY created_at DESC"
    );

    const itemsResult = await pool.query(
      "SELECT * FROM order_items ORDER BY order_id"
    );

    const orders = ordersResult.rows.map((order) =>
      orderResponse(
        order,
        itemsResult.rows.filter((item) => item.order_id === order.id)
      )
    );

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

  res.status(500).json({ error: "An unexpected server error occurred." });
});

async function start() {
  await initDb();

  app.listen(port, "0.0.0.0", () => {
    console.log(`FoodExpress API listening on port ${port}.`);
  });
}

start().catch((error) => {
  console.error("Failed to start FoodExpress API:", error);
  process.exitCode = 1;
});
