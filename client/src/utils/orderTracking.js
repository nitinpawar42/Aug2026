/** Shared Amazon-like order progress helpers */

export const ORDER_STEPS = [
  { key: 'pending', label: 'Ordered' },
  { key: 'confirmed', label: 'Payment confirmed' },
  { key: 'packed', label: 'Packed' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
];

const STATUS_INDEX = {
  pending: 0,
  confirmed: 1,
  packed: 2,
  shipped: 3,
  delivered: 4,
  cancelled: -1,
};

export function getStepIndex(status) {
  return STATUS_INDEX[status] ?? 0;
}

export function buildTimeline(order) {
  if (order.status === 'cancelled') {
    return [
      { label: 'Order placed', done: true, at: order.created_at },
      { label: 'Cancelled', done: true, at: null, bad: true },
    ];
  }

  return [
    { label: 'Order placed', done: true, at: order.created_at },
    {
      label: 'Payment confirmed',
      done: order.payment_status === 'paid' || getStepIndex(order.status) >= 1,
      at: order.payment_confirmed_at,
    },
    {
      label: 'Packed by Swastik Handicrafts',
      done: getStepIndex(order.status) >= 2,
      at: order.packed_at,
    },
    {
      label: 'Shipped',
      done: getStepIndex(order.status) >= 3,
      at: order.shipped_at,
      detail: order.tracking_number
        ? `AWB ${order.tracking_number}${order.shipping_courier ? ` · ${order.shipping_courier}` : ''}`
        : null,
    },
    {
      label: 'Delivered',
      done: getStepIndex(order.status) >= 4,
      at: order.delivered_at,
    },
  ];
}
