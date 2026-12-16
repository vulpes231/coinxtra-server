const express = require("express");
const {
  updateUser,
  getUser,
  updatePassword,
  logoutUser,
  updatePin,
} = require("./userHandler");

const router = express.Router();
router.route("/").get(getUser).put(updateUser);
router.route("/changepass").post(updatePassword);
router.route("/pin").patch(updatePin);
router.route("/logout").post(logoutUser);

module.exports = router;
