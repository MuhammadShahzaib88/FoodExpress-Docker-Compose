import { useCallback, useEffect, useState } from "react";
import { stars } from "./Reviews.jsx";

const categories = ["Burgers", "Pizza", "Bowls", "Pasta", "Vegetarian", "Mains", "Desserts"];
const statuses = ["received", "preparing", "delivered", "cancelled"];
const empty = { name: "", description: "", price: "", image: "", category: "Burgers" };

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

  // New orders appear by themselves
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
      <p role="status">{message}</p>

      <h2>Orders ({orders.length})</h2>
      <div className="admin-scroll"><table>
        <thead><tr><th>Time</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order._id}>
              <td>{new Date(order.createdAt).toLocaleString()}</td>
              <td>{order.customer.name}<br />{order.customer.phone}<br />{order.customer.address}</td>
              <td>{order.items.map((item) => <div key={item.foodId}>{item.quantity} × {item.name}</div>)}</td>
              <td>Rs. {order.total.toLocaleString("en-PK")}</td>
              <td>
                <select value={order.status} onChange={(e) => run(() => api(`/api/admin/orders/${order._id}`, "PATCH", { status: e.target.value }), "Status updated.")}>
                  {statuses.map((s) => <option key={s}>{s}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>

      <h2>{form._id ? "Edit product" : "Add product"}</h2>
      <form onSubmit={save} className="admin-form">
        {field("name", "Name")}
        {field("description", "Description")}
        {field("price", "Price (PKR)", "number")}
        {field("image", "Image link (https://...)", "url")}
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <button>Save</button>
        {form._id && <button type="button" onClick={() => setForm(empty)}>Cancel</button>}
      </form>

      <h2>Products ({foods.length})</h2>
      <div className="admin-scroll"><table><tbody>
        {foods.map((food) => (
          <tr key={food._id}>
            <td>{food.name}</td><td>{food.category}</td><td>Rs. {food.price.toLocaleString("en-PK")}</td>
            <td>
              <button onClick={() => { const { _id, name, description, price, image, category } = food; setForm({ _id, name, description, price, image, category }); }}>Edit</button>{" "}
              <button onClick={() => window.confirm(`Delete ${food.name}?`) && run(() => api(`/api/admin/foods/${food._id}`, "DELETE"), "Product deleted.")}>Delete</button>
            </td>
          </tr>
        ))}
      </tbody></table></div>

      <h2>Reviews ({reviews.length})</h2>
      <div className="admin-scroll"><table><tbody>
        {reviews.map((review) => (
          <tr key={review._id}>
            <td>{review.name}</td><td>{stars(review.rating)}</td><td>{review.comment}</td>
            <td><button onClick={() => window.confirm("Delete this review?") && run(() => api(`/api/admin/reviews/${review._id}`, "DELETE"), "Review deleted.")}>Delete</button></td>
          </tr>
        ))}
      </tbody></table></div>
    </main>
  );
}
