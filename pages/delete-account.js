import { Bar } from "@/components/ui";
import { go } from "@/lib/nav";

export default function DeleteAccountPage() {
  return (
    <>
      <Bar title="Delete your account" onBack={() => go("login")} />
      <main className="body"><div className="pad" style={{ fontSize: 14, lineHeight: "22px", color: "var(--ink-2)" }}>
        <p>Your sign-in belongs to your company&apos;s Agro Hands ERP, not to this app alone, so the app cannot delete it by itself.</p>
        <p style={{ marginTop: 14 }}><b style={{ color: "var(--ink)" }}>To delete your account and data:</b></p>
        <ol style={{ listStyle: "decimal", paddingLeft: 20, marginTop: 8, display: "grid", gap: 8 }}>
          <li>Ask your company&apos;s office or ERP administrator to remove your user from Agro Hands.</li>
          <li>They will delete your sign-in and the field-sales records tied to it, subject to the records their business is required to keep.</li>
        </ol>
        <p style={{ marginTop: 14 }}>Signing out from the Account screen clears all data held on this phone immediately.</p>
      </div></main>
    </>
  );
}
