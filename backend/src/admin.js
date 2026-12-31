const crypto = require("crypto");
const express = require("express");
const { pool } = require("./db");

const password = process.env.ADMIN_PASSWORD;
if (!password || password.length < 8) {
  throw new Error("ADMIN_PASSWORD (8+ characters) must be configured.");
}

const secretValue = process.env.ADMIN_TOKEN_SECRET;
if (!secretValue || secretValue.length < 32) {
  throw new Error("ADMIN_TOKEN_SECRET (at least 32 characters) must be configured.");
}

const secret = Buffer.from(secretValue, "utf8");
const makeId = () => crypto.randomBytes(12).toString("hex");
const sign = (value) => crypto.createHmac("sha256", secret).update(value).digest("hex");
const hash = (value) => crypto.createHash("sha256").update(value).digest();

function requireAdmin(req, res, next) {
  const [expires, signature = ""] = (req.headers.authorization || "")
    .replace("Bearer ", "")
    .split(".");

  const expected = sign(expires || "");
  const valid = Number(expires) > Date.now() &&
    signature.length === 64 &&
    crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));

  if (!valid) return res.status(401).json({ error: "Admin login required." });
  next();
}

const router = express.Router();
let failures = [];

router.post("/login", (req, res) => {
  failures = failures.filter((time) => time > Date.now() - 60000);

  if (failures.length >= 10) {
    return res.status(429).json({ error: "Too many attempts. Wait one minute." });
  }

  if (!crypto.timingSafeEqual(hash(String(req.body?.password ?? "")), hash(password))) {
    failures.push(Date.now());
    return res.status(401).json({ error: "Wrong password." });
  }

  const expires = String(Date.now() + 8 * 60 * 60 * 1000);
  res.json({ token: `${expires}.${sign(expires)}` });
});

router.use(requireAdmin);

const validId = (id) => /^[a-f\d]{24}$/i.test(id);

router.param("id", (req, res, next, id) => {
  if (!validId(id)) return res.status(400).json({ error: "Invalid id." });
  next();
});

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

router.post("/foods", async (req, res, next) => {
  try {
    const { name, description, price, image, category } = req.body ?? {};

    if (
      typeof name !== "string" || !name.trim() || name.length > 150 ||
      typeof description !== "string" || !description.trim() ||
      !Number.isFinite(Number(price)) || Number(price) < 0 ||
      typeof image !== "string" || !image.trim() ||
      typeof category !== "string" || !category.trim()
    ) {
      return res.status(400).json({ error: "Enter valid product details." });
    }

    const result = await pool.query(
      `INSERT INTO foods (id, name, description, price, image, category)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [makeId(), name.trim(), description.trim(), Number(price), image.trim(), category.trim()]
    );

    res.status(201).json(foodResponse(result.rows[0]));
  } catch (error) {
    next(error);
  }
});

router.put("/foods/:id", async (req, res, next) => {
  try {
    const { name, description, price, image, category } = req.body ?? {};

    if (
      typeof name !== "string" || !name.trim() || name.length > 150 ||
      typeof description !== "string" || !description.trim() ||
      !Number.isFinite(Number(price)) || Number(price) < 0 ||
      typeof image !== "string" || !image.trim() ||
      typeof category !== "string" || !category.trim()
    ) {
      return res.status(400).json({ error: "Enter valid product details." });
    }

    const result = await pool.query(
      `UPDATE foods
       SET name=$2, description=$3, price=$4, image=$5, category=$6, updated_at=NOW()
       WHERE id=$1 RETURNING *`,
      [req.params.id, name.trim(), description.trim(), Number(price), image.trim(), category.trim()]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: "Product not found." });
    }

    res.json(foodResponse(result.rows[0]));
  } catch (error) {
    next(error);
  }
});

router.delete("/foods/:id", async (req, res, next) => {
  try {
    const result = await pool.query("DELETE FROM foods WHERE id=$1", [req.params.id]);

    if (!result.rowCount) {
      return res.status(404).json({ error: "Product not found." });
    }

    res.json({ ok: true });
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({ error: "This product is linked to an existing order and cannot be deleted." });
    }
    next(error);
  }
});

router.patch("/orders/:id", async (req, res, next) => {
  try {
    const { status } = req.body ?? {};
    const allowed = ["received", "preparing", "delivered", "cancelled"];

    if (!allowed.includes(status)) {
      return res.status(400).json({ error: "Invalid order status." });
    }

    const result = await pool.query(
      "UPDATE orders SET status=$2 WHERE id=$1 RETURNING *",
      [req.params.id, status]
    );

    if (!result.rowCount) {
      return res.status(404).json({ error: "Order not found." });
    }

    const items = await pool.query(
      "SELECT * FROM order_items WHERE order_id=$1",
      [req.params.id]
    );

    res.json(orderResponse(result.rows[0], items.rows));
  } catch (error) {
    next(error);
  }
});

router.delete("/reviews/:id", async (req, res, next) => {
  try {
    const result = await pool.query("DELETE FROM reviews WHERE id=$1", [req.params.id]);

    if (!result.rowCount) {
      return res.status(404).json({ error: "Review not found." });
    }

    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

module.exports = { router, requireAdmin };
