const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const walletSchema = new Schema(
  {
    coin: {
      name: {
        type: String,
        required: true,
        default: "bitcoin",
        enum: ["bitcoin", "ethereum", "tether"],
      },
      depositAddress: {
        type: String,
        default: "",
        trim: true,
      },
      network: {
        type: String,
        default: "",
        trim: true,
      },
      symbol: {
        type: String,
        default: "",
        trim: true,
      },
    },

    balance: {
      total: {
        type: Number,
        default: 0,
        min: 0,
      },
      available: {
        type: Number,
        default: 0,
        min: 0,
      },
    },

    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true },
);

walletSchema.index({ userId: 1, "coin.name": 1 }, { unique: true });

walletSchema.statics.getUserWallet = async function (userId) {
  try {
    const userWallet = await this.find({ userId }).sort({ createdAt: -1 });

    if (!userWallet.length) {
      throw new Error("User wallet not found!");
    }

    return userWallet;
  } catch (error) {
    throw error;
  }
};

walletSchema.statics.getWalletById = async function (userId, walletId) {
  const wallet = await this.findOne({
    _id: walletId,
    userId,
  });

  if (!wallet) {
    throw new Error("User wallet not found!");
  }

  return wallet;
};

walletSchema.statics.adminEditUserWallet = async function (walletData) {
  const { walletId, address, network } = walletData;

  if (!walletId) {
    throw new Error("Bad Request!");
  }

  try {
    const wallet = await this.findById(walletId);

    if (!wallet) {
      throw new Error("User wallet not found!");
    }

    if (address !== undefined) {
      wallet.coin.depositAddress = address;
    }

    if (network !== undefined) {
      wallet.coin.network = network;
    }

    await wallet.save();

    return wallet;
  } catch (error) {
    throw error;
  }
};

const Wallet = mongoose.model("Wallet", walletSchema);

module.exports = Wallet;
