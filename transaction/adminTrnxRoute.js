const {
  authorizeAdminRole,
  verifyAdminJWT,
} = require("../middlewares/verifyJWT");

const express = require("express");
const {
  createNewTrnx,
  markTrnxPaid,
  fetchTransactions,
} = require("./adminTrnxHandler");

const router = express.Router();

router
  .route("/")
  .get(
    verifyAdminJWT,
    authorizeAdminRole("moderator", "superuser"),
    fetchTransactions,
  )
  .post(
    verifyAdminJWT,
    authorizeAdminRole("moderator", "superuser"),
    createNewTrnx,
  );

router
  .route("/approve/:trnxId")
  .post(
    verifyAdminJWT,
    authorizeAdminRole("moderator", "superuser"),
    markTrnxPaid,
  );

module.exports = router;
