const express = require("express");
const mqtt = require("mqtt");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const adminRoutes = require("./src/routes/adminRoutes");
const authRoutes = require("./src/routes/authRoutes");
const authMiddleware = require("./src/middleware/authMiddleware");
const adminMiddleware = require("./src/middleware/adminMiddleware");

const Measurement = require("./src/models/Measurement");
const Settings = require("./src/models/Settings");
const Alert = require("./src/models/Alert");
const Command = require("./src/models/Command");
const PumpCycle = require("./src/models/PumpCycle");
const Tank = require("./src/models/Tank");

const app = express();

// ==================== CONFIGURATION ====================

const PORT = process.env.PORT || 3000;
const DEVICE_ID = "tank-esp32-01";

const MQTT_BROKER =
  process.env.MQTT_BROKER || "mqtt://172.20.10.4:1883";

const TOPIC_TELEMETRY =
  "kit-esp32/01/A/team07/telemetry";

const TOPIC_COMMAND =
  "kit-esp32/01/A/team07/command";

const DEVICE_TIMEOUT = 15000;

let LOW_THRESHOLD = 20;
let HIGH_THRESHOLD = 90;

let pumpMode = "MANUAL";
let latestData = null;
let lastMessageTime = null;
let lastAutomaticCommand = null;
let activePumpCycle = null;
let offlineAlertCreated = false;

// ==================== MIDDLEWARE ====================

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);

// ==================== ALERT FUNCTIONS ====================

async function createAlert(type, message) {
  const existingAlert = await Alert.findOne({
    deviceId: DEVICE_ID,
    type,
    status: "ACTIVE"
  });

  if (existingAlert) return existingAlert;

  return Alert.create({
    deviceId: DEVICE_ID,
    type,
    message,
    status: "ACTIVE"
  });
}

async function resolveAlert(type) {
  await Alert.updateMany(
    {
      deviceId: DEVICE_ID,
      type,
      status: "ACTIVE"
    },
    {
      status: "RESOLVED",
      resolvedAt: new Date()
    }
  );
}

async function checkWaterAlerts(level) {
  if (level <= LOW_THRESHOLD) {
    await createAlert(
      "LOW_WATER",
      `Water level is low: ${level}%`
    );
  } else {
    await resolveAlert("LOW_WATER");
  }

  if (level >= HIGH_THRESHOLD) {
    await createAlert(
      "HIGH_WATER",
      `Water level is high: ${level}%`
    );
  } else {
    await resolveAlert("HIGH_WATER");
  }
}

// ==================== PUMP CYCLE ====================

async function updatePumpCycle(pumpState, waterLevel) {
  if (pumpState === "ON" && !activePumpCycle) {
    activePumpCycle = await PumpCycle.create({
      deviceId: DEVICE_ID,
      startTime: new Date(),
      startLevel: waterLevel,
      status: "RUNNING"
    });

    console.log("Pump cycle started");
  }

  if (pumpState === "OFF" && activePumpCycle) {
    activePumpCycle.endTime = new Date();
    activePumpCycle.endLevel = waterLevel;

    activePumpCycle.duration = Math.round(
      (activePumpCycle.endTime -
        activePumpCycle.startTime) / 1000
    );

    activePumpCycle.status = "COMPLETED";

    await activePumpCycle.save();

    console.log("Pump cycle completed");

    activePumpCycle = null;
  }
}

// ==================== SEND COMMAND ====================

async function sendPumpCommand(state, mode, userId = null) {
  if (!["ON", "OFF"].includes(state)) {
    throw new Error("Invalid pump state");
  }

  if (!client.connected) {
    throw new Error("MQTT non connecte");
  }

  const command = await Command.create({
    deviceId: DEVICE_ID,
    action: state === "ON" ? "PUMP_ON" : "PUMP_OFF",
    mode,
    status: "PENDING",
    ...(userId ? { user: userId } : {})
  });

  return new Promise((resolve, reject) => {
    client.publish(TOPIC_COMMAND, state, async (error) => {
      if (error) {
        command.status = "FAILED";
        await command.save().catch(console.error);
        return reject(error);
      }

      command.status = "SENT";
      await command.save();

      resolve(command);
    });
  });
}

// ==================== MONGODB ====================

mongoose
  .connect(
    process.env.MONGODB_URI ||
    "mongodb://127.0.0.1:27017/smart_water_tank"
  )
  .then(async () => {
    console.log("MongoDB Connected !");

    try {
      let settings = await Settings.findOne();

      if (!settings) {
        settings = await Settings.create({
          lowThreshold: 20,
          highThreshold: 90
        });
      }

      LOW_THRESHOLD = settings.lowThreshold;
      HIGH_THRESHOLD = settings.highThreshold;

      console.log("Settings loaded from MongoDB !");
    } catch (error) {
      console.log("Settings loading error:", error.message);
    }
  })
  .catch((error) => {
    console.log("Erreur MongoDB:", error.message);
  });

// ==================== MQTT ====================

const client = mqtt.connect(MQTT_BROKER, {
  reconnectPeriod: 5000
});

client.on("connect", () => {
  console.log("MQTT Connected !");

  client.subscribe(TOPIC_TELEMETRY, (error) => {
    if (error) {
      console.log("Erreur abonnement:", error.message);
    } else {
      console.log("Abonne au topic telemetry");
    }
  });
});

client.on("message", async (topic, message) => {
  try {
    if (topic !== TOPIC_TELEMETRY) return;

    const receivedData = JSON.parse(message.toString());

    if (
      typeof receivedData.waterLevel !== "number" ||
      !Number.isFinite(receivedData.waterLevel) ||
      receivedData.waterLevel < 0 ||
      receivedData.waterLevel > 100 ||
      !["ON", "OFF"].includes(receivedData.pumpState) ||
      !["real", "simulated"].includes(receivedData.source) ||
      receivedData.deviceId !== DEVICE_ID
    ) {
      console.log("Donnees invalides !");
      return;
    }

    latestData = receivedData;
    lastMessageTime = Date.now();

    console.log("Nouvelle mesure:", latestData);

    const measurement = await Measurement.create({
      deviceId: DEVICE_ID,
      timestamp: receivedData.timestamp || Date.now(),
      source: receivedData.source,
      waterLevel: receivedData.waterLevel,
      pumpState: receivedData.pumpState
    });

    console.log("Mesure enregistree dans MongoDB !");

    await updatePumpCycle(
      receivedData.pumpState,
      receivedData.waterLevel
    );

    await checkWaterAlerts(receivedData.waterLevel);

    if (offlineAlertCreated) {
      await resolveAlert("DEVICE_OFFLINE");
      offlineAlertCreated = false;
    }

    // AUTOMATIC MODE

    if (pumpMode === "AUTO" && client.connected) {
      let command = null;

      if (
        receivedData.waterLevel <= LOW_THRESHOLD &&
        lastAutomaticCommand !== "ON"
      ) {
        command = "ON";
      } else if (
        receivedData.waterLevel >= HIGH_THRESHOLD &&
        lastAutomaticCommand !== "OFF"
      ) {
        command = "OFF";
      }

      if (command) {
        try {
          await sendPumpCommand(command, "AUTO");
          lastAutomaticCommand = command;
          console.log("Commande automatique:", command);
        } catch (error) {
          console.log(
            "Erreur commande automatique:",
            error.message
          );
        }
      }
    }

  } catch (error) {
    console.log("Erreur MQTT:", error.message);
  }
});

client.on("error", (error) => {
  console.log("Erreur MQTT:", error.message);
});

client.on("reconnect", () => {
  console.log("Reconnexion MQTT...");
});

client.on("offline", () => {
  console.log("MQTT offline !");
});

// ==================== DEVICE OFFLINE CHECK ====================

setInterval(async () => {
  try {
    if (
      lastMessageTime !== null &&
      Date.now() - lastMessageTime >= DEVICE_TIMEOUT &&
      !offlineAlertCreated
    ) {
      await createAlert(
        "DEVICE_OFFLINE",
        "ESP32 is offline. No telemetry received."
      );

      offlineAlertCreated = true;
      console.log("Alert: ESP32 offline");
    }
  } catch (error) {
    console.log("Offline alert error:", error.message);
  }
}, 5000);

// ==================== HOME ====================

app.get("/", (req, res) => {
  res.send("Smart Water Tank Backend is running !");
});

// ==================== TELEMETRY ====================

app.get("/api/telemetry", authMiddleware, (req, res) => {
  res.json(
    latestData || {
      message: "Aucune mesure recue"
    }
  );
});

// ==================== DEVICE STATUS ====================

app.get("/api/device-status", authMiddleware, (req, res) => {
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

// ==================== MEASUREMENTS ====================

app.get("/api/measurements", authMiddleware, async (req, res) => {
  try {
    const measurements = await Measurement.find({
      deviceId: DEVICE_ID
    })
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

app.post("/api/pump", authMiddleware, async (req, res) => {
  try {
    const { state } = req.body;

    if (pumpMode === "AUTO") {
      return res.status(400).json({
        error: "Passez en mode MANUAL pour commander la pompe"
      });
    }

    if (!["ON", "OFF"].includes(state)) {
      return res.status(400).json({
        error: "State must be ON or OFF"
      });
    }

    const command = await sendPumpCommand(
      state,
      "MANUAL",
      req.user.id
    );

    res.json({
      message: "Commande envoyee",
      pumpState: state,
      mode: pumpMode,
      commandId: command._id
    });

  } catch (error) {
    console.log("Pump error:", error.message);

    res.status(503).json({
      error: error.message
    });
  }
});

// ==================== GET MODE ====================

app.get("/api/mode", authMiddleware, (req, res) => {
  res.json({
    mode: pumpMode,
    lowThreshold: LOW_THRESHOLD,
    highThreshold: HIGH_THRESHOLD
  });
});

// ==================== CHANGE MODE ====================

app.post("/api/mode", authMiddleware, adminMiddleware, (req, res) => {
  const { mode } = req.body;

  if (!["AUTO", "MANUAL"].includes(mode)) {
    return res.status(400).json({
      error: "Mode must be AUTO or MANUAL"
    });
  }

  pumpMode = mode;
  lastAutomaticCommand = null;

  console.log("Nouveau mode:", pumpMode);

  res.json({
    message: "Mode change avec succes",
    mode: pumpMode,
    lowThreshold: LOW_THRESHOLD,
    highThreshold: HIGH_THRESHOLD
  });
});

// ==================== GET SETTINGS ====================

app.get(
  "/api/settings",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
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
  }
);

// ==================== UPDATE SETTINGS ====================

app.post(
  "/api/settings",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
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
          error: "Valeurs invalides entre 0 et 100."
        });
      }

      const settings = await Settings.findOneAndUpdate(
        {},
        { lowThreshold, highThreshold },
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
  }
);

// ==================== ALERTS ====================

app.get("/api/alerts", authMiddleware, async (req, res) => {
  try {
    const alerts = await Alert.find({
      deviceId: DEVICE_ID
    }).sort({ createdAt: -1 });

    res.json(alerts);
  } catch (error) {
    res.status(500).json({
      error: "Erreur recuperation alerts"
    });
  }
});

// ==================== PUMP CYCLES ====================

app.get("/api/pump-cycles", authMiddleware, async (req, res) => {
  try {
    const cycles = await PumpCycle.find({
      deviceId: DEVICE_ID
    }).sort({ startTime: -1 }).limit(100);

    res.json(cycles);
  } catch (error) {
    res.status(500).json({
      error: "Erreur recuperation pump cycles"
    });
  }
});

// ==================== COMMAND HISTORY ====================

app.get("/api/commands", authMiddleware, async (req, res) => {
  try {
    const commands = await Command.find({
      deviceId: DEVICE_ID
    }).sort({ createdAt: -1 }).limit(100);

    res.json(commands);
  } catch (error) {
    res.status(500).json({
      error: "Erreur recuperation commands"
    });
  }
});

// ==================== TANK ====================

// USER and ADMIN can read tank information.
app.get("/api/tank", authMiddleware, async (req, res) => {
  try {
    const tank = await Tank.findOne({
      deviceId: DEVICE_ID
    });

    if (!tank) {
      return res.status(404).json({
        error: "Tank not configured"
      });
    }

    res.json(tank);
  } catch (error) {
    res.status(500).json({
      error: "Erreur recuperation tank"
    });
  }
});

// Only ADMIN can create or update tank information.
app.post(
  "/api/tank",
  authMiddleware,
  adminMiddleware,
  async (req, res) => {
    try {
      const { name, capacity, location, lowThreshold, highThreshold } =
        req.body;

      if (
        typeof name !== "string" ||
        !name.trim() ||
        typeof capacity !== "number" ||
        !Number.isFinite(capacity) ||
        capacity <= 0
      ) {
        return res.status(400).json({
          error: "Nom et capacite valides obligatoires."
        });
      }

      const low = lowThreshold ?? LOW_THRESHOLD;
      const high = highThreshold ?? HIGH_THRESHOLD;

      if (
        typeof low !== "number" ||
        typeof high !== "number" ||
        low < 0 ||
        high > 100 ||
        low >= high
      ) {
        return res.status(400).json({
          error: "Thresholds invalides."
        });
      }

      const tank = await Tank.findOneAndUpdate(
        { deviceId: DEVICE_ID },
        {
          deviceId: DEVICE_ID,
          name: name.trim(),
          capacity,
          location: location || "",
          lowThreshold: low,
          highThreshold: high,
          isActive: true
        },
        {
          new: true,
          upsert: true,
          runValidators: true
        }
      );

      res.json({
        message: "Tank saved successfully",
        tank
      });

    } catch (error) {
      res.status(500).json({
        error: "Erreur sauvegarde tank"
      });
    }
  }
);

// ==================== START SERVER ====================

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
