const mongoose = require("mongoose");
const Settings = require("../models/Settings");

const connectDB = async () => {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI ||
      "mongodb://127.0.0.1:27017/smart_water_tank"
    );

    console.log("MongoDB Connected !");

    let settings = await Settings.findOne();

    if (!settings) {
      settings = await Settings.create({
        lowThreshold: 20,
        highThreshold: 90
      });
    }

    console.log("Settings loaded from MongoDB !");

    return settings;

  } catch (error) {
    console.log("MongoDB Error:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
