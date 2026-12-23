import { CloudOff, RefreshCw, UploadCloud } from "lucide-react";
import { useOnline } from "@/lib/useOnline";
import { useApp } from "@/lib/store";
import { useTranslation } from "@/contexts/I18nContext";

const LABEL = {
  day: "nav.day", checkIn: "visit.title", checkOut: "visit.title",
  order: "nav.purchases", receipt: "nav.receipts", location: "customer.location", route: "route.title",
};

/**
 * Connectivity strip above every screen.
 *   offline      — reads come from cache, writes are being parked on the phone
 *   pending > 0  — queued writes waiting to reach the ERP
 * Renders nothing when online with an empty outbox.
 */
export default function OfflineBanner() {
  const online = useOnline();
  const { outbox = [], signedOut } = useApp();
  const { t } = useTranslation();
  const pending = outbox.length;

  if (signedOut) {
    return (
      <div className="net-banner offline" role="status" aria-live="polite">
        <CloudOff size={13} />
        <span>{t("offline.signedOut")}</span>
      </div>
    );
  }
  if (online && pending === 0) return null;

  const kinds = [...new Set(outbox.map((i) => LABEL[i.type]).filter(Boolean))];
  const what = kinds.map((k) => t(k)).join(", ");
  const state = !online ? "offline" : "pending";
  const copy = {
    offline: { icon: <CloudOff size={13} />, text: t("offline.banner"), cls: "offline" },
    pending: { icon: online ? <RefreshCw size={13} className="animate-spin" /> : <UploadCloud size={13} />, text: t("offline.pending", { count: pending }), cls: "syncing" },
  }[state];

  return (
    <div className={`net-banner ${copy.cls}`} role="status" aria-live="polite">
      {copy.icon}
      <span>{copy.text}{state === "pending" && what ? ` — ${what}` : ""}</span>
      {!online && pending > 0 && <span className="net-banner-count">{pending}</span>}
    </div>
  );
}

/** Per-screen notice that the content came from the last refresh. */
export function StaleNotice({ savedAt, onRetry }) {
  const { t } = useTranslation();
  const when = savedAt
    ? new Date(savedAt).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : null;
  return (
    <div className="stale-notice">
      <CloudOff size={12} />
      <span>{when ? t("offline.savedAt", { when }) : t("offline.savedData")}</span>
      {onRetry && <button type="button" onClick={onRetry} className="stale-notice-btn">{t("common.tryAgain")}</button>}
    </div>
  );
}
