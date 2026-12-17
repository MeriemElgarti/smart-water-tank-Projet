require("dotenv").config({ path: __dirname + "/.env" });

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./src/models/User");

const createAdmin = async () => {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/smart_water_tank"
    );

    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error("ADMIN_NAME, ADMIN_EMAIL ou ADMIN_PASSWORD manquant.");
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const existingAdmin = await User.findOne({ role: "admin" });

    if (existingAdmin) {
      existingAdmin.name = name;
      existingAdmin.email = email.toLowerCase();
      existingAdmin.password = hashedPassword;
      existingAdmin.role = "admin";

      await existingAdmin.save();

      console.log("Compte Admin mis a jour !");
    } else {
      await User.create({
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        role: "admin"
      });

      console.log("Compte Admin cree avec succes !");
    }

  } catch (error) {
    console.error("Erreur:", error.message);
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
