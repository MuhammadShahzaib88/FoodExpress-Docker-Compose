```jsx
import { useCallback, useEffect, useState } from "react";
import { stars } from "./Reviews.jsx";

const categories = ["Burgers", "Pizza", "Bowls", "Pasta", "Vegetarian", "Mains", "Desserts"];
const statuses = ["received", "preparing", "delivered", "cancelled"];
const empty = { name: "", description: "", price: "", image: "", category: "Burgers" };

const money = (amount) =>
  `Rs. ${new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: 0
  }).format(amount || 0)}`;

export default function Admin() {
  const [token, setToken] = useState(sessionStorage.getItem("adminToken") || "");
  const [password, setPassword] = useState("");
  const [orders, setOrders] = useState([]);
  const [foods, setFoods] = useState([]);
  const [form, setForm] = useState(empty);
  const [reviews, setReviews] = useState([]);
  const [message, setMessage] = useState("");

  const logout = () => { sessionStorage.removeItem("adminToken"); setToken(""); };

  const api = useCallback(async (path, method = "GET", body) => {
    const response = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: body && JSON.stringify(body)
    });
    const result = await response.json();
    if (response.status === 401 && token) logout();
    if (!response.ok) throw new Error(result.error);
    return result;
  }, [token]);

  const load = useCallback(async () => {
    try {
      setOrders(await api("/api/orders"));
      setFoods(await api("/api/foods"));
      setReviews(await api("/api/reviews"));
    } catch (error) { setMessage(error.message); }
  }, [api]);

  useEffect(() => {
    if (!token) return;
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [token, load]);

  const run = async (action, done) => {
    try { await action(); setMessage(done); await load(); }
    catch (error) { setMessage(error.message); }
  };

  async function login(event) {
    event.preventDefault();
    try {
      const result = await api("/api/admin/login", "POST", { password });
      sessionStorage.setItem("adminToken", result.token);
      setToken(result.token); setPassword(""); setMessage("");
    } catch (error) { setMessage(error.message); }
  }

  function save(event) {
    event.preventDefault();
    const { _id, ...food } = form;
    run(async () => {
      await api(_id ? `/api/admin/foods/${_id}` : "/api/admin/foods", _id ? "PUT" : "POST", { ...food, price: Number(food.price) });
      setForm(empty);
    }, "Product saved.");
  }

  const field = (key, label, type = "text") => (
    <input required type={type} step="0.01" min="0" placeholder={label} aria-label={label}
      value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
  );

  if (!token) return (
    <main className="admin admin-login">
      <h1>Admin login</h1>
      <form onSubmit={login}>
        <input type="password" required placeholder="Admin password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <button>Login</button>
      </form>
      <p>{message}</p>
      <a href="#home">← Back to shop</a>
    </main>
  );

  return (
    <main className="admin">
      <header><h1>FoodExpress Admin</h1><span><a href="#home">Shop</a> <button onClick={logout}>Logout</button></span></header>
      <p
