import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Check,
  ChefHat,
  Clock3,
  Heart,
  Leaf,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  X
} from "lucide-react";
import Reviews from "./Reviews.jsx";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const categories = ["All", "Burgers", "Pizza", "Bowls", "Pasta", "Vegetarian", "Mains", "Desserts"];

async function request(path, options) {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers }
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Something went wrong. Please try again.");
  return result;
}

function FoodCard({ food, onAdd }) {
  const [favorite, setFavorite] = useState(false);

  return (
    <article className="food-card">
      <div className="food-image-wrap">
        <img className="food-image" src={food.image} alt={food.name} loading="lazy" />
        {food.featured && <span className="popular-tag"><Sparkles size={13} /> Customer favorite</span>}
        <button
          className={`favorite-button${favorite ? " is-favorite" : ""}`}
          aria-label={favorite ? `Remove ${food.name} from favorites` : `Add ${food.name} to favorites`}
          aria-pressed={favorite}
          onClick={() => setFavorite((current) => !current)}
          type="button"
        >
          <Heart size={17} />
        </button>
      </div>
      <div className="food-card-content">
        <div className="food-card-heading">
          <h3>{food.name}</h3>
          <span className="food-price">{money.format(food.price)}</span>
        </div>
        <p className="food-description">{food.description}</p>
        <div className="food-card-footer">
          <div className="food-meta">
            <span className="rating"><Star size={14} fill="currentColor" /> {food.rating.toFixed(1)}</span>
            <span><Clock3 size={14} /> {food.prepTime}</span>
          </div>
          <button className="add-button" onClick={() => onAdd(food)} aria-label={`Add ${food.name} to cart`}>
            <Plus size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}

function App() {
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState({});
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const [customer, setCustomer] = useState({ name: "", phone: "", address: "" });

  useEffect(() => {
    request("/api/foods")
      .then(setFoods)
      .catch((error) => setLoadError(error.message))
      .finally(() => setLoading(false));
  }, []);

  const visibleFoods = useMemo(
    () => category === "All" ? foods : foods.filter((food) => food.category === category),
    [foods, category]
  );
  const cartItems = useMemo(
    () => Object.values(cart).filter((item) => item.quantity > 0),
    [cart]
  );
  const itemCount = cartItems.reduce((count, item) => count + item.quantity, 0);
  const total = cartItems.reduce((sum, item) => sum + item.food.price * item.quantity, 0);

  function changeQuantity(food, amount) {
    setCart((current) => {
      const next = { ...current };
      const quantity = (next[food._id]?.quantity ?? 0) + amount;
      if (quantity <= 0) delete next[food._id];
      else next[food._id] = { food, quantity };
      return next;
    });
  }

  function addToCart(food) {
    changeQuantity(food, 1);
    setCartOpen(true);
  }

  async function submitOrder(event) {
    event.preventDefault();
    setSubmitting(true);
    setSubmitError("");
    try {
      const result = await request("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          customer,
          items: cartItems.map(({ food, quantity }) => ({ foodId: food._id, quantity }))
        })
      });
      setConfirmation(result.order);
      setCart({});
      setCartOpen(false);
      setCheckoutOpen(false);
      setCustomer({ name: "", phone: "", address: "" });
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <header className="site-header">
        <nav className="navbar page-shell" aria-label="Main navigation">
          <a className="brand" href="#home" aria-label="FoodExpress home">
            <span className="brand-mark"><ChefHat size={20} strokeWidth={2.5} /></span>
            <span>food<span className="brand-accent">express</span></span>
          </a>
          <div className="nav-links">
            <a className="nav-link active" href="#home">Home</a>
            <a className="nav-link" href="#menu">Menu</a>
            <a className="nav-link" href="#about">About</a>
            <a className="nav-link" href="#reviews">Reviews</a>
            <a className="nav-link" href="#contact">Contact</a>
            <a className="nav-link" href="#admin">Admin</a>
          </div>
          <button className="cart-button" onClick={() => setCartOpen(true)} aria-label={`Open cart, ${itemCount} items`}>
            <ShoppingBag size={18} />
            <span className="cart-button-label">Your cart</span>
            <span className="cart-count">{itemCount}</span>
          </button>
        </nav>
      </header>

      <main>
        <section className="hero page-shell" id="home">
          <div className="hero-copy">
            <span className="eyebrow"><span className="eyebrow-dot" /> GOOD FOOD, RIGHT ON TIME</span>
            <h1>Made with love.<br /><span>Delivered with joy.</span></h1>
            <p>Feel-good food, made fresh and brought right to your door. Your next favorite meal is just a few clicks away.</p>
            <div className="hero-actions">
              <a className="primary-button" href="#menu">Explore the menu <ArrowRight size={17} /></a>
              <span className="delivery-note"><span className="delivery-icon"><Clock3 size={15} /></span> At your door in 25–35 min</span>
            </div>
            <div className="hero-social-proof">
              <div className="avatar-stack" aria-hidden="true">
                <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=80&q=80" alt="" />
                <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=80&q=80" alt="" />
                <img src="https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=80&q=80" alt="" />
              </div>
              <div><strong>4.9 out of 5</strong><span className="proof-caption"><Star size={12} fill="currentColor" /> Loved by 2,000+ locals</span></div>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-image-frame">
              <img src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1200&q=90" alt="Freshly prepared colorful meal bowl" />
            </div>
            <div className="hero-note">
              <span className="hero-note-icon"><Leaf size={17} /></span>
              <span><strong>Fresh, always</strong><small>Local ingredients, happy plates</small></span>
            </div>
            <div className="hero-squiggle" aria-hidden="true">✳</div>
          </div>
          <a className="scroll-cue" href="#menu"><ArrowDown size={16} /> Scroll to explore</a>
        </section>

        <section className="perks-strip" aria-label="FoodExpress benefits">
          <div className="perks-inner page-shell">
            <div className="perk"><span className="perk-icon orange"><Sparkles size={19} /></span><span><strong>Fresh every day</strong><small>Made to order, never frozen</small></span></div>
            <div className="perk"><span className="perk-icon green"><Leaf size={19} /></span><span><strong>Good for you</strong><small>Real ingredients, big flavor</small></span></div>
            <div className="perk"><span className="perk-icon yellow"><Clock3 size={19} /></span><span><strong>Right on time</strong><small>Hot food, happy arrivals</small></span></div>
          </div>
        </section>

        <section className="menu-section page-shell" id="menu">
          <div className="section-heading">
            <div><span className="eyebrow">A LITTLE SOMETHING FOR EVERYONE</span><h2>Our crowd favorites<span>.</span></h2></div>
            <p>Thoughtfully made, wonderfully tasty.<br />Meet the dishes everyone's talking about.</p>
          </div>
          <div className="category-list" role="group" aria-label="Filter menu by category">
            {categories.map((item) => (
              <button key={item} className={`category-chip${category === item ? " selected" : ""}`} onClick={() => setCategory(item)}>{item}</button>
            ))}
          </div>
          {loading && <div className="menu-message">Fresh flavors are on their way…</div>}
          {!loading && loadError && (
            <div className="menu-message error-message">{loadError} <button className="text-button" onClick={() => window.location.reload()}>Try again</button></div>
          )}
          {!loading && !loadError && visibleFoods.length === 0 && <div className="menu-message">No dishes in this category just yet.</div>}
          {!loading && !loadError && visibleFoods.length > 0 && (
            <div className="food-grid">
              {visibleFoods.map((food) => <FoodCard key={food._id} food={food} onAdd={addToCart} />)}
            </div>
          )}
          <div className="menu-bottom"><span>Made fresh, just for you.</span><span className="menu-bottom-dot" /></div>
        </section>

        <section className="about-section" id="about">
          <div className="about-inner page-shell">
            <div className="about-image"><img src="https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=1200&q=85" alt="A chef preparing a fresh meal in the kitchen" /><span className="about-image-badge">A little more<br /><strong>feel-good</strong></span></div>
            <div className="about-copy">
              <span className="eyebrow">MORE THAN JUST A MEAL</span>
              <h2>Good food brings<br />people <span>together.</span></h2>
              <p>We believe the best meals start with ingredients you can feel good about. Our neighborhood kitchen cooks with care, sources locally, and makes every order like it's for a friend.</p>
              <a className="about-link" href="#menu">Get to know our menu <ArrowRight size={17} /></a>
              <div className="about-stats"><div><strong>12k<span>+</span></strong><small>happy meals</small></div><div><strong>30<span>min</span></strong><small>average delivery</small></div><div><strong>100<span>%</span></strong><small>made with care</small></div></div>
            </div>
          </div>
        </section>

        <Reviews />

        <section className="closing-cta page-shell" id="contact">
          <div><span className="eyebrow">YOUR NEXT GREAT MEAL IS WAITING</span><h2>Come hungry.<br /><span>Leave happy.</span></h2></div>
          <a className="primary-button" href="#menu">Find your new favorite <ArrowRight size={17} /></a>
          <span className="cta-decoration" aria-hidden="true">✳</span>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-inner page-shell">
          <a className="brand footer-brand" href="#home"><span className="brand-mark"><ChefHat size={20} strokeWidth={2.5} /></span><span>food<span className="brand-accent">express</span></span></a>
          <p>Good food, good mood. Made fresh in your neighborhood.</p>
          <span className="footer-copy">© {new Date().getFullYear()} FoodExpress. Made with care.</span>
        </div>
      </footer>

      {cartOpen && (
        <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && setCartOpen(false)}>
          <aside className="side-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title">
            <div className="panel-heading"><div><span className="eyebrow">THE GOOD STUFF</span><h2 id="cart-title">Your cart <span>({itemCount})</span></h2></div><button className="icon-button" onClick={() => setCartOpen(false)} aria-label="Close cart"><X /></button></div>
            {cartItems.length === 0 ? (
              <div className="empty-cart"><span className="empty-cart-icon"><ShoppingBag size={27} /></span><h3>Your cart is looking hungry.</h3><p>Add something delicious from our menu and we'll get cooking.</p><button className="primary-button" onClick={() => { setCartOpen(false); document.getElementById("menu")?.scrollIntoView({ behavior: "smooth" }); }}>Explore the menu <ArrowRight size={17} /></button></div>
            ) : (
              <>
                <div className="cart-list">
                  {cartItems.map(({ food, quantity }) => (
                    <div className="cart-line" key={food._id}>
                      <img src={food.image} alt="" />
                      <div className="cart-line-info"><strong>{food.name}</strong><span>{money.format(food.price)}</span><div className="quantity-control"><button onClick={() => changeQuantity(food, -1)} aria-label={`Decrease ${food.name} quantity`}><Minus size={13} /></button><span>{quantity}</span><button onClick={() => changeQuantity(food, 1)} aria-label={`Increase ${food.name} quantity`}><Plus size={13} /></button></div></div>
                      <strong className="cart-line-total">{money.format(food.price * quantity)}</strong>
                    </div>
                  ))}
                </div>
                <div className="cart-summary"><div><span>Subtotal</span><strong>{money.format(total)}</strong></div><div><span>Delivery</span><span className="free-delivery">Free</span><small>Delivery fees are waived for this demo order.</small></div><div className="cart-grand-total"><span>Total</span><strong>{money.format(total)}</strong></div><button className="primary-button checkout-button" onClick={() => { setCartOpen(false); setCheckoutOpen(true); }}>Continue to checkout <ArrowRight size={17} /></button></div>
              </>
            )}
          </aside>
        </div>
      )}

      {checkoutOpen && (
        <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && setCheckoutOpen(false)}>
          <section className="checkout-modal" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
            <div className="panel-heading"><div><span className="eyebrow">ALMOST THERE</span><h2 id="checkout-title">Delivery details</h2></div><button className="icon-button" onClick={() => setCheckoutOpen(false)} aria-label="Close checkout"><X /></button></div>
            <p className="checkout-intro">Where should we bring all that goodness?</p>
            <form className="checkout-form" onSubmit={submitOrder}>
              <label>Full name<input autoComplete="name" required maxLength="100" value={customer.name} onChange={(event) => setCustomer({ ...customer, name: event.target.value })} placeholder="e.g. Jamie Parker" /></label>
              <label>Phone number<input autoComplete="tel" type="tel" required minLength="7" maxLength="30" pattern="[+()0-9 .-]{7,30}" value={customer.phone} onChange={(event) => setCustomer({ ...customer, phone: event.target.value })} placeholder="e.g. (555) 123-4567" /></label>
              <label>Delivery address<textarea autoComplete="street-address" required maxLength="500" rows="3" value={customer.address} onChange={(event) => setCustomer({ ...customer, address: event.target.value })} placeholder="Street address, apartment, city" /></label>
              {submitError && <p className="form-error" role="alert">{submitError}</p>}
              <div className="checkout-total"><span>Order total</span><strong>{money.format(total)}</strong></div>
              <button className="primary-button checkout-button" disabled={submitting || cartItems.length === 0}>{submitting ? "Placing your order…" : <>Place my order <ArrowRight size={17} /></>}</button>
              <p className="secure-note"><Check size={14} /> Your order is confirmed as soon as it's placed.</p>
            </form>
          </section>
        </div>
      )}

      {confirmation && (
        <div className="overlay confirmation-overlay">
          <section className="confirmation-modal" role="dialog" aria-modal="true" aria-labelledby="confirmation-title">
            <button className="icon-button confirmation-close" onClick={() => setConfirmation(null)} aria-label="Close confirmation"><X /></button>
            <span className="confirmation-check"><Check size={30} /></span>
            <span className="eyebrow">ORDER RECEIVED</span>
            <h2 id="confirmation-title">You're in for<br /><span>something good.</span></h2>
            <p>Thanks, {confirmation.customer.name}! The kitchen is getting started. We'll bring your order to:</p>
            <div className="confirmation-address">{confirmation.customer.address}</div>
            <div className="confirmation-reference"><span>Order reference</span><strong>#{confirmation.id.slice(-8).toUpperCase()}</strong></div>
            <div className="confirmation-reference"><span>Order total</span><strong>{money.format(confirmation.total)}</strong></div>
            <button className="primary-button checkout-button" onClick={() => setConfirmation(null)}>Back to the good stuff <ArrowRight size={17} /></button>
          </section>
        </div>
      )}
    </>
  );
}

export default App;
