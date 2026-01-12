# Lyra UPI Payment Gateway Integration

This project implements a production-grade backend for integrating Lyra's Dynamic UPI Intent payment gateway using Node.js, Express, PostgreSQL, and Sequelize.

It supports:

- Creating payment charges via Lyra
- Generating UPI Intent URLs
- Secure webhook verification
- Payment status tracking
- Automatic reconciliation using Lyra Status API

---

## Tech Stack

- Node.js + Express
- PostgreSQL
- Sequelize ORM
- Axios
- node-cron
- Lyra Payment Gateway APIs

---

## Setup

1. Install dependencies

```
npm install
```

2. Configure environment variables

Create `.env`

```
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_NAME=paymentgateway
DB_USER=postgres
DB_PASS=postgres

LYRA_SHOP_ID=YOUR_SHOP_ID
LYRA_API_KEY=YOUR_API_KEY
LYRA_SHOP_KEY_TEST=YOUR_TEST_SHOP_KEY
LYRA_SHOP_KEY_PROD=YOUR_PROD_SHOP_KEY
LYRA_VPA=YOUR_MERCHANT_VPA
MERCHANT_NAME=YourBusiness
BASE_URL=https://your-ngrok-url.ngrok.io
```

3. Run database migrations

```
npx sequelize-cli db:create
npx sequelize-cli db:migrate
```

4. Start the server

```
node server.js
```

---

## Payment Flow

1. Client calls `POST /payments/create`
2. Server creates a charge with Lyra
3. Lyra returns a UUID and payment link
4. Server returns a UPI Intent URL to the frontend
5. User completes payment via UPI app
6. Lyra sends a signed webhook to `/lyra/webhook`
7. Server verifies signature and updates the database
8. A background reconciliation job runs every 5 minutes to sync payment status

---

## Reliability & Security

- Webhook signature verification (Lyra HTTP Signature spec)
- Raw body digest verification
- Automatic reconciliation with Lyra Status API
- Idempotent order handling
- Database ledger for all payments

## Author

Ayush Pandey
