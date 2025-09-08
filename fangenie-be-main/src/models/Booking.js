const mongoose = require("mongoose");
const { customAlphabet } = require("nanoid");
const alphabet =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const nanoid = customAlphabet(alphabet, 10);

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },
    userTime: {
      type: String,
    },
    price: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "completed", "failed", "expired"],
      default: "pending",
    },
    selectedSeats: [],
    discountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "DiscountCode",
    },
    stripeSessionId: {
      type: String,
    },
    walletAmountUsed: {
      type: Number,
      default: 0,
    },
    slug: {
      type: String,
      unique: true,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.pre("save", function (next) {
  if (!this.slug) {
    this.slug = nanoid();
  }
  next();
});

module.exports = mongoose.model("Booking", bookingSchema);
