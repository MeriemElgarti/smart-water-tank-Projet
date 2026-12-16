import { useEffect, useState } from "react";
import "./App.css";

import History from "./History";
import WaterChart from "./WaterChart";

function App() {
  const [page, setPage] = useState("dashboard");

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [deviceStatus, setDeviceStatus] = useState("Waiting");

  const [pumpMode, setPumpMode] = useState("MANUAL");
  const [lowThreshold, setLowThreshold] = useState(20);
  const [highThreshold, setHighThreshold] = useState(90);

  const [lowInput, setLowInput] = useState("20");
  const [highInput, setHighInput] = useState("90");
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState("");

  const [pumpLoading, setPumpLoading] = useState(false);
  const [pumpMessage, setPumpMessage] = useState("");

  // GET TELEMETRY
  useEffect(() => {
    const getTelemetry = async () => {
      try {
        const response = await fetch("http://localhost:3000/api/telemetry");
        if (!response.ok) throw new Error("Erreur API");

        const result = await response.json();

        if (typeof result.waterLevel === "number") {
          setData(result);
        }

        setError(false);
      } catch (err) {
        console.error("Erreur telemetry :", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    getTelemetry();
    const interval = setInterval(getTelemetry, 5000);

    return () => clearInterval(interval);
  }, []);

  // GET DEVICE STATUS
  useEffect(() => {
    const getDeviceStatus = async () => {
      try {
        const response = await fetch("http://localhost:3000/api/device-status");
        if (!response.ok) throw new Error("Erreur API");

        const result = await response.json();
        setDeviceStatus(result.status);
      } catch (err) {
        console.error("Erreur device status :", err);
        setDeviceStatus("Offline");
      }
    };

    getDeviceStatus();
    const interval = setInterval(getDeviceStatus, 5000);

    return () => clearInterval(interval);
  }, []);

  // GET MODE AND SETTINGS
  useEffect(() => {
    const getMode = async () => {
      try {
        const response = await fetch("http://localhost:3000/api/mode");
        if (!response.ok) throw new Error("Erreur API");

        const result = await response.json();

        setPumpMode(result.mode);
      } catch (err) {
        console.error("Erreur mode :", err);
      }
    };

    const getSettings = async () => {
      try {
        const response = await fetch("http://localhost:3000/api/settings");
        if (!response.ok) throw new Error("Erreur API");

        const result = await response.json();

        setLowThreshold(result.lowThreshold);
        setHighThreshold(result.highThreshold);
        setLowInput(String(result.lowThreshold));
        setHighInput(String(result.highThreshold));
      } catch (err) {
        console.error("Erreur settings :", err);
      }
    };

    getMode();
    getSettings();

    const interval = setInterval(() => {
      getMode();
      getSettings();
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // SAVE SETTINGS
  const saveSettings = async () => {
    setSettingsMessage("");

    const low = Number(lowInput);
    const high = Number(highInput);

    if (
      lowInput.trim() === "" ||
      highInput.trim() === "" ||
      !Number.isFinite(low) ||
      !Number.isFinite(high) ||
      low < 0 ||
      high > 100 ||
      low >= high
    ) {
      setSettingsMessage(
        "Invalid values. Low must be >= 0 and lower than High. High must be <= 100."
      );
      return;
    }

    setSettingsLoading(true);

    try {
      const response = await fetch("http://localhost:3000/api/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          lowThreshold: low,
          highThreshold: high
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to save settings");
      }

      setLowThreshold(result.lowThreshold);
      setHighThreshold(result.highThreshold);
      setLowInput(String(result.lowThreshold));
      setHighInput(String(result.highThreshold));

      setSettingsMessage("Settings saved successfully!");
    } catch (err) {
      setSettingsMessage(err.message);
    } finally {
      setSettingsLoading(false);
    }
  };

  // CHANGE PUMP MODE
  const changeMode = async (mode) => {
    try {
      const response = await fetch("http://localhost:3000/api/mode", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ mode })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Erreur changement mode");
      }

      setPumpMode(result.mode);
      setPumpMessage("Mode changed successfully");
    } catch (err) {
      setPumpMessage(err.message);
    }
  };

  // CONTROL PUMP
  const controlPump = async (state) => {
    setPumpLoading(true);
    setPumpMessage("");

    try {
      const response = await fetch("http://localhost:3000/api/pump", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ state })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Erreur commande pompe");
      }

      setPumpMessage("Command sent successfully: " + state);
    } catch (err) {
      setPumpMessage(err.message);
    } finally {
      setPumpLoading(false);
    }
  };

  // WATER LEVEL
  const waterLevel = data?.waterLevel ?? 0;
  const pumpState = data?.pumpState ?? "Unknown";

  // ALERTS
  let alertMessage = "Water level is normal";
  let alertClass = "normal";

  if (data && waterLevel < lowThreshold) {
    alertMessage = "Warning: Water level is low!";
    alertClass = "danger";
  } else if (data && waterLevel >= highThreshold) {
    alertMessage = "Warning: Water level is high!";
    alertClass = "warning";
  }

  return (
    <div className="dashboard">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <h2>Smart Tank</h2>
        <p>Water Management System</p>

        <nav>
          <div className={page === "dashboard" ? "active" : ""}
            onClick={() => setPage("dashboard")}>
            Dashboard
          </div>

          <div className={page === "history" ? "active" : ""}
            onClick={() => setPage("history")}>
            History
          </div>

          <div className={page === "monitoring" ? "active" : ""}
            onClick={() => setPage("monitoring")}>
            Monitoring
          </div>

          <div className={page === "settings" ? "active" : ""}
            onClick={() => setPage("settings")}>
            Settings
          </div>
        </nav>
      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">
        <header>
          <h1>
            {page === "dashboard" && "Dashboard"}
            {page === "history" && "Measurement History"}
            {page === "monitoring" && "Monitoring"}
            {page === "settings" && "Settings"}
          </h1>

          <p>
            ESP32 Status:{" "}
            <span className={deviceStatus === "Online" ? "online" : "offline"}>
              {deviceStatus}
            </span>
          </p>
        </header>

        {/* DASHBOARD */}
        {page === "dashboard" && (
          <>
            {loading && <p>Loading measurements...</p>}
            {error && <p>Impossible de contacter le Backend.</p>}

            <div className="cards">
              <div className="card">
                <h3>Water Level</h3>
                <h2>{data ? waterLevel + "%" : "--"}</h2>
              </div>

              <div className="card">
                <h3>Pump Status</h3>
                <h2>{pumpState}</h2>
              </div>

              <div className="card">
                <h3>Device Status</h3>
                <h2 className={deviceStatus === "Online" ? "online" : "offline"}>
                  {deviceStatus}
                </h2>
              </div>
            </div>

            <section className="control">
              <h2>Water Tank Level</h2>
              <div className="level">
                <div className="progress" style={{ width: `${waterLevel}%` }}>
                  {data ? waterLevel + "%" : "No data"}
                </div>
              </div>
            </section>

            <section className="control">
              <h2>System Alerts</h2>
              <p className={alertClass}>
                {data ? alertMessage : "Waiting for measurements..."}
              </p>
            </section>

            <WaterChart />

            <section className="control">
              <h2>Latest Measurement</h2>
              {data ? (
                <>
                  <p>Device ID: {data.deviceId}</p>
                  <p>Source: {data.source}</p>
                  <p>Timestamp: {data.timestamp}</p>
                  <p>Water Level: {waterLevel}%</p>
                  <p>Pump State: {pumpState}</p>
                </>
              ) : (
                <p>No measurement available</p>
              )}
            </section>

            <section className="control">
              <h2>Pump Mode</h2>
              <p>Current Mode: {pumpMode}</p>

              <button onClick={() => changeMode("AUTO")} disabled={pumpMode === "AUTO"}>
                Automatic Mode
              </button>

              <button onClick={() => changeMode("MANUAL")} disabled={pumpMode === "MANUAL"}>
                Manual Mode
              </button>

              {pumpMode === "MANUAL" ? (
                <div>
                  <h3>Pump Control</h3>
                  <button onClick={() => controlPump("ON")} disabled={pumpLoading}>
                    Turn ON
                  </button>
                  <button onClick={() => controlPump("OFF")} disabled={pumpLoading}>
                    Turn OFF
                  </button>
                </div>
              ) : (
                <p>
                  Automatic mode is active. The system controls the pump using water thresholds.
                </p>
              )}

              {pumpMessage && <p>{pumpMessage}</p>}
            </section>
          </>
        )}

        {/* HISTORY */}
        {page === "history" && <History />}

        {/* MONITORING */}
        {page === "monitoring" && (
          <>
            <section className="control">
              <h2>Real-time Monitoring</h2>
              <p>Device Status: {deviceStatus}</p>
              <p>Water Level: {data ? waterLevel + "%" : "--"}</p>
              <p>Pump State: {pumpState}</p>
              <p>Pump Mode: {pumpMode}</p>
            </section>
            <WaterChart />
          </>
        )}

        {/* SETTINGS */}
        {page === "settings" && (
          <>
            <section className="control">
              <h2>System Settings</h2>

              <p>Current Low Threshold: {lowThreshold}%</p>
              <p>Current High Threshold: {highThreshold}%</p>

              <hr />

              <h3>Change Water Thresholds</h3>

              <label>Low Threshold (%)</label>
              <input
                type="number"
                min="0"
                max="99"
                value={lowInput}
                onChange={(e) => setLowInput(e.target.value)}
              />

              <br /><br />

              <label>High Threshold (%)</label>
              <input
                type="number"
                min="1"
                max="100"
                value={highInput}
                onChange={(e) => setHighInput(e.target.value)}
              />

              <br /><br />

              <button onClick={saveSettings} disabled={settingsLoading}>
                {settingsLoading ? "Saving..." : "Save Settings"}
              </button>

              {settingsMessage && <p>{settingsMessage}</p>}
            </section>

            <section className="control">
              <h2>System Information</h2>
              <p>Current Pump Mode: {pumpMode}</p>
              <p>Device Status: {deviceStatus}</p>
              <p>
                Automatic mode starts the pump when water is below the low
                threshold and stops it when it reaches the high threshold.
              </p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
