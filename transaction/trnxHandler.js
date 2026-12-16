const Transaction = require("../models/Transaction");

const depositFunds = async (req, res) => {
  const userId = req.userId;
  try {
    const trnxData = req.body;
    const trnx = await Transaction.deposit(userId, trnxData);
    res.status(200).json({ message: "deposit pending" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const withdrawFunds = async (req, res) => {
  const userId = req.userId;
  try {
    const trnxData = req.body;
    const trnx = await Transaction.withdraw(userId, trnxData);
    res.status(201).json({ message: "withdrawal pending" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const getUserTransactions = async (req, res) => {
  const userId = req.userId;
  try {
    const trnxs = await Transaction.getUserTrnxs(userId);
    res.status(200).json({ trnxs });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  depositFunds,
  withdrawFunds,
  getUserTransactions,
};
