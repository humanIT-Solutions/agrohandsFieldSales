import { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from "react";
import { getCookie, setCookie } from "@/utils/fun";
import { setI18nRuntime } from "@/lib/i18n-runtime";

const SUPPORTED = ["en", "hi", "te", "kn"];
const DEFAULT   = "en";
const I18nContext = createContext(null);

export function I18nProvider({ children }) {
  const [locale,   setLocale]   = useState(DEFAULT);
  const [messages, setMessages] = useState({});
  const [enMsgs,   setEnMsgs]   = useState({});
  const [ready,    setReady]    = useState(false);
  const switchingRef = useRef(false);

  const loadLocale = useCallback(async (lang) => {
    if (switchingRef.current) return;
    switchingRef.current = true;
    try {
      const data = await fetch(`/locales/${lang}.json`).then((r) => r.json());
      // Always keep a fresh EN copy for per-key fallback
      const en = lang === DEFAULT ? data : await fetch(`/locales/${DEFAULT}.json`).then((r) => r.json());
      setMessages(data);
      setEnMsgs(en);
      setLocale(lang);
      setI18nRuntime(lang, data, en); // keep the non-component helpers in step
      // Persist to cookie so it survives page reload
      try {
        const session = getCookie("fieldsales_session");
        if (session) {
          setCookie("fieldsales_session", encodeURIComponent(JSON.stringify({ ...session, lang })), 720);
        }
      } catch {}
      if (typeof window !== "undefined") document.documentElement.lang = lang;
    } catch {
      if (lang !== DEFAULT) {
        const fallback = await fetch(`/locales/${DEFAULT}.json`).then((r) => r.json());
        setMessages(fallback);
        setEnMsgs(fallback);
        setLocale(DEFAULT);
        if (typeof window !== "undefined") document.documentElement.lang = DEFAULT;
      }
    } finally {
      setReady(true);
      switchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    let saved = null;
    if (typeof window !== "undefined") {
      const parsed = getCookie("fieldsales_session");
      if (parsed && parsed.lang) saved = parsed.lang;
      // First run on this phone: follow the device language if it's one we have.
      if (!saved) saved = (navigator.language || "").slice(0, 2);
    }
    const lang = SUPPORTED.includes(saved) ? saved : DEFAULT;
    loadLocale(lang);
  }, [loadLocale]);

  const changeLocale = useCallback(async (lang) => {
    if (!SUPPORTED.includes(lang) || lang === locale) return;
    await loadLocale(lang);
  }, [loadLocale, locale]);

  // t(key, vars?) — per-key EN fallback when key missing in non-EN locale
  const t = useCallback((key, vars) => {
    let str = messages[key] ?? enMsgs[key] ?? key;
    if (vars) Object.entries(vars).forEach(([k, v]) => { str = str.replaceAll(`{{${k}}}`, v); });
    return str;
  }, [messages, enMsgs]);

  // Locale-aware number formatter (₹)
  const fmtCurrency = useCallback((n) =>
    new Intl.NumberFormat(`${locale}-IN`, { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0)
  , [locale]);

  // Locale-aware date formatter
  const fmtDate = useCallback((d) => {
    if (!d) return "—";
    try {
      return new Intl.DateTimeFormat(`${locale}-IN`, { day: "numeric", month: "short", year: "numeric" }).format(new Date(d));
    } catch { return d; }
  }, [locale]);

  // Memoize so consumers don't re-render on every provider render, and so `t`'s
  // identity is stable (callbacks depending on `t` won't re-run spuriously).
  const value = useMemo(
    () => ({ locale, t, changeLocale, supported: SUPPORTED, ready, fmtCurrency, fmtDate }),
    [locale, t, changeLocale, ready, fmtCurrency, fmtDate]
  );

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
}

export const useTranslation = () => useContext(I18nContext);
