const express = require('express');
const router = express.Router();
const pingRoutes = require('./ping');
const paymentRoutes = require('./payment');
const lyraWebhookRoutes = require('./lyraWebhook');

lyraWebhookRoutes(router);
paymentRoutes(router);
pingRoutes(router);


module.exports = router;