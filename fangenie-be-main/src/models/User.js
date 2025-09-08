const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const config = require("@config");
const Wallet = require("./Wallet");

const userSchema = new mongoose.Schema(
  {
    firstName: {
      type: String,
      required: [true, "First name is required"],
      trim: true,
    },
    lastName: {
      type: String,
      // required: [true, "Last name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        "Please enter a valid email",
      ],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters long"],
      select: false,
    },
    role: {
      type: String,
      enum: ["user", "admin", "superAdmin", "scanner"],
      default: "user",
    },
    profilePhoto: {
      type: String,
      default: null,
    },
    otp: {
      type: String,
      default: null,
    },
    otpExpires: {
      type: Date,
      default: null,
    },
    otpPurpose: {
      type: String,
      enum: ["email_verification", "password_reset", null],
      default: null,
    },
    passwordResetToken: {
      type: String,
      default: null,
    },
    passwordResetExpires: {
      type: Date,
      default: null,
    },
    suspensionReason: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      enum: ["active", "inactive", "suspended"],
      default: "inactive",
    },
    mobileDeviceToken: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

userSchema.post("save", async function (doc, next) {
  const wallet = await Wallet.findOne({ userId: doc._id });
  if (!wallet) {
    const wallet = new Wallet({
      userId: doc._id,
      balance: 0,
    });
    await wallet.save();
  }
  next();
});

// Generate OTP
userSchema.methods.setOTP = async function (purpose) {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  this.otp = otp;
  this.otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  this.otpPurpose = purpose;
  return otp;
};

// Generate password reset token
userSchema.methods.generatePasswordResetToken = async function () {
  // Generate random token
  const resetToken = crypto.randomBytes(32).toString("hex");

  // Hash the token and save to database
  this.passwordResetToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  // Set expiration time (10 minutes)
  this.passwordResetExpires = new Date(Date.now() + 10 * 60 * 1000);

  await this.save();

  // Return the unhashed token to be sent to user
  return resetToken;
};

// Compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Remove sensitive data from JSON
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.otp;
  delete obj.otpExpires;
  delete obj.otpPurpose;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  return obj;
};

// JSON for authentication
userSchema.methods.toAuthJSON = function () {
  return {
    _id: this._id,
    firstName: this.firstName,
    lastName: this.lastName,
    email: this.email,
    role: this.role,
    profilePhoto: this.profilePhoto,
    status: this.status,
    favoriteEvents: this.favoriteEvents,
    mobileDeviceToken: this.mobileDeviceToken,
  };
};

const User = mongoose.model("User", userSchema);

module.exports = User;
