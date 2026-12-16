const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const Schema = mongoose.Schema;

async function startSession() {
  const session = await mongoose.startSession();
  session.startTransaction();
  return session;
}

async function abortSession(session) {
  if (session.inTransaction()) {
    await session.abortTransaction();
  }
}

async function hashValue(value) {
  return bcrypt.hash(String(value), 10);
}

const adminSchema = new Schema(
  {
    username: {
      type: String,
      unique: true,
      required: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true,
      //   select: false,
    },
    refreshToken: {
      type: String,
      default: null,
      select: false,
    },

    role: {
      type: String,
      enum: ["moderator", "superuser"],
      default: "moderator",
    },

    isAdmin: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

adminSchema.statics.enrollAdmin = async function (userData) {
  const { username, password } = userData;

  if (!username || !password) {
    throw new Error("Please provide all required registration fields!");
  }

  const session = await startSession();

  try {
    const normalizedUsername = username.trim().toLowerCase();

    const userExist = await this.findOne({
      $or: [{ username: normalizedUsername }],
    }).session(session);

    if (userExist) {
      throw new Error("Username or email already exists!");
    }

    const hashedPassword = await hashValue(password);

    const createdUser = new this({
      username: normalizedUsername,
      password: hashedPassword,
      role: "moderator",
      isAdmin: true,
    });

    await createdUser.save({ session });

    await session.commitTransaction();

    return createdUser;
  } catch (error) {
    await abortSession(session);

    if (error.code === 11000) {
      throw new Error("Username already exists!");
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

adminSchema.statics.loginAdmin = async function (loginData) {
  const { username, password } = loginData;

  try {
    const user = await this.findOne({
      username: username.trim().toLowerCase(),
    }).select("+password +refreshToken");

    if (!user) {
      throw new Error("User does not exist!");
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      throw new Error("Invalid username or password!");
    }

    if (
      !process.env.ADMIN_ACCESS_TOKEN_SECRET ||
      !process.env.ADMIN_REFRESH_TOKEN_SECRET
    ) {
      throw new Error("Authentication secrets are not configured!");
    }

    const payload = {
      username: user.username,
      userId: user._id,
      role: user.role,
      isAdmin: user.isAdmin,
    };

    const accessToken = jwt.sign(
      payload,
      process.env.ADMIN_ACCESS_TOKEN_SECRET,
      {
        expiresIn: "5h",
      },
    );

    const refreshToken = jwt.sign(
      payload,
      process.env.ADMIN_REFRESH_TOKEN_SECRET,
      {
        expiresIn: "1d",
      },
    );

    user.refreshToken = refreshToken;

    await user.save();

    return {
      accessToken,
      refreshToken,
    };
  } catch (error) {
    throw error;
  }
};

adminSchema.statics.getAdminInfo = async function (userId) {
  const user = await this.findById(userId).select("-password -refreshToken");

  if (!user) {
    throw new Error("User not found!");
  }

  return user;
};

adminSchema.statics.editAdminInfo = async function (userData) {
  const { username, userId } = userData;

  const session = await startSession();

  try {
    const user = await this.findById(userId).session(session);

    if (!user) {
      throw new Error("User does not exist!");
    }

    if (username !== undefined) {
      user.username = username.trim().toLowerCase();
    }

    await user.save({ session });

    await session.commitTransaction();

    return user;
  } catch (error) {
    await abortSession(session);

    if (error.code === 11000) {
      throw new Error("Username or email already exists!");
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

adminSchema.statics.changePassword = async function (passData) {
  const { password, newPassword, userId } = passData;

  if (!password || !newPassword) {
    throw new Error("Both passwords are required!");
  }

  const session = await startSession();

  try {
    const user = await this.findById(userId)
      .select("+password")
      .session(session);

    if (!user) {
      throw new Error("User does not exist!");
    }

    const passMatch = await bcrypt.compare(password, user.password);

    if (!passMatch) {
      throw new Error("Invalid password!");
    }

    user.password = await hashValue(newPassword);

    user.refreshToken = null;

    await user.save({ session });

    await session.commitTransaction();

    return { success: true };
  } catch (error) {
    await abortSession(session);
    throw error;
  } finally {
    await session.endSession();
  }
};

adminSchema.statics.logoutAdmin = async function (userId) {
  const session = await startSession();

  try {
    const user = await this.findById(userId)
      .select("+refreshToken")
      .session(session);

    if (!user) {
      throw new Error("User does not exist!");
    }

    user.refreshToken = null;

    await user.save({ session });

    await session.commitTransaction();

    return { success: true };
  } catch (error) {
    await abortSession(session);
    throw error;
  } finally {
    await session.endSession();
  }
};

adminSchema.statics.fetchAdmins = async function () {
  return this.find().select("-password -refreshToken").sort({ createdAt: -1 });
};

const Admin = mongoose.model("Admin", adminSchema);

module.exports = Admin;
