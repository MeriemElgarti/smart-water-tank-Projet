function evaluateAutoPump({
  levelPercent,
  minThreshold = 25,
  maxThreshold = 85,
  currentState = "OFF",
}) {
  if (typeof levelPercent !== "number" || Number.isNaN(levelPercent)) {
    return currentState;
  }
  if (levelPercent <= minThreshold) return "ON";
  if (levelPercent >= maxThreshold) return "OFF";
  return currentState;
}

function normalizePumpCommand({ mode, state }) {
  const normalizedMode = mode === "MANUAL" ? "MANUAL" : "AUTO";
  if (normalizedMode === "AUTO") {
    return { mode: "AUTO", state: null };
  }
  const normalizedState = state === "ON" ? "ON" : "OFF";
  return { mode: "MANUAL", state: normalizedState };
}

module.exports = {
  evaluateAutoPump,
  normalizePumpCommand,
};