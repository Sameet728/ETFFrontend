import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  TrendingUp, Activity, DollarSign, Percent, AlertCircle,
  Briefcase, ArrowUpRight, ArrowDownRight, Calendar,
  BarChart3, Zap, Shield, Target, Menu, X, Bug,
  PieChart, TrendingDown, Clock, Layers, Award, LogOut, LineChart, Wallet
} from "lucide-react";
import api from "../api/strategyApi"; // axios instance with interceptor

// ─── API Functions ──────────────────────────────────────────────────────────
const getLatestRun = () => api.get("/latest-run");
const getTrades = (n = 1000) => api.get(`/trades-history?limit=${n}`);
const getHealth = () => api.get("/health", { timeout: 8000 });
const getLedger = () => api.get("/funding-ledger");

// ─── Robust Date Parser ─────────────────────────────────────────────────────
function parseDate(dateStr) {
  if (!dateStr) return null;
  let d = new Date(dateStr);
  if (!isNaN(d.getTime())) return d;
  const parts = dateStr.split(/[-/]/);
  if (parts.length === 3) {
    d = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
    if (!isNaN(d.getTime())) return d;
    d = new Date(`${parts[2]}-${parts[0]}-${parts[1]}`);
    if (!isNaN(d.getTime())) return d;
  }
  return null;
}

// ─── Normalizers ────────────────────────────────────────────────────────────
function normalizeRun(raw) {
  if (!raw) return null;
  const d = raw.data ?? raw.run ?? raw;
  const pick = (...keys) => {
    for (const k of keys) if (d[k] !== undefined && d[k] !== null) return d[k];
    return null;
  };
  return {
    run_date: pick("run_date", "runDate", "date"),
    // User Metrics
    portfolio_value: pick("user_current_value", "user_total_invested", "final_capital"),
    user_xirr: pick("user_xirr", "user_cagr"),
    user_abs_return: pick("user_abs_return"),
    user_cagr: pick("user_cagr"),
    user_max_dd: pick("user_max_dd"),
    user_start_date: pick("user_start_date"),
    user_yearly_returns: pick("user_yearly_returns"),
    user_monthly_returns: pick("user_monthly_returns"),
    // Global Metrics
    global_cagr: pick("cagr"),
    global_max_dd: pick("max_dd", "max_drawdown"),
    global_start_date: pick("global_start_date", "start_date"),
    global_yearly_returns: pick("yearly_returns", "yearlyReturns"),
    global_monthly_returns: pick("monthly_returns", "monthlyReturns"),
    // Shared
    win_rate: pick("win_rate", "winRate"),
    profit_factor: pick("profit_factor", "profitFactor"),
    exposure_pct: pick("exposure_pct", "exposurePct", "exposure"),
    last_signal_strategy1: pick("last_signal_strategy1", "lastSignalStrategy1", "signal1"),
    last_signal_strategy2: pick("last_signal_strategy2", "lastSignalStrategy2", "signal2"),
    signal1_days_since: pick("signal1_days_since"),
    signal2_days_since: pick("signal2_days_since", "daysSince"),
    _raw: d,
  };
}

function normalizeTrade(t) {
  if (!t) return t;
  const pick = (...keys) => { for (const k of keys) if (t[k] !== undefined && t[k] !== null) return t[k]; };
  return {
    id: pick("id"),
    trade_date: pick("trade_date", "tradeDate", "date"),
    action: pick("action", "type", "side"),
    symbol: pick("symbol", "ticker", "instrument"),
    price: pick("price", "sellPrice"),
    shares: pick("shares", "quantity", "units", "qty"),
    pnl: pick("pnl", "PnL", "profit"),
    holding_days: pick("holding_days", "holdingDays", "days", "duration"),
    buy_price: pick("buy_price", "buyPrice", "entryPrice"),
  };
}

// ─── Flat Heatmap Colours (Broker Style) ────────────────────────────────────
function heatColor(v) {
  if (v === null || v === undefined) return { bg: "#f4f4f5", text: "#a1a1aa" }; 
  if (v === 0) return { bg: "#e4e4e7", text: "#71717a" };
  if (v > 4)   return { bg: "#064e3b", text: "#ecfdf5" }; 
  if (v > 2)   return { bg: "#047857", text: "#ecfdf5" }; 
  if (v > 0.5) return { bg: "#10b981", text: "#ffffff" }; 
  if (v >= 0)  return { bg: "#a7f3d0", text: "#064e3b" }; 
  if (v > -1)  return { bg: "#fecdd3", text: "#881337" }; 
  if (v > -3)  return { bg: "#f43f5e", text: "#ffffff" }; 
  return        { bg: "#be123c", text: "#fff1f2" }; 
}
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

// ─── Capital Growth Journey ──────────────────────────────────────────────────
function CapitalGrowthJourney({ ledger, currentValue }) {
  if (!ledger || ledger.length === 0) return null;
  let totalPrincipal = 0;
  const timeline = ledger.map(item => {
    totalPrincipal += Number(item.amount);
    return { ...item, totalPrincipal };
  });
  const maxVal = Math.max(currentValue || 0, totalPrincipal, 1);
  return (
    <div className="space-y-6">
      {timeline.map((item, idx) => {
        const widthPct = Math.min(Math.max((item.totalPrincipal / maxVal) * 100, 15), 80);
        return (
          <div key={idx}>
            <div className="flex justify-between text-[11px] font-bold mb-2">
              <span className="text-zinc-400 uppercase tracking-widest">{new Date(item.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
              <span className="text-zinc-900">{idx === 0 ? "Initial Deposit" : `Added ₹${Number(item.amount).toLocaleString('en-IN')}`}</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-8 bg-zinc-100 rounded-md flex items-center px-3" style={{ width: `${widthPct}%` }}>
                <span className="text-[10px] font-bold text-zinc-400 uppercase">Principal</span>
              </div>
              <span className="text-sm font-black text-zinc-900">₹{Number(item.totalPrincipal).toLocaleString('en-IN')}</span>
            </div>
          </div>
        );
      })}
      <div className="pt-6 border-t border-zinc-100">
        <div className="flex justify-between text-[11px] font-bold mb-2">
          <span className="text-zinc-400 uppercase">Today</span>
          <span className="text-emerald-600 uppercase">Live Portfolio Value</span>
        </div>
        <div className="flex items-center gap-3">
          <div className="h-10 bg-emerald-50 border border-emerald-100 rounded-md flex items-center px-3" style={{ width: `${Math.min(Math.max((currentValue / maxVal) * 100, 15), 80)}%` }}>
            <span className="text-[10px] font-bold text-emerald-600 uppercase">Market Value</span>
          </div>
          <span className="text-lg font-black text-emerald-600">₹{Number(currentValue).toLocaleString('en-IN')}</span>
        </div>
      </div>
    </div>
  );
}

// ─── Monthly Heatmap ────────────────────────────────────────────────────────
function MonthlyHeatmap({ monthlyReturns }) {
  let structured = {};
  if (!monthlyReturns || typeof monthlyReturns !== "object" || Object.keys(monthlyReturns).length === 0)
    return <div className="h-32 flex items-center justify-center text-zinc-400 text-sm italic">No monthly data available yet.</div>;

  const keys = Object.keys(monthlyReturns);
  const firstVal = monthlyReturns[keys[0]];

  // Bulletproof mapping for varying backend dict orientations
  if (typeof firstVal === "object" && firstVal !== null) {
    const isOuterYear = keys.some(k => Number(k) > 1000);
    if (isOuterYear) {
      Object.entries(monthlyReturns).forEach(([yr, mm]) => {
        structured[yr] = {};
        Object.entries(mm).forEach(([mn, val]) => {
          const mi = Number(mn) - 1;
          structured[yr][mi] = val;
        });
      });
    } else {
      Object.entries(monthlyReturns).forEach(([mn, ym]) => {
        const mi = Number(mn) - 1;
        Object.entries(ym).forEach(([yr, val]) => {
          if (!structured[yr]) structured[yr] = {};
          structured[yr][mi] = val;
        });
      });
    }
  }

  const years = Object.keys(structured).sort((a, b) => Number(a) - Number(b));

  return (
    <div className="overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-zinc-200">
      <div className="flex items-center gap-[2px] mb-2 ml-[44px]">
        {MONTHS.map((m) => (
          <div key={m} className="w-[36px] text-center text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex-shrink-0">
            {m[0]}
          </div>
        ))}
      </div>
      {years.map((yr) => {
        const yd = structured[yr] || {};
        let ytdSum = 1;
        Object.values(yd).forEach(val => { if (val != null) ytdSum *= (1 + (val / 100)); });
        const ytd = (ytdSum - 1) * 100;

        return (
          <div key={yr} className="flex items-center gap-[2px] mb-[2px]">
            <div className="w-[40px] text-right pr-2 text-[11px] font-bold text-zinc-500 flex-shrink-0 tabular-nums">
              {yr}
            </div>
            {MONTHS.map((mn, mi) => {
              const val = yd[mi] ?? null;
              const { bg, text } = heatColor(val);
              return (
                <div
                  key={mi}
                  className="w-[36px] h-[30px] rounded-[4px] flex items-center justify-center text-[10px] font-semibold flex-shrink-0 relative group cursor-default transition-opacity hover:opacity-80"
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
              className="w-[44px] h-[30px] ml-1.5 rounded-[4px] flex items-center justify-center text-[10px] font-bold flex-shrink-0"
              style={{ backgroundColor: heatColor(ytd).bg, color: heatColor(ytd).text }}
            >
              {ytd > 0 ? "+" : ""}{ytd.toFixed(1)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Flat Yearly Bar Chart ──────────────────────────────────────────────────
function YearlyBarChart({ yearlyReturns }) {
  if (!yearlyReturns || !Object.keys(yearlyReturns).length)
    return <div className="h-32 flex items-center justify-center text-zinc-400 text-sm italic">No yearly data available yet.</div>;

  const entries = Object.entries(yearlyReturns).sort((a,b) => Number(a[0]) - Number(b[0]));
  const maxAbs  = Math.max(...entries.map(([,v]) => Math.abs(Number(v))), 1);
  const hasNegative = entries.some(([, v]) => Number(v) < 0);
  const CHART_H = hasNegative ? 240 : 180;

  return (
    <div className="w-full pt-4 pb-1 flex flex-col h-full justify-end">
      <div className="flex items-end justify-around gap-2 px-2" style={{height:`${CHART_H}px`}}>
        {entries.map(([yr, value]) => {
          const v    = Number(value);
          const barH = Math.max(Math.round((Math.abs(v) / maxAbs) * (CHART_H - 40)), 4);
          const pos  = v >= 0;
          return (
            <div key={yr} className="flex flex-col items-center flex-1 h-full group relative">
              <div className="flex flex-col items-center justify-end w-full h-1/2 pb-[1px]">
                {pos && (
                  <>
                    <span className="text-[10px] font-bold text-emerald-600 mb-1 tabular-nums">{v.toFixed(1)}%</span>
                    <div className="w-full max-w-[40px] bg-emerald-500 rounded-t-sm opacity-90 group-hover:opacity-100 transition-opacity" style={{ height: `${barH}px` }} />
                  </>
                )}
              </div>
              <div className="w-full h-[1px] bg-zinc-200 absolute top-1/2 left-0" />
              {hasNegative && (
                <div className="flex flex-col items-center justify-start w-full h-1/2 pt-[1px]">
                  {!pos && (
                    <>
                      <div className="w-full max-w-[40px] bg-rose-500 rounded-b-sm opacity-90 group-hover:opacity-100 transition-opacity" style={{ height: `${barH}px` }} />
                      <span className="text-[10px] font-bold text-rose-600 mt-1 tabular-nums">{v.toFixed(1)}%</span>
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
          <div key={yr} className="flex-1 text-center text-[11px] font-semibold text-zinc-500">{yr}</div>
        ))}
      </div>
    </div>
  );
}

// ─── P&L % Helper ───────────────────────────────────────────────────────────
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

// ─── Advanced Debug Panel ───────────────────────────────────────────────────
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
              <span className="text-zinc-500 mb-2 block">// Full Trade Ledger Response</span>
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
        <span className="text-sm font-semibold tracking-wide text-zinc-900">Compiling Analytics</span>
        <p className="text-[11px] font-medium text-zinc-500 uppercase tracking-widest">Crunching Ledger Data...</p>
      </div>
    </div>
  );
}

// ─── Clean Card Header ──────────────────────────────────────────────────────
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

// ─── Broker-style Mini Stat Card ────────────────────────────────────────────
function MiniStat({ label, value, icon, valueColor = "text-zinc-900" }) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 p-5 shadow-sm flex flex-col justify-between h-full hover:border-zinc-300 transition-colors">
      <div className="flex items-center gap-2 mb-3 text-zinc-500">
        {React.cloneElement(icon, { className: "w-4 h-4" })}
        <span className="text-xs font-medium uppercase tracking-wider">{label}</span>
      </div>
      <div className={`text-2xl font-semibold tracking-tight tabular-nums ${valueColor}`}>
        {value}
      </div>
    </div>
  );
}

// ─── Flat Horizontal Bar Chart ──────────────────────────────────────────────
function HorizontalBarChart({ data, valueKey, labelKey, maxValue }) {
  if (!data || data.length === 0) return <p className="text-zinc-400 text-sm italic py-4">No data</p>;
  const max = maxValue ?? Math.max(...data.map(d => d[valueKey]));
  return (
    <div className="space-y-3">
      {data.map((item, i) => {
        const percent = (item[valueKey] / max) * 100;
        return (
          <div key={i} className="flex items-center gap-3">
            <div className="w-24 text-[11px] font-medium text-zinc-500 truncate">{item[labelKey]}</div>
            <div className="flex-1 h-2.5 bg-zinc-100 rounded-sm overflow-hidden">
              <div
                className="h-full bg-zinc-800 rounded-sm"
                style={{ width: `${percent}%` }}
              />
            </div>
            <div className="w-12 text-right text-[11px] font-medium text-zinc-900 tabular-nums">
              {item[valueKey].toFixed(1)}%
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ─── Flat Donut Chart ───────────────────────────────────────────────────────
function DonutChart({ data, size = 120, thickness = 24 }) {
  if (!data || data.length === 0) return <div className="text-zinc-400 text-sm italic">No data</div>;
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const radius = size / 2 - thickness / 2;
  const center = size / 2;
  let cumulative = 0;

  const colors = ["#10b981", "#f43f5e", "#f59e0b", "#3b82f6", "#8b5cf6", "#6b7280"];

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="transform -rotate-90">
      {data.map((segment, i) => {
        const startAngle = (cumulative / total) * 2 * Math.PI;
        cumulative += segment.value;
        const endAngle = (cumulative / total) * 2 * Math.PI;
        const x1 = center + radius * Math.cos(startAngle);
        const y1 = center + radius * Math.sin(startAngle);
        const x2 = center + radius * Math.cos(endAngle);
        const y2 = center + radius * Math.sin(endAngle);
        const largeArc = segment.value / total > 0.5 ? 1 : 0;
        const pathData = [
          `M ${center} ${center}`,
          `L ${x1} ${y1}`,
          `A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`,
          `Z`,
        ].join(" ");
        return <path key={i} d={pathData} fill={colors[i % colors.length]} stroke="#ffffff" strokeWidth="2" />;
      })}
      <circle cx={center} cy={center} r={radius - thickness} fill="#ffffff" />
    </svg>
  );
}

// ─── Main Analytics Component ────────────────────────────────────────────────
export default function Analytics() {
  const navigate = useNavigate();

  const [runData, setRunData] = useState(null);
  const [trades, setTrades] = useState([]);
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  const [rawRun, setRawRun] = useState(null);
  const [rawTrades, setRawTrades] = useState(null);
  const [activeTab, setActiveTab] = useState("global");

  const handleLogout = () => {
    localStorage.removeItem("etflytics_token");
    navigate("/passcode");
  };

  useEffect(() => {
    (async () => {
      try {
        const [runRes, tradesRes, ledgerRes] = await Promise.all([
          getLatestRun(), 
          getTrades(1000),
          getLedger().catch(() => ({ data: [] }))
        ]);
        setRunData(normalizeRun(runRes.data));
        setRawRun(runRes.data);
        const raw = tradesRes.data;
        const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.trades) ? raw.trades : Array.isArray(raw?.data) ? raw.data : [];
        setTrades(arr.map(normalizeTrade));
        setRawTrades(tradesRes.data);
        setLedger(ledgerRes.data || []);
      } catch (e) {
        setError("Unable to reach the ETFlytics API.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const fmtCurrency = v => v != null ? new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(v) : "—";
  const fmtPct = v => v != null ? `${Number(v).toFixed(2)}%` : "—";
  const fmtNumber = v => v != null ? v.toFixed(2) : "—";
  const fmtD = s => {
    if (!s) return "—";
    try { return new Intl.DateTimeFormat("en-GB",{day:"2-digit",month:"short",year:"numeric"}).format(new Date(s)); } catch { return "—"; }
  };

  // ─── Trade Statistics Calculation ──────────────────────────────────────────
  const tradeStats = useMemo(() => {
    const closedTrades = trades.filter(t => t.action === "SELL" && t.pnl != null);
    const totalTrades = closedTrades.length;
    const winningTrades = closedTrades.filter(t => t.pnl > 0);
    const losingTrades = closedTrades.filter(t => t.pnl < 0);
    const winCount = winningTrades.length;
    const lossCount = losingTrades.length;
    const winRate = totalTrades ? (winCount / totalTrades) * 100 : 0;
    const totalPnl = closedTrades.reduce((sum, t) => sum + t.pnl, 0);
    const avgWin = winCount ? winningTrades.reduce((sum, t) => sum + t.pnl, 0) / winCount : 0;
    const avgLoss = lossCount ? losingTrades.reduce((sum, t) => sum + t.pnl, 0) / lossCount : 0;
    const largestWin = winCount ? Math.max(...winningTrades.map(t => t.pnl)) : 0;
    const largestLoss = lossCount ? Math.min(...losingTrades.map(t => t.pnl)) : 0;
    const profitFactor = lossCount ? (winningTrades.reduce((sum, t) => sum + t.pnl, 0) / Math.abs(losingTrades.reduce((sum, t) => sum + t.pnl, 0))) : winCount ? Infinity : 0;
    const avgHolding = closedTrades.reduce((sum, t) => sum + (t.holding_days || 0), 0) / totalTrades || 0;

    const pnlPcts = closedTrades.map(t => calcPnLPct(t)).filter(p => p !== null);
    const bins = { "< -5%": 0, "-5% to -2%": 0, "-2% to 0%": 0, "0% to 2%": 0, "2% to 5%": 0, "> 5%": 0 };
    pnlPcts.forEach(p => {
      if (p < -5) bins["< -5%"]++;
      else if (p < -2) bins["-5% to -2%"]++;
      else if (p < 0) bins["-2% to 0%"]++;
      else if (p < 2) bins["0% to 2%"]++;
      else if (p < 5) bins["2% to 5%"]++;
      else bins["> 5%"]++;
    });
    const distribution = Object.entries(bins).map(([range, count]) => ({ range, count }));

    const pnlBySymbol = {};
    closedTrades.forEach(t => {
      if (!pnlBySymbol[t.symbol]) pnlBySymbol[t.symbol] = 0;
      pnlBySymbol[t.symbol] += t.pnl;
    });
    const topSymbols = Object.entries(pnlBySymbol)
      .map(([symbol, pnl]) => ({ symbol, pnl }))
      .sort((a, b) => Math.abs(b.pnl) - Math.abs(a.pnl))
      .slice(0, 5);

    return {
      totalTrades, winCount, lossCount, winRate, totalPnl,
      avgWin, avgLoss, largestWin, largestLoss, profitFactor,
      avgHolding, distribution, topSymbols,
    };
  }, [trades]);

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

  const isGlobal = activeTab === "global";
  const d = runData || {};
  const currentCagr = isGlobal ? d.global_cagr : d.user_cagr;
  const currentMaxDd = isGlobal ? d.global_max_dd : d.user_max_dd;
  const currentStart = isGlobal ? d.global_start_date : d.user_start_date;
  const currentMonthly = isGlobal ? d.global_monthly_returns : d.user_monthly_returns;
  const currentYearly = isGlobal ? d.global_yearly_returns : d.user_yearly_returns;

  return (
    <div className="min-h-screen font-sans text-zinc-900 bg-[#FAFAFA] pb-24">

      {/* ── PREMIUM NAVBAR ──────────────────────────────────────────────────────── */}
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

            {/* Desktop Links */}
            <div className="hidden md:flex items-center gap-6">
              <Link to="/dashboard" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors">
                Dashboard
              </Link>
              <div className="relative">
                <Link to="/analytics" className="text-sm font-medium text-zinc-900 transition-colors">
                  Analytics
                </Link>
                <div className="absolute -bottom-[21px] left-0 right-0 h-0.5 bg-zinc-900 rounded-t-full" />
              </div>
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
              <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="block px-4 py-3 text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50">Dashboard</Link>
              <Link to="/analytics" onClick={() => setMenuOpen(false)} className="block px-4 py-3 text-sm font-medium text-zinc-900 bg-zinc-50 border-l-2 border-zinc-900">Analytics</Link>
              <Link to="/trades" onClick={() => setMenuOpen(false)} className="block px-4 py-3 text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50">Trades</Link>
              <Link to="/settings" onClick={() => setMenuOpen(false)} className="block px-4 py-3 text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50">Settings</Link>
              <button onClick={() => { handleLogout(); setMenuOpen(false); }} className="w-full text-left px-4 py-3 text-sm font-medium text-rose-600 hover:bg-rose-50">Logout</button>
            </div>
          )}
        </div>
      </nav>

      {showDebug && <DebugPanel runRaw={rawRun} tradesRaw={rawTrades} onClose={() => setShowDebug(false)} />}

      <main className="pt-8 px-4 sm:px-6 max-w-7xl mx-auto">

        {/* ── HEADER & TOGGLE ────────────────────────────────────────────────────────────── */}
        <header className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 mb-1">Trade Analytics</h1>
            <p className="text-sm text-zinc-500">Tracking parity since {fmtD(currentStart)}</p>
          </div>
          
          <div className="flex items-center bg-zinc-200/60 p-1 rounded-lg self-start">
            <button 
              onClick={() => setActiveTab('global')}
              className={`px-5 py-2 rounded-md text-[10px] font-bold uppercase tracking-widest transition-all ${isGlobal ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'}`}
            >
              Global Engine
            </button>
            <button 
              onClick={() => setActiveTab('user')}
              className={`px-5 py-2 rounded-md text-[10px] font-bold uppercase tracking-widest transition-all ${!isGlobal ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'}`}
            >
              Personal Wallet
            </button>
          </div>
        </header>

        {/* ── KPI GRIDS ─────────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <MiniStat label={isGlobal ? "Algorithm CAGR" : "Personal CAGR"} value={fmtPct(currentCagr)} icon={<TrendingUp />} valueColor="text-emerald-600" />
          <MiniStat label={isGlobal ? "Global Max DD" : "Personal Max DD"} value={fmtPct(currentMaxDd)} icon={<Shield />} valueColor="text-rose-600" />
          <MiniStat label="System Win Rate" value={fmtPct(d.win_rate)} icon={<Target />} />
          <MiniStat label="System Profit Factor" value={fmtNumber(d.profit_factor)} icon={<Activity />} />
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <MiniStat label="Avg Win" value={fmtCurrency(tradeStats.avgWin)} icon={<ArrowUpRight />} valueColor="text-emerald-600" />
          <MiniStat label="Avg Loss" value={fmtCurrency(tradeStats.avgLoss)} icon={<ArrowDownRight />} valueColor="text-rose-600" />
          <MiniStat label="Largest Win" value={fmtCurrency(tradeStats.largestWin)} icon={<Award />} valueColor="text-emerald-600" />
          <MiniStat label="Largest Loss" value={fmtCurrency(tradeStats.largestLoss)} icon={<TrendingDown />} valueColor="text-rose-600" />
        </div>

        {/* ── ACTIVE TARGETS & GROWTH JOURNEY ────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-1 p-6 bg-white border border-zinc-200 rounded-xl shadow-sm flex flex-col">
            <CardHeader icon={<Target />} title="Active Targets" />
            <div className="flex flex-col gap-4 flex-1 justify-center">
              {[
                { label: "Momentum (S1)", val: d.last_signal_strategy1, days: d.signal1_days_since },
                { label: "Monthly (S2)", val: d.last_signal_strategy2, days: d.signal2_days_since }
              ].map((s, i) => (
                <div key={i} className="p-4 bg-zinc-50 rounded-lg border border-zinc-100 flex justify-between items-center">
                  <div>
                    <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-widest mb-1">{s.label}</p>
                    <p className="text-lg font-bold text-zinc-900 tracking-tight">{s.val || "—"}</p>
                  </div>
                  <div className="flex items-center gap-1 px-2 py-1 bg-emerald-100 text-emerald-700 rounded text-[9px] font-bold">
                    <Clock className="w-3 h-3" /> {s.days ?? 0}D
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="lg:col-span-2 p-6 bg-white border border-zinc-200 rounded-xl shadow-sm">
            <CardHeader icon={<Wallet />} title="Capital Growth Journey" />
            {isGlobal ? (
              <div className="h-40 flex items-center justify-center text-zinc-400 text-xs font-semibold italic border border-dashed border-zinc-200 rounded-lg uppercase tracking-widest">
                Select Personal Wallet to view ledger
              </div>
            ) : ledger.length > 0 ? (
              <CapitalGrowthJourney ledger={ledger} currentValue={d.portfolio_value} />
            ) : (
              <div className="h-40 flex items-center justify-center text-zinc-400 text-xs font-semibold italic border border-dashed border-zinc-200 rounded-lg uppercase tracking-widest">
                No deposit data found.
              </div>
            )}
          </div>
        </div>

        {/* ── CHARTS ───────────────────────────────────────────────────────────── */}
        <div className={`grid grid-cols-1 ${!isGlobal ? 'xl:grid-cols-2' : ''} gap-6 mb-8`}>
          {!isGlobal && (
            <div className="bg-white rounded-xl border border-zinc-200 p-6 shadow-sm overflow-hidden flex flex-col">
              <CardHeader icon={<Activity />} title="Monthly Returns Matrix" />
              <div className="flex-1 overflow-x-auto">
                <MonthlyHeatmap monthlyReturns={currentMonthly} />
              </div>
            </div>
          )}
          <div className="bg-white rounded-xl border border-zinc-200 p-6 shadow-sm flex flex-col">
            <CardHeader icon={<BarChart3 />} title="Yearly Performance" />
            <div className="flex-1">
              <YearlyBarChart yearlyReturns={currentYearly} />
            </div>
          </div>
        </div>

        {/* ── CHARTS GRID ───────────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">

          {/* Win/Loss Distribution */}
          <div className="bg-white rounded-xl border border-zinc-200 p-6 shadow-sm">
            <CardHeader icon={<PieChart />} title="Win / Loss Breakdown" badge={`${tradeStats.winCount} Wins`} />
            <div className="flex flex-col sm:flex-row items-center justify-center gap-8 mt-2">
              <DonutChart data={[{ label: "Wins", value: tradeStats.winCount }, { label: "Losses", value: tradeStats.lossCount }]} size={140} thickness={20} />
              <div className="space-y-3 w-full sm:w-auto min-w-[160px]">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
                    <span className="text-sm font-medium text-zinc-600">Wins ({tradeStats.winCount})</span>
                  </div>
                  <span className="text-sm font-semibold text-zinc-900 tabular-nums">{fmtPct(tradeStats.winRate)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
                    <span className="text-sm font-medium text-zinc-600">Losses ({tradeStats.lossCount})</span>
                  </div>
                  <span className="text-sm font-semibold text-zinc-900 tabular-nums">{fmtPct(100 - tradeStats.winRate)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* P&L Distribution */}
          <div className="bg-white rounded-xl border border-zinc-200 p-6 shadow-sm">
            <CardHeader icon={<BarChart3 />} title="P&L (%) Distribution" />
            <HorizontalBarChart 
              data={tradeStats.distribution.map(d => ({ label: d.range, value: d.count }))} 
              valueKey="value" 
              labelKey="label" 
              maxValue={Math.max(...tradeStats.distribution.map(d => d.count))} 
            />
          </div>

          {/* Top Symbols */}
          <div className="bg-white rounded-xl border border-zinc-200 p-6 shadow-sm flex flex-col">
            <CardHeader icon={<Layers />} title="Top Instruments by Realized P&L" />
            <div className="space-y-1 flex-1">
              {tradeStats.topSymbols.map((item, i) => (
                <div key={i} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-zinc-50 transition-colors border border-transparent hover:border-zinc-100">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-zinc-900">{item.symbol}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-medium ${item.pnl >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                      {item.pnl >= 0 ? "Profit" : "Loss"}
                    </span>
                  </div>
                  <span className={`text-sm font-semibold tabular-nums ${item.pnl >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                    {fmtCurrency(item.pnl)}
                  </span>
                </div>
              ))}
              {tradeStats.topSymbols.length === 0 && <p className="text-zinc-400 text-sm italic py-4">No data</p>}
            </div>
          </div>

          {/* Holding Period */}
          <div className="bg-white rounded-xl border border-zinc-200 p-6 shadow-sm flex flex-col">
            <CardHeader icon={<Clock />} title="Holding Period Analysis" />
            <div className="flex flex-col sm:flex-row items-center gap-6 mt-2 flex-1">
              <div className="flex flex-col items-center justify-center sm:border-r border-zinc-200 sm:pr-6 shrink-0">
                <span className="text-4xl font-semibold text-zinc-900 tabular-nums">{Math.round(tradeStats.avgHolding)}</span>
                <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wide mt-1 text-center">Avg Days<br/>Held</span>
              </div>
              <div className="flex-1 w-full space-y-3">
                <div className="flex justify-between text-xs font-medium text-zinc-500 px-1">
                  <span>0-5d</span>
                  <span>6-15d</span>
                  <span>16-30d</span>
                  <span>30d+</span>
                </div>
                <div className="flex h-3 gap-1 rounded-sm overflow-hidden bg-zinc-100">
                  {(() => {
                    const closed = trades.filter(t => t.action === "SELL" && t.holding_days != null);
                    const bins = [0,0,0,0];
                    closed.forEach(t => {
                      if (t.holding_days <= 5) bins[0]++;
                      else if (t.holding_days <= 15) bins[1]++;
                      else if (t.holding_days <= 30) bins[2]++;
                      else bins[3]++;
                    });
                    const total = bins.reduce((a,b) => a+b, 0);
                    const binColors = ["bg-zinc-300", "bg-zinc-500", "bg-zinc-700", "bg-zinc-900"];
                    return bins.map((b, i) => (
                      <div
                        key={i}
                        className={`h-full ${binColors[i]} transition-opacity hover:opacity-80`}
                        style={{ width: total ? `${(b/total)*100}%` : 0 }}
                        title={`${b} Trades`}
                      />
                    ));
                  })()}
                </div>
              </div>
            </div>
          </div>
          
        </div>

      </main>
    </div>
  );
}