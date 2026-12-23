const Tank = require("../models/Tank");
const AuditLog = require("../models/AuditLog");

async function getSettings(req, res) {
  try {
    const tank = await Tank.findOne({ isActive: true }).lean() || await Tank.findOne().lean();
    return res.json({
      lowThreshold: tank?.lowThreshold ?? 25,
      highThreshold: tank?.highThreshold ?? 85,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
}

async function updateSettings(req, res) {
  try {
    const { lowThreshold, highThreshold, tankId } = req.body;
    const filter = tankId ? { _id: tankId } : {};

    const update = {};
    if (typeof lowThreshold === "number") update.lowThreshold = lowThreshold;
    if (typeof highThreshold === "number") update.highThreshold = highThreshold;

    await Tank.updateMany(filter, { $set: update });

    await AuditLog.create({
      userId: req.user?.id || req.user?._id,
      action: "UPDATE_SETTINGS",
      details: update,
    });

    return res.json({ message: "Seuils mis à jour", ...update });
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
}

module.exports = { getSettings, updateSettings };