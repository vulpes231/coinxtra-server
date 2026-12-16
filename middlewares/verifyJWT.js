const jwt = require("jsonwebtoken");

const verifyJWT = (req, res, next) => {
  const header = req.headers["authorization"];
  if (!header)
    return res.status(401).json({ message: "You are not logged in!" });

  const token = header.split(" ")[1];
  // console.log(`Bearer ${token}`);
  if (!token) return res.status(403).json({ message: "Forbidden!" });

  jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, (err, decoded) => {
    if (err) {
      console.error("Token verification error:", err.message); // Log the error
      return res.status(400).json({ message: "Bad token!" });
    }
    req.user = decoded.username;
    req.userId = decoded.userId;
    next();
  });
};

const verifyAdminJWT = (req, res, next) => {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "You are not logged in!",
    });
  }

  const token = header.split(" ")[1];

  if (!token) {
    return res.status(401).json({
      message: "Unauthorized!",
    });
  }

  if (!process.env.ADMIN_ACCESS_TOKEN_SECRET) {
    console.error("Admin JWT secret is not configured!");

    return res.status(500).json({
      message: "Internal server error!",
    });
  }

  jwt.verify(token, process.env.ADMIN_ACCESS_TOKEN_SECRET, (err, decoded) => {
    if (err) {
      return res.status(401).json({
        message: "Invalid or expired token!",
      });
    }

    if (!decoded.userId || !decoded.isAdmin) {
      return res.status(403).json({
        message: "Forbidden!",
      });
    }

    req.user = decoded.username;
    req.userId = decoded.userId;
    req.isAdmin = decoded.isAdmin;
    req.role = decoded.role;

    next();
  });
};

const authorizeAdminRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.role)) {
      return res.status(403).json({
        message: "You don't have permission to perform this action!",
      });
    }

    next();
  };
};

module.exports = { verifyJWT, verifyAdminJWT, authorizeAdminRole };
