const express = require('express');
const { getShippingQuote, lookupPincode } = require('../services/shipping');

const router = express.Router();

router.get('/pincode/:pincode', async (req, res) => {
  try {
    const result = await lookupPincode(req.params.pincode);
    if (!result.valid) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: 'Pincode lookup failed', detail: err.message });
  }
});

router.post('/calculate', async (req, res) => {
  try {
    const { pincode, weight_grams: weightGrams, items, cod } = req.body || {};

    let totalWeight = Number(weightGrams) || 0;
    if ((!totalWeight || totalWeight <= 0) && Array.isArray(items)) {
      totalWeight = items.reduce(
        (sum, item) => sum + (Number(item.weight_grams) || 500) * (Number(item.quantity) || 1),
        0
      );
    }
    if (!totalWeight) totalWeight = 500;

    const quote = await getShippingQuote({
      destinationPincode: pincode,
      weightGrams: totalWeight,
      cod: Boolean(cod),
    });

    if (!quote.ok) {
      return res.status(400).json(quote);
    }
    res.json(quote);
  } catch (err) {
    res.status(500).json({ error: 'Shipping calculation failed', detail: err.message });
  }
});

module.exports = router;
