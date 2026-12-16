const User = require("../models/User");

const getUsers = async (req, res) => {
  // console.log("endpoint hit");
  try {
    const users = await User.getAllUsers();
    res.status(200).json({ users });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "An error occured while fethcing users" });
  }
};

const getUserInfo = async (req, res) => {
  const { userId } = req.params;
  try {
    const user = await User.getUserInfo(userId);
    res.status(200).json({ user });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .json({ message: "An error occured while fethcing user details" });
  }
};

const updateUserSettings = async (req, res) => {
  const { userId } = req.params;
  //   const {
  //     withdrawalFee,
  //     invitation,
  //     level,
  //     isActive,
  //     withdrawalBlocked,
  //     blockMsg,
  //   } = req.body;
  try {
    const user = await User.adminEditUserInfo({ userId, ...req.body });
    res.status(200).json({ user });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .json({ message: "An error occured while fethcing user details" });
  }
};

module.exports = { getUsers, updateUserSettings, getUserInfo };
