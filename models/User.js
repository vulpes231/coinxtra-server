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

const userSchema = new Schema(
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
      select: true,
    },

    firstName: {
      type: String,
      required: true,
      trim: true,
    },

    lastName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },

    phone: {
      type: String,
      default: "",
    },

    pin: {
      type: String,
      select: false,
    },

    refreshToken: {
      type: String,
      default: null,
      select: false,
    },

    invitation: {
      type: String,
      default: "",
    },

    address: {
      street: { type: String, default: "" },
      state: { type: String, default: "" },
      city: { type: String, default: "" },
      zip: { type: String, default: "" },
      country: { type: String, default: "" },
    },

    level: {
      type: Number,
      default: 0,
      min: 0,
    },

    security: {
      fee: {
        type: Number,
        default: 0,
        min: 0,
      },

      withdrawalBlocked: {
        type: Boolean,
        default: false,
      },

      blockMsg: {
        type: String,
        default: "Withdrawal Inactive, Contact Administrator",
      },
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);

userSchema.set("toJSON", {
  transform: function (doc, ret) {
    delete ret.password;
    delete ret.pin;
    delete ret.refreshToken;
    return ret;
  },
});

userSchema.set("toObject", {
  transform: function (doc, ret) {
    delete ret.password;
    delete ret.pin;
    delete ret.refreshToken;
    return ret;
  },
});

userSchema.statics.registerUser = async function (userData) {
  const Wallet = require("./Wallet");

  const { username, password, firstName, lastName, email, phone } = userData;

  if (!username || !password || !firstName || !lastName || !email) {
    throw new Error("Please provide all required registration fields!");
  }

  const session = await startSession();

  try {
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedEmail = email.trim().toLowerCase();

    const userExist = await this.findOne({
      $or: [{ username: normalizedUsername }, { email: normalizedEmail }],
    }).session(session);

    if (userExist) {
      throw new Error("Username or email already exists!");
    }

    const hashedPassword = await hashValue(password);

    const createdUser = new this({
      username: normalizedUsername,
      password: hashedPassword,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phone,
      email: normalizedEmail,
    });

    await createdUser.save({ session });

    const wallet = new Wallet({
      coin: {
        name: "bitcoin",
        depositAddress: "",
        network: "btc",
        symbol: "BTC",
      },
      balance: {
        total: 0,
        available: 0,
      },
      userId: createdUser._id,
    });

    await wallet.save({ session });

    await session.commitTransaction();

    return createdUser;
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

userSchema.statics.loginUser = async function (loginData) {
  const { username, password } = loginData;

  try {
    const user = await this.findOne({
      username: username.trim().toLowerCase(),
    }).select("+password +refreshToken");

    if (!user) {
      throw new Error("User does not exist!");
    }

    if (!user.isActive) {
      throw new Error("User account is suspended!");
    }

    const passwordMatch = await bcrypt.compare(password, user.password);

    if (!passwordMatch) {
      throw new Error("Invalid username or password!");
    }

    if (!process.env.ACCESS_TOKEN_SECRET || !process.env.REFRESH_TOKEN_SECRET) {
      throw new Error("Authentication secrets are not configured!");
    }

    const payload = {
      username: user.username,
      userId: user._id,
    };

    const accessToken = jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
      expiresIn: "5h",
    });

    const refreshToken = jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET, {
      expiresIn: "1d",
    });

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

userSchema.statics.getUserInfo = async function (userId) {
  const user = await this.findById(userId);

  if (!user) {
    throw new Error("User not found!");
  }

  return user;
};

userSchema.statics.editUserInfo = async function (userId, userData) {
  const { username, email, phone, street, state, city, zip, country } =
    userData;

  const session = await startSession();

  try {
    const user = await this.findById(userId).session(session);

    if (!user) {
      throw new Error("User does not exist!");
    }

    if (username !== undefined) {
      user.username = username.trim().toLowerCase();
    }

    if (email !== undefined) {
      user.email = email.trim().toLowerCase();
    }

    if (phone !== undefined) {
      user.phone = phone;
    }

    if (street !== undefined) user.address.street = street;
    if (state !== undefined) user.address.state = state;
    if (city !== undefined) user.address.city = city;
    if (zip !== undefined) user.address.zip = zip;
    if (country !== undefined) user.address.country = country;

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

userSchema.statics.adminEditUserInfo = async function (userData) {
  const {
    withdrawalFee,
    userId,
    invitation,
    level,
    isActive,
    withdrawalBlocked,
    blockMsg,
  } = userData;

  const session = await startSession();

  try {
    const user = await this.findById(userId).session(session);

    if (!user) {
      throw new Error("User does not exist!");
    }

    if (invitation !== undefined) {
      user.invitation = invitation;
    }

    if (level !== undefined) {
      const parsedLevel = Number(level);

      if (!Number.isFinite(parsedLevel) || parsedLevel < 0) {
        throw new Error("Invalid user level!");
      }

      user.level = parsedLevel;
    }

    if (isActive !== undefined) {
      user.isActive = Boolean(isActive);
    }

    if (withdrawalFee !== undefined) {
      const parsedFee = Number(withdrawalFee);

      if (!Number.isFinite(parsedFee) || parsedFee < 0) {
        throw new Error("Invalid withdrawal fee!");
      }

      user.security.fee = parsedFee;
    }

    if (withdrawalBlocked !== undefined) {
      user.security.withdrawalBlocked = Boolean(withdrawalBlocked);
    }

    if (blockMsg !== undefined) {
      user.security.blockMsg = blockMsg;
    }

    await user.save({ session });

    await session.commitTransaction();

    return user;
  } catch (error) {
    await abortSession(session);
    throw error;
  } finally {
    await session.endSession();
  }
};

userSchema.statics.editPin = async function (userData) {
  const { userId, pin } = userData;

  if (!pin) {
    throw new Error("PIN is required!");
  }

  const normalizedPin = String(pin);

  if (!/^\d{4,8}$/.test(normalizedPin)) {
    throw new Error("PIN must contain between 4 and 8 digits!");
  }

  const session = await startSession();

  try {
    const user = await this.findById(userId).session(session);

    if (!user) {
      throw new Error("User not found!");
    }

    user.pin = await hashValue(normalizedPin);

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

userSchema.statics.verifyPin = async function (userId, pin) {
  const user = await this.findById(userId).select("+pin");

  if (!user || !user.pin) {
    throw new Error("User PIN not configured!");
  }

  const isValid = await bcrypt.compare(String(pin), user.pin);

  if (!isValid) {
    throw new Error("Invalid PIN!");
  }

  return true;
};

userSchema.statics.changePassword = async function (userId, passData) {
  const { password, newPassword } = passData;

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

userSchema.statics.logoutUser = async function (userId) {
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

userSchema.statics.getAllUsers = async function () {
  return this.find()
    .select("-password -pin -refreshToken")
    .sort({ createdAt: -1 });
};

const User = mongoose.model("User", userSchema);

module.exports = User;
