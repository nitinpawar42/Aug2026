# BharatBazaar

Full-stack Indian e-commerce app built with **React.js**, **Express**, **SQLite**, **Razorpay**, and **pincode-based shipping calculation** (India Post lookup + zone rates).

## Features

- Product catalog with search, categories, and sorting
- Cart + checkout with Indian address (pincode / state)
- Shipping quote API using India Post pincode lookup and courier zone pricing
- Razorpay payment integration (UPI / cards / netbanking) with demo mode when keys are missing
- JWT auth, order history, GST line on totals
- SQLite database (free, zero external setup)

## Stack

| Layer | Tech |
|--------|------|
| Frontend | React 19 + Vite + React Router |
| Backend | Node.js + Express |
| Database | SQLite via `better-sqlite3` |
| Payments | Razorpay |
| Shipping | India Post API + zone calculator |

## Quick start

```bash
# Install dependencies
npm run install:all

# Start API (port 5000) — auto-seeds products + demo user
npm run dev:server

# In another terminal — React app (port 5173)
npm run dev:client
```

Open http://localhost:5173

**Demo login:** `demo@bharatbazaar.in` / `demo1234`  
**Admin (sole seller):** `admin@bharatbazaar.in` / `admin1234`

### Single-seller Amazon-style model
- **One seller only** — BharatBazaar admin owns the catalog (no multi-seller marketplace)
- Admin can **add products / categories**, **confirm payments**, and **add shipping AWB + tracking**
- Customers get a **standard account** (profile, addresses, Your Orders with live tracking timeline)

## Razorpay setup

1. Create a test account at [razorpay.com](https://razorpay.com)
2. Copy Key ID and Key Secret into `server/.env`:

```env
RAZORPAY_KEY_ID=rzp_test_xxxxx
RAZORPAY_KEY_SECRET=xxxxx
```

3. Restart the server. Checkout will open the Razorpay modal.

Without keys, checkout still works in **demo payment mode** so you can end-to-end test orders locally.

## Shipping API

`POST /api/shipping/calculate`

```json
{
  "pincode": "400001",
  "items": [{ "weight_grams": 500, "quantity": 2 }]
}
```

Returns courier name, fee (INR), zone, ETA, and destination city/state (from India Post when available).

Warehouse origin pincode is configurable via `WAREHOUSE_PINCODE` in `.env`.

## API overview

- `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me`
- `GET /api/products` · `GET /api/products/:idOrSlug` · `GET /api/products/categories`
- `GET /api/shipping/pincode/:pincode` · `POST /api/shipping/calculate`
- `POST /api/orders/checkout` · `POST /api/orders/verify-payment` · `GET /api/orders`

## Production

```bash
npm run build
npm start
```

The Express server serves the React build from `client/dist` and the API under `/api`.

## Project layout

```
client/   React frontend
server/   Express API + SQLite (data/bharatbazaar.db)
```
