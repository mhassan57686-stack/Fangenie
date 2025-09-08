const mongoose = require("mongoose");

const passSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Pass name is required"],
      trim: true
    },
    type: {
      type: String,
      enum: ["vip", "backstage", "staff", "media", "vendor", "custom"],
      required: [true, "Pass type is required"]
    },
    description: {
      type: String,
      trim: true
    },
    permissions: [{
      type: String,
      enum: [
        "vip_lounge_access",
        "backstage_access", 
        "media_pit_access",
        "priority_entry",
        "early_entry",
        "late_exit",
        "artist_meet_greet",
        "dedicated_staff",
        "special_amenities",
        "vendor_area_access"
      ]
    }],
    validFrom: {
      type: Date,
      required: [true, "Validity start date is required"]
    },
    validUntil: {
      type: Date,
      required: [true, "Validity end date is required"]
    },
    usageLimit: {
      type: Number,
      default: 1, // 1 for single use, more for multiple use
      min: 1
    },
    isActive: {
      type: Boolean,
      default: true
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: [true, "Event ID is required"]
    },
    sentEmails: [{
      email: {
        type: String,
        required: true
      },
      sentAt: {
        type: Date,
        default: Date.now
      },
      status: {
        type: String,
        enum: ['sent','verified'],
        default: 'sent'
      },
      verifiedAt: {
        type: Date
      },
      verifiedBy: {
        type: String
      }
    }]
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Pass", passSchema); 