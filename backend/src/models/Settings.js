const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema({
  lowThreshold: {
    type: Number,
    required: true,
    default: 20
  },

  highThreshold: {
    type: Number,
    required: true,
    default: 90
  }
});

module.exports = mongoose.model("Settings", settingsSchema);