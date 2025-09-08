const mongoose = require("mongoose");
const { customAlphabet } = require("nanoid");
const config = require("@config");
const Venue = require("./Venue");
const alphabet =
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const nanoid = customAlphabet(alphabet, 10);

const eventSchema = new mongoose.Schema(
  {
    venueId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Venue",
    },
    name: {
      type: String,
      trim: true,
    },
    phone: {
      type: String,
      trim: true,
    },
    category: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: "Category",
      default: [],
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isHero: {
      type: Boolean,
      default: false,
    },
    website: {
      type: String,
      trim: true,
    },
    date: {
      type: Date,
    },
    onSaleDate: {
      type: Date,
    },
    address: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      trim: true,
    },
    state: {
      type: String,
      trim: true,
    },
    zipcode: {
      type: String,
    },

    description: {
      type: String,
      trim: true,
    },
    galleryImages: {
      type: [String],
      default: [],
    },
    video: {
      type: String,
      trim: true,
    },
    artists: [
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
        images: {
          type: [String],
          default: [],
        },
      },
    ],
    selectedSeatMap: {
      type: {},
    },
    seatmaps: {
      type: Array,
      default: [],
    },
    schedule: {
      type: Array,
      default: [],
    },
    fees: [
      {
        name: {
          type: String,
          required: true,
          trim: true,
        },
        amount: {
          type: Number,
          required: true,
        },
      },
    ],
    taxes: [
      {
        name: {
          type: String,
          required: true,
          trim: true,
        },
        percentage: {
          type: Number,
          required: true,
        },
      },
    ],
    commissionRate: {
      type: Number,
      default: 0,
    },
    isDeleted: {
      type: Boolean,
      default: false,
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

eventSchema.pre("save", async function (next) {
  if (!this.slug) {
    this.slug = nanoid();
  }
  if (!this.website && this.venueId && this.name && this.slug) {
    try {
      const venue = await Venue.findById(this.venueId).select("name").lean();
      if (venue && venue.name) {
        const venueSlug = venue.name.toLowerCase().replace(/ /g, "-");
        const eventNameSlug = this.name.toLowerCase().replace(/ /g, "-");

        this.website = `${config.FRONTEND_URL}/${venueSlug}/${eventNameSlug}/${this.slug}`;
      }
    } catch (err) {
      console.error("Error generating website field:", err);
    }
  }
  next();
});

module.exports = mongoose.model("Event", eventSchema);
