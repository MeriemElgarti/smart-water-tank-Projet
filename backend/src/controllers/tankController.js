const { getTankOverview, sendPumpCommand } = require("../services/tankService");
const Measurement = require("../models/Measurement");
const Alert = require("../models/Alert");
const Command = require("../models/Command");

function createTankController({ mqttClient } = {}) {
  return {
    async getOverview(req, res) {
      try {
        const overview = await getTankOverview(req.params.tankId);
        return res.json(overview);
      } catch (err) {
        return res.status(500).json({ message: err.message });
      }
    },

    async getHistory(req, res) {
      try {
        const limit = Math.min(Number(req.query.limit) || 100, 500);
        const filter = req.query.tankId ? { tankId: req.query.tankId } : {};
        const measurements = await Measurement.find(filter)
          .sort({ createdAt: -1 })
          .limit(limit)
          .lean();
        return res.json(measurements);
      } catch (err) {
        return res.status(500).json({ message: err.message });
      }
    },

    async getAlerts(req, res) {
      try {
        const alerts = await Alert.find().sort({ createdAt: -1 }).limit(100).lean();
        return res.json(alerts);
      } catch (err) {
        return res.status(500).json({ message: err.message });
      }
    },

    async getCommands(req, res) {
      try {
        const commands = await Command.find().sort({ createdAt: -1 }).limit(100).lean();
        return res.json(commands);
      } catch (err) {
        return res.status(500).json({ message: err.message });
      }
    },

    async sendCommand(req, res) {
      try {
        const { tankId, mode, state } = req.body;
        const result = await sendPumpCommand({ tankId, mode, state, mqttClient });
        return res.json(result);
      } catch (err) {
        return res.status(400).json({ message: err.message });
      }
    },
  };
}

module.exports = { createTankController };