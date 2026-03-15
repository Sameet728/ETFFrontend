import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import PasscodePage from "./pages/PasscodePage"; // Your Login Page
import ETFlyticsDashboard from "./pages/Dashboard";
import Analytics from "./pages/Analytics";
import Trades from "./pages/Trades";
import ETFlyticsSettings from "./pages/ETFlyticsSettings";
import NotFound from "./pages/NotFound";
import AuthGate from "./components/AuthGate";
import SubscribePage from "./pages/SubscribePage"; // NEW: Create this file
import RegisterPage from "./pages/RegisterPage";
import LoginPage from "./pages/LoginPage";

// ==========================================
// 🛡️ NEW: SUBSCRIPTION GATE MIDDLEWARE
// ==========================================
const SubscriptionGate = ({ children }) => {
  const userStr = localStorage.getItem("etflytics_user");

  // If user data isn't in local storage, kick them to login
  if (!userStr) {
    return <Navigate to="/login" replace />;
  }

  try {
    const user = JSON.parse(userStr);

    // If they aren't subscribed, kick them to the subscribe page
    if (!user.isSubscribed) {
      return <Navigate to="/subscribe" replace />;
    }
  } catch (err) {
    // Failsafe: if JSON parse fails, redirect to login
    return <Navigate to="/login" replace />;
  }

  // If they are subscribed, let them through
  return children;
};

// ==========================================
// 🌐 MAIN APP ROUTER
// ==========================================
function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public / Auth Route */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />{" "}
        {/* <-- Add this route */}
        <Route path="/passcode" element={<PasscodePage />} />
        {/* 💳 SUBSCRIBE ROUTE 
          Wrapped ONLY in AuthGate. Do NOT wrap in SubscriptionGate, 
          otherwise you'll create an infinite redirect loop!
        */}
        <Route
          path="/subscribe"
          element={
            <AuthGate>
              <SubscribePage />
            </AuthGate>
          }
        />
        {/* 🛡️ PROTECTED & SUBSCRIBED ROUTES */}
        <Route
          path="/dashboard"
          element={
            <AuthGate>
              <SubscriptionGate>
                <ETFlyticsDashboard />
              </SubscriptionGate>
            </AuthGate>
          }
        />
        <Route
          path="/analytics"
          element={
            <AuthGate>
              <SubscriptionGate>
                <Analytics />
              </SubscriptionGate>
            </AuthGate>
          }
        />
        <Route
          path="/trades"
          element={
            <AuthGate>
              <SubscriptionGate>
                <Trades />
              </SubscriptionGate>
            </AuthGate>
          }
        />
        <Route
          path="/settings"
          element={
            <AuthGate>
              <SubscriptionGate>
                <ETFlyticsSettings />
              </SubscriptionGate>
            </AuthGate>
          }
        />
        {/* Redirect Root to Dashboard */}
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        {/* Catch-All 404 */}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
