const express = require('express');
const db = require('../db/database');
const { authRequired } = require('../middleware/auth');
const { getShippingQuote } = require('../services/shipping');
const razorpayService = require('../services/razorpay');

const router = express.Router();

const GST_RATE = 0.05; // 5% illustrative GST on goods

function buildOrderNumber() {
  return `BB${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 900 + 100)}`;
}

router.post('/checkout', authRequired, async (req, res) => {
  try {
    const { items, address } = req.body || {};
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart is empty' });
    }
    if (!address?.full_name || !address?.phone || !address?.line1 || !address?.city || !address?.state || !address?.pincode) {
      return res.status(400).json({ error: 'Complete shipping address is required' });
    }

    const lineItems = [];
    let subtotal = 0;
    let totalWeight = 0;

    for (const item of items) {
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(item.product_id));
      if (!product) {
        return res.status(400).json({ error: `Product ${item.product_id} not found` });
      }
      const qty = Math.max(1, Number(item.quantity) || 1);
      if (product.stock < qty) {
        return res.status(400).json({ error: `Insufficient stock for ${product.name}` });
      }
      lineItems.push({
        product_id: product.id,
        product_name: product.name,
        unit_price: product.price,
        quantity: qty,
        weight_grams: product.weight_grams,
      });
      subtotal += product.price * qty;
      totalWeight += product.weight_grams * qty;
    }

    const shipping = await getShippingQuote({
      destinationPincode: address.pincode,
      weightGrams: totalWeight,
    });
    if (!shipping.ok) {
      return res.status(400).json({ error: shipping.error || 'Address not serviceable' });
    }

    const tax = Math.round(subtotal * GST_RATE * 100) / 100;
    const total = Math.round((subtotal + shipping.fee + tax) * 100) / 100;
    const orderNumber = buildOrderNumber();
    const amountPaise = Math.round(total * 100);

    const rpOrder = await razorpayService.createOrder({
      amountPaise,
      receipt: orderNumber,
      notes: { user_id: String(req.user.id), order_number: orderNumber },
    });

    const insertOrder = db.prepare(`
      INSERT INTO orders (
        order_number, user_id, status, subtotal, shipping_fee, tax, total,
        shipping_courier, shipping_eta_days, shipping_address_json,
        razorpay_order_id, payment_status
      ) VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `);

    const insertItem = db.prepare(`
      INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity, weight_grams)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const tx = db.transaction(() => {
      const result = insertOrder.run(
        orderNumber,
        req.user.id,
        subtotal,
        shipping.fee,
        tax,
        total,
        shipping.courier,
        shipping.eta_days,
        JSON.stringify(address),
        rpOrder.id
      );
      const orderId = result.lastInsertRowid;
      for (const li of lineItems) {
        insertItem.run(orderId, li.product_id, li.product_name, li.unit_price, li.quantity, li.weight_grams);
      }
      return orderId;
    });

    const orderId = tx();

    res.status(201).json({
      order: {
        id: orderId,
        order_number: orderNumber,
        subtotal,
        shipping_fee: shipping.fee,
        tax,
        total,
        shipping,
      },
      razorpay: {
        key: razorpayService.getPublicKey(),
        order_id: rpOrder.id,
        amount: amountPaise,
        currency: 'INR',
        name: 'Swastik Handicrafts',
        description: `Order ${orderNumber}`,
        demo: Boolean(rpOrder.demo),
        prefill: {
          name: address.full_name,
          contact: address.phone,
          email: req.user.email,
        },
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Checkout failed', detail: err.message });
  }
});

router.post('/verify-payment', authRequired, (req, res) => {
  try {
    const {
      order_id: orderId,
      razorpay_order_id: razorpayOrderId,
      razorpay_payment_id: razorpayPaymentId,
      razorpay_signature: razorpaySignature,
    } = req.body || {};

    const order = db
      .prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?')
      .get(Number(orderId), req.user.id);

    if (!order) return res.status(404).json({ error: 'Order not found' });

    const valid = razorpayService.verifyPaymentSignature({
      orderId: razorpayOrderId || order.razorpay_order_id,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature || 'demo',
    });

    if (!valid) {
      return res.status(400).json({ error: 'Payment verification failed' });
    }

    const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
    const updateStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?');

    const tx = db.transaction(() => {
      for (const item of items) {
        const result = updateStock.run(item.quantity, item.product_id, item.quantity);
        if (result.changes === 0) {
          throw new Error(`Stock update failed for ${item.product_name}`);
        }
      }
      db.prepare(`
        UPDATE orders SET
          status = 'confirmed',
          payment_status = 'paid',
          payment_confirmed_at = ?,
          seller_name = 'Swastik Handicrafts',
          razorpay_payment_id = ?,
          razorpay_signature = ?,
          razorpay_order_id = ?
        WHERE id = ?
      `).run(
        new Date().toISOString(),
        razorpayPaymentId,
        razorpaySignature || 'demo_signature',
        razorpayOrderId || order.razorpay_order_id,
        order.id
      );
    });

    try {
      tx();
    } catch (e) {
      return res.status(409).json({ error: e.message });
    }

    const updated = db.prepare('SELECT * FROM orders WHERE id = ?').get(order.id);
    res.json({
      success: true,
      order: {
        ...updated,
        shipping_address: JSON.parse(updated.shipping_address_json),
        items,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Payment verification failed', detail: err.message });
  }
});

router.get('/', authRequired, (req, res) => {
  const orders = db
    .prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC')
    .all(req.user.id)
    .map((o) => ({
      ...o,
      shipping_address: JSON.parse(o.shipping_address_json),
    }));
  res.json({ orders });
});

router.get('/:id', authRequired, (req, res) => {
  const order = db
    .prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?')
    .get(Number(req.params.id), req.user.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const items = db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id);
  res.json({
    order: {
      ...order,
      shipping_address: JSON.parse(order.shipping_address_json),
      items,
    },
  });
});

module.exports = router;
