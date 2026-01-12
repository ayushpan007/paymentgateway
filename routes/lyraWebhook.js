const { lyraWebhook } = require("../controller/lyraWebhook");
const express = require("express");
module.exports = (router) => {
    router.post("/webhook", express.json({ type: "*/*" }), lyraWebhook);

};