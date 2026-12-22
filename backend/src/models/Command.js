const mongoose = require("mongoose");

const commandSchema = new mongoose.Schema(
  {
    deviceId: {
      type: String,
      required: true
    },

    action: {
      type: String,
      enum: ["PUMP_ON", "PUMP_OFF"],
      required: true
    },

    mode: {
      type: String,
      enum: ["AUTO", "MANUAL"],
      default: "MANUAL"
    },

    status: {
      type: String,
      enum: ["PENDING", "SENT", "SUCCESS", "FAILED"],
      default: "PENDING"
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User"
    },

    executedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Command", commandSchema);