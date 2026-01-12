const Payment = require("../models/Payment");
const { sendResponse } = require("../config/helper");

const getPaymentStatus = async (req, res, next) => {
    try {
        const { orderId, lyraUuid } = req.query;

        if (!orderId && !lyraUuid) {
            return res.status(400).json({
                success: false,
                message: "Either orderId or lyraUuid is required"
            });
        }

        const where = orderId ? { orderId } : { lyraUuid };
        const payment = await Payment.findOne({ where });

        if (!payment) {
            return res.status(404).json({
                success: false,
                message: "Payment not found"
            });
        }

        return sendResponse(res, 200, {
            paymentId: payment.id,
            orderId: payment.orderId,
            lyraUuid: payment.lyraUuid,
            status: payment.status,
            amount: payment.amountPaise,
            amountINR: (payment.amountPaise / 100).toFixed(2),
            paid: payment.paidPaise,
            paidINR: (payment.paidPaise / 100).toFixed(2),
            paymentLink: payment.paymentLink,
            upiStatus: payment.upiStatus,
            bankRef: payment.bankRef,
            testMode: payment.testMode,
            createdAt: payment.createdAt,
            updatedAt: payment.updatedAt,
            lastCheckedAt: payment.lastCheckedAt
        }, "Payment status retrieved");

    } catch (error) {
        console.error("Get Payment Status Error:", error);
        next(error);
    }
};

module.exports = { getPaymentStatus };