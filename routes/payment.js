const { createPayment } = require("../controller/payment");
const { getPaymentStatus } = require("../controller/status");

module.exports = (router) => {
    router.post("/create", createPayment);
    router.get("/status", getPaymentStatus);
};