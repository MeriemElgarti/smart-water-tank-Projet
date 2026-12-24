#include <WiFi.h>
#include <PubSubClient.h>
#include "config.h"

// ================= OBJECTS =================

WiFiClient espClient;
PubSubClient mqtt(espClient);

bool pumpState = false;

unsigned long lastPublish = 0;

// ================= WIFI =================

void connectWiFi() {
  Serial.print("Connecting to WiFi");

  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }

  Serial.println();
  Serial.println("WiFi connected!");
  Serial.print("ESP32 IP: ");
  Serial.println(WiFi.localIP());
}

// ================= SENSOR =================

float readDistance() {
  digitalWrite(TRIG, LOW);
  delayMicroseconds(2);

  digitalWrite(TRIG, HIGH);
  delayMicroseconds(10);
  digitalWrite(TRIG, LOW);

  unsigned long duration = pulseIn(ECHO, HIGH, 30000);

  if (duration == 0) {
    return -1;
  }

  float distance = duration * 0.0343 / 2.0;

  return distance;
}

// ================= WATER LEVEL =================

float calculateWaterLevel(float distance) {
  float level =
    ((TANK_HEIGHT - distance) / TANK_HEIGHT) * 100.0;

  level = constrain(level, 0.0, 100.0);

  return level;
}

// ================= MQTT CALLBACK =================

void callback(char* topic, byte* payload,
              unsigned int length) {

  String message = "";

  for (unsigned int i = 0; i < length; i++) {
    message += (char)payload[i];
  }

  Serial.print("Commande reçue: ");
  Serial.println(message);

  if (message == "ON" || message == "PUMP_ON") {
    pumpState = true;
    digitalWrite(LED, HIGH);
  }

  else if (message == "OFF" || message == "PUMP_OFF") {
    pumpState = false;
    digitalWrite(LED, LOW);
  }
}

// ================= MQTT CONNECTION =================

void reconnectMQTT() {

  while (!mqtt.connected()) {

    Serial.print("Connecting to MQTT...");

    String clientId =
      "ESP32-" + String((uint32_t)ESP.getEfuseMac(), HEX);

    if (mqtt.connect(
          clientId.c_str(),
          TOPIC_STATUS,
          1,
          true,
          "offline")) {

      Serial.println("MQTT connected!");

      mqtt.publish(TOPIC_STATUS, "online", true);

      mqtt.subscribe(TOPIC_COMMAND);

    } else {

      Serial.print("Failed, state = ");
      Serial.println(mqtt.state());

      delay(3000);
    }
  }
}

// ================= SEND TELEMETRY =================

void sendTelemetry() {

  float distance = readDistance();

  if (distance < 0) {
    Serial.println("Erreur: aucune mesure du capteur!");
    return;
  }

  float waterLevel = calculateWaterLevel(distance);

  String json = "{";

  json += "\"deviceId\":\"";
  json += DEVICE_ID;
  json += "\",";

  json += "\"timestamp\":";
  json += String(millis());
  json += ",";

  json += "\"source\":\"sensor\",";
  json += "\"distance\":";
  json += String(distance, 1);
  json += ",";

  json += "\"waterLevel\":";
  json += String(waterLevel, 1);
  json += ",";

  json += "\"pumpState\":\"";
  json += (pumpState ? "ON" : "OFF");
  json += "\"";

  json += "}";

  if (mqtt.publish(TOPIC_TELEMETRY, json.c_str())) {

    Serial.print("Mesure réelle envoyée: ");
    Serial.println(json);

  } else {

    Serial.println("Erreur publication MQTT");
  }
}

// ================= SETUP =================

void setup() {

  Serial.begin(115200);

  pinMode(TRIG, OUTPUT);
  pinMode(ECHO, INPUT);
  pinMode(LED, OUTPUT);

  digitalWrite(TRIG, LOW);
  digitalWrite(LED, LOW);

  connectWiFi();

  mqtt.setServer(MQTT_SERVER, MQTT_PORT);
  mqtt.setCallback(callback);

  mqtt.setBufferSize(512);

  reconnectMQTT();
}

// ================= LOOP =================

void loop() {

  if (WiFi.status() != WL_CONNECTED) {
    connectWiFi();
  }

  if (!mqtt.connected()) {
    reconnectMQTT();
  }

  mqtt.loop();

  unsigned long now = millis();

  if (now - lastPublish >= PUBLISH_INTERVAL) {

    lastPublish = now;

    sendTelemetry();
  }
}
