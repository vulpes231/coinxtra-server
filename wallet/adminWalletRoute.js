const {
  authorizeAdminRole,
  verifyAdminJWT,
} = require("../middlewares/verifyJWT");

const express = require("express");
const { updateWallet, getUserWallets } = require("./adminWalletHandler");

const router = express.Router();
router
  .route("/")
  .patch(
    verifyAdminJWT,
    authorizeAdminRole("moderator", "superuser"),
    updateWallet,
  );

router
  .route("/:userId")
  .get(
    verifyAdminJWT,
    authorizeAdminRole("moderator", "superuser"),
    getUserWallets,
  );

module.exports = router;
