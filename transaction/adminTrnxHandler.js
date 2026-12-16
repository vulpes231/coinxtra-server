const Transaction = require("../models/Transaction");

const createNewTrnx = async (req, res) => {
  // console.log(req.body);
  try {
    const trnxData = req.body;

    const trnx = await Transaction.adminCreateTransaction(trnxData);
    res.status(201).json({ message: "transaction created" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const fetchTransactions = async (req, res) => {
  try {
    const trnxs = await Transaction.getAlltrnxs();
    res.status(200).json({ message: "transaction created", data: trnxs });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

const markTrnxPaid = async (req, res) => {
  const { trnxId } = req.params;
  try {
    const trnx = await Transaction.markPaid(trnxId);
    console.log(trnx);
    res.status(200).json({ trnx });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  markTrnxPaid,
  createNewTrnx,
  fetchTransactions,
};
