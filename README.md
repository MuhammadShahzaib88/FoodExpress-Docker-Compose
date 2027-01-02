 HEAD
# FoodExpress

FoodExpress is a responsive food-ordering application built with React, Vite, Express, MongoDB, Nginx, Docker, and Docker Compose. The menu is seeded automatically on the first API startup when the foods collection is empty. Submitted orders are validated by the API, priced from current database records, and stored permanently in MongoDB.

## Run with Docker Compose

Requirements: Docker Engine and the Docker Compose plugin.

From the project root:

```sh
docker compose up -d --build
```

Open the website at [http://localhost:8080](http://localhost:8080). The API is also exposed at [http://localhost:3000](http://localhost:3000). MongoDB is available only to services on the private Compose network and is not published to the host.

The `mongo_data` named volume preserves orders and menu data when containers are recreated. To stop the application without removing data:

```sh
docker compose down
```

To follow application logs or check container health:

```sh
docker compose logs -f
docker compose ps
```

No volume cleanup command is included: the named MongoDB data volume should be retained when stopping or updating the app.

## Test the app

Check backend and seeded menu:

```sh
curl http://localhost:3000/api/health
curl http://localhost:3000/api/foods
```

The health endpoint returns HTTP 200 when MongoDB is connected. `GET /api/foods` returns the menu as JSON.

Place an order using a food `_id` from the menu response:

```sh
curl -X POST http://localhost:3000/api/orders \
  -H 'Content-Type: application/json' \
  -d '{
    "customer": {
      "name": "Jamie Parker",
      "phone": "+1 555 123 4567",
      "address": "12 Market Street, Apt 3"
    },
    "items": [
      { "foodId": "PASTE_FOOD_ID_HERE", "quantity": 2 }
    ]
  }'
```

Successful requests return HTTP 201 and an order reference. Orders can be viewed using:

```sh
curl http://localhost:3000/api/orders
```

You can also place an order through the website by adding menu items to the cart, adjusting quantities, entering delivery details, and submitting checkout.

## Project structure

```text
.
├── backend/
│   ├── src/
│   │   ├── models/          # Mongoose Food and Order schemas
│   │   ├── seedFoods.js     # First-run sample menu seed
│   │   └── server.js        # Express API, validation, and startup
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # Menu, cart, checkout, and confirmation
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docker-compose.yml
└── README.md
```

## Containers and networking

- **Frontend:** `frontend/Dockerfile` is a multi-stage build. Node/Vite compiles the React app; the runtime image is unprivileged Nginx serving static files on port 8080. Nginx proxies `/api/` requests to the backend over the Compose network.
- **Backend:** `backend/Dockerfile` uses the official Node Alpine image, installs production dependencies only, and runs as the built-in non-root `node` user. Express listens on port 3000.
- **Database:** Compose runs MongoDB 7 with its data directory backed by the named `mongo_data` volume. Port 27017 is not published to the host.
- **Dependencies:** Compose waits for MongoDB's ping health check before starting the API and waits for the API health check before starting the frontend. The frontend is published on host port 8080 and the API on host port 3000.

The API reads `MONGODB_URI`, `PORT`, and `CORS_ORIGIN` from its environment. Compose supplies container-network values; no secret is required for this local demonstration. For public deployment, place services behind TLS and add appropriate authentication and access controls before exposing order-management endpoints.

## Run frontend/backend outside Docker (optional)

Run MongoDB separately, then in two terminals:

```sh
cd backend
npm install
MONGODB_URI=mongodb://localhost:27017/foodexpress npm run dev
```

```sh
cd frontend
npm install
npm run dev
```

Vite's development proxy forwards `/api` requests to `http://localhost:3000`. The development site is typically available at [http://localhost:5173](http://localhost:5173).

# FoodExpress-Docker-Compose
 cdf43f8881aeb9c55b239972d4cab55f7e531ad7

## AWS Deployment

![Architecture](docs/architecture.png)

![Menu](docs/menu_reviews.png)

![Admin](docs/admin.png)

![Home](docs/home.png)
