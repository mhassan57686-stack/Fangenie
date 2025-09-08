const mongoose = require("mongoose");
const { customAlphabet } = require("nanoid");
const alphabet =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const nanoid = customAlphabet(alphabet, 10);

const venueSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    zipcode:{
      type:String,
      required:true,
    },
    address: {
      type: String,
      required: true,
      trim: true,
    },
    images: {
      type: [String],
      default: [],
    },
    seatmaps: {
      type: Array,
      default: [],
    },
    city: {
      type: String,
      trim: true,
    },
    state: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    website: {
      type: String,
      trim: true,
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

venueSchema.pre("save", function (next) {
  if (!this.slug) {
    this.slug = nanoid();
  }
  next();
});

module.exports = mongoose.model("Venue", venueSchema);
