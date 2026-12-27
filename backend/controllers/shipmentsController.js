const shipmentService = require('../services/shipmentService');

const statuses = new Set(['pending', 'in_transit', 'delivered', 'cancelled']);

function badRequest(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function positiveInteger(value, fallback, name) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value) ||
      !Number.isSafeInteger(Number(value))) {
    throw badRequest(`${name} must be a positive safe integer`);
  }
  return Number(value);
}

async function listShipments(req, res, next) {
  try {
    const page = positiveInteger(req.query.page, 1, 'page');
    const limit = positiveInteger(req.query.limit, 1000, 'limit');
    const status = req.query.status;
    if (limit > 1000) throw badRequest('limit must not exceed 1000');
    if (!Number.isSafeInteger((page - 1) * limit)) {
      throw badRequest('page offset is too large');
    }
    if (status !== undefined && (typeof status !== 'string' ||
        (status !== '' && !statuses.has(status)))) {
      throw badRequest('status must be pending, in_transit, delivered, or cancelled');
    }

    res.locals.pagination = { page, limit, status: status || null };
    const result = await shipmentService.listShipments({ page, limit, status }, res.locals.timings);
    res.locals.itemCount = result.items.length;
    res.json({ total: result.total, page, limit, items: result.items });
  } catch (err) {
    next(err);
  }
}

module.exports = { listShipments };
