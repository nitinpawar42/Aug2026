#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

npm run install:all

if [[ ! -f server/.env ]]; then
  cp server/.env.example server/.env
fi

# Placeholder Razorpay keys from .env.example fail live API auth; use demo payment mode locally.
sed -i 's/^RAZORPAY_KEY_ID=.*/RAZORPAY_KEY_ID=/' server/.env
sed -i 's/^RAZORPAY_KEY_SECRET=.*/RAZORPAY_KEY_SECRET=/' server/.env
