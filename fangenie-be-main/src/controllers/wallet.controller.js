const Wallet = require("../models/Wallet");

exports.getUserWallet = async (req, res) => {
  console.log("wallet controller");
  try {
    const userId = req.user.id;
    const wallet = await Wallet.findOne({ userId });
    if (!wallet) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    res.status(200).json({ success: true, balance: wallet.balance });
  } catch (error) {
    console.log(error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};
