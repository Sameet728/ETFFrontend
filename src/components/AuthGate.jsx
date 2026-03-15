import { Navigate } from "react-router-dom";

export default function AuthGate({ children }) {
  const token = localStorage.getItem("etflytics_token");

  if (!token) {
    return <Navigate to="/passcode" replace />;
  }

  return children;
}