const { performance } = require('node:perf_hooks');
const Shipment = require('../models/Shipment');

async function timed(name, query, timings) {
  const start = performance.now();
  try {
    return await query.exec();
  } finally {
    timings[name] = Number((performance.now() - start).toFixed(2));
  }
}

async function listShipments({ page, limit, status }, timings = {}) {
  const filter = status ? { status } : {};
  const [items, total] = await Promise.all([
    timed('pageQueryMs', Shipment.find(filter)
      .sort({ updatedAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('_id trackingNumber status weightKg priority updatedAt')
      .lean(), timings),
    timed('countQueryMs', Shipment.countDocuments(filter)
      .hint(status ? { status: 1, updatedAt: -1, _id: -1 } : { _id: 1 }), timings)
  ]);
  return { items, total };
}

module.exports = { listShipments };
