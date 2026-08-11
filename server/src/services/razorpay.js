const Razorpay = require('razorpay');
const crypto = require('crypto');

let razorpay = null;

function isConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

function getClient() {
  if (!isConfigured()) return null;
  if (!razorpay) {
    razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return razorpay;
}

async function createOrder({ amountPaise, receipt, notes = {} }) {
  const client = getClient();
  if (!client) {
    // Demo mode — simulate Razorpay order for local development
    return {
      id: `order_demo_${Date.now()}`,
      amount: amountPaise,
      currency: 'INR',
      receipt,
      status: 'created',
      demo: true,
    };
  }

  return client.orders.create({
    amount: amountPaise,
    currency: 'INR',
    receipt,
    notes,
  });
}

function verifyPaymentSignature({ orderId, paymentId, signature }) {
  if (!isConfigured()) {
    // Accept demo payments when keys are not set
    return orderId?.startsWith('order_demo_') && paymentId?.startsWith('pay_demo_');
  }

  const body = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');
  return expected === signature;
}

function getPublicKey() {
  if (!isConfigured()) return 'rzp_test_demo';
  return process.env.RAZORPAY_KEY_ID;
}

module.exports = {
  isConfigured,
  createOrder,
  verifyPaymentSignature,
  getPublicKey,
};
