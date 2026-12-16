const { signupAdmin } = require("./adminRegisterHandler");
const express = require("express");

const router = express.Router();
router.route("/").post(signupAdmin);

module.exports = router;
