const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const trnxSchema = new Schema(
  {
    type: {
      type: String,
      enum: ["deposit", "withdrawal", "transfer", "upgrade"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: [0.01, "Transaction amount must be greater than zero"],
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    walletInfo: {
      symbol: { type: String, required: true },
      address: { type: String },
      network: { type: String },
    },
    walletId: {
      type: Schema.Types.ObjectId,
      ref: "Wallet",
      required: true,
    },
    dateCreated: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ["completed", "pending", "failed", "processing"],
      default: "pending",
    },
  },
  { timestamps: true },
);

function validateAmount(amount) {
  const parsedAmount = Number(amount);

  if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
    throw new Error("Invalid transaction amount!");
  }

  return parsedAmount;
}

trnxSchema.statics.adminCreateTransaction = async function (trnxData) {
  const User = require("./User");
  const Wallet = require("./Wallet");

  const { dateCreated, amount, type, walletId, userId } = trnxData;

  const parsedAmount = validateAmount(amount);

  if (!["deposit", "withdrawal"].includes(type)) {
    throw new Error("Unsupported transaction type!");
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const user = await User.findById(userId).session(session);

    if (!user) {
      throw new Error("User not found!");
    }

    const wallet = await Wallet.findOne({
      userId: user._id,
      _id: walletId,
    }).session(session);

    if (!wallet) {
      throw new Error("User wallet not found!");
    }

    if (type === "deposit") {
      wallet.balance.total += parsedAmount;
      wallet.balance.available += parsedAmount;
    } else {
      if (wallet.balance.available < parsedAmount) {
        throw new Error("Insufficient Balance!");
      }

      wallet.balance.total -= parsedAmount;
      wallet.balance.available -= parsedAmount;
    }

    await wallet.save({ session });

    const newTransaction = new this({
      walletId: wallet._id,
      walletInfo: {
        symbol: wallet.coin.symbol,
        address: wallet.coin.depositAddress,
        network: wallet.coin.network,
      },
      dateCreated: dateCreated || new Date(),
      amount: parsedAmount,
      type,
      userId: user._id,
      status: "completed",
    });

    await newTransaction.save({ session });

    await session.commitTransaction();

    return newTransaction;
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

trnxSchema.statics.deposit = async function (userId, trnxData) {
  const User = require("./User");
  const Wallet = require("./Wallet");

  const { walletId, amount } = trnxData;

  const parsedAmount = validateAmount(amount);

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const user = await User.findById(userId).session(session);

    if (!user) {
      throw new Error("User not found!");
    }

    const wallet = await Wallet.findOne({
      userId: user._id,
      _id: walletId,
    }).session(session);

    if (!wallet) {
      throw new Error("Selected wallet not found!");
    }

    const newTransaction = new this({
      walletId: wallet._id,
      walletInfo: {
        symbol: wallet.coin.symbol,
        address: wallet.coin.depositAddress,
        network: wallet.coin.network,
      },
      amount: parsedAmount,
      type: "deposit",
      userId: user._id,
      status: "pending",
    });

    await newTransaction.save({ session });

    await session.commitTransaction();

    return newTransaction;
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

trnxSchema.statics.withdraw = async function (userId, trnxData) {
  const User = require("./User");
  const Wallet = require("./Wallet");

  const { amount, walletId, pin, address, symbol, network } = trnxData;

  const parsedAmount = validateAmount(amount);

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const user = await User.findById(userId).session(session);

    if (!user) {
      throw new Error("User not found!");
    }

    if (user.pin !== pin) {
      throw new Error("Invalid Pin!");
    }

    const wallet = await Wallet.findOne({
      userId: user._id,
      _id: walletId,
    }).session(session);

    if (!wallet) {
      throw new Error("Wallet not found!");
    }

    if (wallet.balance.available < parsedAmount) {
      throw new Error("Insufficient Balance!");
    }

    wallet.balance.total -= parsedAmount;
    wallet.balance.available -= parsedAmount;

    await wallet.save({ session });

    const newTransaction = new this({
      walletId: wallet._id,
      walletInfo: {
        symbol: symbol,
        address: address,
        network: network,
      },
      amount: parsedAmount,
      type: "withdrawal",
      userId: user._id,
      status: "pending",
    });

    await newTransaction.save({ session });

    await session.commitTransaction();

    return newTransaction;
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

trnxSchema.statics.adminApproveTransaction = async function (trnxId, action) {
  const Wallet = require("./Wallet");

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const transaction = await this.findById(trnxId).session(session);

    if (!transaction) {
      throw new Error("Transaction not found!");
    }

    if (transaction.status !== "pending") {
      throw new Error(`Transaction has already been ${transaction.status}!`);
    }

    if (!["approve", "decline"].includes(action)) {
      throw new Error("Invalid transaction action!");
    }

    const wallet = await Wallet.findOne({
      userId: transaction.userId,
      _id: transaction.walletId,
    }).session(session);

    if (!wallet) {
      throw new Error("Wallet not found!");
    }

    const amount = transaction.amount;

    if (action === "approve") {
      if (transaction.type === "deposit") {
        wallet.balance.total += amount;
        wallet.balance.available += amount;
      }

      transaction.status = "completed";
    } else {
      if (transaction.type === "withdrawal") {
        wallet.balance.total += amount;
        wallet.balance.available += amount;
      }

      transaction.status = "failed";
    }

    await wallet.save({ session });

    await transaction.save({ session });

    await session.commitTransaction();

    return {
      success: true,
      transaction,
    };
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

trnxSchema.statics.getUserTrnxs = async function (userId) {
  return this.find({ userId }).sort({ dateCreated: -1 });
};

trnxSchema.statics.getAlltrnxs = async function () {
  return this.find().sort({ createdAt: -1 });
};

const Transaction = mongoose.model("Transaction", trnxSchema);

module.exports = Transaction;
