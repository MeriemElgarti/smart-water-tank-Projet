require("dotenv").config({ path: __dirname + "/../backend/.env" });
const mongoose = require("mongoose");
const Tank = require("../backend/src/models/Tank");

const seed = async () => {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/smart_water_tank"
    );

    const existingTank = await Tank.findOne({ deviceId: "ESP32_TANK_01" });
    if (!existingTank) {
      await Tank.create({
        deviceId: "ESP32_TANK_01",
        name: "Réservoir Principal",
        capacity: 1000,
        location: "Toit",
        lowThreshold: 25,
        highThreshold: 85,
        isActive: true,
      });
      console.log("Tank initial créé avec succès !");
    } else {
      console.log("Tank initial déjà existant.");
    }
  } catch (error) {
    console.error("Erreur seed:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

seed();