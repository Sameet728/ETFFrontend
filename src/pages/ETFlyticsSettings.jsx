import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { 
  LineChart, Wallet, Sliders, Bell, 
  Save, Plus, AlertCircle, CheckCircle2, 
  Menu, X, Bug, LogOut, Calendar, Check,
  RefreshCw
} from "lucide-react";
import api from "../api/strategyApi";

// ─── API Functions ──────────────────────────────────────────────────────────
const getLatestRun = () => api.get("/latest-run");
const getHealth = () => api.get("/health", { timeout: 8000 });
const getSettings = () => api.get("/settings");
const updateSettings = (data) => api.post("/settings", data);
const addFunds = (amount) => api.post("/wallet/add-funds", { amount: Number(amount) });
const triggerSync = () => api.post("/run-strategy", { minHoldDays: 96 });

// ─── Health Dot (Premium Style) ─────────────────────────────────────────────
function HealthDot() {
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    getHealth()
      .then(() => setStatus("up"))
      .catch(() => setStatus("down"));
  }, []);

  if (status === "loading") return (
    <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-zinc-100 border border-zinc-200">
      <div className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-pulse" />
      <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wide hidden sm:block">Syncing</span>
    </div>
  );
  if (status === "up") return (
    <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-emerald-50/50 border border-emerald-100">
      <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
      <span className="text-[10px] font-semibold text-emerald-600 uppercase tracking-wide hidden sm:block">Live</span>
    </div>
  );
  return (
    <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-rose-50 border border-rose-100">
      <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
      <span className="text-[10px] font-semibold text-rose-600 uppercase tracking-wide hidden sm:block">Offline</span>
    </div>
  );
}

// ─── Advanced Terminal Debug Panel ──────────────────────────────────────────
function DebugPanel({ runRaw, onClose }) {
  return (
    <div className="fixed inset-0 z-[100] bg-zinc-950/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 transition-opacity" onClick={onClose}>
      <div className="bg-[#0c0c0e] rounded-xl shadow-2xl max-w-4xl w-full max-h-[85vh] flex flex-col overflow-hidden border border-zinc-800" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-[#121214]">
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5">
              <div className="w-3 h-3 rounded-full bg-rose-500" />
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
            </div>
            <div className="h-4 w-px bg-zinc-700 ml-1"></div>
            <div className="flex items-center gap-2 text-zinc-400">
              <Bug className="w-3.5 h-3.5" />
              <span className="text-xs font-mono tracking-wide">etflytics-api-inspector</span>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-auto p-5 font-mono text-[13px] leading-relaxed text-zinc-300 space-y-8">
          <div>
            <div className="mb-3">
              <span className="text-emerald-400">➜</span> <span className="text-blue-400">~</span> <span className="text-white">GET /api/v1/latest-run</span>
            </div>
            <div className="pl-4 border-l border-zinc-800">
              <pre className="text-emerald-300 overflow-x-auto">
                {JSON.stringify(runRaw, null, 2)}
              </pre>
            </div>
          </div>
          <div className="mt-4 text-zinc-500 animate-pulse">_</div>
        </div>
      </div>
    </div>
  );
}

// ─── Loading Animation (Candlesticks) ───────────────────────────────────────
function MarketLoading() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-8 bg-[#FAFAFA] pb-20">
      <div className="flex items-end gap-2 h-16 px-4">
        <div className="w-2.5 bg-emerald-500 rounded-sm animate-[bounce_1s_infinite_0ms] h-6 relative before:absolute before:w-0.5 before:bg-emerald-500 before:-top-2 before:-bottom-2 before:left-1" />
        <div className="w-2.5 bg-rose-500 rounded-sm animate-[bounce_1.2s_infinite_200ms] h-8 relative before:absolute before:w-0.5 before:bg-rose-500 before:-top-3 before:-bottom-1 before:left-1" />
        <div className="w-2.5 bg-emerald-500 rounded-sm animate-[bounce_0.9s_infinite_400ms] h-10 relative before:absolute before:w-0.5 before:bg-emerald-500 before:-top-1 before:-bottom-4 before:left-1" />
        <div className="w-2.5 bg-emerald-500 rounded-sm animate-[bounce_1.1s_infinite_600ms] h-14 relative before:absolute before:w-0.5 before:bg-emerald-500 before:-top-2 before:-bottom-2 before:left-1" />
      </div>
      <div className="flex flex-col items-center gap-1">
        <span className="text-sm font-semibold tracking-wide text-zinc-900">Loading Configuration</span>
        <p className="text-[11px] font-medium text-zinc-500 uppercase tracking-widest">Syncing with Engine...</p>
      </div>
    </div>
  );
}

// ─── UI Components ──────────────────────────────────────────────────────────
const InputLabel = ({ children }) => (
  <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1.5">{children}</label>
);

const InputField = ({ type = "text", value, onChange, placeholder, icon: Icon }) => (
  <div className="relative">
    {Icon && <div className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400"><Icon className="w-4 h-4" /></div>}
    <input
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      className={`w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all ${Icon ? 'pl-9' : ''}`}
    />
  </div>
);

// Modern, smooth, fully-functional Toggle Component (matching zinc-900 theme)
const Toggle = ({ checked, onChange, label, description }) => (
  <div className="flex items-center justify-between py-4 border-b border-zinc-100 last:border-0">
    <div className="pr-4">
      <p className="text-sm font-semibold text-zinc-900">{label}</p>
      {description && <p className="text-xs text-zinc-500 mt-1 leading-relaxed">{description}</p>}
    </div>
    <button
      type="button"
      onClick={onChange}
      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2 ${
        checked ? 'bg-zinc-900' : 'bg-zinc-200'
      }`}
    >
      <span
        className={`pointer-events-none block h-5 w-5 rounded-full bg-white shadow-sm ring-0 transition-transform duration-200 ease-in-out ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  </div>
);

// ─── Main Settings Component ────────────────────────────────────────────────
export default function ETFlyticsSettings() {
  const navigate = useNavigate();
  const location = useLocation();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("portfolio");
  const [isSaved, setIsSaved] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isAddingFunds, setIsAddingFunds] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [toast, setToast] = useState(null); 

  const [runData, setRunData] = useState(null);
  const [tradeExecuted, setTradeExecuted] = useState(false); 

  // Fully connected state for all settings and toggles
  const [settings, setSettings] = useState({
    initialCapital: "100000",
    startDate: "2024-01-01",
    autoTrade: true,
    emailNotifications: true,
    weeklyReport: true,
    drawdownAlerts: true,
    maxDrawdownLimit: "15",
    targetCagr: "25",
    rebalanceFrequency: "Monthly"
  });

  const [addCapitalAmount, setAddCapitalAmount] = useState("");

  const handleLogout = () => {
    localStorage.removeItem("etflytics_token");
    navigate("/passcode");
  };

  const fetchScreenData = async () => {
    try {
      const [runRes, settingsRes] = await Promise.all([
        getLatestRun().catch(() => null),
        getSettings().catch(() => null)
      ]);
      
      if (runRes?.data) {
        setRunData(runRes.data?.data || runRes.data); 
      }
      
      if (settingsRes?.data) {
        const db = settingsRes.data;
        setSettings({
          initialCapital: db.initial_capital?.toString() || "100000",
          startDate: "2024-01-01", // Currently hardcoded as it's not in DB schema yet
          autoTrade: db.auto_trade ?? true,
          emailNotifications: db.email_notifications ?? true,
          weeklyReport: db.weekly_report ?? true,
          drawdownAlerts: db.drawdown_alerts ?? true,
          maxDrawdownLimit: db.max_drawdown_limit?.toString() || "15",
          targetCagr: db.target_cagr?.toString() || "25",
          rebalanceFrequency: "Monthly"
        });
      }
    } catch (e) {
      setError("Unable to sync configuration.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScreenData();
  }, []);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 4000);
  };

  const handleSave = async () => {
    setIsSaved(true);
    try {
      await updateSettings(settings);
      showToast("Settings have been updated successfully.");
    } catch (e) {
      showToast("Error: Failed to save settings to database.");
    }
    setTimeout(() => setIsSaved(false), 3000);
  };

  const handleAddCapital = async () => {
    if (!addCapitalAmount || Number(addCapitalAmount) <= 0) return;
    setIsAddingFunds(true);
    
    try {
      await addFunds(addCapitalAmount);
      
      setSettings(prev => ({
        ...prev,
        initialCapital: (Number(prev.initialCapital) + Number(addCapitalAmount)).toString()
      }));
      showToast(`Successfully deposited ₹${Number(addCapitalAmount).toLocaleString('en-IN')}`);
      setAddCapitalAmount("");
    } catch (e) {
      showToast("Error: Failed to process deposit.");
    } finally {
      setIsAddingFunds(false);
    }
  };

  const handleForceSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    showToast("Triggering algorithmic engine...");

    try {
      await triggerSync();
      showToast("Engine Sync Complete. UI refreshing...");
      await fetchScreenData(); 
    } catch (error) {
      showToast("Engine failed to execute. Check server logs.");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleTradeConfirm = (e) => {
    setTradeExecuted(e.target.checked);
    if(e.target.checked) {
      showToast("Trades marked as executed. Portfolio synced.");
    }
  };

  const fmtD = s => {
    if (!s) return "—";
    try { return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(s)); } 
    catch { return "—"; }
  };

  const tabs = [
    { id: "portfolio", label: "Portfolio Parameters", icon: Wallet },
    { id: "strategy", label: "Algorithm Execution", icon: Sliders },
    { id: "notifications", label: "Alerts & Sync", icon: Bell },
  ];

  if (loading) return <MarketLoading />;

  if (error) return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
      <div className="flex flex-col items-center gap-3 text-center px-8 max-w-sm">
        <AlertCircle className="w-10 h-10 text-rose-500" />
        <p className="text-zinc-800 font-medium">{error}</p>
        <button onClick={() => window.location.reload()} className="mt-2 text-sm text-blue-600 font-medium hover:underline">Retry Connection</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-sans text-zinc-900 pb-20 relative">
      
      {/* ── TOAST NOTIFICATION ────────────────────────────────────────────────── */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-[100] flex items-center gap-3 px-4 py-3 bg-zinc-900 text-white text-sm font-medium rounded-lg shadow-[0_8px_30px_rgb(0,0,0,0.12)] animate-in slide-in-from-bottom-5 fade-in duration-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          {toast}
          <button onClick={() => setToast(null)} className="ml-2 text-zinc-400 hover:text-white transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── PREMIUM NAVBAR (identical to Dashboard) ───────────────────────────── */}
      <nav className="sticky top-0 left-0 right-0 z-50 bg-white/70 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="h-16 flex items-center justify-between gap-4">
            
            {/* Logo area */}
            <div className="flex items-center gap-2 flex-shrink-0 cursor-pointer" onClick={() => navigate('/dashboard')}>
              <div className="bg-zinc-900 p-1.5 rounded-lg">
                <LineChart className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight text-zinc-900">ETFlytics</span>
            </div>

            {/* Desktop Links - matching Dashboard exactly */}
            <div className="hidden md:flex items-center gap-8">
              {[
                { path: "/dashboard", label: "Dashboard" },
                { path: "/analytics", label: "Analytics" },
                { path: "/trades", label: "Trades" },
                { path: "/settings", label: "Settings" }
              ].map(link => (
                <div key={link.path} className="relative py-5">
                  <Link to={link.path} className={`text-sm font-bold transition-colors ${location.pathname === link.path ? "text-zinc-900" : "text-zinc-500 hover:text-zinc-900"}`}>
                    {link.label}
                  </Link>
                  {location.pathname === link.path && (
                    <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-zinc-900 rounded-t-full" />
                  )}
                </div>
              ))}
            </div>

            {/* Right Side Actions */}
            <div className="flex items-center gap-3">
              <HealthDot />

              <button
                type="button"
                onClick={() => setShowDebug(true)}
                title="API Debugger"
                className="hidden sm:flex items-center justify-center w-9 h-9 rounded-md bg-zinc-100 hover:bg-zinc-200 text-black transition-colors"
              >
                <Bug 
                  className="w-5 h-5 min-w-[20px] min-h-[20px]" 
                  style={{ stroke: "#000000", strokeWidth: "2px", fill: "none" }} 
                />
              </button>
              
              <div className="w-px h-5 bg-zinc-300 hidden sm:block"></div>
              
              <button
                type="button"
                onClick={handleLogout}
                title="Logout"
                className="hidden sm:flex items-center justify-center w-9 h-9 rounded-md bg-zinc-100 hover:bg-zinc-200 text-black transition-colors"
              >
                <LogOut 
                  className="w-5 h-5 min-w-[20px] min-h-[20px]" 
                  style={{ stroke: "#000000", strokeWidth: "2px", fill: "none" }} 
                />
              </button>

              {/* Mobile Menu Toggle */}
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="md:hidden shrink-0 flex items-center justify-center w-9 h-9 rounded-md bg-zinc-100 hover:bg-zinc-200 text-black transition-all"
              >
                {menuOpen 
                  ? <X className="w-5 h-5 min-w-[20px] min-h-[20px]" style={{ stroke: "#000000", strokeWidth: "2.5px", fill: "none" }} /> 
                  : <Menu className="w-5 h-5 min-w-[20px] min-h-[20px]" style={{ stroke: "#000000", strokeWidth: "2.5px", fill: "none" }} />
                }
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {menuOpen && (
            <div className="md:hidden bg-white border-b border-zinc-200 absolute w-full z-40 shadow-xl left-0">
              <div className="flex flex-col px-4 py-2">
                {[
                  { path: "/dashboard", label: "Dashboard" },
                  { path: "/analytics", label: "Analytics" },
                  { path: "/trades", label: "Trades" },
                  { path: "/settings", label: "Settings" }
                ].map(link => (
                  <Link key={link.path} to={link.path} onClick={() => setMenuOpen(false)} className={`py-3 text-sm font-bold border-b border-zinc-100 last:border-0 ${location.pathname === link.path ? "text-zinc-900" : "text-zinc-500"}`}>
                    {link.label}
                  </Link>
                ))}
                <button onClick={() => { handleLogout(); setMenuOpen(false); }} className="py-3 text-sm font-bold text-rose-600 text-left">Log Out</button>
              </div>
            </div>
          )}
        </div>
      </nav>

      {showDebug && <DebugPanel runRaw={runData} onClose={() => setShowDebug(false)} />}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        
        {/* Header - consistent with Dashboard */}
        <header className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900">Configuration</h1>
            <p className="text-sm text-zinc-500 mt-1">Manage algorithm parameters and account preferences.</p>
          </div>
          {runData?.run_date && (
            <div className="text-sm font-medium text-zinc-500 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Engine Data: {fmtD(runData.run_date)}
            </div>
          )}
        </header>

        <div className="flex flex-col md:flex-row gap-8">
          
          {/* Sidebar Navigation - consistent with Dashboard's card style */}
          <aside className="w-full md:w-64 shrink-0">
            <nav className="flex flex-col space-y-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-3 px-3 py-2.5 text-sm font-bold rounded-lg transition-all ${
                    activeTab === tab.id 
                      ? 'bg-white text-zinc-900 shadow-sm border border-zinc-200' 
                      : 'text-zinc-500 hover:text-zinc-900 hover:bg-zinc-100/50'
                  }`}
                >
                  <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? 'text-zinc-900' : 'text-zinc-400'}`} />
                  {tab.label}
                </button>
              ))}
            </nav>
          </aside>

          {/* Main Content Area - consistent card styling */}
          <div className="flex-1">
            <div className="bg-white border border-zinc-200 rounded-xl shadow-sm overflow-hidden min-h-[400px] flex flex-col">
              
              {/* Portfolio Settings */}
              {activeTab === "portfolio" && (
                <div className="p-6 md:p-8 flex-1 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="mb-6 pb-6 border-b border-zinc-100">
                    <h2 className="text-lg font-semibold text-zinc-900">Capital & Timeline</h2>
                    <p className="text-sm text-zinc-500 mt-1">Configure your starting base and backtest start date.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div>
                      <InputLabel>Base Capital (₹)</InputLabel>
                      <InputField 
                        type="number" 
                        value={settings.initialCapital} 
                        onChange={(e) => setSettings({...settings, initialCapital: e.target.value})} 
                      />
                    </div>
                    <div>
                      <InputLabel>Strategy Start Date</InputLabel>
                      <InputField 
                        type="date" 
                        value={settings.startDate} 
                        onChange={(e) => setSettings({...settings, startDate: e.target.value})} 
                      />
                    </div>
                  </div>

                  <div className="bg-zinc-50 rounded-xl border border-zinc-200 p-5">
                    <h3 className="text-sm font-semibold text-zinc-900 mb-4 flex items-center gap-2">
                      <Plus className="w-4 h-4" />
                      Deposit New Funds
                    </h3>
                    <div className="flex flex-col sm:flex-row sm:items-end gap-4">
                      <div className="flex-1">
                        <InputLabel>Amount to Add (₹)</InputLabel>
                        <InputField 
                          type="number" 
                          placeholder="e.g. 50000"
                          value={addCapitalAmount} 
                          onChange={(e) => setAddCapitalAmount(e.target.value)} 
                        />
                      </div>
                      <button 
                        onClick={handleAddCapital}
                        disabled={isAddingFunds}
                        className="px-6 py-2 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 transition-colors h-[38px] w-full sm:w-auto disabled:opacity-50"
                      >
                        {isAddingFunds ? "Processing..." : "Add Funds"}
                      </button>
                    </div>
                    <p className="text-xs text-zinc-500 mt-3 flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      This will lock in the current algorithm NAV and scale your future trade sizing appropriately.
                    </p>
                  </div>
                </div>
              )}

              {/* Strategy Parameters */}
              {activeTab === "strategy" && (
                <div className="p-6 md:p-8 flex-1 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="mb-6 pb-6 border-b border-zinc-100 flex justify-between items-start">
                    <div>
                      <h2 className="text-lg font-semibold text-zinc-900">Execution & Risk Management</h2>
                      <p className="text-sm text-zinc-500 mt-1">Fine-tune how your signals are generated and executed.</p>
                    </div>
                    
                    {/* Force Sync Button */}
                    <button 
                      onClick={handleForceSync}
                      disabled={isSyncing}
                      className="hidden sm:flex items-center justify-center gap-2 px-4 py-2 bg-zinc-100 text-zinc-900 text-sm font-medium rounded-lg hover:bg-zinc-200 transition-colors border border-zinc-200 shadow-sm disabled:opacity-50"
                    >
                      <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
                      {isSyncing ? "Syncing Engine..." : "Force Sync"}
                    </button>
                  </div>

                  {/* Mobile Force Sync Button */}
                  <button 
                    onClick={handleForceSync}
                    disabled={isSyncing}
                    className="sm:hidden flex w-full items-center justify-center gap-2 px-4 py-3 mb-6 bg-zinc-100 text-zinc-900 text-sm font-medium rounded-lg border border-zinc-200 shadow-sm disabled:opacity-50"
                  >
                    <RefreshCw className={`w-4 h-4 ${isSyncing ? "animate-spin" : ""}`} />
                    {isSyncing ? "Syncing Engine..." : "Force Sync"}
                  </button>

                  <div className="mb-8">
                    <Toggle 
                      label="Signal Generation Engine" 
                      description="Toggle whether the system actively scans for new trades daily."
                      checked={settings.autoTrade}
                      onChange={() => setSettings({...settings, autoTrade: !settings.autoTrade})}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-zinc-100">
                    <div>
                      <InputLabel>Max Allowed Drawdown (%)</InputLabel>
                      <InputField 
                        type="number" 
                        value={settings.maxDrawdownLimit} 
                        onChange={(e) => setSettings({...settings, maxDrawdownLimit: e.target.value})} 
                      />
                    </div>
                    <div>
                      <InputLabel>Target CAGR (%)</InputLabel>
                      <InputField 
                        type="number" 
                        value={settings.targetCagr} 
                        onChange={(e) => setSettings({...settings, targetCagr: e.target.value})} 
                      />
                    </div>
                    <div className="md:col-span-2">
                      <InputLabel>Rebalance Frequency</InputLabel>
                      <select 
                        className="w-full bg-zinc-50 border border-zinc-200 rounded-lg px-3 py-2 text-sm font-medium text-zinc-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:border-transparent transition-all"
                        value={settings.rebalanceFrequency}
                        onChange={(e) => setSettings({...settings, rebalanceFrequency: e.target.value})}
                      >
                        <option>Daily</option>
                        <option>Weekly</option>
                        <option>Monthly</option>
                        <option>Quarterly</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Alerts & Notifications */}
              {activeTab === "notifications" && (
                <div className="p-6 md:p-8 flex-1 animate-in fade-in slide-in-from-bottom-2 duration-300">
                  <div className="mb-6 pb-6 border-b border-zinc-100">
                    <h2 className="text-lg font-semibold text-zinc-900">Communication & Sync</h2>
                    <p className="text-sm text-zinc-500 mt-1">Control alerts and manage manual execution status.</p>
                  </div>

                  {/* Manual Trade Execution Card */}
                  <div className="mb-8">
                    {runData?.new_trade_generated && !tradeExecuted ? (
                      <div className="p-5 rounded-xl border border-amber-200 bg-amber-50">
                        <div className="flex items-start gap-3">
                          <AlertCircle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
                          <div className="flex-1">
                            <h3 className="text-sm font-semibold text-amber-900">Pending Execution</h3>
                            <p className="text-xs text-amber-700 mt-1 mb-4 leading-relaxed">
                              New signals have been generated in the latest algorithm run. Please execute them in your brokerage account to maintain strategy parity.
                            </p>
                            <label className="flex items-center gap-2.5 cursor-pointer w-fit group">
                              <div className="relative flex items-center justify-center w-5 h-5 rounded border border-amber-400 bg-white group-hover:border-amber-500 transition-colors">
                                <input 
                                  type="checkbox" 
                                  className="peer sr-only"
                                  onChange={handleTradeConfirm}
                                />
                                <Check className="w-3.5 h-3.5 text-amber-600 opacity-0 peer-checked:opacity-100 transition-opacity" />
                              </div>
                              <span className="text-sm font-medium text-amber-900 select-none">I have executed the latest trades</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-5 rounded-xl border border-emerald-200 bg-emerald-50">
                        <div className="flex items-center gap-3">
                          <div className="p-1.5 bg-emerald-100 rounded-full shrink-0">
                            <Check className="w-4 h-4 text-emerald-600" strokeWidth={3} />
                          </div>
                          <div>
                            <h3 className="text-sm font-semibold text-emerald-900">System Synced</h3>
                            <p className="text-xs text-emerald-700 mt-0.5">There are no pending trades required for manual execution.</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="pt-2">
                    <Toggle 
                      label="Email Trade Alerts" 
                      description="Receive an email whenever a BUY or SELL signal is triggered."
                      checked={settings.emailNotifications}
                      onChange={() => setSettings({...settings, emailNotifications: !settings.emailNotifications})}
                    />
                    <Toggle 
                      label="Weekly Performance Report" 
                      description="A summary of the portfolio's health sent every weekend."
                      checked={settings.weeklyReport}
                      onChange={() => setSettings({...settings, weeklyReport: !settings.weeklyReport})}
                    />
                    <Toggle 
                      label="Drawdown Warning Alerts" 
                      description="Get notified if the strategy drops below your Max Drawdown limit."
                      checked={settings.drawdownAlerts}
                      onChange={() => setSettings({...settings, drawdownAlerts: !settings.drawdownAlerts})}
                    />
                  </div>
                </div>
              )}

              {/* Sticky Footer for Save Action */}
              <div className="bg-zinc-50 border-t border-zinc-200 p-4 md:px-8 flex items-center justify-between mt-auto">
                <p className="text-sm font-medium text-zinc-500 hidden sm:block">Unsaved changes will be lost.</p>
                <div className="flex-1 sm:flex-none flex justify-end">
                  <button 
                    onClick={handleSave}
                    className="flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-2.5 bg-zinc-900 text-white text-sm font-medium rounded-lg hover:bg-zinc-800 transition-all active:scale-95 shadow-sm"
                  >
                    {isSaved ? <CheckCircle2 className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                    {isSaved ? "Saved!" : "Save Changes"}
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      </main>
    </div>
  );
}