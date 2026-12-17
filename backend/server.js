const express = require("express");
const mqtt = require("mqtt");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();
const adminRoutes = require("./src/routes/adminRoutes");
const authRoutes = require("./src/routes/authRoutes");
const Measurement = require("./src/models/Measurement");
const Settings = require("./src/models/Settings");

const app = express();

// ==================== CONFIGURATION ====================

const PORT = 3000;

const MQTT_BROKER = "mqtt://172.20.10.4:1883";

const TOPIC_TELEMETRY =
  "kit-esp32/01/A/team07/telemetry";

const TOPIC_COMMAND =
  "kit-esp32/01/A/team07/command";

let LOW_THRESHOLD = 20;
let HIGH_THRESHOLD = 90;

const DEVICE_TIMEOUT = 15000;

let pumpMode = "MANUAL";
let latestData = null;
let lastMessageTime = null;
let lastAutomaticCommand = null;

// ==================== MIDDLEWARE ====================

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);
// ==================== MONGODB ====================

mongoose
  .connect("mongodb://127.0.0.1:27017/smart_water_tank")
  .then(async () => {
    console.log("MongoDB Connected !");

    try {
      let settings = await Settings.findOne();

      if (!settings) {
        settings = await Settings.create({
          lowThreshold: 20,
          highThreshold: 90
        });

        console.log("Default settings created !");
      }

      LOW_THRESHOLD = settings.lowThreshold;
      HIGH_THRESHOLD = settings.highThreshold;

      console.log("Settings loaded from MongoDB !");
    } catch (error) {
      console.log("Settings loading error :", error.message);
    }
  })
  .catch((error) => {
    console.log("Erreur MongoDB :", error.message);
  });

// ==================== MQTT ====================

const client = mqtt.connect(MQTT_BROKER);

client.on("connect", () => {
  console.log("MQTT Connected !");

  client.subscribe(TOPIC_TELEMETRY, (error) => {
    if (error) {
      console.log("Erreur abonnement :", error.message);
    } else {
      console.log("Abonne au topic telemetry");
    }
  });
});

client.on("message", async (topic, message) => {
  try {
    const receivedData = JSON.parse(message.toString());

    if (
      typeof receivedData.waterLevel !== "number" ||
      receivedData.waterLevel < 0 ||
      receivedData.waterLevel > 100 ||
      !["ON", "OFF"].includes(receivedData.pumpState) ||
      !["real", "simulated"].includes(receivedData.source) ||
      !receivedData.deviceId
    ) {
      console.log("Donnees invalides !");
      return;
    }

    latestData = receivedData;
    lastMessageTime = Date.now();

    console.log("Nouvelle mesure :", latestData);

    const newMeasurement = new Measurement(latestData);
    await newMeasurement.save();

    console.log("Mesure enregistree dans MongoDB !");

    // AUTOMATIC MODE

    if (pumpMode === "AUTO" && client.connected) {
      let command = null;

      if (
        latestData.waterLevel < LOW_THRESHOLD &&
        lastAutomaticCommand !== "ON"
      ) {
        command = "ON";
      } else if (
        latestData.waterLevel >= HIGH_THRESHOLD &&
        lastAutomaticCommand !== "OFF"
      ) {
        command = "OFF";
      }

      if (command) {
        client.publish(TOPIC_COMMAND, command, (error) => {
          if (error) {
            console.log("Erreur commande automatique :", error.message);
          } else {
            lastAutomaticCommand = command;
            console.log("Commande automatique :", command);
          }
        });
      }
    }

  } catch (error) {
    console.log("Erreur MQTT :", error.message);
  }
});

client.on("error", (error) => {
  console.log("Erreur MQTT :", error.message);
});

client.on("reconnect", () => {
  console.log("Reconnexion MQTT...");
});

// ==================== HOME ====================

app.get("/", (req, res) => {
  res.send("Smart Water Tank Backend is running !");
});

// ==================== TELEMETRY ====================

app.get("/api/telemetry", (req, res) => {
  res.json(
    latestData || {
      message: "Aucune mesure recue"
    }
  );
});

// ==================== DEVICE STATUS ====================

app.get("/api/device-status", (req, res) => {
  const isOnline =
    lastMessageTime !== null &&
    Date.now() - lastMessageTime < DEVICE_TIMEOUT;

  res.json({
    status: isOnline ? "Online" : "Offline",
    lastSeen: lastMessageTime
      ? new Date(lastMessageTime).toISOString()
      : null
  });
});

// ==================== MEASUREMENTS HISTORY ====================

app.get("/api/measurements", async (req, res) => {
  try {
    const measurements = await Measurement.find()
      .sort({ createdAt: -1 })
      .limit(100);

    res.json(measurements);
  } catch (error) {
    res.status(500).json({
      error: "Erreur lors de la recuperation des mesures"
    });
  }
});

// ==================== PUMP CONTROL ====================

app.post("/api/pump", (req, res) => {
  const { state } = req.body;

  if (pumpMode === "AUTO") {
    return res.status(400).json({
      error: "Passez en mode MANUAL pour commander la pompe"
    });
  }

  if (state !== "ON" && state !== "OFF") {
    return res.status(400).json({
      error: "State must be ON or OFF"
    });
  }

  if (!client.connected) {
    return res.status(503).json({
      error: "MQTT non connecte"
    });
  }

  client.publish(TOPIC_COMMAND, state, (error) => {
    if (error) {
      return res.status(500).json({
        error: "Erreur publication MQTT"
      });
    }

    console.log("Commande manuelle :", state);

    res.json({
      message: "Commande envoyee",
      pumpState: state,
      mode: pumpMode
    });
  });
});

// ==================== GET MODE ====================

app.get("/api/mode", (req, res) => {
  res.json({
    mode: pumpMode,
    lowThreshold: LOW_THRESHOLD,
    highThreshold: HIGH_THRESHOLD
  });
});

// ==================== CHANGE MODE ====================

app.post("/api/mode", (req, res) => {
  const { mode } = req.body;

  if (!["AUTO", "MANUAL"].includes(mode)) {
    return res.status(400).json({
      error: "Mode must be AUTO or MANUAL"
    });
  }

  pumpMode = mode;
  lastAutomaticCommand = null;

  console.log("Nouveau mode :", pumpMode);

  res.json({
    message: "Mode change avec succes",
    mode: pumpMode,
    lowThreshold: LOW_THRESHOLD,
    highThreshold: HIGH_THRESHOLD
  });
});

// ==================== GET SETTINGS ====================

app.get("/api/settings", async (req, res) => {
  try {
    const settings = await Settings.findOne();

    if (!settings) {
      return res.status(404).json({
        error: "Settings not found"
      });
    }

    res.json({
      lowThreshold: settings.lowThreshold,
      highThreshold: settings.highThreshold
    });

  } catch (error) {
    res.status(500).json({
      error: "Erreur recuperation settings"
    });
  }
});

// ==================== UPDATE SETTINGS ====================

app.post("/api/settings", async (req, res) => {
  try {
    const { lowThreshold, highThreshold } = req.body;

    if (
      typeof lowThreshold !== "number" ||
      typeof highThreshold !== "number" ||
      !Number.isFinite(lowThreshold) ||
      !Number.isFinite(highThreshold) ||
      lowThreshold < 0 ||
      highThreshold > 100 ||
      lowThreshold >= highThreshold
    ) {
      return res.status(400).json({
        error: "Valeurs invalides. Low doit etre inferieur a High entre 0 et 100."
      });
    }

    const settings = await Settings.findOneAndUpdate(
      {},
      {
        lowThreshold,
        highThreshold
      },
      {
        new: true,
        upsert: true,
        runValidators: true,
        setDefaultsOnInsert: true
      }
    );

    LOW_THRESHOLD = settings.lowThreshold;
    HIGH_THRESHOLD = settings.highThreshold;

    lastAutomaticCommand = null;

    console.log("Settings saved in MongoDB :", {
      lowThreshold: LOW_THRESHOLD,
      highThreshold: HIGH_THRESHOLD
    });

    res.json({
      message: "Settings updated successfully",
      lowThreshold: LOW_THRESHOLD,
      highThreshold: HIGH_THRESHOLD
    });

  } catch (error) {
    res.status(500).json({
      error: "Erreur sauvegarde settings"
    });
  }
});

// ==================== START SERVER ====================

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
