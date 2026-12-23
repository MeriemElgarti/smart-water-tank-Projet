const Tank = require("../models/Tank");
const Measurement = require("../models/Measurement");
const Alert = require("../models/Alert");
const Command = require("../models/Command");
const { evaluateAutoPump, normalizePumpCommand } = require("./pumpService");

async function findTank(tankIdOrDeviceId) {
  if (!tankIdOrDeviceId) {
    return Tank.findOne({ isActive: true }) || Tank.findOne();
  }
  if (String(tankIdOrDeviceId).match(/^[0-9a-fA-F]{24}$/)) {
    const byId = await Tank.findById(tankIdOrDeviceId);
    if (byId) return byId;
  }
  return Tank.findOne({ deviceId: tankIdOrDeviceId });
}

async function getTankOverview(tankIdOrDeviceId) {
  const tank = await findTank(tankIdOrDeviceId);
  const latestMeasurement = tank
    ? await Measurement.findOne({ tankId: tank._id }).sort({ createdAt: -1 }).lean()
    : await Measurement.findOne().sort({ createdAt: -1 }).lean();

  const latestCommand = tank
    ? await Command.findOne({ tankId: tank._id }).sort({ createdAt: -1 }).lean()
    : null;

  return {
    tank: tank ? tank.toObject() : null,
    latestMeasurement: latestMeasurement || null,
    latestCommand: latestCommand || null,
  };
}

async function handleTelemetry({ tankId, deviceId, levelPercent, rawPayload, mqttClient }) {
  const tank = await findTank(tankId || deviceId);
  const minThreshold = tank?.lowThreshold ?? 25;
  const maxThreshold = tank?.highThreshold ?? 85;

  const measurement = await Measurement.create({
    tankId: tank?._id,
    deviceId: tank?.deviceId || deviceId,
    levelPercent,
    rawPayload,
  });

  if (tank && typeof levelPercent === "number" && !Number.isNaN(levelPercent)) {
    const lastCommand = await Command.findOne({ tankId: tank._id }).sort({ createdAt: -1 }).lean();
    const mode = lastCommand?.mode || "AUTO";
    const currentState = lastCommand?.state || "OFF";

    if (mode === "AUTO") {
      const nextState = evaluateAutoPump({
        levelPercent,
        minThreshold,
        maxThreshold,
        currentState,
      });

      if (nextState !== currentState) {
        await Command.create({
          tankId: tank._id,
          mode: "AUTO",
          state: nextState,
          source: "system",
        });

        if (mqttClient && tank.deviceId) {
          mqttClient.publish(
            `aquasmart/${tank.deviceId}/command`,
            JSON.stringify({ mode: "AUTO", state: nextState }),
            { qos: 1 }
          );
        }
      }
    }

    if (levelPercent <= minThreshold) {
      await Alert.create({
        tankId: tank._id,
        type: "LOW_LEVEL",
        message: `Water level low (${levelPercent}%)`,
      });
    }
  }

  return measurement;
}

async function sendPumpCommand({ tankId, deviceId, mode, state, mqttClient }) {
  const command = normalizePumpCommand({ mode, state });
  const tank = await findTank(tankId || deviceId);
  if (!tank) {
    throw new Error("Tank not found");
  }

  const lastCommand = await Command.findOne({ tankId: tank._id }).sort({ createdAt: -1 }).lean();
  const effectiveState = command.mode === "MANUAL" ? command.state : (lastCommand?.state || "OFF");

  await Command.create({
    tankId: tank._id,
    mode: command.mode,
    state: effectiveState,
    source: "dashboard",
  });

  if (mqttClient && tank.deviceId) {
    mqttClient.publish(
      `aquasmart/${tank.deviceId}/command`,
      JSON.stringify({ mode: command.mode, state: effectiveState }),
      { qos: 1 }
    );
  }

  return {
    tankId: tank._id,
    deviceId: tank.deviceId,
    mode: command.mode,
    pumpState: effectiveState,
  };
}

module.exports = {
  getTankOverview,
  handleTelemetry,
  sendPumpCommand,
};