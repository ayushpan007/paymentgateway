require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const http = require("http");
const cron = require("node-cron");

const sequelize = require("./config/postgres");
const routes = require("./routes");
const { reconcilePayments } = require("./controller/reconcile");

const app = express();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || "development";
let server;

/* -------------------- MIDDLEWARE -------------------- */

app.use(helmet());

app.use(cors({
    origin: process.env.CORS_ORIGIN?.split(",") || "*",
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Digest", "Signature", "Signature-Input"]
}));


app.use("/lyra/webhook", express.raw({ type: "application/json" }), (req, res, next) => {
    try {
        req.rawBody = req.body.toString('utf8');

        req.body = JSON.parse(req.rawBody);
        next();
    } catch (error) {
        console.error("Failed to parse webhook body:", error);
        return res.status(400).json({
            success: false,
            message: "Invalid JSON payload"
        });
    }
});

// Normal APIs
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: false }));

// Logging middleware
app.use((req, res, next) => {
    const start = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - start;
        console.log(`${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
    });

    next();
});

/* -------------------- ROUTES -------------------- */

app.use("/", routes);

/* -------------------- 404 -------------------- */

app.use((req, res) => {
    res.status(404).json({
        success: false,
        message: "Resource not found",
        path: req.path
    });
});

/* -------------------- ERROR HANDLER -------------------- */

app.use((err, req, res, next) => {
    console.error("Error:", err);

    const statusCode = err.statusCode || 500;

    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal Server Error",
        ...(NODE_ENV === "development" && { stack: err.stack })
    });
});

/* -------------------- SERVER BOOTSTRAP -------------------- */

const startServer = async () => {
    try {
        await sequelize.authenticate();
        console.log("PostgreSQL connected");

        // Sync database (use migrations in production)
        if (NODE_ENV === "development") {
            await sequelize.sync({ alter: false });
            console.log(" Database synced");
        }

        server = http.createServer(app);

        server.listen(PORT, () => {
            console.log(`Server running on port ${PORT} [${NODE_ENV}]`);
            console.log(`Webhook URL: ${process.env.BASE_URL}/lyra/webhook`);
        });

        // Reconcile Lyra payments every 5 minutes
        // Run immediately on startup, then every 5 minutes
        reconcilePayments();

        cron.schedule("*/5 * * * *", () => {
            console.log("Running scheduled reconciliation...");
            reconcilePayments();
        });

        console.log("Payment reconciliation cron started (every 5 minutes)");

    } catch (error) {
        console.error("Startup failed:", error);
        process.exit(1);
    }
};

startServer();

/* -------------------- GRACEFUL SHUTDOWN -------------------- */

const shutdown = async (signal) => {
    console.log(`\n${signal} received. Shutting down gracefully...`);

    try {
        if (server) {
            await new Promise((resolve) => {
                server.close((err) => {
                    if (err) console.error("Server close error:", err);
                    resolve();
                });
            });
            console.log("HTTP server closed");
        }

        await sequelize.close();
        console.log("PostgreSQL disconnected");

        console.log("Shutdown complete");
        process.exit(0);
    } catch (err) {
        console.error("Shutdown error:", err);
        process.exit(1);
    }
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("uncaughtException", (err) => {
    console.error("Uncaught Exception:", err);
    shutdown("uncaughtException");
});

process.on("unhandledRejection", (reason, promise) => {
    console.error("Unhandled Rejection at:", promise, "reason:", reason);
    shutdown("unhandledRejection");
});