#ifndef CONFIG_H
#define CONFIG_H

// ================= WIFI =================
#define WIFI_SSID "iPhone"
#define WIFI_PASSWORD "123456789"

// ================= MQTT =================
#define MQTT_SERVER "172.20.10.4"
#define MQTT_PORT 1883

// ================= DEVICE =================
#define DEVICE_ID "tank-esp32-01"

// ================= MQTT TOPICS =================
#define TOPIC_TELEMETRY "kit-esp32/01/A/team03/telemetry"
#define TOPIC_COMMAND "kit-esp32/01/A/team03/command"
#define TOPIC_STATUS "kit-esp32/01/A/team03/status"

// ================= PINS =================
#define TRIG 18
#define ECHO 19
#define LED 25

// ================= TANK =================
#define TANK_HEIGHT 16.0

// ================= TIMING =================
#define PUBLISH_INTERVAL 5000

#endif
