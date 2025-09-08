const mongoose = require("mongoose");

const userFavoriteSchema = new mongoose.Schema(
  {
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
  },
  {
    timestamps: true,
  }
);

// Create a compound index to ensure a user can only favorite an event once
userFavoriteSchema.index({ userId: 1, eventId: 1 }, { unique: true });

const UserFavorite = mongoose.model("UserFavorite", userFavoriteSchema);

module.exports = UserFavorite; 