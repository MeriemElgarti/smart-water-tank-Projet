import { useEffect, useState } from "react";
import "./App.css";

import History from "./History";
import WaterChart from "./WaterChart";

function DropIcon({ size = 25 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <path
        d="M20 3C20 3 7 19 7 26C7 33.2 12.8 37 20 37C27.2 37 33 33.2 33 26C33 19 20 3 20 3Z"
        fill="currentColor"
      />
      <path
        d="M13 26C13 22 15 19 17 17"
        stroke="white"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TankIllustration({ level }) {
  const safeLevel = Math.min(100, Math.max(0, level));
  const waterHeight = 170 * safeLevel / 100;
  const waterY = 205 - waterHeight;

  return (
    <svg className="tank-svg" viewBox="0 0 180 230">
      <defs>
        <clipPath id="tankClip">
          <rect x="35" y="25" width="110" height="180" rx="16" />
        </clipPath>
        <linearGradient id="waterGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
      </defs>

      <rect x="29" y="19" width="122" height="192" rx="21"
        fill="#e2e8f0" opacity="0.6" />

      <g clipPath="url(#tankClip)">
        <rect x="35" y="25" width="110" height="180" fill="#f8fafc" />
        <rect
          className="tank-water"
          x="35"
          y={waterY}
          width="110"
          height={waterHeight}
          fill="url(#waterGradient)"
        />
        {safeLevel > 0 && (
          <path
            d={`M35 ${waterY} Q62 ${waterY - 7} 90 ${waterY} T145 ${waterY}`}
            stroke="#7dd3fc"
            strokeWidth="3"
            fill="none"
          />
        )}
      </g>

      <rect x="35" y="25" width="110" height="180" rx="16"
        stroke="#64748b" strokeWidth="5" fill="none" />

      <path d="M55 13 H125" stroke="#64748b" strokeWidth="7"
        strokeLinecap="round" />

      <path d="M145 55 H162 V70 H145" stroke="#64748b"
        strokeWidth="4" fill="none" strokeLinecap="round" />

      <path d="M145 170 H162 V185 H145" stroke="#64748b"
        strokeWidth="4" fill="none" strokeLinecap="round" />

      <g fill="#64748b" fontSize="9" fontWeight="bold">
        <text x="12" y="47">100%</text>
        <text x="18" y="116">50%</text>
        <text x="22" y="202">0%</text>
      </g>

      <g stroke="#94a3b8" strokeWidth="1.5">
        <path d="M30 43 H35" />
        <path d="M30 115 H35" />
        <path d="M30 199 H35" />
      </g>
    </svg>
  );
}

function PumpIllustration({ active }) {
  return (
    <svg width="190" height="140" viewBox="0 0 190 140" fill="none">
      <path d="M15 112 H175" stroke="#cbd5e1" strokeWidth="5"
        strokeLinecap="round" />

      <rect x="49" y="48" width="92" height="53" rx="13"
        fill={active ? "#ccfbf1" : "#e2e8f0"}
        stroke={active ? "#0d9488" : "#64748b"}
        strokeWidth="3" />

      <circle cx="95" cy="74" r="19"
        fill={active ? "#0d9488" : "#64748b"} />

      <path d="M95 59 L101 72 L95 76 L89 72 Z" fill="white" />
      <path d="M110 76 L97 82 L94 76 L98 70 Z" fill="white" />
      <path d="M94 88 L88 75 L94 71 L100 75 Z" fill="white" />

      <rect x="82" y="34" width="26" height="14" rx="4"
        fill="#94a3b8" />

      <path d="M95 34 V17 H155 V35"
        stroke="#64748b" strokeWidth="7"
        strokeLinecap="round" strokeLinejoin="round" />

      <path d="M49 75 H25 V43 H15"
        stroke="#64748b" strokeWidth="7"
        strokeLinecap="round" strokeLinejoin="round" />

      <rect x="70" y="100" width="50" height="9" rx="4"
        fill="#64748b" />

      <circle cx="61" cy="114" r="6" fill="#94a3b8" />
      <circle cx="129" cy="114" r="6" fill="#94a3b8" />

      {active && (
        <>
          <circle className="pump-ripple" cx="95" cy="74" r="28"
            stroke="#0d9488" strokeWidth="2" />
          <circle cx="95" cy="74" r="34"
            stroke="#0d9488" strokeWidth="1" opacity="0.25" />
        </>
      )}
    </svg>
  );
}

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

  // TELEMETRY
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

  // DEVICE STATUS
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

  // MODE AND SETTINGS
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
        headers: { "Content-Type": "application/json" },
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

  // CHANGE MODE
  const changeMode = async (mode) => {
    try {
      const response = await fetch("http://localhost:3000/api/mode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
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
        headers: { "Content-Type": "application/json" },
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

  const waterLevel = data?.waterLevel ?? 0;
  const pumpState = data?.pumpState ?? "Unknown";
  const isPumpOn = String(pumpState).toUpperCase() === "ON";

  let alertMessage = "Water level is normal";
  let alertClass = "normal";

  if (data && waterLevel < lowThreshold) {
    alertMessage = "Warning: Water level is low!";
    alertClass = "danger";
  } else if (data && waterLevel >= highThreshold) {
    alertMessage = "Warning: Water level is high!";
    alertClass = "warning";
  }

  const pageTitles = {
    dashboard: "Dashboard",
    history: "Measurement History",
    monitoring: "Live Monitoring",
    settings: "System Settings"
  };

  return (
    <div className="dashboard">

      {/* SIDEBAR */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <DropIcon size={27} />
          </div>
          <h2>AquaSmart</h2>
        </div>

        <p>Smart Water Management</p>

        <div className="nav-title">MAIN MENU</div>

        <nav>
          <div
            className={`nav-item ${page === "dashboard" ? "active" : ""}`}
            onClick={() => setPage("dashboard")}
          >
            <span>▦</span> Dashboard
          </div>

          <div
            className={`nav-item ${page === "history" ? "active" : ""}`}
            onClick={() => setPage("history")}
          >
            <span>◷</span> History
          </div>

          <div
            className={`nav-item ${page === "monitoring" ? "active" : ""}`}
            onClick={() => setPage("monitoring")}
          >
            <span>◉</span> Monitoring
          </div>

          <div
            className={`nav-item ${page === "settings" ? "active" : ""}`}
            onClick={() => setPage("settings")}
          >
            <span>⚙</span> Settings
          </div>
        </nav>

        <div className="sidebar-bottom">
          <DropIcon size={17} />
          <p>AquaSmart System</p>
          <span>Water control made simple.</span>
        </div>
      </aside>

      {/* MAIN */}
      <main className="main-content">

        <header className="topbar">
          <div className="welcome">
            <div className="eyebrow">AQUASMART CONTROL CENTER</div>
            <h1>{pageTitles[page]}</h1>
            <p>Monitor and manage your water tank system.</p>
          </div>

          <div className="connection">
            <span className="status-dot"
              style={{
                background: deviceStatus === "Online" ? "#16a34a" : "#f59e0b"
              }}
            />
            ESP32: {deviceStatus}
          </div>
        </header>

        {/* DASHBOARD */}
        {page === "dashboard" && (
          <>
            {loading && <div className="notice">Loading measurements...</div>}
            {error && <div className="notice danger">Cannot contact the backend.</div>}

            <div className="cards">

              <div className="card water-card">
                <div className="card-icon water-icon">
                  <DropIcon size={24} />
                </div>
                <h3>Water Level</h3>
                <h2>{data ? `${waterLevel}%` : "--"}</h2>
                <p>Current tank capacity</p>
              </div>

              <div className="card pump-card">
                <div className="card-icon pump-icon">⚙</div>
                <h3>Pump Status</h3>
                <h2>{pumpState}</h2>
                <p>Current pump operation</p>
              </div>

              <div className="card device-card">
                <div className="card-icon device-icon">◉</div>
                <h3>Device Status</h3>
                <h2>{deviceStatus}</h2>
                <p>ESP32 connection status</p>
              </div>

            </div>

            <div className="overview-grid">

              {/* TANK */}
              <section className="panel">
                <div className="panel-heading">
                  <h2>Water Tank</h2>
                  <span className="live-label">LIVE DATA</span>
                </div>

                <div className="tank-visual">
                  <TankIllustration level={waterLevel} />
                  <div className="tank-percentage">
                    {data ? `${waterLevel}%` : "--"}
                  </div>
                  <p className="muted">Current water capacity</p>
                </div>

                <div className="tank-footer">
                  <span>Low: {lowThreshold}%</span>
                  <span>High: {highThreshold}%</span>
                </div>
              </section>

              {/* PUMP */}
              <section className="panel">
                <div className="panel-heading">
                  <h2>Water Pump</h2>
                  <span className="live-label">
                    {isPumpOn ? "RUNNING" : "STATUS"}
                  </span>
                </div>

                <div className="pump-illustration">
                  <PumpIllustration active={isPumpOn} />
                </div>

                <div className="pump-state">
                  {pumpState}
                </div>

                <p className="muted" style={{ textAlign: "center" }}>
                  Pump operating status
                </p>

                <div className="mode-buttons">
                  <button
                    className={pumpMode === "AUTO" ? "selected" : ""}
                    onClick={() => changeMode("AUTO")}
                    disabled={pumpMode === "AUTO"}
                  >
                    AUTO MODE
                  </button>

                  <button
                    className={pumpMode === "MANUAL" ? "selected" : ""}
                    onClick={() => changeMode("MANUAL")}
                    disabled={pumpMode === "MANUAL"}
                  >
                    MANUAL MODE
                  </button>
                </div>

                {pumpMode === "MANUAL" ? (
                  <div className="pump-actions">
                    <button
                      className="secondary"
                      onClick={() => controlPump("ON")}
                      disabled={pumpLoading}
                    >
                      Turn ON
                    </button>

                    <button
                      className="stop-button"
                      onClick={() => controlPump("OFF")}
                      disabled={pumpLoading}
                    >
                      Turn OFF
                    </button>
                  </div>
                ) : (
                  <p className="muted" style={{ marginTop: 18 }}>
                    Automatic mode controls the pump using the water thresholds.
                  </p>
                )}

                {pumpMessage && <p className="feedback">{pumpMessage}</p>}
              </section>
            </div>

            {/* ALERT */}
            <section className={`alert-panel ${alertClass}`}>
              <div className="alert-icon">ⓘ</div>
              <div>
                <h3>System Alerts</h3>
                <p>{data ? alertMessage : "Waiting for measurements..."}</p>
              </div>
            </section>

            {/* CHART */}
            <section className="chart-panel">
              <div className="panel-heading">
                <h2>Water Level History</h2>
                <span className="live-label">MEASUREMENTS</span>
              </div>
              <WaterChart />
            </section>

            {/* LATEST MEASUREMENT */}
            <section className="panel">
              <div className="panel-heading">
                <h2>Latest Measurement</h2>
              </div>

              {data ? (
                <div className="measurement-grid">
                  <div>
                    <p>Device ID</p>
                    <h3>{data.deviceId}</h3>
                  </div>
                  <div>
                    <p>Water Level</p>
                    <h3>{waterLevel}%</h3>
                  </div>
                  <div>
                    <p>Source</p>
                    <h3>{data.source}</h3>
                  </div>
                  <div>
                    <p>Pump State</p>
                    <h3>{pumpState}</h3>
                  </div>
                  <div>
                    <p>Timestamp</p>
                    <h3>{data.timestamp}</h3>
                  </div>
                  <div>
                    <p>Device Status</p>
                    <h3>{deviceStatus}</h3>
                  </div>
                </div>
              ) : (
                <p className="muted">No measurement available.</p>
              )}
            </section>
          </>
        )}

        {/* HISTORY */}
        {page === "history" && (
          <section className="panel">
            <div className="panel-heading">
              <h2>Measurement History</h2>
            </div>
            <History />
          </section>
        )}

        {/* MONITORING */}
        {page === "monitoring" && (
          <>
            <div className="cards">
              <div className="card">
                <div className="card-icon water-icon">
                  <DropIcon />
                </div>
                <h3>Water Level</h3>
                <h2>{data ? `${waterLevel}%` : "--"}</h2>
              </div>

              <div className="card">
                <div className="card-icon pump-icon">⚙</div>
                <h3>Pump Status</h3>
                <h2>{pumpState}</h2>
              </div>

              <div className="card">
                <div className="card-icon device-icon">◉</div>
                <h3>ESP32 Status</h3>
                <h2>{deviceStatus}</h2>
              </div>
            </div>

            <section className="chart-panel">
              <div className="panel-heading">
                <h2>Real-time Water Monitoring</h2>
                <span className="live-label">LIVE</span>
              </div>
              <WaterChart />
            </section>
          </>
        )}

        {/* SETTINGS */}
        {page === "settings" && (
          <>
            <section className="settings-panel">
              <div className="panel-heading">
                <h2>Water Thresholds</h2>
              </div>

              <p className="muted">
                Configure the minimum and maximum water levels for automatic pump control.
              </p>

              <div className="measurement-grid" style={{ marginTop: 20 }}>
                <div>
                  <p>Current Low Threshold</p>
                  <h3>{lowThreshold}%</h3>
                </div>
                <div>
                  <p>Current High Threshold</p>
                  <h3>{highThreshold}%</h3>
                </div>
              </div>

              <hr />

              <h3>Change Water Thresholds</h3>

              <div className="settings-fields">
                <label>
                  Low Threshold (%)
                  <input
                    type="number"
                    min="0"
                    max="99"
                    value={lowInput}
                    onChange={(e) => setLowInput(e.target.value)}
                  />
                </label>

                <label>
                  High Threshold (%)
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={highInput}
                    onChange={(e) => setHighInput(e.target.value)}
                  />
                </label>
              </div>

              <button
                className="save-button"
                onClick={saveSettings}
                disabled={settingsLoading}
              >
                {settingsLoading ? "Saving..." : "Save Settings"}
              </button>

              {settingsMessage && (
                <p className="feedback">{settingsMessage}</p>
              )}
            </section>

            <section className="settings-panel">
              <div className="panel-heading">
                <h2>System Information</h2>
              </div>

              <div className="measurement-grid">
                <div>
                  <p>Current Pump Mode</p>
                  <h3>{pumpMode}</h3>
                </div>
                <div>
                  <p>Device Status</p>
                  <h3>{deviceStatus}</h3>
                </div>
              </div>

              <div className="notice">
                Automatic mode starts the pump when water is below the low threshold
                and stops it when it reaches the high threshold.
              </div>
            </section>
          </>
        )}

        <footer className="footer">
          AquaSmart - Smart Water Management System
        </footer>

      </main>
    </div>
  );
}

export default App;
