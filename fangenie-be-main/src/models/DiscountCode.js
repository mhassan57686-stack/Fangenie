const mongoose = require("mongoose");

const DiscountCodeSchema = new mongoose.Schema({
  code: { type: String, unique: true, required: true }, // e.g., 'TEAM25'

  type: { type: String, enum: ["percentage", "fixed"], required: true },

  value: { type: Number, required: true },

  usageLimitPerUser: { type: Number, default: 1 }, // max per user

  totalUsageLimit: { type: Number, default: 100 }, // max globally

  usedBy: [
    {
      user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

      usageCount: { type: Number, default: 1 },
    },
  ],

  validFrom: { type: Date, default: Date.now },

  validUntil: { type: Date },

  isActive: { type: Boolean, default: true },
});

module.exports = mongoose.model("DiscountCode", DiscountCodeSchema);


