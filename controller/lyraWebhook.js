const crypto = require("crypto");
const Payment = require("../models/Payment");

const lyraWebhook = async (req, res) => {
    try {
        // Use the raw body stored by middleware
        const rawBody = req.rawBody;

        if (!rawBody) {
            console.error("No raw body available for signature verification");
            return res.status(400).send("Bad Request");
        }

        //Verify Digest
        const computedHash = crypto
            .createHash("sha256")
            .update(rawBody)
            .digest("base64");

        const receivedDigest = req.headers["digest"];
        const expectedDigest = `SHA-256=${computedHash}`;

        if (!receivedDigest) {
            console.error("Missing digest header");
            return res.status(400).send("Bad Request");
        }

        if (receivedDigest !== expectedDigest) {
            console.error("Digest mismatch");
            console.error("Expected:", expectedDigest);
            console.error("Received:", receivedDigest);
            return res.status(401).send("Unauthorized");
        }

        // Parse signature-input header
        const sigInput = req.headers["signature-input"];
        if (!sigInput) {
            console.error("Missing signature-input header");
            return res.status(400).send("Bad Request");
        }

        const createdMatch = sigInput.match(/created=(\d+)/);
        const keyIdMatch = sigInput.match(/keyid="([^"]+)"/);

        if (!createdMatch || !keyIdMatch) {
            console.error("Invalid signature-input format:", sigInput);
            return res.status(400).send("Bad Request");
        }

        const created = createdMatch[1];
        const keyId = keyIdMatch[1];

        // Verify keyId format (shopId.test or shopId.prod)
        const [shopId, env] = keyId.split(".");

        if (shopId !== process.env.LYRA_SHOP_ID) {
            console.error("Shop ID mismatch");
            console.error("Expected:", process.env.LYRA_SHOP_ID);
            console.error("Received:", shopId);
            return res.status(401).send("Unauthorized");
        }

        //  Select appropriate shop key
        const shopKey = env === "prod"
            ? process.env.LYRA_SHOP_KEY_PROD
            : process.env.LYRA_SHOP_KEY_TEST;

        if (!shopKey) {
            console.error("Shop key not configured for environment:", env);
            return res.status(500).send("Internal Server Error");
        }

        //  Rebuild the signed content (EXACT format from Lyra doc)
        const contentType = req.headers["content-type"];
        const digest = req.headers["digest"];

        const toSign = `*created: ${created}\ncontent-type: ${contentType}\ndigest: ${digest}`;

        // Compute signature
        const computedSignature = crypto
            .createHmac("sha256", shopKey)
            .update(toSign)
            .digest("base64");

        const expectedSignature = `v1=:${computedSignature}:`;
        const receivedSignature = req.headers["signature"];

        if (!receivedSignature) {
            console.error("Missing signature header");
            return res.status(400).send("Bad Request");
        }

        if (receivedSignature !== expectedSignature) {
            console.error("Signature mismatch");
            console.error("Expected:", expectedSignature);
            console.error("Received:", receivedSignature);
            return res.status(401).send("Unauthorized");
        }

        console.log(" Webhook signature verified successfully");

        //  Process the webhook
        const { uuid, status, paid, transactions, orderId } = req.body;

        if (!uuid) {
            console.error("Missing uuid in webhook payload");
            return res.status(400).send("Bad Request");
        }

        const payment = await Payment.findOne({ where: { lyraUuid: uuid } });

        if (!payment) {
            console.error("Payment not found for uuid:", uuid);
            // Still return 200 to prevent retries
            return res.status(200).send("OK");
        }

        //  Prepare update data
        const updateData = {
            status: status,
            paidPaise: paid || 0,
            lastCheckedAt: new Date()
        };

        // Extract transaction details
        if (transactions && transactions.length > 0) {
            const txn = transactions[0];
            if (txn.status) updateData.upiStatus = txn.status;
            if (txn.externalId) updateData.bankRef = txn.externalId;
            if (txn.mode) updateData.upiMode = txn.mode;
        }

        await payment.update(updateData);

        console.log(`Payment updated: ${orderId} (${uuid}) → ${status}`);

        return res.status(200).send("OK");

    } catch (error) {
        console.error("Webhook processing error:", error);
        // Always return 200 to prevent webhook retries
        return res.status(200).send("OK");
    }
};

module.exports = { lyraWebhook };