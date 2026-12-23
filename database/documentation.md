# Documentation Base de Données

- **SGBD**: MongoDB (ODM: Mongoose)
- **Flux télémétrie**: `ESP32` -> `MQTT (aquasmart/<id>/telemetry)` -> `backend/src/mqtt/mqttClient.js` -> `tankService.handleTelemetry` -> `measurements` + règle `AUTO`
- **Flux commande**: `Frontend` -> `REST API` -> `tankController.sendCommand` -> `commands` + `MQTT (aquasmart/<id>/command)` -> `ESP32`
- **Règle de sécurité**: en mode `AUTO`, pompe `ON` si `levelPercent <= minLevel`, `OFF` si `levelPercent >= maxLevel`.