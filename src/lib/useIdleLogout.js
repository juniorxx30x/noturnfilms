import { useEffect, useRef } from "react";
import { useAuth } from "@/lib/AuthContext";
import { logSecurityEvent } from "@/lib/security";

// Ends an idle session. The platform owns token issuance and expiry server-side;
// this closes the browser session after inactivity so an unattended device does
// not stay signed in indefinitely.
const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
const ACTIVITY_EVENTS = ["mousedown", "keydown", "touchstart", "scroll", "visibilitychange"];

export default function useIdleLogout() {
  const { isAuthenticated, logout } = useAuth();
  const lastActivity = useRef(Date.now());
  const logoutRef = useRef(logout);
  logoutRef.current = logout;

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    lastActivity.current = Date.now();
    const bump = () => {
      lastActivity.current = Date.now();
    };
    ACTIVITY_EVENTS.forEach((name) => window.addEventListener(name, bump, { passive: true }));

    const timer = window.setInterval(() => {
      if (Date.now() - lastActivity.current < IDLE_TIMEOUT_MS) return;
      logSecurityEvent("auth.idle_timeout");
      logoutRef.current();
    }, 60 * 1000);

    return () => {
      ACTIVITY_EVENTS.forEach((name) => window.removeEventListener(name, bump));
      window.clearInterval(timer);
    };
  }, [isAuthenticated]);
}