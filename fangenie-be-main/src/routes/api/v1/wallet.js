const express = require("express");
const router = express.Router();
const auth = require("@middlewares/auth");
const { getUserWallet } = require("../../../controllers/wallet.controller");

router.route("/balance").get(auth.required, getUserWallet);

module.exports = router;