const Food = require("./models/Food");

const sampleFoods = [
  {
    name: "Truffle Smash Burger",
    description: "Double-seared beef, aged cheddar, truffle aioli and caramelized onion.",
    price: 16.5,
    category: "Burgers",
    image: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1000&q=85",
    rating: 4.9,
    prepTime: "20-25 min",
    featured: true
  },
  {
    name: "Burrata Garden Pizza",
    description: "Stone-baked sourdough, creamy burrata, basil pesto and ripe tomatoes.",
    price: 18,
    category: "Pizza",
    image: "https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=1000&q=85",
    rating: 4.8,
    prepTime: "25-30 min",
    featured: true
  },
  {
    name: "Crispy Chicken Bowl",
    description: "Buttermilk chicken, avocado, pickled slaw and herby green goddess dressing.",
    price: 15,
    category: "Bowls",
    image: "https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=85",
    rating: 4.9,
    prepTime: "15-20 min",
    featured: false
  },
  {
    name: "Miso Glazed Salmon",
    description: "Charred salmon, sesame rice, crunchy cucumber and a sweet miso glaze.",
    price: 21,
    category: "Bowls",
    image: "https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=1000&q=85",
    rating: 4.8,
    prepTime: "20-25 min",
    featured: true
  },
  {
    name: "Wild Mushroom Pasta",
    description: "Silky parmesan cream, roasted wild mushrooms and fresh thyme.",
    price: 17.5,
    category: "Pasta",
    image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=1000&q=85",
    rating: 4.7,
    prepTime: "20-25 min",
    featured: false
  },
  {
    name: "Crispy Halloumi Pita",
    description: "Golden halloumi, warm pita, tomato, cucumber and lemony tahini.",
    price: 14,
    category: "Vegetarian",
    image: "https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=1000&q=85",
    rating: 4.8,
    prepTime: "15-20 min",
    featured: false
  },
  {
    name: "Smoky BBQ Chicken",
    description: "Slow-roasted chicken, house barbecue glaze and creamy ranch slaw.",
    price: 16,
    category: "Mains",
    image: "https://images.unsplash.com/photo-1532550907401-a500c9a57435?auto=format&fit=crop&w=1000&q=85",
    rating: 4.7,
    prepTime: "20-25 min",
    featured: false
  },
  {
    name: "Berry Cheesecake",
    description: "Vanilla bean cheesecake with seasonal berries and buttery biscuit crumb.",
    price: 8.5,
    category: "Desserts",
    image: "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=1000&q=85",
    rating: 4.9,
    prepTime: "5 min",
    featured: false
  }
];

async function seedFoodsIfEmpty() {
  const count = await Food.countDocuments();
  if (count === 0) {
    await Food.insertMany(sampleFoods);
    console.log(`Seeded ${sampleFoods.length} sample foods.`);
  }
}

module.exports = seedFoodsIfEmpty;
