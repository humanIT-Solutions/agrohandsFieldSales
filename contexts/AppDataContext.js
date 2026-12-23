import { useEffect } from "react";
import { startApp, outbox, useApp, refresh } from "@/lib/store";

/**
 * Boots the offline-first store once on the client and re-sends queued work
 * whenever the connection returns (the Capacitor webview fires these DOM
 * events too, so no native plugin is needed).
 */
export const AppDataProvider = ({ children }) => {
  useEffect(() => {
    startApp();
    const onOnline = () => { outbox.flush(); refresh().catch(() => {}); };
    window.addEventListener("online", onOnline);
    const onVisible = () => { if (document.visibilityState === "visible") outbox.flush(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener("online", onOnline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return children;
};

export { useApp };
