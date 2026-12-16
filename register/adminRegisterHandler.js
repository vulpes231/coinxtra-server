const Admin = require("../models/Admin");

const signupAdmin = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password)
    return res.status(400).json({ message: "incomplete user data!" });
  try {
    const userData = {
      username,
      password,
    };

    await Admin.enrollAdmin(userData);

    res
      .status(201)
      .json({ message: `account created for ${username} successfully.` });
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .json({ message: "an error occured during login. try again" });
  }
};

module.exports = { signupAdmin };
