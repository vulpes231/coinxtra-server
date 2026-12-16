const express = require("express");
const { signinAdmin } = require("./adminLoginHandler");

const router = express.Router();
router.route("/").post(signinAdmin);

module.exports = router;
