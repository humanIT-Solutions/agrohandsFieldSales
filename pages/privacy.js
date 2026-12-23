import { Bar } from "@/components/ui";
import { go } from "@/lib/nav";

export default function PrivacyPage() {
  return (
    <>
      <Bar title="Privacy" onBack={() => go("login")} />
      <main className="body"><div className="pad" style={{ fontSize: 14, lineHeight: "22px", color: "var(--ink-2)" }}>
        <p><b style={{ color: "var(--ink)" }}>Agro Hands Field Sales</b> is used by a distributor&apos;s sales executives to record shop visits, orders, scheme progress and payment collections for their own company.</p>
        <p style={{ marginTop: 14 }}><b style={{ color: "var(--ink)" }}>Location.</b> The app reads your location only when you press a button — start your day, check in or out at a shop, save a shop&apos;s location, or end your day. It never follows you in the background or after work hours.</p>
        <p style={{ marginTop: 14 }}><b style={{ color: "var(--ink)" }}>What is stored.</b> Visits, orders, receipts and shop locations you record are sent to your company&apos;s own Agro Hands ERP. Until they are sent, they are kept on this phone only. Photos you take of a shop are attached to that visit.</p>
        <p style={{ marginTop: 14 }}><b style={{ color: "var(--ink)" }}>Who sees it.</b> Only your own company&apos;s office staff, through the ERP. Your data is not sold or shared with anyone else.</p>
        <p style={{ marginTop: 14 }}><b style={{ color: "var(--ink)" }}>Contact.</b> For any question about your data, speak to your office, or write to the support contact your company has given you.</p>
      </div></main>
    </>
  );
}
