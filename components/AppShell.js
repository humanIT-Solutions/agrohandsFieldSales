import { useEffect } from "react";
import { useRouter } from "next/router";
import { useApp } from "@/lib/store";
import { go, swap } from "@/lib/nav";
import Icon from "@/components/Icon";
import OfflineBanner from "@/components/OfflineBanner";
import { Toast } from "@/components/ui";
import { useTranslation } from "@/contexts/I18nContext";

// Screens that render without the tab bar / auth gate. /privacy and
// /delete-account are linked from the store listing and must open signed-out.
const BARE = ["/login", "/privacy", "/delete-account"];
const TABS = [
  ["/", "home", "nav.home", "home"],
  ["/customers", "customers", "nav.customers", "shops"],
  ["/schemes", "schemes", "nav.schemes", "gift"],
  ["/purchases", "purchases", "nav.purchases", "cart"],
  ["/receipts", "receipts", "nav.receipts", "receipt"],
];
const TAB_PATHS = TABS.map((t) => t[0]);

export default function AppShell({ children }) {
  const state = useApp();
  const { t } = useTranslation();
  const router = useRouter();
  const path = router.pathname;
  const bare = BARE.includes(path);

  useEffect(() => { document.querySelector(".body")?.scrollTo(0, 0); }, [path, router.query.id]);

  useEffect(() => {
    if (!state.ready) return;
    // Replace (not push) so Back can't land on a blank gated page.
    if (!state.mode && !bare) swap("login");
    if (state.mode && path === "/login") swap("home");
  }, [state.ready, state.mode, bare, path]);

  if (!state.ready) return <div className="app" />;
  if (bare) return <div className="app">{children}</div>;
  if (!state.mode) return <div className="app" />; // redirecting to /login

  const onTab = TAB_PATHS.includes(path);
  return (
    <div className="app">
      <OfflineBanner />
      {state.mode === "sample" && path === "/" && (
        <p className="notice" style={{ paddingTop: "calc(8px + var(--safe-t))" }}>
          {t("Sample data. Nothing is sent to the ERP.")}
          <button type="button" onClick={() => go("account")}>{t("Change")}</button>
        </p>
      )}
      {children}
      {onTab && (
        <nav className="tabs" aria-label="Main">
          {TABS.map(([p, slug, label, icon]) => (
            <button key={p} type="button" className={`tab ${path === p ? "is-on" : ""}`}
              aria-current={path === p ? "page" : undefined} onClick={() => go(slug)}>
              <Icon name={icon} />{t(label)}
            </button>
          ))}
        </nav>
      )}
      <Toast />
    </div>
  );
}
