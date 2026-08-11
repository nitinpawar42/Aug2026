# Swastik Handicrafts

Elegant single-seller e-commerce store inspired by [swastikhandicraftspune.com](https://www.swastikhandicraftspune.com/) — fibre idols, heritage murtis, and festive décor from Pune.

## Stack

| Layer | Tech |
|--------|------|
| Frontend | React 19 + Vite |
| Backend | Node.js + Express |
| Database | SQLite (free local file) |
| Payments | Razorpay |
| Shipping | India Post pincode + zone rates |

## Quick start

```bash
npm run install:all
npm run dev:server   # :5000
npm run dev:client   # :5173
```

**Customer:** `demo@swastikhandicrafts.in` / `demo1234`  
**Admin seller:** `admin@swastikhandicrafts.in` / `admin1234`

## Configure credentials

Edit `server/.env`:

```env
CLIENT_URL=http://localhost:5173
RAZORPAY_KEY_ID=rzp_test_xxxxx
RAZORPAY_KEY_SECRET=xxxxx
WAREHOUSE_PINCODE=411001
JWT_SECRET=your-long-secret
```

SQLite needs no username/password — file is `server/data/bharatbazaar.db`.

## Features

- Elegant Swastik Handicrafts storefront
- Single seller (admin) — products, payment confirm, AWB tracking
- Customer accounts — profile, addresses, Your Orders tracking
- Razorpay checkout + demo payment mode
