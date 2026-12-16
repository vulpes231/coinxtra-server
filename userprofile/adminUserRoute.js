const {
  authorizeAdminRole,
  verifyAdminJWT,
} = require("../middlewares/verifyJWT");

const express = require("express");
const {
  getUsers,
  updateUserSettings,
  getUserInfo,
} = require("./adminUserHandler");

const router = express.Router();

router
  .route("/")
  .get(verifyAdminJWT, authorizeAdminRole("moderator", "superuser"), getUsers);

router
  .route("/:userId")
  .get(
    verifyAdminJWT,
    authorizeAdminRole("moderator", "superuser"),
    getUserInfo,
  )
  .patch(
    verifyAdminJWT,
    authorizeAdminRole("moderator", "superuser"),
    updateUserSettings,
  );

module.exports = router;
