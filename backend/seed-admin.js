require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./src/models/User");

const createAdmin = async () => {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/smart_water_tank"
    );

    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      throw new Error("ADMIN_EMAIL ou ADMIN_PASSWORD manquant.");
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const existingAdmin = await User.findOne({
      email: email.toLowerCase()
    });

    if (existingAdmin) {
  existingAdmin.role = "admin";
  existingAdmin.password = hashedPassword;
  await existingAdmin.save();

  console.log("Compte Admin mis a jour.");

      console.log("Compte Admin deja existant : role mis a jour.");
    } else {
      await User.create({
        name: "Administrator",
        email,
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