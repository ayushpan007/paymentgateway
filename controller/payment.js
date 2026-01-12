const axios = require("axios");
const Payment = require("../models/Payment");
const { sendResponse } = require("../config/helper");

const createPayment = async (req, res, next) => {
    try {
        const { orderId, amount, customer, maxAgeInHours, orderInfo } = req.body;

        // Validation
        if (!orderId || !amount || !customer) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields: orderId, amount, customer"
            });
        }

        if (!customer.name || !customer.emailId || !customer.phone) {
            return res.status(400).json({
                success: false,
                message: "Missing required customer fields: name, emailId, phone"
            });
        }

        if (!Number.isInteger(amount) || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Amount must be a positive integer in paise"
            });
        }

        // Check duplicate
        const existing = await Payment.findOne({ where: { orderId } });
        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Payment already exists for this orderId",
                data: {
                    paymentId: existing.id,
                    lyraUuid: existing.lyraUuid,
                    status: existing.status,
                    paymentLink: existing.paymentLink
                }
            });
        }

        // Prepare auth
        const auth = Buffer.from(
            `${process.env.LYRA_SHOP_ID}:${process.env.LYRA_API_KEY}`
        ).toString("base64");

        // Build request payload (exactly as per Lyra doc section 1.1)
        const payload = {
            orderId: orderId,
            currency: "INR",
            amount: amount,
            customer: {
                name: customer.name,
                emailId: customer.emailId,
                phone: customer.phone
            },
            webhook: {
                url: `${process.env.BASE_URL}/lyra/webhook`
            }
        };

        // Add optional fields only if provided
        if (customer.uid) payload.customer.uid = customer.uid;
        if (customer.address) payload.customer.address = customer.address;
        if (customer.city) payload.customer.city = customer.city;
        if (customer.state) payload.customer.state = customer.state;
        if (customer.zip) payload.customer.zip = customer.zip;
        if (customer.country) payload.customer.country = customer.country;
        if (orderInfo) payload.orderInfo = orderInfo;
        if (maxAgeInHours) payload.maxAgeInHours = maxAgeInHours;

        // Call Lyra API
        const { data } = await axios.post(
            "https://api.in.lyra.com/pg/rest/v1/charge",
            payload,
            {
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Basic ${auth}`
                },
                timeout: 15000
            }
        );

        // Store in database
        const payment = await Payment.create({
            orderId: data.orderId,
            lyraUuid: data.uuid,
            amountPaise: data.amount,
            paidPaise: 0,
            status: data.status,
            paymentLink: data.paymentLink,
            testMode: data.testMode
        });

        // Generate UPI Intent (as per section 2.1)
        const amountDecimal = (amount / 100).toFixed(2);

        const upiIntent =
            `upi://pay?` +
            `ver=01` +
            `&mode=22` +
            `&tr=${data.uuid}` +
            `&pa=${process.env.LYRA_VPA}` +
            `&pn=${encodeURIComponent(process.env.MERCHANT_NAME)}` +
            `&mc=${process.env.LYRA_MCC_CODE || '0000'}` +
            `&am=${amountDecimal}` +
            `&cu=INR` +
            `&qrMedium=02`;

        return sendResponse(res, 201, {
            paymentId: payment.id,
            orderId: payment.orderId,
            lyraUuid: payment.lyraUuid,
            status: payment.status,
            amount: payment.amountPaise,
            upiIntent: upiIntent,
            paymentLink: payment.paymentLink,
            expiryDate: data.expiryDate,
            testMode: payment.testMode
        }, "Payment created successfully");

    } catch (error) {
        console.error("Create payment error:", error?.response?.data || error.message);

        if (error.response) {
            return res.status(error.response.status).json({
                success: false,
                message: error.response.data?.message || "Lyra API error"
            });
        }

        next(error);
    }
};

module.exports = { createPayment };