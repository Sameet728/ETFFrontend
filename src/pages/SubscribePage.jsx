import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Check, LogOut, Loader2, Zap, ArrowRight, BarChart3, Lock } from "lucide-react";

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

  const handleLogout = () => {
    localStorage.removeItem("etflytics_token");
    localStorage.removeItem("etflytics_user");
    navigate("/passcode");
  };

  const handleSubscribe = async () => {
    setError("");
    setLoading(true);

    try {
      // 1. Load Razorpay Script
      const res = await loadRazorpayScript();
      if (!res) {
        setError("Razorpay SDK failed to load. Are you online?");
        setLoading(false);
        return;
      }

      const token = localStorage.getItem("etflytics_token");
      const userStr = localStorage.getItem("etflytics_user");
      const user = userStr ? JSON.parse(userStr) : { email: "user@example.com" };

      // 2. Create the Order on your Backend
      const orderResponse = await fetch("https://etf-public.onrender.com/api/payment/create-order", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        }
      });

      const orderData = await orderResponse.json();

      if (!orderResponse.ok) {
        setError("Failed to initialize payment.");
        setLoading(false);
        return;
      }

      // 3. Configure Razorpay Options
      const options = {
        key: "rzp_live_SRQ4vIlrRpTXFN", // ⚠️ REPLACE THIS WITH YOUR ACTUAL PUBLIC KEY
        amount: orderData.amount,
        currency: orderData.currency,
        name: "ETFlytics Pro",
        description: "1 Month algorithmic trading access",
        order_id: orderData.id,
        theme: {
          color: "#09090b", // Matches your dark theme
        },
        prefill: {
          email: user.email,
        },
        handler: async function (response) {
          try {
            // 4. Verify Payment on Backend
            const verifyResponse = await fetch("https://etf-public.onrender.com/api/payment/verify", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
              },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = await verifyResponse.json();

            if (verifyResponse.ok) {
              // Update local storage so the gate lets them through
              user.isSubscribed = true;
              localStorage.setItem("etflytics_user", JSON.stringify(user));
              
              // Redirect to dashboard
              navigate("/dashboard", { replace: true });
            } else {
              setError(verifyData.error || "Payment verification failed.");
            }
          } catch (err) {
            setError("Error verifying payment. Contact support.");
          }
        },
      };

      // 5. Open the Razorpay Checkout Modal
      const paymentObject = new window.Razorpay(options);
      paymentObject.open();

      // Handle modal close without payment
      paymentObject.on('payment.failed', function (response) {
        setError("Payment failed or cancelled.");
      });

    } catch (err) {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const benefits = [
    { title: "Automated Execution", desc: "Daily algorithmic trade signals synced to your broker." },
    { title: "Risk Management", desc: "Built-in max-drawdown protection and volatility targeting." },
    { title: "Real-time Analytics", desc: "Track Live XIRR, CAGR, and historical performance." },
    { title: "Instant Alerts", desc: "Push notifications and emails the second a trade is generated." }
  ];

  return (
    <div className="min-h-screen bg-[#F4F4F5] relative flex items-center justify-center p-6 md:p-12 font-sans overflow-hidden">
      
      {/* Background Decorative Blobs for Glassmorphism Context */}
      <div className="absolute top-[-10%] left-[-5%] w-[40vw] h-[40vw] bg-white rounded-full mix-blend-overlay filter blur-[100px] opacity-100 animate-pulse pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-5%] w-[30vw] h-[30vw] bg-zinc-300/50 rounded-full mix-blend-multiply filter blur-[120px] opacity-70 pointer-events-none"></div>

      {/* Main Wide Layout */}
      <div className="relative z-10 w-full max-w-[1100px] flex flex-col lg:flex-row items-center gap-12 lg:gap-20">
        
        {/* LEFT COLUMN: Value Proposition */}
        <div className="flex-1 text-zinc-900 w-full">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-200/50 border border-zinc-300 text-zinc-800 text-xs font-bold uppercase tracking-widest mb-6">
            <Zap className="w-3.5 h-3.5" fill="currentColor" /> ETFlytics Pro
          </div>
          
          <h1 className="text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.1] mb-6">
            Institutional algorithms.<br className="hidden lg:block"/>
            <span className="text-zinc-500">Retail simplicity.</span>
          </h1>
          
          <p className="text-lg text-zinc-600 mb-10 max-w-lg leading-relaxed">
            Upgrade to Pro to unlock our proprietary quantitative models. Automate your ETF rotation and protect your capital from market drawdowns.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-2xl">
            {benefits.map((b, idx) => (
              <div key={idx} className="flex flex-col gap-1">
                <div className="flex items-center gap-2 text-zinc-900 font-bold">
                  <Check className="w-5 h-5 text-zinc-900" />
                  {b.title}
                </div>
                <p className="text-sm text-zinc-500 pl-7">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT COLUMN: Dark Glass Checkout Card */}
        <div className="w-full lg:w-[420px] shrink-0">
          <div className="bg-[#09090b]/80 backdrop-blur-2xl border border-white/10 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.5)] rounded-[2.5rem] p-8 md:p-10 text-white relative overflow-hidden">
            
            {/* Card Inner Glow */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[100px] bg-white/10 blur-[50px] pointer-events-none rounded-t-full"></div>

            <div className="relative z-10">
              <div className="flex justify-between items-start mb-8">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-white mb-1">Pro Terminal</h2>
                  <p className="text-zinc-400 text-sm">Monthly Auto-Renewal</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center border border-white/5">
                  <BarChart3 className="w-5 h-5 text-white" />
                </div>
              </div>

              <div className="mb-8 flex items-baseline gap-1">
                <span className="text-5xl font-extrabold tracking-tight">₹99</span>
                <span className="text-zinc-400 font-medium">/ month</span>
              </div>

              {error && (
                <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm font-medium text-center">
                  {error}
                </div>
              )}

              <div className="space-y-4">
                <button
                  onClick={handleSubscribe}
                  disabled={loading}
                  className="group relative w-full h-14 flex items-center justify-center gap-2 bg-white hover:bg-zinc-100 text-zinc-900 font-bold rounded-2xl transition-all disabled:opacity-70 disabled:cursor-not-allowed overflow-hidden"
                >
                  {loading ? (
                    <Loader2 className="w-6 h-6 animate-spin text-zinc-900" />
                  ) : (
                    <>
                      Pay with Razorpay
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </>
                  )}
                </button>

                <button
                  onClick={handleLogout}
                  disabled={loading}
                  className="w-full h-12 flex items-center justify-center gap-2 text-zinc-400 hover:text-white font-medium rounded-2xl transition-all hover:bg-white/5 border border-transparent hover:border-white/10"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out of Account
                </button>
              </div>

              {/* Secure Checkout Trust Badge */}
              <div className="mt-8 flex items-center justify-center gap-2 text-zinc-500 text-xs font-medium">
                <Lock className="w-3.5 h-3.5" />
                <span>Encrypted & Secure Checkout</span>
              </div>

              <div className="mt-6 pt-6 border-t border-white/10">
                <p className="text-[11px] leading-relaxed text-zinc-500 text-center">
                  By confirming your subscription, you allow ETFlytics to charge you for future payments in accordance with our terms. You can cancel your subscription at any time. Algorithmic trading involves market risks.
                </p>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}