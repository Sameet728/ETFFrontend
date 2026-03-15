import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  TrendingUp,
  Activity,
  DollarSign,
  Percent,
  AlertCircle,
  Briefcase,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  BarChart3,
  Zap,
  Shield,
  Target,
  Menu,
  X,
  Bug,
  Download,
  ArrowUp,
  ArrowDown,
  Filter,
  Search,
  LogOut,
  LineChart,
  Clock,
  ServerCog
} from "lucide-react";
import api from "../api/strategyApi";

// ─── API Functions ──────────────────────────────────────────────────────────
const getLatestRun = () => api.get("/latest-run");
const getTrades = (n = 20) => api.get(`/trades-history?limit=${n}`);
const getHealth = () => api.get("/health", { timeout: 8000 });

// ─── Normalizers ────────────────────────────────────────────────────────────
function normalizeRun(raw) {
  if (!raw) return null;
  const d = raw.data ?? raw.run ?? raw;
  const pick = (...keys) => {
    for (const k of keys) if (d[k] !== undefined && d[k] !== null) return d[k];
    return null;
  };
  return {
    run_date: pick("run_date", "runDate", "date", "createdAt", "created_at"),
    final_capital: pick("user_current_value", "user_total_invested", "final_capital", "finalCapital", "capital", "portfolioValue", "portfolio_value"),
    cagr: pick("user_xirr", "user_cagr", "cagr", "CAGR", "annualReturn", "annual_return"),
    user_cagr: pick("user_cagr", "CAGR", "cagr"),
    max_dd: pick("user_max_dd", "max_dd", "maxDd", "maxDrawdown", "max_drawdown", "drawdown"),
    sharpe: pick("sharpe", "sharpeRatio", "sharpe_ratio"),
    win_rate: pick("win_rate", "winRate"),
    profit_factor: pick("profit_factor", "profitFactor"),
    exposure_pct: pick("exposure_pct", "exposurePct", "exposure", "exposure_percent"),
    last_signal_strategy1: pick("last_signal_strategy1", "lastSignalStrategy1", "signal1", "strategy1Signal", "strategy_1"),
    last_signal_strategy2: pick("last_signal_strategy2", "lastSignalStrategy2", "signal2", "strategy2Signal", "strategy_2"),
    signal1_days_since: pick("signal1_days_since", "signal1DaysSince"),
    signal2_days_since: pick("signal2_days_since", "signal2DaysSince", "daysSince", "days_since"),
    yearly_returns: pick("user_yearly_returns", "yearly_returns", "yearlyReturns", "yearlyReturn", "yearly_return"),
    monthly_returns: pick("user_monthly_returns", "monthly_returns", "monthlyReturns", "monthlyReturn", "monthly_return"),
    _raw: d,
  };
}

function normalizeTrade(t) {
  if (!t) return t;
  const pick = (...keys) => {
    for (const k of keys) if (t[k] !== undefined && t[k] !== null) return t[k];
  };
  return {
    id: pick("id"),
    trade_date: pick("trade_date", "tradeDate", "date", "createdAt", "created_at"),
    action: pick("action", "type", "side"),
    symbol: pick("symbol", "ticker", "instrument"),
    price: pick("price", "sellPrice", "sell_price", "exitPrice", "exit_price"),
    shares: pick("shares", "quantity", "units", "qty"),
    pnl: pick("pnl", "PnL", "profit", "profitLoss", "profit_loss"),
    holding_days: pick("holding_days", "holdingDays", "days", "duration"),
    buy_price: pick("buy_price", "buyPrice", "entryPrice", "entry_price", "purchasePrice"),
  };
}

// ─── Flat Heatmap Colours ───────────────────────────────────────────────────
function heatColor(v) {
  if (v === null || v === undefined) return { bg: "#f4f4f5", text: "#a1a1aa" };
  if (v > 4) return { bg: "#064e3b", text: "#ecfdf5" };
  if (v > 2) return { bg: "#047857", text: "#ecfdf5" };
  if (v > 0.5) return { bg: "#10b981", text: "#ffffff" };
  if (v >= 0) return { bg: "#a7f3d0", text: "#064e3b" };
  if (v > -1) return { bg: "#fecdd3", text: "#881337" };
  if (v > -3) return { bg: "#f43f5e", text: "#ffffff" };
  return { bg: "#be123c", text: "#fff1f2" };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// ─── Flat Monthly Heatmap ───────────────────────────────────────────────────
function MonthlyHeatmap({ monthlyReturns }) {
  let structured = {};
  if (!monthlyReturns || typeof monthlyReturns !== "object" || Object.keys(monthlyReturns).length === 0)
    return <p className="text-zinc-400 text-sm italic py-4 text-center">No monthly data available.</p>;

  Object.entries(monthlyReturns).forEach(([yr, mm]) => {
    structured[yr] = {};
    Object.entries(mm).forEach(([mn, val]) => {
      const i = Number(mn) - 1;
      if (!isNaN(i)) structured[yr][i] = val;
    });
  });

  const years = Object.keys(structured).sort((a, b) => Number(a) - Number(b));

  if (!years.length)
    return <p className="text-zinc-400 text-sm italic py-4 text-center">No monthly data available.</p>;

  return (
    <div className="w-full flex justify-center overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-zinc-200">
      <div className="min-w-max">
        <div className="flex items-center gap-[2px] mb-2 ml-[44px]">
          {MONTHS.map((m) => (
            <div key={m} className="w-[36px] text-center text-[10px] font-semibold text-zinc-400 uppercase tracking-wider flex-shrink-0">
              {m[0]}
            </div>
          ))}
        </div>
        {years.map((yr) => {
          const yd = structured[yr] || {};
          let ytdSum = 1;
          let hasData = false;
          Object.values(yd).forEach(val => { 
            if (val != null) {
              ytdSum *= (1 + (val / 100)); 
              hasData = true;
            }
          });
          const ytd = hasData ? (ytdSum - 1) * 100 : null;

          return (
            <div key={yr} className="flex items-center gap-[2px] mb-[2px]">
              <div className="w-[40px] text-right pr-2 text-[11px] font-semibold text-zinc-500 flex-shrink-0 tabular-nums">
                {yr}
              </div>
              {MONTHS.map((mn, mi) => {
                const val = yd[mi] ?? null;
                const { bg, text } = heatColor(val);
                return (
                  <div
                    key={mi}
                    className="w-[36px] h-[30px] rounded-[4px] flex items-center justify-center text-[11px] font-medium flex-shrink-0 relative group cursor-default transition-opacity hover:opacity-80 tabular-nums"
                    style={{ backgroundColor: bg, color: text }}
                  >
                    {val !== null ? Math.round(val) : "—"}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-1 bg-zinc-900 text-white text-[10px] font-medium rounded whitespace-nowrap opacity-0 group-hover:opacity-100 pointer-events-none z-20 transition-opacity">
                      {mn} {yr}: {val !== null ? `${val.toFixed(2)}%` : "N/A"}
                    </div>
                  </div>
                );
              })}
              <div 
                className="w-[44px] h-[30px] ml-1.5 rounded-[4px] flex items-center justify-center text-[10px] font-semibold flex-shrink-0 tabular-nums"
                style={{ backgroundColor: heatColor(ytd).bg, color: heatColor(ytd).text }}
              >
                {ytd !== null ? (ytd > 0 ? "+" : "") + ytd.toFixed(1) : "—"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Flat Yearly Bar Chart ──────────────────────────────────────────────────
function YearlyBarChart({ yearlyReturns }) {
  if (!yearlyReturns || !Object.keys(yearlyReturns).length)
    return <p className="text-zinc-400 text-sm italic py-4 text-center">No yearly data available.</p>;

  const entries = Object.entries(yearlyReturns).sort((a, b) => Number(a[0]) - Number(b[0]));
  const maxAbs = Math.max(...entries.map(([, v]) => Math.abs(Number(v))), 1);
  const hasNegative = entries.some(([, v]) => Number(v) < 0);
  const CHART_H = hasNegative ? 240 : 180;

  return (
    <div className="w-full pt-4 pb-1 flex flex-col h-full justify-end">
      <div className="flex items-end justify-around gap-2 px-2" style={{ height: `${CHART_H}px` }}>
        {entries.map(([yr, value]) => {
          const v = Number(value);
          const barH = Math.max(Math.round((Math.abs(v) / maxAbs) * (CHART_H - 40)), 4);
          const pos = v >= 0;
          return (
            <div key={yr} className="flex flex-col items-center flex-1 h-full group relative">
              <div className="flex flex-col items-center justify-end w-full h-1/2 pb-[1px]">
                {pos && (
                  <>
                    <span className="text-[10px] font-semibold text-emerald-600 mb-1 tabular-nums tracking-tight">{v.toFixed(1)}%</span>
                    <div className="w-full max-w-[40px] bg-emerald-400 rounded-t-[3px] opacity-90 group-hover:opacity-100 transition-opacity" style={{ height: `${barH}px` }} />
                  </>
                )}
              </div>
              <div className="w-full h-[1px] bg-zinc-200 absolute top-1/2 left-0" />
              {hasNegative && (
                <div className="flex flex-col items-center justify-start w-full h-1/2 pt-[1px]">
                  {!pos && (
                    <>
                      <div className="w-full max-w-[40px] bg-rose-400 rounded-b-[3px] opacity-90 group-hover:opacity-100 transition-opacity" style={{ height: `${barH}px` }} />
                      <span className="text-[10px] font-semibold text-rose-600 mt-1 tabular-nums tracking-tight">{v.toFixed(1)}%</span>
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex justify-around gap-2 px-2 mt-4">
        {entries.map(([yr]) => (
          <div key={yr} className="flex-1 text-center text-[11px] font-medium text-zinc-500">{yr}</div>
        ))}
      </div>
    </div>
  );
}

// ─── P&L ────────────────────────────────────────────────────────────────────
function calcPnLPct(trade) {
  if (!trade || trade.action === "BUY") return null;
  if (trade.buy_price != null && Number(trade.buy_price) > 0)
    return ((Number(trade.price) - Number(trade.buy_price)) / Number(trade.buy_price)) * 100;
  if (trade.pnl != null && trade.shares != null && Number(trade.shares) > 0) {
    const implied = Number(trade.price) - Number(trade.pnl) / Number(trade.shares);
    if (implied > 0) return (Number(trade.pnl) / (implied * Number(trade.shares))) * 100;
  }
  return null;
}

// ─── Premium Health Dot ─────────────────────────────────────────────────────
function HealthDot() {
  const [status, setStatus] = useState("loading");

  useEffect(() => {
    getHealth()
      .then(() => setStatus("up"))
      .catch(() => setStatus("down"));
  }, []);

  if (status === "loading")
    return (
      <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-zinc-100 border border-zinc-200">
        <div className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-pulse" />
        <span className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wide hidden sm:block">Syncing</span>
      </div>
    );
  if (status === "up")
    return (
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

// ─── Broker-style Mini Stat Card ────────────────────────────────────────────
function MiniStat({ label, value, sub, icon, valueColor = "text-zinc-900" }) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 p-5 shadow-sm flex flex-col justify-between h-full hover:shadow-md transition-shadow">
      <div className="flex items-center gap-2 mb-3 text-zinc-500">
        {React.cloneElement(icon, { className: "w-4 h-4" })}
        <span className="text-xs font-semibold uppercase tracking-wider">{label}</span>
      </div>
      <div className={`text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums ${valueColor}`}>
        {value ?? <span className="text-zinc-300">—</span>}
      </div>
      {sub && <div className="text-[11px] font-medium text-zinc-500 mt-2">{sub}</div>}
    </div>
  );
}

// ─── Clean Section Header ───────────────────────────────────────────────────
function CardHeader({ icon, title, badge }) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-2 text-zinc-900">
        {React.cloneElement(icon, { className: "w-4 h-4 text-zinc-500" })}
        <h3 className="text-sm font-semibold">{title}</h3>
      </div>
      {badge && <span className="text-[10px] font-medium text-zinc-500 bg-zinc-100 px-2 py-1 rounded-md">{badge}</span>}
    </div>
  );
}

// ─── Advanced Terminal Debug Panel ──────────────────────────────────────────
function DebugPanel({ runRaw, tradesRaw, onClose }) {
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

          <div>
            <div className="mb-3">
              <span className="text-emerald-400">➜</span> <span className="text-blue-400">~</span> <span className="text-white">GET /api/v1/trades-history</span>
            </div>
            <div className="pl-4 border-l border-zinc-800">
              <span className="text-zinc-500 mb-2 block">// Response Payload</span>
              <pre className="text-blue-300 overflow-x-auto">
                {JSON.stringify(tradesRaw, null, 2)}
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
        <span className="text-sm font-semibold tracking-wide text-zinc-900">Connecting to Engine</span>
        <p className="text-[11px] font-medium text-zinc-500 uppercase tracking-widest">Fetching Data...</p>
      </div>
    </div>
  );
}

// ─── Helper for safe CSV date ───────────────────────────────────────────────
function safeCsvDate(dateStr) {
  if (!dateStr) return "";
  try {
    return new Intl.DateTimeFormat("en-GB").format(new Date(dateStr));
  } catch {
    return "";
  }
}

// ─── Main Dashboard ─────────────────────────────────────────────────────────
export default function ETFlyticsDashboard() {
  const navigate = useNavigate();

  const [runData, setRunData] = useState(null);
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [rawRun, setRawRun] = useState(null);
  const [rawTrades, setRawTrades] = useState(null);
  
  // Table Filters
  const [filterAction, setFilterAction] = useState("ALL");
  const [searchSymbol, setSearchSymbol] = useState("");
  const [sortField, setSortField] = useState("trade_date");
  const [sortDir, setSortDir] = useState("desc");

  const handleLogout = () => {
    localStorage.removeItem("etflytics_token");
    navigate("/passcode");
  };

  useEffect(() => {
    (async () => {
      try {
        const [runRes, tradesRes] = await Promise.all([
          getLatestRun(),
          getTrades(20),
        ]);
        setRunData(normalizeRun(runRes.data));
        setRawRun(runRes.data);
        const raw = tradesRes.data;
        const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.trades) ? raw.trades : Array.isArray(raw?.data) ? raw.data : [];
        setTrades(arr.map(normalizeTrade));
        setRawTrades(tradesRes.data);
      } catch (e) {
        setError("Unable to connect to trading engine.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filteredSortedTrades = useMemo(() => {
    let result = [...trades];
    
    if (filterAction !== "ALL") {
      result = result.filter((t) => (t.action ?? "").toString().toUpperCase() === filterAction);
    }
    
    if (searchSymbol.trim()) {
      const term = searchSymbol.toLowerCase();
      result = result.filter(t => t.symbol?.toLowerCase().includes(term));
    }
    
    result = result.map((t) => ({ ...t, _pnlPct: calcPnLPct(t) }));
    
    result.sort((a, b) => {
      let av, bv;
      if (sortField === "trade_date") {
        av = new Date(a.trade_date ?? 0).getTime();
        bv = new Date(b.trade_date ?? 0).getTime();
      } else if (sortField === "pnl_pct") {
        av = a._pnlPct ?? -Infinity;
        bv = b._pnlPct ?? -Infinity;
      } else if (sortField === "price" || sortField === "holding_days") {
        av = Number(a[sortField] ?? 0);
        bv = Number(b[sortField] ?? 0);
      } else {
        av = (a[sortField] ?? "").toString().toLowerCase();
        bv = (b[sortField] ?? "").toString().toLowerCase();
      }
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return result;
  }, [trades, filterAction, searchSymbol, sortField, sortDir]);

  const fmtCurrency = (v) => v != null ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(v) : "—";
  const fmtPct = (v) => (v != null ? `${v > 0 ? '+' : ''}${Number(v).toFixed(2)}%` : "—");
  const fmtD = (s) => {
    if (!s) return "—";
    try {
      return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(s));
    } catch {
      return "—";
    }
  };

  if (loading) return <MarketLoading />;

  if (error)
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]">
        <div className="flex flex-col items-center gap-3 text-center px-8 max-w-sm">
          <AlertCircle className="w-10 h-10 text-rose-500" />
          <p className="text-zinc-800 font-medium">{error}</p>
          <button onClick={() => window.location.reload()} className="mt-2 text-sm text-blue-600 font-medium hover:underline">
            Retry Connection
          </button>
        </div>
      </div>
    );

  const downloadCSV = () => {
    const rows = filteredSortedTrades;
    const headers = ["Date", "Action", "Symbol", "Price", "Qty", "Holding Days", "Buy Price", "PnL", "PnL %"];
    const escape = (v) => v == null ? "" : `"${String(v).replace(/"/g, '""')}"`;
    const lines = [
      headers.join(","),
      ...rows.map((t) => {
        const pct = calcPnLPct(t);
        return [
          escape(safeCsvDate(t.trade_date)), escape(t.action), escape(t.symbol), escape(t.price),
          escape(t.shares), escape(t.holding_days), escape(t.buy_price), escape(t.pnl),
          escape(pct != null ? pct.toFixed(2) + "%" : ""),
        ].join(",");
      }),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), { href: url, download: "etflytics_dashboard.csv" });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const kpis = [
    { label: "Portfolio Value", value: fmtCurrency(runData?.final_capital), icon: <DollarSign /> },
    { label: "Live XIRR", value: fmtPct(runData?.cagr), sub: runData?.user_cagr != null ? `CAGR: ${fmtPct(runData.user_cagr)}` : null, icon: <TrendingUp />, valueColor: "text-emerald-600" },
    { label: "Win Rate", value: fmtPct(runData?.win_rate), sub: runData?.profit_factor ? `PF: ${Number(runData.profit_factor).toFixed(2)}` : null, icon: <Percent /> },
    { label: "Personal Risk", value: fmtPct(runData?.max_dd), sub: runData?.sharpe ? `System SR: ${Number(runData.sharpe).toFixed(2)}` : null, icon: <Shield />, valueColor: "text-rose-600" },
  ];

  return (
    <div className="min-h-screen font-sans text-zinc-900 bg-[#FAFAFA] pb-24">
      
      {/* ── PREMIUM NAVBAR ──────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 left-0 right-0 z-50 bg-white/70 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="h-16 flex items-center justify-between gap-4">
            
            {/* Logo area */}
            <div className="flex items-center gap-2 flex-shrink-0 cursor-pointer" onClick={() => navigate("/dashboard")}>
              <div className="bg-zinc-900 p-1.5 rounded-lg">
                <LineChart className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight text-zinc-900">ETFlytics</span>
            </div>

            {/* Desktop Links */}
            <div className="hidden md:flex items-center gap-6">
              <div className="relative">
                <Link to="/dashboard" className="text-sm font-semibold text-zinc-900 transition-colors">
                  Dashboard
                </Link>
                <div className="absolute -bottom-[21px] left-0 right-0 h-0.5 bg-zinc-900 rounded-t-full" />
              </div>
              <Link to="/analytics" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors">
                Analytics
              </Link>
              <Link to="/trades" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors">
                Trades
              </Link>
              <Link to="/settings" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors">
                Settings
              </Link>
            </div>

            {/* Right Side Actions */}
            <div className="flex items-center gap-3">
              <HealthDot />

              <a
                href="https://qz1czz12.status.cron-job.org/"
                target="_blank"
                rel="noopener noreferrer"
                title="System Status"
                className="hidden sm:flex items-center justify-center w-9 h-9 rounded-md bg-zinc-100 hover:bg-zinc-200 text-black transition-colors"
              >
                <ServerCog 
                  className="w-4 h-4" 
                />
              </a>

              <button
                              type="button"
                              onClick={() => setShowDebug(true)}
                              title="API Debugger"
                              className="hidden sm:flex items-center justify-center w-9 h-9 rounded-md bg-zinc-100 hover:bg-zinc-200 transition-colors"
                            >
                              <Bug className="w-5 h-5 min-w-[20px] min-h-[20px]" style={{ stroke: "#09090b", strokeWidth: "2.2px", fill: "none" }} />
                            </button>
                            
                            <div className="w-px h-5 bg-zinc-300 hidden sm:block"></div>
                            
                            <button
                              type="button"
                              onClick={handleLogout}
                              title="Logout"
                              className="hidden sm:flex items-center justify-center w-9 h-9 rounded-md bg-zinc-100 hover:bg-zinc-200 transition-colors"
                            >
                              <LogOut className="w-5 h-5 min-w-[20px] min-h-[20px]" style={{ stroke: "#09090b", strokeWidth: "2.2px", fill: "none" }} />
                            </button>
              
              {/* Mobile Menu Toggle */}
              <button
                              type="button"
                              onClick={() => setMenuOpen(o => !o)}
                              className="md:hidden shrink-0 flex items-center justify-center w-9 h-9 rounded-md bg-zinc-100 hover:bg-zinc-200 transition-all"
                            >
                              {menuOpen 
                                ? <X className="w-5 h-5 min-w-[20px] min-h-[20px]" style={{ stroke: "#09090b", strokeWidth: "2.2px", fill: "none" }} /> 
                                : <Menu className="w-5 h-5 min-w-[20px] min-h-[20px]" style={{ stroke: "#09090b", strokeWidth: "2.2px", fill: "none" }} />
                              }
                            </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {menuOpen && (
            <div className="md:hidden border-t border-zinc-100 py-2 space-y-1 bg-white">
              <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="block px-4 py-3 text-sm font-semibold text-zinc-900 bg-zinc-50 border-l-2 border-zinc-900">Dashboard</Link>
              <Link to="/analytics" onClick={() => setMenuOpen(false)} className="block px-4 py-3 text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50">Analytics</Link>
              <Link to="/trades" onClick={() => setMenuOpen(false)} className="block px-4 py-3 text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50">Trades</Link>
              <Link to="/settings" onClick={() => setMenuOpen(false)} className="block px-4 py-3 text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50">Settings</Link>
              <a href="https://qz1czz12.status.cron-job.org/" target="_blank" rel="noopener noreferrer" className="block px-4 py-3 text-sm font-medium text-blue-600 hover:bg-blue-50">System Status</a>
              <button onClick={() => { handleLogout(); setMenuOpen(false); }} className="w-full text-left px-4 py-3 text-sm font-medium text-rose-600 hover:bg-rose-50">Logout</button>
            </div>
          )}
        </div>
      </nav>

      {showDebug && <DebugPanel runRaw={rawRun} tradesRaw={rawTrades} onClose={() => setShowDebug(false)} />}

      <main className="pt-8 px-4 sm:px-6 max-w-7xl mx-auto">
        
        {/* ── HEADER ────────────────────────────────────────────────────────────── */}
        <header className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900">Terminal Overview</h1>
            <p className="text-sm font-medium text-zinc-500 mt-1">Quantitative ETF Signal Generation & Tracking.</p>
          </div>
          {runData?.run_date && (
            <div className="text-sm font-semibold text-zinc-500 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              As of {fmtD(runData.run_date)}
            </div>
          )}
        </header>

        {/* ── KPI GRID ──────────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {kpis.map((k, i) => <MiniStat key={i} {...k} />)}
        </div>

        {/* ── SIGNALS + EXPOSURE ────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          
          {/* Strategy Signals */}
          <div className="lg:col-span-2 p-6 rounded-xl bg-white border border-zinc-200 shadow-sm flex flex-col justify-between">
            <CardHeader icon={<Zap />} title="Active Engine Signals" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 rounded-lg border border-zinc-200 bg-zinc-50">
                <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-widest mb-2">Primary Strategy</div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold tracking-tight text-zinc-900 truncate pr-2">
                    {runData?.last_signal_strategy1 ?? <span className="text-zinc-400 font-medium text-base">N/A</span>}
                  </span>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold rounded-md flex items-center gap-1 uppercase tracking-wider">
                    <Clock className="w-3 h-3" /> {runData?.signal1_days_since ?? 0}d
                  </span>
                </div>
              </div>
              <div className="p-4 rounded-lg border border-zinc-200 bg-zinc-50">
                <div className="text-[11px] font-semibold text-zinc-500 uppercase tracking-widest mb-2">Secondary Strategy</div>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-semibold tracking-tight text-zinc-900 truncate pr-2">
                    {runData?.last_signal_strategy2 ?? <span className="text-zinc-400 font-medium text-base">N/A</span>}
                  </span>
                  {runData?.signal2_days_since != null && (
                    <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold rounded-md flex items-center gap-1 uppercase tracking-wider">
                      <Clock className="w-3 h-3" /> {runData?.signal2_days_since ?? 0}d
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Exposure Donut */}
          <div className="p-6 rounded-xl bg-white border border-zinc-200 shadow-sm flex flex-col">
            <CardHeader icon={<Target />} title="Deployed Capital" />
            {runData?.exposure_pct != null ? (
              <div className="flex-1 flex items-center justify-center">
                <div className="relative w-32 h-32">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#f4f4f5" strokeWidth="4" />
                    <circle cx="18" cy="18" r="15.9155" fill="none" stroke="#10b981" strokeWidth="4"
                      strokeDasharray={`${runData.exposure_pct} 100`} style={{transition:"stroke-dasharray 1s ease"}}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center flex-col gap-0.5">
                    <span className="text-2xl font-semibold tracking-tight text-zinc-900 leading-none tabular-nums">{Number(runData.exposure_pct).toFixed(0)}%</span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-zinc-400 text-sm italic">No data</div>
            )}
          </div>
        </div>

        {/* ── CHARTS ────────────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-xl border border-zinc-200 p-6 shadow-sm overflow-hidden flex flex-col">
            <CardHeader icon={<Activity />} title="Monthly Returns Matrix" />
            <div className="flex-1 w-full overflow-x-auto flex justify-center">
              <MonthlyHeatmap monthlyReturns={runData?.monthly_returns} />
            </div>
          </div>
          <div className="bg-white rounded-xl border border-zinc-200 p-6 shadow-sm flex flex-col">
            <CardHeader icon={<BarChart3 />} title="Yearly Performance" />
            <div className="flex-1">
              <YearlyBarChart yearlyReturns={runData?.yearly_returns} />
            </div>
          </div>
        </div>

        {/* ── TRADES TABLE ──────────────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
          {/* Table Toolbar */}
          <div className="p-4 border-b border-zinc-200 bg-zinc-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-zinc-900">
                <Briefcase className="w-4 h-4 text-zinc-500" />
                <h3 className="text-sm font-semibold">Recent Transactions</h3>
              </div>
              <span className="px-2 py-0.5 bg-zinc-200 text-zinc-600 text-[10px] font-bold rounded-md">
                {filteredSortedTrades.length} Records
              </span>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              {/* Filter Tabs */}
              <div className="flex items-center p-1 bg-zinc-200/50 rounded-lg">
                {["ALL", "BUY", "SELL"].map(f => (
                  <button
                    key={f}
                    onClick={() => setFilterAction(f)}
                    className={`px-3 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all ${
                      filterAction === f ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {/* Search & Sort Actions */}
              <div className="relative flex-1 sm:flex-none sm:w-48">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Symbol..."
                  value={searchSymbol}
                  onChange={(e) => setSearchSymbol(e.target.value)}
                  className="w-full pl-9 pr-3 h-8 text-xs border border-zinc-200 rounded-lg bg-white font-medium focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all"
                />
              </div>

              <select
                value={sortField}
                onChange={e => setSortField(e.target.value)}
                className="h-8 pl-3 pr-8 rounded-lg border border-zinc-200 bg-white text-xs font-semibold text-zinc-700 focus:outline-none focus:ring-2 focus:ring-zinc-900 appearance-none cursor-pointer"
                style={{
                  backgroundImage: "url('data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%2712%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%2352525b stroke-width=%272%27%3E%3Cpath d=%27M6 9l6 6 6-6%27/%3E%3C/svg%3E')",
                  backgroundRepeat: "no-repeat",
                  backgroundPosition: "right 8px center"
                }}
              >
                <option value="trade_date">Sort by Date</option>
                <option value="symbol">Sort by Symbol</option>
                <option value="price">Sort by Price</option>
                <option value="holding_days">Sort by Holding</option>
                <option value="pnl_pct">Sort by P&L %</option>
              </select>

              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  setSortDir(d => d === "asc" ? "desc" : "asc");
                }}
                className="h-8 w-8 shrink-0 flex items-center justify-center rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 transition-colors shadow-sm"
                title={sortDir === "asc" ? "Ascending" : "Descending"}
              >
                {sortDir === "asc" ? (
                  <ArrowUp className="w-4 h-4 min-w-[16px] min-h-[16px]" style={{ stroke: "#09090b", strokeWidth: "2.5px", fill: "none" }} />
                ) : (
                  <ArrowDown className="w-4 h-4 min-w-[16px] min-h-[16px]" style={{ stroke: "#09090b", strokeWidth: "2.5px", fill: "none" }} />
                )}
              </button>

              <button
                onClick={downloadCSV}
                className="h-8 flex items-center gap-1.5 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-semibold transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> Export
              </button>
            </div>
          </div>

          {/* Table Content */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-zinc-50 border-b border-zinc-200">
                <tr>
                  {[
                    { l: "Date", f: "trade_date", a: "" },
                    { l: "Action", f: "action", a: "" },
                    { l: "Symbol", f: "symbol", a: "" },
                    { l: "Price", f: "price", a: "text-right" },
                    { l: "Holding", f: "holding_days", a: "text-right" },
                    { l: "P&L %", f: "pnl_pct", a: "text-right" },
                  ].map(h => (
                    <th
                      key={h.l}
                      className={`py-3 px-4 sm:px-6 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer select-none hover:text-zinc-800 transition-colors ${h.a}`}
                      onClick={() => { setSortField(h.f); setSortDir(d => sortField === h.f ? (d === "asc" ? "desc" : "asc") : "desc"); }}
                    >
                      <div className={`flex items-center gap-1 ${h.a === "text-right" ? "justify-end" : ""}`}>
                        {h.l}
                        {sortField === h.f ? (
                          sortDir === "asc" 
                            ? <ArrowUp className="w-3 h-3" style={{ stroke: "#09090b" }} /> 
                            : <ArrowDown className="w-3 h-3" style={{ stroke: "#09090b" }} />
                        ) : (
                          <span className="w-3 h-3"></span>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-sm">
                {filteredSortedTrades.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-12 text-center text-zinc-400 font-medium">No records match the selected filter.</td>
                  </tr>
                ) : (
                  filteredSortedTrades.map((tr, i) => {
                    const pnl = calcPnLPct(tr);
                    const action = (tr.action ?? "").toString().toUpperCase();
                    return (
                      <tr key={tr.id ?? i} className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50/80 transition-colors">
                        <td className="py-3.5 px-4 sm:px-6 text-zinc-500 font-medium whitespace-nowrap tabular-nums">{fmtD(tr.trade_date)}</td>
                        <td className="py-3.5 px-4 sm:px-6">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wide ${
                            action === "BUY" ? "bg-blue-50 text-blue-700" :
                            action === "SELL" ? "bg-zinc-100 text-zinc-700" :
                            "bg-zinc-100 text-zinc-500"
                          }`}>
                            {action || "—"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 sm:px-6 font-semibold text-zinc-900">{tr.symbol ?? "—"}</td>
                        <td className="py-3.5 px-4 sm:px-6 text-right text-zinc-800 font-medium tabular-nums">
                          {tr.price != null ? `₹${Number(tr.price).toFixed(2)}` : "—"}
                        </td>
                        <td className="py-3.5 px-4 sm:px-6 text-right tabular-nums text-zinc-500 font-medium">
                          {tr.holding_days != null ? `${tr.holding_days}d` : "—"}
                        </td>
                        <td className="py-3.5 px-4 sm:px-6 text-right tabular-nums">
                          {pnl !== null ? (
                            <span className={`font-semibold ${pnl >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                              {pnl > 0 ? "+" : ""}{pnl.toFixed(2)}%
                            </span>
                          ) : (
                            <span className="text-xs text-zinc-400 font-semibold uppercase tracking-widest">Open</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}