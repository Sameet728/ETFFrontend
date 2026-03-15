import React, { useState, useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  DollarSign, Percent, AlertCircle, Briefcase, Calendar, Target,
  Menu, X, Bug, Download, ArrowUp, ArrowDown, Search, LogOut,
  LineChart, ArrowUpRight, ArrowDownRight, Wallet, History, ArrowRightLeft
} from "lucide-react";
import api from "../api/strategyApi"; 

// ─── API Functions ──────────────────────────────────────────────────────────
const getTrades = (n = 1000) => api.get(`/trades-history?limit=${n}`);
const getLedger = () => api.get("/funding-ledger");
const getHealth = () => api.get("/health", { timeout: 8000 });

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

// ─── Normalizer ─────────────────────────────────────────────────────────────
function normalizeTrade(t) {
  if (!t) return t;
  const pick = (...keys) => { for (const k of keys) if (t[k] !== undefined && t[k] !== null) return t[k]; };
  return {
    id: pick("id"),
    trade_date: pick("trade_date","tradeDate","date","createdAt","created_at"),
    action: pick("action","type","side"),
    symbol: pick("symbol","ticker","instrument"),
    price: pick("price","sellPrice","sell_price","exitPrice","exit_price"),
    shares: pick("shares","quantity","units","qty"),
    pnl: pick("pnl","PnL","profit","profitLoss","profit_loss"),
    holding_days: pick("holding_days","holdingDays","days","duration"),
    buy_price: pick("buy_price","buyPrice","entryPrice","entry_price","purchasePrice"),
  };
}

// ─── Formatters ─────────────────────────────────────────────────────────────
function safeCsvDate(dateStr) {
  if (!dateStr) return "";
  try { return new Intl.DateTimeFormat("en-GB").format(new Date(dateStr)); } 
  catch { return ""; }
}
const fmtCurrency = (v) => v != null ? `₹${Number(v).toLocaleString('en-IN', { maximumFractionDigits: 2 })}` : "—";
const fmtPct = (v) => v != null ? `${v > 0 ? '+' : ''}${Number(v).toFixed(2)}%` : "—";
const fmtDate = (s) => {
  if (!s) return "—";
  try { return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(s)); } 
  catch { return "—"; }
};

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

// ─── Mini Stat Card ─────────────────────────────────────────────────────────
function MiniStat({ label, value, icon, valueColor = "text-zinc-900" }) {
  return (
    <div className="bg-white rounded-xl border border-zinc-200 p-5 shadow-sm flex flex-col justify-between h-full">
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

// ─── Advanced Debug Panel ───────────────────────────────────────────────────
function DebugPanel({ tradesRaw, onClose }) {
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
        
        <div className="flex-1 overflow-auto p-5 font-mono text-[13px] leading-relaxed text-zinc-300">
          <div className="mb-4">
            <span className="text-emerald-400">➜</span> <span className="text-blue-400">~</span> <span className="text-white">GET /api/v1/trades-history</span>
            <br />
            <span className="text-zinc-500">Status: 200 OK | Type: application/json</span>
          </div>
          <div className="pl-4 border-l border-zinc-800">
            <span className="text-zinc-500">// Response Payload</span>
            <pre className="mt-2 text-emerald-300 overflow-x-auto">
              {JSON.stringify(tradesRaw, null, 2)}
            </pre>
          </div>
          <div className="mt-4 text-zinc-500 animate-pulse">_</div>
        </div>
      </div>
    </div>
  );
}

// ─── Loading Animation ──────────────────────────────────────────────────────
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
        <p className="text-[11px] font-medium text-zinc-500 uppercase tracking-widest">Fetching Ledgers...</p>
      </div>
    </div>
  );
}

// ─── Main Ledger Component ──────────────────────────────────────────────────
export default function Trades() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [showDebug, setShowDebug] = useState(false);
  
  // Ledger Type Toggle: 'trades' | 'funding'
  const [ledgerType, setLedgerType] = useState('trades');

  // Trade State
  const [trades, setTrades] = useState([]);
  const [rawTrades, setRawTrades] = useState(null);
  const [filterAction, setFilterAction] = useState("ALL");
  const [searchSymbol, setSearchSymbol] = useState("");
  const [sortField, setSortField] = useState("trade_date");
  const [sortDir, setSortDir] = useState("desc");

  // Funding State
  const [funding, setFunding] = useState([]);
  const [fundSortField, setFundSortField] = useState("date");
  const [fundSortDir, setFundSortDir] = useState("desc");

  const handleLogout = () => {
    localStorage.removeItem("etflytics_token");
    navigate("/passcode");
  };

  useEffect(() => {
    (async () => {
      try {
        const [tradesRes, fundingRes] = await Promise.all([
          getTrades(1000),
          getLedger().catch(() => ({ data: [] }))
        ]);
        
        // Setup Trades
        const raw = tradesRes.data;
        const arr = Array.isArray(raw) ? raw : Array.isArray(raw?.trades) ? raw.trades : Array.isArray(raw?.data) ? raw.data : [];
        setTrades(arr.map(normalizeTrade));
        setRawTrades(arr);

        // Setup Funding
        setFunding(fundingRes.data || []);
      } catch (e) {
        setError("Unable to fetch ledger data.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // ─── TRADE STATISTICS & FILTERING ─────────────────────────────────────────
  const stats = useMemo(() => {
    const closedTrades = trades.filter(t => t.action === "SELL" && t.pnl != null);
    const totalTrades = closedTrades.length;
    const winningTrades = closedTrades.filter(t => t.pnl > 0);
    const winRate = totalTrades ? (winningTrades.length / totalTrades) * 100 : 0;
    const totalPnl = closedTrades.reduce((sum, t) => sum + t.pnl, 0);
    const avgHolding = closedTrades.reduce((sum, t) => sum + (t.holding_days || 0), 0) / totalTrades || 0;
    return { totalTrades, winRate, totalPnl, avgHolding };
  }, [trades]);

  const filteredSortedTrades = useMemo(() => {
    let result = [...trades];
    if (filterAction !== "ALL") result = result.filter(t => (t.action ?? "").toUpperCase() === filterAction);
    if (searchSymbol.trim()) result = result.filter(t => t.symbol?.toLowerCase().includes(searchSymbol.toLowerCase()));
    
    result = result.map(t => ({ ...t, _pnlPct: calcPnLPct(t) }));

    result.sort((a, b) => {
      let av, bv;
      if (sortField === "trade_date") {
        av = parseDate(a.trade_date)?.getTime() ?? 0;
        bv = parseDate(b.trade_date)?.getTime() ?? 0;
      } else if (sortField === "pnl_pct") {
        av = a._pnlPct ?? -Infinity;
        bv = b._pnlPct ?? -Infinity;
      } else if (["price", "shares", "holding_days", "pnl"].includes(sortField)) {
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

  // ─── FUNDING FILTERING & SORTING ──────────────────────────────────────────
  const sortedFunding = useMemo(() => {
    let result = [...funding];
    result.sort((a, b) => {
      let av, bv;
      if (fundSortField === "date") {
        av = parseDate(a.date)?.getTime() ?? 0;
        bv = parseDate(b.date)?.getTime() ?? 0;
      } else if (fundSortField === "amount") {
        av = Number(a.amount ?? 0);
        bv = Number(b.amount ?? 0);
      } else {
        av = (a.note ?? "").toString().toLowerCase();
        bv = (b.note ?? "").toString().toLowerCase();
      }
      if (av < bv) return fundSortDir === "asc" ? -1 : 1;
      if (av > bv) return fundSortDir === "asc" ? 1 : -1;
      return 0;
    });
    return result;
  }, [funding, fundSortField, fundSortDir]);


  // ─── DYNAMIC CSV EXPORT ───────────────────────────────────────────────────
  const downloadCSV = () => {
    let lines = [];
    let filename = "";

    if (ledgerType === 'trades') {
      const headers = ["Date", "Action", "Symbol", "Price", "Qty", "Holding Days", "Buy Price", "P&L", "P&L %"];
      const escape = v => (v == null ? "" : `"${String(v).replace(/"/g, "\"\"")}"`);
      lines = [
        headers.join(","),
        ...filteredSortedTrades.map(t => {
          const pct = calcPnLPct(t);
          return [
            escape(safeCsvDate(t.trade_date)), escape(t.action), escape(t.symbol), escape(t.price),
            escape(t.shares), escape(t.holding_days), escape(t.buy_price), escape(t.pnl),
            escape(pct != null ? pct.toFixed(2) + "%" : "")
          ].join(",");
        })
      ];
      filename = `etflytics_trades_${new Date().toISOString().slice(0,10)}.csv`;
    } else {
      const headers = ["Date", "Type", "Amount", "Note"];
      const escape = v => (v == null ? "" : `"${String(v).replace(/"/g, "\"\"")}"`);
      lines = [
        headers.join(","),
        ...sortedFunding.map(f => {
          const isDeposit = Number(f.amount) >= 0;
          return [
            escape(safeCsvDate(f.date)), escape(isDeposit ? "DEPOSIT" : "WITHDRAWAL"), escape(Math.abs(f.amount)), escape(f.note || "Manual Entry")
          ].join(",");
        })
      ];
      filename = `etflytics_funding_${new Date().toISOString().slice(0,10)}.csv`;
    }
    
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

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
    <div className="min-h-screen font-sans text-zinc-900 bg-[#FAFAFA] pb-24">

      {/* ── PREMIUM NAVBAR ──────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 left-0 right-0 z-50 bg-white/70 backdrop-blur-md border-b border-zinc-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="h-16 flex items-center justify-between gap-4">
            
            <div className="flex items-center gap-2 flex-shrink-0 cursor-pointer" onClick={() => navigate('/dashboard')}>
              <div className="bg-zinc-900 p-1.5 rounded-lg">
                <LineChart className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight text-zinc-900">ETFlytics</span>
            </div>

            <div className="hidden md:flex items-center gap-6">
              <Link to="/dashboard" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors">Dashboard</Link>
              <Link to="/analytics" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors">Analytics</Link>
              <div className="relative">
                <Link to="/trades" className="text-sm font-medium text-zinc-900 transition-colors">Ledger</Link>
                <div className="absolute -bottom-[21px] left-0 right-0 h-0.5 bg-zinc-900 rounded-t-full" />
              </div>
              <Link to="/settings" className="text-sm font-medium text-zinc-500 hover:text-zinc-900 transition-colors">Settings</Link>
            </div>

            <div className="flex items-center gap-3">
              <HealthDot />
              <button type="button" onClick={() => setShowDebug(true)} className="hidden sm:flex items-center justify-center w-9 h-9 rounded-md bg-zinc-100 hover:bg-zinc-200 transition-colors">
                <Bug className="w-5 h-5 min-w-[20px] min-h-[20px]" style={{ stroke: "#09090b", strokeWidth: "2.2px", fill: "none" }} />
              </button>
              <div className="w-px h-5 bg-zinc-300 hidden sm:block"></div>
              <button type="button" onClick={handleLogout} className="hidden sm:flex items-center justify-center w-9 h-9 rounded-md bg-zinc-100 hover:bg-zinc-200 transition-colors">
                <LogOut className="w-5 h-5 min-w-[20px] min-h-[20px]" style={{ stroke: "#09090b", strokeWidth: "2.2px", fill: "none" }} />
              </button>
              <button type="button" onClick={() => setMenuOpen(o => !o)} className="md:hidden shrink-0 flex items-center justify-center w-9 h-9 rounded-md bg-zinc-100 hover:bg-zinc-200 transition-all">
                {menuOpen ? <X className="w-5 h-5 min-w-[20px] min-h-[20px]" style={{ stroke: "#09090b", strokeWidth: "2.2px", fill: "none" }} /> : <Menu className="w-5 h-5 min-w-[20px] min-h-[20px]" style={{ stroke: "#09090b", strokeWidth: "2.2px", fill: "none" }} />}
              </button>
            </div>
          </div>

          {menuOpen && (
            <div className="md:hidden border-t border-zinc-100 py-2 space-y-1 bg-white">
              <Link to="/dashboard" onClick={() => setMenuOpen(false)} className="block px-4 py-3 text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50">Dashboard</Link>
              <Link to="/analytics" onClick={() => setMenuOpen(false)} className="block px-4 py-3 text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50">Analytics</Link>
              <Link to="/trades" onClick={() => setMenuOpen(false)} className="block px-4 py-3 text-sm font-medium text-zinc-900 bg-zinc-50 border-l-2 border-zinc-900">Ledger</Link>
              <Link to="/settings" onClick={() => setMenuOpen(false)} className="block px-4 py-3 text-sm font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50">Settings</Link>
              <button onClick={() => { handleLogout(); setMenuOpen(false); }} className="w-full text-left px-4 py-3 text-sm font-medium text-rose-600 hover:bg-rose-50">Logout</button>
            </div>
          )}
        </div>
      </nav>

      {showDebug && <DebugPanel tradesRaw={rawTrades} onClose={() => setShowDebug(false)} />}

      <main className="pt-8 px-4 sm:px-6 max-w-7xl mx-auto">

        {/* ── HEADER ────────────────────────────────────────────────────────────── */}
        <header className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900">Account Ledgers</h1>
            <p className="text-sm text-zinc-500 mt-1">Review execution history and capital transactions.</p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
            {/* LEDGER TOGGLE */}
            <div className="flex items-center bg-zinc-200/60 p-1 rounded-lg w-full sm:w-auto">
              <button 
                onClick={() => setLedgerType('trades')}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-md text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${ledgerType === 'trades' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'}`}
              >
                <History className="w-3.5 h-3.5" /> Trades
              </button>
              <button 
                onClick={() => setLedgerType('funding')}
                className={`flex-1 sm:flex-none px-4 py-2 rounded-md text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-2 ${ledgerType === 'funding' ? 'bg-white text-zinc-900 shadow-sm' : 'text-zinc-500 hover:text-zinc-900'}`}
              >
                <ArrowRightLeft className="w-3.5 h-3.5" /> Funding
              </button>
            </div>

            <button
              onClick={downloadCSV}
              className="flex items-center justify-center gap-2 px-4 py-2 h-9 bg-zinc-900 hover:bg-zinc-800 text-white text-sm font-medium rounded-lg transition-colors w-full sm:w-auto"
            >
              <Download className="w-4 h-4" /> Export
            </button>
          </div>
        </header>

        {/* ── STATS ROW (Only for Trades Tab) ───────────────────────────────────── */}
        {ledgerType === 'trades' && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <MiniStat label="Closed Positions" value={stats.totalTrades} icon={<Briefcase />} />
            <MiniStat label="Win Rate" value={fmtPct(stats.winRate)} icon={<Target />} />
            <MiniStat label="Realized P&L" value={fmtCurrency(stats.totalPnl)} icon={<DollarSign />} valueColor={stats.totalPnl >= 0 ? "text-emerald-600" : "text-rose-600"} />
            <MiniStat label="Avg Duration" value={`${Math.round(stats.avgHolding)}d`} icon={<Calendar />} />
          </div>
        )}

        {/* ── DATA TABLE ────────────────────────────────────────────────────────── */}
        <div className="bg-white rounded-xl border border-zinc-200 shadow-sm overflow-hidden">
          
          {/* Trades Toolbar */}
          {ledgerType === 'trades' && (
            <div className="bg-white border-b border-zinc-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center p-1 bg-zinc-100/80 rounded-lg w-fit">
                {["ALL", "BUY", "SELL"].map(f => (
                  <button
                    key={f}
                    onClick={() => setFilterAction(f)}
                    className={`px-4 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wide transition-all ${
                      filterAction === f ? "bg-white text-zinc-900 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search instrument..."
                    value={searchSymbol}
                    onChange={(e) => setSearchSymbol(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-sm border border-zinc-200 rounded-lg bg-zinc-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900 transition-all"
                  />
                </div>
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); setSortDir(d => d === "asc" ? "desc" : "asc"); }}
                  className="h-9 w-9 shrink-0 flex items-center justify-center rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 transition-colors shadow-sm"
                >
                  {sortDir === "asc" ? <ArrowUp className="w-4 h-4" /> : <ArrowDown className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-zinc-50/50 border-b border-zinc-200">
                {ledgerType === 'trades' ? (
                  <tr>
                    {[
                      { label: "Date", field: "trade_date" },
                      { label: "Symbol", field: "symbol" },
                      { label: "Type", field: "action" },
                      { label: "Avg. Price", field: "price", align: "right" },
                      { label: "Qty", field: "shares", align: "right" },
                      { label: "P&L", field: "pnl", align: "right" },
                      { label: "P&L %", field: "pnl_pct", align: "right" },
                      { label: "Holding", field: "holding_days", align: "right" },
                    ].map(col => (
                      <th
                        key={col.field}
                        className={`py-3.5 px-4 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer select-none hover:text-zinc-800 transition-colors ${col.align === "right" ? "text-right" : ""}`}
                        onClick={() => { setSortField(col.field); setSortDir(d => sortField === col.field ? (d === "asc" ? "desc" : "asc") : "desc"); }}
                      >
                        <div className={`flex items-center gap-1 ${col.align === "right" ? "justify-end" : ""}`}>
                          {col.label}
                          {sortField === col.field ? (sortDir === "asc" ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <span className="w-3 h-3" />}
                        </div>
                      </th>
                    ))}
                  </tr>
                ) : (
                  <tr>
                    {[
                      { label: "Date", field: "date" },
                      { label: "Type", field: "type" },
                      { label: "Note", field: "note" },
                      { label: "Amount", field: "amount", align: "right" }
                    ].map(col => (
                      <th
                        key={col.field}
                        className={`py-3.5 px-4 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider cursor-pointer select-none hover:text-zinc-800 transition-colors ${col.align === "right" ? "text-right" : ""}`}
                        onClick={() => { setFundSortField(col.field); setFundSortDir(d => fundSortField === col.field ? (d === "asc" ? "desc" : "asc") : "desc"); }}
                      >
                        <div className={`flex items-center gap-1 ${col.align === "right" ? "justify-end" : ""}`}>
                          {col.label}
                          {fundSortField === col.field ? (fundSortDir === "asc" ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />) : <span className="w-3 h-3" />}
                        </div>
                      </th>
                    ))}
                  </tr>
                )}
              </thead>
              
              <tbody className="text-sm">
                {ledgerType === 'trades' ? (
                  filteredSortedTrades.length === 0 ? (
                    <tr><td colSpan="8" className="py-16 text-center text-zinc-400 font-medium">No matching records found.</td></tr>
                  ) : (
                    filteredSortedTrades.map((trade, idx) => {
                      const pnlPct = calcPnLPct(trade);
                      const action = (trade.action ?? "").toUpperCase();
                      return (
                        <tr key={trade.id ?? idx} className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50/80 transition-colors group">
                          <td className="py-3 px-4 text-zinc-600 whitespace-nowrap tabular-nums">{fmtDate(trade.trade_date)}</td>
                          <td className="py-3 px-4 font-semibold text-zinc-900">{trade.symbol ?? "—"}</td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wide ${action === "BUY" ? "bg-blue-50 text-blue-700" : "bg-zinc-100 text-zinc-700"}`}>
                              {action || "—"}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums font-medium text-zinc-800">{trade.price != null ? `₹${Number(trade.price).toFixed(2)}` : "—"}</td>
                          <td className="py-3 px-4 text-right tabular-nums text-zinc-600">{trade.shares ?? "—"}</td>
                          <td className="py-3 px-4 text-right tabular-nums">
                            {trade.pnl != null ? (
                              <span className={`font-medium ${trade.pnl >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                                {trade.pnl > 0 ? '+' : ''}{fmtCurrency(trade.pnl)}
                              </span>
                            ) : <span className="text-zinc-300">—</span>}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums">
                            {pnlPct != null ? (
                              <span className={`font-medium ${pnlPct >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                                {pnlPct > 0 ? "+" : ""}{pnlPct.toFixed(2)}%
                              </span>
                            ) : <span className="text-xs text-zinc-400 font-medium">Open</span>}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-zinc-500">{trade.holding_days != null ? `${trade.holding_days}d` : "—"}</td>
                        </tr>
                      );
                    })
                  )
                ) : (
                  sortedFunding.length === 0 ? (
                    <tr><td colSpan="4" className="py-16 text-center text-zinc-400 font-medium">No funding history found.</td></tr>
                  ) : (
                    sortedFunding.map((fund, idx) => {
                      const isDeposit = Number(fund.amount) >= 0;
                      return (
                        <tr key={fund.id ?? idx} className="border-b border-zinc-100 last:border-0 hover:bg-zinc-50/80 transition-colors group">
                          <td className="py-4 px-4 text-zinc-600 whitespace-nowrap tabular-nums">{fmtDate(fund.date)}</td>
                          <td className="py-4 px-4">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wide ${isDeposit ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>
                              {isDeposit ? "DEPOSIT" : "WITHDRAWAL"}
                            </span>
                          </td>
                          <td className="py-4 px-4 font-medium text-zinc-700">{fund.note || "Manual Entry"}</td>
                          <td className={`py-4 px-4 text-right tabular-nums font-bold ${isDeposit ? "text-emerald-600" : "text-rose-600"}`}>
                            {isDeposit ? "+" : "-"}{fmtCurrency(Math.abs(fund.amount))}
                          </td>
                        </tr>
                      );
                    })
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}