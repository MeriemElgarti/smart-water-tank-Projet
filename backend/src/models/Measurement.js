const mongoose = require("mongoose");

const measurementSchema = new mongoose.Schema({
  deviceId: {
    type: String,
    required: true
  },

  timestamp: {
    type: Number,
    required: true
  },

  source: {
    type: String,
    enum: ["real", "simulated"],
    required: true
  },

  waterLevel: {
    type: Number,
    required: true
  },

  pumpState: {
    type: String,
    enum: ["ON", "OFF"],
    required: true
  }

}, {
  timestamps: true
});

module.exports = mongoose.model("Measurement", measurementSchema);

