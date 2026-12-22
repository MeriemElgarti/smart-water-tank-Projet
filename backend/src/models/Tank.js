const mongoose = require("mongoose");

const tankSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    name: {
      type: String,
      required: true,
      trim: true
    },

    capacity: {
      type: Number,
      required: true,
      min: 1
    },

    location: {
      type: String,
      default: ""
    },

    lowThreshold: {
      type: Number,
      default: 25,
      min: 0,
      max: 100
    },

    highThreshold: {
      type: Number,
      default: 85,
      min: 0,
      max: 100
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Tank", tankSchema);