const mongoose = require("mongoose");

const referralLinkSchema = new mongoose.Schema({
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    referralCode: {
      type: String,
      required: true,
      unique: true, 
    },
    link: {
      type: String,
      required: true,
    },
    qrCode: {
      type: String,
      // required: true,
    },
  },{timestamps: true});
  
  module.exports = mongoose.model("ReferralLink", referralLinkSchema);
  