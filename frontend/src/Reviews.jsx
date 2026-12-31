import { useEffect, useState } from "react";

const empty = { name: "", rating: 5, comment: "" };
export const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);

export default function Reviews() {
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState("");

  const load = () => fetch("/api/reviews").then((r) => (r.ok ? r.json() : [])).then(setReviews).catch(() => {});
  useEffect(() => { load(); }, []);

  async function submit(event) {
    event.preventDefault();
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, rating: Number(form.rating) })
      });
      if (!response.ok) throw new Error((await response.json()).error);
      setForm(empty);
      setMessage("Thank you for your review!");
      load();
    } catch (error) {
      setMessage(error.message || "Could not send your review.");
    }
  }

  return (
    <section className="reviews page-shell" id="reviews">
      <h2>Customer reviews</h2>
      <form onSubmit={submit}>
        <input required maxLength="60" placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <select aria-label="Rating" value={form.rating} onChange={(e) => setForm({ ...form, rating: e.target.value })}>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{stars(n)}</option>)}
        </select>
        <textarea required maxLength="500" rows="3" placeholder="How was your food?" value={form.comment} onChange={(e) => setForm({ ...form, comment: e.target.value })} />
        <button className="primary-button">Send review</button>
      </form>
      <p role="status">{message}</p>
      {reviews.length === 0 && <p>No reviews yet. Be the first!</p>}
      <div className="review-grid">
        {reviews.map((review) => (
          <article key={review._id}>
            <span className="review-stars">{stars(review.rating)}</span>
            <p>{review.comment}</p>
            <strong>{review.name}</strong>
          </article>
        ))}
      </div>
    </section>
  );
}
