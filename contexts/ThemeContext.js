import { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { DARK_TOKENS, LIGHT_TOKENS } from "@/lib/theme";
import { getCookie, setCookie } from "@/utils/fun";

const ThemeContext = createContext({});

const readSavedTheme = () => {
  if (typeof window === "undefined") return false; // SSR default: light
  try {
    const parsed = getCookie("fieldsales_session");
    return parsed?.theme === "dark";
  } catch {
    return false;
  }
};

export const ThemeProvider = ({ children }) => {
  // Lazy init from the session cookie on the client (light on the server).
  const [isDark, setIsDark] = useState(readSavedTheme);

  useEffect(() => {
    const tokens = isDark ? DARK_TOKENS : LIGHT_TOKENS;
    Object.entries(tokens).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
    document.documentElement.classList.toggle("dark", isDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = isDark ? "#1a3a08" : "#2E5A1A";
  }, [isDark]);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => {
      const next = !prev;
      const pref = next ? "dark" : "light";
      // Persist to the session cookie (source of truth on boot) + server in background
      if (typeof window !== "undefined") {
        const parsed = getCookie("fieldsales_session");
        if (parsed && parsed.user_id) {
          setCookie("fieldsales_session", encodeURIComponent(JSON.stringify({ ...parsed, theme: pref })), 720);
        }
      }
      return next;
    });
  }, []);

  // setTheme: apply theme state only, no API call (used by SetupOverlay)
  const setTheme = useCallback((dark) => setIsDark(dark), []);

  const value = useMemo(() => ({ isDark, toggleTheme, setTheme }), [isDark, toggleTheme, setTheme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
