const mqtt = require("mqtt");

function createMqttClient({ brokerUrl, username, password, onMeasurement, onStatus }) {
  const options = {
    reconnectPeriod: 3000,
    ...(username ? { username } : {}),
    ...(password ? { password } : {}),
  };

  const client = mqtt.connect(brokerUrl, options);

  client.on("connect", () => {
    console.log("MQTT connected");
    client.subscribe("aquasmart/+/telemetry", { qos: 1 });
    client.subscribe("aquasmart/+/status", { qos: 1 });
  });

  client.on("message", (topic, payload) => {
    try {
      const data = JSON.parse(payload.toString());
      if (topic.endsWith("/telemetry") && typeof onMeasurement === "function") {
        onMeasurement(topic, data);
      } else if (topic.endsWith("/status") && typeof onStatus === "function") {
        onStatus(topic, data);
      }
    } catch (err) {
      console.error("Invalid MQTT payload:", err.message);
    }
  });

  client.on("error", (err) => {
    console.error("MQTT error:", err.message);
  });

  return client;
}

module.exports = { createMqttClient };