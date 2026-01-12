const axios = require("axios");
const Payment = require("../models/Payment");
const { Op } = require("sequelize");

const reconcilePayments = async () => {
    try {
        console.log("🔄 Starting payment reconciliation...");

        const pending = await Payment.findAll({
            where: {
                status: {
                    [Op.in]: ["CREATED", "DUE"]
                }
            },
            limit: 50
        });

        if (pending.length === 0) {
            console.log("No pending payments to reconcile");
            return;
        }

        console.log(`Found ${pending.length} pending payments`);

        const auth = Buffer.from(
            `${process.env.LYRA_SHOP_ID}:${process.env.LYRA_API_KEY}`
        ).toString("base64");

        let updated = 0;

        for (const payment of pending) {
            try {
                // Query charge status using UUID (as per doc section 4)
                const { data } = await axios.get(
                    `https://api.in.lyra.com/pg/rest/v1/charge/${payment.lyraUuid}`,
                    {
                        headers: {
                            Authorization: `Basic ${auth}`,
                            "Content-Type": "application/json"
                        },
                        timeout: 10000
                    }
                );

                const statusChanged = data.status !== payment.status;

                const updateData = {
                    status: data.status,
                    paidPaise: data.paid || 0,
                    lastCheckedAt: new Date()
                };

                // Extract transaction details if present
                if (data.transactions && data.transactions.length > 0) {
                    const txn = data.transactions[0];
                    if (txn.status) updateData.upiStatus = txn.status;
                    if (txn.externalId) updateData.bankRef = txn.externalId;
                    if (txn.mode) updateData.upiMode = txn.mode;
                }

                await payment.update(updateData);

                if (statusChanged) {
                    updated++;
                    console.log(`✨ ${payment.orderId}: ${payment.status} → ${data.status}`);
                }

                // Rate limiting
                await new Promise(resolve => setTimeout(resolve, 100));

            } catch (err) {
                console.error(`Failed to reconcile ${payment.orderId}:`,
                    err?.response?.data?.message || err.message
                );
            }
        }

        console.log(`Reconciliation complete: ${updated} payments updated`);

    } catch (err) {
        console.error("Reconciliation error:", err);
    }
};

module.exports = { reconcilePayments };