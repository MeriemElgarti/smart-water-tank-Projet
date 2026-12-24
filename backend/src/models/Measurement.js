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
  enum: ["sensor", "real", "simulated"],
  default: "sensor"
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
measurementSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 30 * 24 * 60 * 60 }
);
measurementSchema.index({
  deviceId: 1,
  timestamp: -1
});

module.exports = mongoose.model("Measurement", measurementSchema);

