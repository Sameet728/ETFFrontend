import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Check,
  Loader2,
  Zap,
  ArrowRight,
  TrendingUp,
  Activity,
  Calendar,
  LifeBuoy,
  LogOut
} from "lucide-react";

// Helper to load the Razorpay script dynamically
const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export default function SubscribePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // =====================================================
  // 🛡️ RECOVERY FAILSAFE: Check for interrupted verifications
  // =====================================================
  useEffect(() => {
    const recoverPendingPayment = async () => {
      const pendingStr = localStorage.getItem("pending_verification");
      if (!pendingStr) return;

      console.log("🔄 Recovering interrupted payment verification...");
      setLoading(true);
      
      try {
        const pendingData = JSON.parse(pendingStr);
        const token = localStorage.getItem("etflytics_token");
        const userStr = localStorage.getItem("etflytics_user");
        const user = userStr ? JSON.parse(userStr) : null;

        if (!token || !user) {
          localStorage.removeItem("pending_verification");
          return;
        }

        const verifyResponse = await fetch(
          "https://etf-public.onrender.com/api/payment/verify",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(pendingData),
          }
        );

        if (verifyResponse.ok) {
          if (user) {
            user.isSubscribed = true;
            localStorage.setItem("etflytics_user", JSON.stringify(user));
          }
          localStorage.removeItem("pending_verification");
          navigate("/dashboard", { replace: true });
        }
      } catch (err) {
        console.error("Recovery verification failed", err);
      } finally {
        setLoading(false);
      }
    };

    recoverPendingPayment();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("etflytics_token");
    localStorage.removeItem("etflytics_user");
    navigate("/passcode");
  };

  const handleSubscribe = async () => {
    setError("");
    setLoading(true);

    try {
      const res = await loadRazorpayScript();
      if (!res) {
        setError("Razorpay SDK failed to load. Are you online?");
        setLoading(false);
        return;
      }

      const token = localStorage.getItem("etflytics_token");
      const userStr = localStorage.getItem("etflytics_user");
      const user = userStr ? JSON.parse(userStr) : { email: "user@example.com" };

      const orderResponse = await fetch(
        "https://etf-public.onrender.com/api/payment/create-order",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const orderData = await orderResponse.json();

      if (!orderResponse.ok || !orderData.id) {
        setError("Failed to initialize payment.");
        setLoading(false);
        return;
      }

      const options = {
        key: import.meta.env.VITE_RAZORPAY_KEY, 
        amount: orderData.amount,
        currency: orderData.currency,
        name: "ETFlytics Pro",
        description: "1 Month algorithmic trading access",
        order_id: orderData.id,
        theme: {
          color: "#4f46e5", // Indigo-600
        },
        prefill: {
          email: user.email,
        },
        handler: async function (response) {
          try {
            const verificationPayload = {
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
            };

            localStorage.setItem("pending_verification", JSON.stringify(verificationPayload));

            const verifyResponse = await fetch(
              "https://etf-public.onrender.com/api/payment/verify",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify(verificationPayload),
              }
            );

            const verifyData = await verifyResponse.json();

            if (verifyResponse.ok) {
              if (user) {
                user.isSubscribed = true;
                localStorage.setItem("etflytics_user", JSON.stringify(user));
              }
              
              localStorage.removeItem("pending_verification");
              navigate("/dashboard", { replace: true });
            } else {
              setError(verifyData.error || "Payment verification failed.");
            }
          } catch (err) {
            setError("Error verifying payment. Refreshing the page may recover it.");
          } finally {
            setLoading(false);
          }
        },
      };

      const paymentObject = new window.Razorpay(options);
      paymentObject.open();

      paymentObject.on("payment.failed", function () {
        setError("Payment failed. If money was deducted, contact support.");
        setLoading(false);
      });

    } catch (err) {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  const benefits = [
    {
      title: "Algorithmic ETF Rotation",
      desc: "System automatically rotates between ETFs based on mathematical momentum."
    },
    {
      title: "Daily Trade Signals",
      desc: "Receive exact entry and exit signals generated by quantitative models."
    },
    {
      title: "Portfolio Analytics",
      desc: "Track live XIRR, CAGR, and historical drawdown in real-time."
    },
    {
      title: "Email & Push Alerts",
      desc: "Get instant notifications the second a new trade is generated."
    }
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 relative flex flex-col items-center selection:bg-indigo-100 selection:text-indigo-900 font-sans">
      
      {/* Top Navigation Bar */}
      <div className="w-full max-w-[1200px] flex justify-end p-6 absolute top-0 z-50">
        <button 
          onClick={handleLogout}
          className="flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-900 transition-colors"
        >
          Sign Out <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* Decorative Background Elements */}
      <div className="absolute top-0 inset-x-0 h-[500px] bg-gradient-to-b from-indigo-50/80 to-transparent pointer-events-none"></div>

      {/* Main Content Area */}
      <div className="relative z-10 w-full max-w-[1100px] flex flex-col lg:flex-row items-center justify-between gap-12 lg:gap-16 px-6 pt-24 pb-12 mt-8 lg:mt-16">
        
        {/* LEFT COLUMN: Value Proposition */}
        <div className="flex-1 w-full max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-indigo-600 text-xs font-bold uppercase tracking-widest mb-8 shadow-sm">
            <Zap className="w-3.5 h-3.5 fill-indigo-600" /> ETFlytics Pro
          </div>

          <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.15] text-slate-900 mb-6">
            Institutional algorithms.
            <br className="hidden lg:block" />
            <span className="text-slate-500 font-medium">Retail simplicity.</span>
          </h1>

          <p className="text-lg text-slate-600 mb-10 leading-relaxed">
            Automate your ETF rotation, protect your capital from market drawdowns, and execute trades with mathematical precision.
          </p>

          {/* Performance Proof Section */}
          <div className="grid grid-cols-3 gap-6 mb-12 py-8 border-y border-slate-200">
            <div>
              <div className="flex items-center gap-1.5 text-slate-500 mb-2">
                <TrendingUp className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-bold uppercase tracking-wider">Strategy CAGR</span>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">30.0%</p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-slate-500 mb-2">
                <Activity className="w-4 h-4 text-rose-600" />
                <span className="text-xs font-bold uppercase tracking-wider">Max Drawdown</span>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">-9.0%</p>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-slate-500 mb-2">
                <Calendar className="w-4 h-4 text-indigo-600" />
                <span className="text-xs font-bold uppercase tracking-wider">Backtest Data</span>
              </div>
              <p className="text-3xl font-extrabold text-slate-900">5 Years</p>
            </div>
          </div>

          {/* Benefits Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
            {benefits.map((b, idx) => (
              <div key={idx} className="flex flex-col gap-2">
                <div className="flex items-center gap-3 text-slate-900 font-bold">
                  <div className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-100 flex items-center justify-center">
                    <Check className="w-3.5 h-3.5 text-indigo-700" strokeWidth={3} />
                  </div>
                  {b.title}
                </div>
                <p className="text-sm text-slate-600 pl-9 leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT COLUMN: SaaS Pricing Card */}
        <div className="w-full lg:w-[420px] shrink-0 relative mt-8 lg:mt-0">
          
          <div className="bg-white border border-slate-200 shadow-2xl shadow-slate-200/50 rounded-[2rem] p-8 relative overflow-hidden">
            
            <div className="relative z-10">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900 mb-1">
                    Pro Terminal
                  </h2>
                  <p className="text-slate-500 text-sm font-medium">Monthly Auto-Renewal</p>
                </div>
              </div>

              <div className="mb-8 flex items-baseline gap-1.5">
                <span className="text-5xl font-extrabold tracking-tight text-slate-900">
                  ₹99
                </span>
                <span className="text-slate-500 font-medium">/ month</span>
              </div>

              {error && (
                <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium text-center">
                  {error}
                </div>
              )}

              <div className="space-y-4">
                <button
                  onClick={handleSubscribe}
                  disabled={loading}
                  className="w-full h-14 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all duration-200 bg-indigo-600 hover:bg-indigo-700 shadow-lg shadow-indigo-600/20 disabled:opacity-70 disabled:cursor-not-allowed group"
                >
                  {loading ? (
                    <>
                      <Loader2 className="animate-spin w-5 h-5" />
                      Processing...
                    </>
                  ) : (
                    <>
                      Start Pro Subscription
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </button>

                {/* Contact Admin Option */}
                <a 
                  href="mailto:admin@etflytics.com" // Update with your actual admin email
                  className="w-full h-12 flex items-center justify-center gap-2 text-slate-500 hover:text-slate-800 font-medium rounded-xl transition-colors hover:bg-slate-50"
                >
                  <LifeBuoy className="w-4 h-4" />
                  Need help? Contact Admin
                </a>
              </div>

              {/* Trust Indicators */}
              <div className="mt-8 pt-8 border-t border-slate-100 flex flex-col items-center gap-4">
                <div className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                  Secure payment via Razorpay
                </div>
                <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
                  <span>Cancel anytime</span>
                  <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                  <span>No hidden fees</span>
                </div>
              </div>
              
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}