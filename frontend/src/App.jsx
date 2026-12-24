import { useEffect, useState } from "react";
import "./App.css";

import History from "./History";
import WaterChart from "./WaterChart";

const API_URL = "http://localhost:3000";

// ICONE GOUTTE D'EAU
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

// ILLUSTRATION DU RESERVOIR
function TankIllustration({ level }) {
  const safeLevel = Math.min(100, Math.max(0, level));
  const waterHeight = (170 * safeLevel) / 100;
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

      <rect
        x="29"
        y="19"
        width="122"
        height="192"
        rx="21"
        fill="#e2e8f0"
        opacity="0.6"
      />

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

      <rect
        x="35"
        y="25"
        width="110"
        height="180"
        rx="16"
        stroke="#64748b"
        strokeWidth="5"
        fill="none"
      />

      <path
        d="M55 13 H125"
        stroke="#64748b"
        strokeWidth="7"
        strokeLinecap="round"
      />

      <path
        d="M145 55 H162 V70 H145"
        stroke="#64748b"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />

      <path
        d="M145 170 H162 V185 H145"
        stroke="#64748b"
        strokeWidth="4"
        fill="none"
        strokeLinecap="round"
      />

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

// ILLUSTRATION DE LA POMPE
function PumpIllustration({ active }) {
  return (
    <svg width="190" height="140" viewBox="0 0 190 140" fill="none">
      <path
        d="M15 112 H175"
        stroke="#cbd5e1"
        strokeWidth="5"
        strokeLinecap="round"
      />

      <rect
        x="49"
        y="48"
        width="92"
        height="53"
        rx="13"
        fill={active ? "#ccfbf1" : "#e2e8f0"}
        stroke={active ? "#0d9488" : "#64748b"}
        strokeWidth="3"
      />

      <circle
        cx="95"
        cy="74"
        r="19"
        fill={active ? "#0d9488" : "#64748b"}
      />

      <path d="M95 59 L101 72 L95 76 L89 72 Z" fill="white" />
      <path d="M110 76 L97 82 L94 76 L98 70 Z" fill="white" />
      <path d="M94 88 L88 75 L94 71 L100 75 Z" fill="white" />

      <rect x="82" y="34" width="26" height="14" rx="4" fill="#94a3b8" />

      <path
        d="M95 34 V17 H155 V35"
        stroke="#64748b"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <path
        d="M49 75 H25 V43 H15"
        stroke="#64748b"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      <rect x="70" y="100" width="50" height="9" rx="4" fill="#64748b" />

      <circle cx="61" cy="114" r="6" fill="#94a3b8" />
      <circle cx="129" cy="114" r="6" fill="#94a3b8" />

      {active && (
        <>
          <circle
            className="pump-ripple"
            cx="95"
            cy="74"
            r="28"
            stroke="#0d9488"
            strokeWidth="2"
          />
          <circle
            cx="95"
            cy="74"
            r="34"
            stroke="#0d9488"
            strokeWidth="1"
            opacity="0.25"
          />
        </>
      )}
    </svg>
  );
}

function App() {
  const [page, setPage] = useState("dashboard");

  // AUTHENTIFICATION
  const [authUser, setAuthUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("aquaUser") || "null");
    } catch {
      return null;
    }
  });

  const [authToken, setAuthToken] = useState(
    () => localStorage.getItem("aquaToken") || ""
  );
  // ADMINISTRATION
const [users, setUsers] = useState([]);
const [usersLoading, setUsersLoading] = useState(false);
const [usersError, setUsersError] = useState("");
const [usersMessage, setUsersMessage] = useState("");

const [showUserForm, setShowUserForm] = useState(false);
const [editingUser, setEditingUser] = useState(null);

const [userName, setUserName] = useState("");
const [userEmail, setUserEmail] = useState("");
const [userPassword, setUserPassword] = useState("");
const [userRole, setUserRole] = useState("user");
  const [authView, setAuthView] = useState("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authConfirmPassword, setAuthConfirmPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const isAdmin = authUser?.role === "admin";

  // DONNEES DU SYSTEME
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

  // HEADERS AVEC TOKEN
  const authHeaders = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${authToken}`
  };

  // LOGIN
  const handleLogin = async (event) => {
    event.preventDefault();

    setAuthError("");
    setAuthMessage("");
    setAuthLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: authEmail.trim(),
          password: authPassword
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Email ou mot de passe incorrect."
        );
      }

      localStorage.setItem("aquaToken", result.token);
      localStorage.setItem("aquaUser", JSON.stringify(result.user));

      setAuthToken(result.token);
      setAuthUser(result.user);
      setPage("dashboard");
      setAuthPassword("");
    } catch (err) {
      setAuthError(
        err.message || "Impossible de se connecter au serveur."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // REGISTER
  const handleRegister = async (event) => {
    event.preventDefault();

    setAuthError("");
    setAuthMessage("");

    if (authPassword.length < 8) {
      setAuthError(
        "Le mot de passe doit contenir au moins 8 caractères."
      );
      return;
    }

    if (authPassword !== authConfirmPassword) {
      setAuthError("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setAuthLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          name: authName.trim(),
          email: authEmail.trim(),
          password: authPassword
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || "Impossible de créer le compte."
        );
      }

      setAuthView("login");
      setAuthPassword("");
      setAuthConfirmPassword("");
      setAuthMessage("Compte créé avec succès. Connectez-vous.");
    } catch (err) {
      setAuthError(
        err.message || "Impossible de contacter le serveur."
      );
    } finally {
      setAuthLoading(false);
    }
  };

  // LOGOUT
  const handleLogout = () => {
    localStorage.removeItem("aquaToken");
    localStorage.removeItem("aquaUser");

    setAuthToken("");
    setAuthUser(null);

    setAuthEmail("");
    setAuthPassword("");
    setAuthView("login");
    setPage("dashboard");
  };

  // TELEMETRY
  useEffect(() => {
    if (!authToken) {
      setLoading(false);
      return;
    }

    const getTelemetry = async () => {
      try {
        const response = await fetch(`${API_URL}/api/telemetry`, {
        headers: authHeaders
        });
        if (!response.ok) {
          throw new Error("Erreur API");
        }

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
  }, [authToken]);

  // DEVICE STATUS
  useEffect(() => {
    if (!authToken) return;

    const getDeviceStatus = async () => {
      try {
       const response = await fetch(`${API_URL}/api/device-status`, {
  headers: authHeaders
});

        if (!response.ok) {
          throw new Error("Erreur API");
        }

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
  }, [authToken]);

  // MODE ET SETTINGS
  useEffect(() => {
    if (!authToken) return;

    const getMode = async () => {
      try {
        const response = await fetch(`${API_URL}/api/mode`);

        if (!response.ok) {
          throw new Error("Erreur API");
        }

        const result = await response.json();

        setPumpMode(String(result.mode || "MANUAL").toUpperCase());
      } catch (err) {
        console.error("Erreur mode :", err);
      }
    };

    const getSettings = async () => {
      try {
        const response = await fetch(`${API_URL}/api/settings`);

        if (!response.ok) {
          throw new Error("Erreur API");
        }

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
  }, [authToken]);
// LOAD USERS WHEN ADMIN OPENS ADMINISTRATION
useEffect(() => {
  if (page === "administration" && isAdmin && authToken) {
    fetchUsers();
  }
}, [page, isAdmin, authToken]);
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
      const response = await fetch(`${API_URL}/api/settings`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({
          lowThreshold: low,
          highThreshold: high
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || result.message || "Unable to save settings"
        );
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
    setPumpMessage("");

    try {
      const response = await fetch(`${API_URL}/api/mode`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ mode })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || result.message || "Erreur changement mode"
        );
      }

      setPumpMode(String(result.mode || mode).toUpperCase());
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
      const response = await fetch(`${API_URL}/api/pump`, {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ state })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || result.message || "Erreur commande pompe"
        );
      }

      setPumpMessage("Command sent successfully: " + state);
    } catch (err) {
      setPumpMessage(err.message);
    } finally {
      setPumpLoading(false);
    }
  };

  // DONNEES CALCULEES
  const waterLevel = data?.waterLevel ?? 0;
  const pumpState = data?.pumpState ?? "Unknown";

  const isPumpOn =
    String(pumpState).toUpperCase() === "ON";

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
  settings: "System Settings",
  administration: "Administration"
};

  // PAGE LOGIN / REGISTER
  if (!authUser || !authToken) {
    const authPageStyle = {
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px",
      background: "linear-gradient(135deg, #eff6ff 0%, #ecfeff 100%)",
      fontFamily: "inherit"
    };

    const authCardStyle = {
      width: "100%",
      maxWidth: "440px",
      background: "#ffffff",
      padding: "36px",
      borderRadius: "22px",
      boxShadow: "0 20px 60px rgba(15, 23, 42, 0.12)",
      border: "1px solid #e2e8f0"
    };

    const authInputStyle = {
      width: "100%",
      boxSizing: "border-box",
      padding: "13px 14px",
      marginTop: "7px",
      marginBottom: "17px",
      border: "1px solid #cbd5e1",
      borderRadius: "10px",
      outline: "none",
      fontSize: "15px",
      color: "#0f172a",
      background: "#ffffff"
    };

    const authButtonStyle = {
      width: "100%",
      border: "none",
      borderRadius: "10px",
      padding: "14px",
      color: "#ffffff",
      background: "linear-gradient(135deg, #4268e6, #2563eb)",
      fontSize: "15px",
      fontWeight: "700",
      cursor: authLoading ? "wait" : "pointer",
      opacity: authLoading ? 0.7 : 1
    };

    return (
      <div style={authPageStyle}>
        <div style={authCardStyle}>
          <div style={{ textAlign: "center", marginBottom: "28px" }}>
            <div
              style={{
                width: "58px",
                height: "58px",
                margin: "0 auto 12px",
                borderRadius: "17px",
                display: "grid",
                placeItems: "center",
                color: "#ffffff",
                background: "linear-gradient(135deg, #4268e6, #06b6d4)"
              }}
            >
              <DropIcon size={32} />
            </div>

            <h1 style={{ margin: 0, color: "#172554", fontSize: "27px" }}>
              AquaSmart
            </h1>

            <p style={{ margin: "8px 0 0", color: "#64748b" }}>
              Smart Water Management System
            </p>
          </div>

          <h2 style={{ color: "#0f172a", marginBottom: "7px" }}>
            {authView === "login" ? "Connexion" : "Créer un compte"}
          </h2>

          <p style={{ color: "#64748b", marginTop: 0, marginBottom: "22px" }}>
            {authView === "login"
              ? "Connectez-vous pour accéder à votre tableau de bord."
              : "Remplissez les informations pour créer votre compte utilisateur."}
          </p>

          <form
            onSubmit={
              authView === "login" ? handleLogin : handleRegister
            }
          >
            {authView === "register" && (
              <>
                <label style={{ color: "#334155", fontWeight: 600 }}>
                  Nom complet
                </label>

                <input
                  style={authInputStyle}
                  type="text"
                  value={authName}
                  onChange={(event) => setAuthName(event.target.value)}
                  placeholder="Votre nom"
                  autoComplete="name"
                  required
                />
              </>
            )}

            <label style={{ color: "#334155", fontWeight: 600 }}>
              Adresse e-mail
            </label>

            <input
              style={authInputStyle}
              type="email"
              value={authEmail}
              onChange={(event) => setAuthEmail(event.target.value)}
              placeholder="exemple@email.com"
              autoComplete="email"
              required
            />

            <label style={{ color: "#334155", fontWeight: 600 }}>
              Mot de passe
            </label>

            <input
              style={authInputStyle}
              type="password"
              value={authPassword}
              onChange={(event) => setAuthPassword(event.target.value)}
              placeholder="8 caractères minimum"
              autoComplete={
                authView === "login"
                  ? "current-password"
                  : "new-password"
              }
              minLength={8}
              required
            />

            {authView === "register" && (
              <>
                <label style={{ color: "#334155", fontWeight: 600 }}>
                  Confirmer le mot de passe
                </label>

                <input
                  style={authInputStyle}
                  type="password"
                  value={authConfirmPassword}
                  onChange={(event) =>
                    setAuthConfirmPassword(event.target.value)
                  }
                  placeholder="Répétez le mot de passe"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />
              </>
            )}

            {authError && (
              <p
                style={{
                  color: "#b91c1c",
                  background: "#fef2f2",
                  padding: "11px 13px",
                  borderRadius: "9px",
                  fontSize: "14px"
                }}
              >
                {authError}
              </p>
            )}

            {authMessage && (
              <p
                style={{
                  color: "#047857",
                  background: "#ecfdf5",
                  padding: "11px 13px",
                  borderRadius: "9px",
                  fontSize: "14px"
                }}
              >
                {authMessage}
              </p>
            )}

            <button
              type="submit"
              style={authButtonStyle}
              disabled={authLoading}
            >
              {authLoading
                ? "Veuillez patienter..."
                : authView === "login"
                  ? "Se connecter"
                  : "Créer mon compte"}
            </button>
          </form>

          <p
            style={{
              textAlign: "center",
              color: "#64748b",
              fontSize: "14px",
              marginTop: "22px",
              marginBottom: 0
            }}
          >
            {authView === "login"
              ? "Vous n'avez pas de compte ? "
              : "Vous avez déjà un compte ? "}

            <button
              type="button"
              onClick={() => {
                setAuthView(
                  authView === "login" ? "register" : "login"
                );
                setAuthError("");
                setAuthMessage("");
              }}
              style={{
                border: "none",
                background: "none",
                color: "#2563eb",
                fontWeight: 700,
                cursor: "pointer",
                padding: 0
              }}
            >
              {authView === "login"
                ? "Créer un compte"
                : "Se connecter"}
            </button>
          </p>
        </div>
      </div>
    );
  }
const fetchUsers = async () => {
  try {
    setUsersLoading(true);
    setUsersError("");

    const response = await fetch(
      "http://localhost:3000/api/admin/users",
      {
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Erreur de chargement");
    }

    setUsers(result.users || []);

  } catch (error) {
    setUsersError(error.message);
  } finally {
    setUsersLoading(false);
  }
};
// CREATE OR UPDATE USER
const handleSaveUser = async (e) => {
  e.preventDefault();

  try {
    setUsersMessage("");
    setUsersError("");

    const isEditing = Boolean(editingUser);

    const url = isEditing
      ? `${API_URL}/api/admin/users/${editingUser._id}`
      : `${API_URL}/api/admin/users`;

    const body = {
      name: userName,
      email: userEmail,
      role: userRole
    };

    if (!isEditing) {
      body.password = userPassword;
    }

    const response = await fetch(url, {
      method: isEditing ? "PUT" : "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`
      },
      body: JSON.stringify(body)
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Erreur");
    }

    setUsersMessage(result.message);
    setShowUserForm(false);
    setEditingUser(null);

    setUserName("");
    setUserEmail("");
    setUserPassword("");
    setUserRole("user");

    await fetchUsers();

  } catch (error) {
    setUsersError(error.message);
  }
};

// DELETE USER
const handleDeleteUser = async (id) => {
  if (!window.confirm("Voulez-vous vraiment supprimer cet utilisateur ?")) {
    return;
  }

  try {
    setUsersError("");
    setUsersMessage("");

    const response = await fetch(
      `${API_URL}/api/admin/users/${id}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${authToken}`
        }
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Erreur");
    }

    setUsersMessage(result.message);
    await fetchUsers();

  } catch (error) {
    setUsersError(error.message);
  }
};

// OPEN EDIT FORM
const openEditUser = (user) => {
  setEditingUser(user);
  setUserName(user.name);
  setUserEmail(user.email);
  setUserRole(user.role);
  setUserPassword("");
  setShowUserForm(true);
};
  // DASHBOARD PRINCIPAL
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
          {isAdmin && (
  <div
    className={`nav-item ${
      page === "administration" ? "active" : ""
    }`}
    onClick={() => setPage("administration")}
  >
    <span>⚙</span> Administration
  </div>
)}
          <div
            className={`nav-item ${page === "monitoring" ? "active" : ""}`}
            onClick={() => setPage("monitoring")}
          >
            <span>◉</span> Monitoring
          </div>

          {isAdmin && (
            <div
              className={`nav-item ${page === "settings" ? "active" : ""}`}
              onClick={() => setPage("settings")}
            >
              <span>⚙</span> Settings
            </div>
          )}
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

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              flexWrap: "wrap"
            }}
          >
            <div className="connection">
              <span
                className="status-dot"
                style={{
                  background:
                    deviceStatus === "Online" ? "#16a34a" : "#f59e0b"
                }}
              />
              ESP32: {deviceStatus}
            </div>

            <div style={{ color: "#475569", fontSize: "13px" }}>
              {authUser.name} · {isAdmin ? "Admin" : "Utilisateur"}
            </div>

            <button
              type="button"
              onClick={handleLogout}
              style={{
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#334155",
                borderRadius: "9px",
                padding: "9px 13px",
                cursor: "pointer",
                fontWeight: 600
              }}
            >
              Déconnexion
            </button>
          </div>
        </header>

        {/* DASHBOARD */}
        {page === "dashboard" && (
          <>
            {loading && (
              <div className="notice">Loading measurements...</div>
            )}

            {error && (
              <div className="notice danger">
                Cannot contact the backend.
              </div>
            )}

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

                <div className="pump-state">{pumpState}</div>

                <p
                  className="muted"
                  style={{ textAlign: "center" }}
                >
                  Pump operating status
                </p>

                {isAdmin ? (
                  <>
                    <div className="mode-buttons">
                      <button
                        className={
                          pumpMode === "AUTO" ? "selected" : ""
                        }
                        onClick={() => changeMode("AUTO")}
                        disabled={pumpMode === "AUTO"}
                      >
                        AUTO MODE
                      </button>

                      <button
                        className={
                          pumpMode === "MANUAL" ? "selected" : ""
                        }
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

                    {pumpMessage && (
                      <p className="feedback">{pumpMessage}</p>
                    )}
                  </>
                ) : (
                  <p
                    className="muted"
                    style={{ marginTop: 18, textAlign: "center" }}
                  >
                    Consultation uniquement. Le contrôle de la pompe est réservé à l'administrateur.
                  </p>
                )}
              </section>
            </div>

            {/* ALERT */}
            <section className={`alert-panel ${alertClass}`}>
              <div className="alert-icon">ⓘ</div>

              <div>
                <h3>System Alerts</h3>
                <p>
                  {data
                    ? alertMessage
                    : "Waiting for measurements..."}
                </p>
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
        {page === "settings" && isAdmin && (
          <>
            <section className="settings-panel">
              <div className="panel-heading">
                <h2>Water Thresholds</h2>
              </div>

              <p className="muted">
                Configure the minimum and maximum water levels for automatic pump control.
              </p>

              <div
                className="measurement-grid"
                style={{ marginTop: 20 }}
              >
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
        {/* ADMINISTRATION */}
{page === "administration" && isAdmin && (
  <section className="settings-panel">
    <div className="panel-heading">
      <h2>User Administration</h2>

      <button
        className="save-button"
        onClick={() => {
          setEditingUser(null);
          setUserName("");
          setUserEmail("");
          setUserPassword("");
          setUserRole("user");
          setShowUserForm(true);
        }}
      >
        + Add User
      </button>
    </div>

    <p className="muted">
      Manage users and their access to AquaSmart.
    </p>

    {usersLoading && <p>Loading users...</p>}

    {usersError && (
      <p className="feedback">{usersError}</p>
    )}

    {usersMessage && (
      <p className="feedback">{usersMessage}</p>
    )}

    {showUserForm && (
      <form onSubmit={handleSaveUser} className="settings-panel">
        <h3>{editingUser ? "Edit User" : "Create User"}</h3>

        <label>
          Name
          <input
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            required
          />
        </label>

        <label>
          Email
          <input
            type="email"
            value={userEmail}
            onChange={(e) => setUserEmail(e.target.value)}
            required
          />
        </label>

        {!editingUser && (
          <label>
            Password
            <input
              type="password"
              value={userPassword}
              onChange={(e) => setUserPassword(e.target.value)}
              minLength={8}
              required
            />
          </label>
        )}

        <label>
          Role
          <select
            value={userRole}
            onChange={(e) => setUserRole(e.target.value)}
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
        </label>

        <button type="submit" className="save-button">
          {editingUser ? "Save Changes" : "Create User"}
        </button>

        <button
          type="button"
          onClick={() => {
            setShowUserForm(false);
            setEditingUser(null);
          }}
        >
          Cancel
        </button>
      </form>
    )}

    <div className="users-list">
      {users.map((user) => (
        <div className="panel" key={user._id}>
          <h3>{user.name}</h3>
          <p>{user.email}</p>
          <p>Role: {user.role}</p>

          <button onClick={() => openEditUser(user)}>
            Edit
          </button>

          <button
            onClick={() => handleDeleteUser(user._id)}
            disabled={user._id === authUser?._id || user._id === authUser?.id}
          >
            Delete
          </button>
        </div>
      ))}

      {!usersLoading && users.length === 0 && (
        <p className="muted">No users found.</p>
      )}
    </div>
  </section>
)}
        <footer className="footer">
          AquaSmart - Smart Water Management System
        </footer>

      </main>
    </div>
  );
}
export default App;
