const mongoose = require("mongoose");

const pumpCycleSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: true
    },

    startTime: {
      type: Date,
      required: true
    },

    endTime: {
      type: Date,
      default: null
    },

    duration: {
      type: Number,
      default: 0
    },

    startLevel: {
      type: Number,
      min: 0,
      max: 100
    },

    endLevel: {
      type: Number,
      min: 0,
      max: 100
    },

    status: {
      type: String,
      enum: ["RUNNING", "COMPLETED"],
      default: "RUNNING"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("PumpCycle", pumpCycleSchema);