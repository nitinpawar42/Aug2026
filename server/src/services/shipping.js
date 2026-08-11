/**
 * India shipping rate calculator.
 * Uses zone-based pricing from warehouse pincode with optional
 * India Post pincode lookup for city/state enrichment.
 * Structure mirrors courier APIs (Delhivery/Shiprocket) so real keys can be plugged in.
 */

const ZONE_RATES = {
  local: { base: 40, perKg: 12, etaMin: 1, etaMax: 2, courier: 'BB Local Express' },
  metro: { base: 55, perKg: 18, etaMin: 2, etaMax: 4, courier: 'BB Metro Surface' },
  regional: { base: 70, perKg: 25, etaMin: 3, etaMax: 6, courier: 'BB Regional' },
  national: { base: 95, perKg: 35, etaMin: 4, etaMax: 8, courier: 'BB National' },
  remote: { base: 140, perKg: 50, etaMin: 6, etaMax: 12, courier: 'BB Remote Special' },
};

const METRO_PREFIXES = [
  '110', '400', '700', '600', '560', '500', // Delhi, Mumbai, Kolkata, Chennai, Bangalore, Hyderabad
];

const STATE_BY_PIN_PREFIX = {
  '11': 'Delhi',
  '12': 'Haryana',
  '13': 'Haryana',
  '14': 'Punjab',
  '16': 'Chandigarh',
  '18': 'Jammu & Kashmir',
  '20': 'Uttar Pradesh',
  '22': 'Uttar Pradesh',
  '24': 'Uttar Pradesh',
  '30': 'Rajasthan',
  '36': 'Gujarat',
  '38': 'Gujarat',
  '40': 'Maharashtra',
  '41': 'Maharashtra',
  '42': 'Maharashtra',
  '44': 'Maharashtra',
  '46': 'Madhya Pradesh',
  '48': 'Madhya Pradesh',
  '50': 'Telangana',
  '51': 'Andhra Pradesh',
  '52': 'Andhra Pradesh',
  '53': 'Andhra Pradesh',
  '56': 'Karnataka',
  '57': 'Karnataka',
  '58': 'Karnataka',
  '60': 'Tamil Nadu',
  '62': 'Tamil Nadu',
  '64': 'Tamil Nadu',
  '67': 'Kerala',
  '68': 'Kerala',
  '70': 'West Bengal',
  '73': 'West Bengal',
  '75': 'Odisha',
  '78': 'Assam',
  '79': 'Northeast',
  '80': 'Bihar',
  '82': 'Jharkhand',
};

function isValidIndianPincode(pincode) {
  return /^[1-9][0-9]{5}$/.test(String(pincode));
}

function getZone(warehousePin, destinationPin) {
  const wh = String(warehousePin);
  const dest = String(destinationPin);
  if (wh.slice(0, 3) === dest.slice(0, 3)) return 'local';
  if (wh.slice(0, 2) === dest.slice(0, 2)) return 'regional';
  if (METRO_PREFIXES.some((p) => dest.startsWith(p))) return 'metro';
  if (dest.startsWith('79') || dest.startsWith('18') || dest.startsWith('17')) return 'remote';
  return 'national';
}

async function lookupPincode(pincode) {
  const pin = String(pincode);
  if (!isValidIndianPincode(pin)) {
    return { valid: false, error: 'Invalid Indian pincode' };
  }

  // Try free India Post / postal pincode API
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data[0]?.Status === 'Success' && data[0].PostOffice?.length) {
        const po = data[0].PostOffice[0];
        return {
          valid: true,
          pincode: pin,
          city: po.District || po.Name,
          state: po.State,
          country: po.Country || 'India',
          source: 'india-post',
        };
      }
      if (Array.isArray(data) && data[0]?.Status === 'Error') {
        return { valid: false, error: 'Pincode not found', pincode: pin };
      }
    }
  } catch {
    /* fall through to offline map */
  }

  const prefix2 = pin.slice(0, 2);
  const state = STATE_BY_PIN_PREFIX[prefix2] || 'India';
  return {
    valid: true,
    pincode: pin,
    city: `PIN ${pin}`,
    state,
    country: 'India',
    source: 'offline-map',
  };
}

function calculateShipping({ warehousePincode, destinationPincode, weightGrams, cod = false }) {
  if (!isValidIndianPincode(destinationPincode)) {
    return { ok: false, error: 'Enter a valid 6-digit Indian pincode' };
  }

  const zone = getZone(warehousePincode || process.env.WAREHOUSE_PINCODE || '110001', destinationPincode);
  const rates = ZONE_RATES[zone];
  const kg = Math.max(0.5, (Number(weightGrams) || 500) / 1000);
  const chargeableKg = Math.ceil(kg * 2) / 2; // round up to 0.5 kg
  let fee = rates.base + chargeableKg * rates.perKg;
  if (cod) fee += 30;
  fee = Math.round(fee);

  return {
    ok: true,
    zone,
    courier: rates.courier,
    fee,
    currency: 'INR',
    weight_kg: chargeableKg,
    eta_days_min: rates.etaMin,
    eta_days_max: rates.etaMax,
    eta_days: rates.etaMax,
    cod_available: true,
    serviceable: true,
  };
}

async function getShippingQuote({ destinationPincode, weightGrams, cod = false }) {
  const warehouse = process.env.WAREHOUSE_PINCODE || '110001';
  const location = await lookupPincode(destinationPincode);
  if (!location.valid) {
    return { ok: false, error: location.error || 'Invalid pincode', serviceable: false };
  }

  const quote = calculateShipping({
    warehousePincode: warehouse,
    destinationPincode,
    weightGrams,
    cod,
  });

  return {
    ...quote,
    destination: location,
    warehouse_pincode: warehouse,
  };
}

module.exports = {
  isValidIndianPincode,
  lookupPincode,
  calculateShipping,
  getShippingQuote,
};
