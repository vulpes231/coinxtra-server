const Wallet = require("../models/Wallet");

const updateWallet = async (req, res) => {
  const { walletId, address, balance } = req.body;
  try {
    const walletData = { walletId, address, balance };
    await Wallet.adminEditUserWallet(walletData);
    res.status(200).json({ message: "Wallet updated." });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .json({ message: "An error occured while fetching wallet details" });
  }
};

const getUserWallets = async (req, res) => {
  const { userId } = req.params;
  try {
    const wallets = await Wallet.getUserWallet(userId);
    res.status(200).json({ wallets });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .json({ message: "An error occured while fetching wallet details" });
  }
};

module.exports = { updateWallet, getUserWallets };
