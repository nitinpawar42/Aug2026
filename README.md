# DivyaKala — God, Goddess & Saint sculpture store

Production-oriented Next.js App Router storefront for an Indian business selling murtis, saint sculptures and sacred décor. Frontend and backend live in one application. Secrets stay on the server.

## What you get

- Premium, mobile-first storefront (catalog, product page with L×B×H and weight, cart, checkout)
- Firebase Authentication + Firestore + Storage integration points
- Role-based access: customer, admin, super admin (same login page, different redirect)
- Razorpay order creation, signature verification, webhook, refunds, duplicate-payment guard
- Configurable Indian shipping (Shiprocket adapter + mock). Volumetric weight = (L×B×H)/5000; chargeable = max(actual, volumetric)
- Admin: products (with auto volumetric/chargeable weight), orders, shipments, refunds, customers, categories, homepage banners, coupons, GST/COD settings, reports
- SEO: dynamic metadata, sitemap, robots, canonical URLs, Product + Breadcrumb + Organization JSON-LD
- PWA web manifest
- GST-ready invoice view

Without Firebase/Razorpay/Shiprocket keys the app still runs on an in-memory catalog so you can explore UI and APIs locally.

## Quick start

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo accounts (in-memory mode)

| Role | Email | Password |
| --- | --- | --- |
| Admin | admin@divyakala.in | Admin@123 |
| Super admin | superadmin@divyakala.in | SuperAdmin@123 |
| Customer | customer@divyakala.in | Customer@123 |

Coupon: `DIVYA10` (10% off above ₹1,999).

Prepaid checkout without Razorpay keys uses a signed **demo** payment that still goes through `/api/payments/verify`.

## Environment

See `.env.example`. Never put Shiprocket or Razorpay secrets in `NEXT_PUBLIC_*` variables.

1. Create a Firebase project. Enable Email/Password and Google auth. Create a Firestore database and Storage bucket.
2. Deploy `firestore.rules`, `storage.rules` and `firestore.indexes.json` (`firebase deploy --only firestore,storage`).
3. Generate a service account. Put `FIREBASE_ADMIN_*` in Vercel/Firebase env. Newline-escape the private key as `\n`.
4. Create a Razorpay account. Set webhook to `https://your-domain/api/payments/webhook` with secret `RAZORPAY_WEBHOOK_SECRET`.
5. Optional: Shiprocket API user. Set `SHIPPING_PROVIDER=shiprocket` plus email/password. Pickup PIN must match the warehouse PIN in admin settings.
6. Seed catalog: `npm run seed`

Until Admin credentials exist, the server uses the seeded in-memory store (resets on cold start).

## Architecture

```
src/app            pages + Route Handlers (API)
src/components     UI
src/lib/db         MemoryStore | FirestoreStore
src/lib/shipping   provider interface (mock | shiprocket)
src/lib/payments   Razorpay (server)
src/lib/auth       signed httpOnly session + Firebase ID token exchange
```

Admin APIs call `adminGuard()` which reads the signed session cookie. Customers cannot reach `/admin` (proxy) or `/api/admin/*` (403).

## Shipping APIs

- `GET /api/shipping/serviceability?pincode=411001`
- `POST /api/shipping/rates` `{ pincode, items, paymentMode }`
- `POST /api/shipping/create-order` `{ orderId }` (admin)
- `GET /api/shipping/track?awb=`

## Payments

1. `POST /api/checkout` creates the order and Razorpay order (amount in paise).
2. Checkout.js collects UPI/cards/netbanking/wallets.
3. `POST /api/payments/verify` checks HMAC signature. Order is marked paid only here (or via webhook).
4. Webhook `payment.captured` is idempotent.

## Deploy

### Vercel

Connect the GitHub repo, add environment variables, set `NEXT_PUBLIC_SITE_URL` to the production URL.

### Firebase Hosting + Cloud Functions / App Hosting

This is a standard Next.js app; Firebase App Hosting or Cloud Run can serve it. Keep Admin SDK keys in server env.

## Notes

- Phone OTP: enable Firebase Phone Authentication and extend `/api/auth/session` with an ID token from `signInWithPhoneNumber`.
- WhatsApp/SMS: `src/lib/notifications` is channel-agnostic; add a provider beside the Resend email path.
- Image uploads: admin `POST /api/admin/upload` writes to Firebase Storage when Admin is configured.
