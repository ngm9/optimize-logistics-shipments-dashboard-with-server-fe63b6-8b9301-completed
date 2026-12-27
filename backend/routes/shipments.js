const express = require('express');
const router = express.Router();

const shipmentsController = require('../controllers/shipmentsController');

// Validated, database-backed pagination and status filtering.
router.get('/', shipmentsController.listShipments);

module.exports = router;
