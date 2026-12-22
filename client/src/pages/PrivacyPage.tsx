import { Link } from "wouter";

/**
 * Privacy Policy — RDx Civil QM (v1.1).
 * Written from the app's ACTUAL data flow (own auth + TiDB, no Firebase,
 * no third-party SDKs, no ads, no analytics). If the data flow changes,
 * update this page first — the Play Store listing links here.
 */
export default function PrivacyPage() {
  return (
    <div className="space-y-4">
      <div className="qm-card space-y-3 text-sm leading-relaxed text-slate-700">
        <h1 className="text-xl font-bold text-[#142B4A]">Privacy Policy — RDx Civil QM</h1>
        <p className="text-xs text-slate-500">Effective: 29 November 2026 • Version 1.1</p>

        <h2 className="font-bold text-base text-slate-800">What this app does</h2>
        <p>
          RDx Civil QM is a quality-control and lab-testing app for road construction.
          It records test results (soil, aggregate, bitumen, concrete, cement, steel),
          inspection checklists with site photos, and material consumption statements
          for the user's own projects.
        </p>

        <h2 className="font-bold text-base text-slate-800">Data we collect</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Account data:</b> username, display name and a hashed password (passwords are never stored in plain text). Accounts are created by the user or their admin.</li>
          <li><b>Project &amp; test data:</b> project names, test readings, calculated results, chainages, layers, material sources, tester/witness names and remarks — all entered by the user.</li>
          <li><b>Inspection photos:</b> photos taken or chosen for layer checks. Photos are downscaled on the device before upload and stored with the check in the user's own database.</li>
          <li><b>Offline queue:</b> test entries saved while offline are kept in the device's own storage (IndexedDB) until they sync. They never leave the device except to the user's database.</li>
        </ul>

        <h2 className="font-bold text-base text-slate-800">Where data is stored</h2>
        <p>
          Data is stored in the user's own TiDB Cloud (MySQL-compatible) database, on
          infrastructure the user controls. The app's server runs on Render. Sign-in is
          by username/password or Google (Gmail) — Google sign-in shares only the user's
          name and email with the app, used to create the account. There is no
          third-party analytics, no advertising SDK and no crash-reporting service.
        </p>

        <h2 className="font-bold text-base text-slate-800">Data sharing</h2>
        <p>
          We do not sell, rent or share personal data with third parties. Test reports
          and photo sheets are generated on the device (Print → Save as PDF) and are
          shared only when the user chooses to share them.
        </p>

        <h2 className="font-bold text-base text-slate-800">Permissions used</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li><b>Camera / photos:</b> only when the user attaches a photo to an inspection check.</li>
          <li><b>Internet:</b> to sync test and inspection data with the user's database.</li>
          <li><b>Storage (on-device):</b> to cache the app shell and queue offline entries.</li>
        </ul>

        <h2 className="font-bold text-base text-slate-800">Data retention &amp; deletion</h2>
        <p>
          Data is kept until the user deletes it (projects, test entries and inspection
          checks can be deleted in the app). To delete an account and all its data,
          contact the admin of the workspace or the developer.
        </p>

        <h2 className="font-bold text-base text-slate-800">Contact</h2>
        <p>
          RDx Civil Engineering — Tripathi Infra &amp; QS Consultants.
          Developer / Grievance Officer: Radheshyam Tripathi, RDx Civil Engineering. Email: imreal.rdx@gmail.com. For privacy questions or grievances, contact us at imreal.rdx@gmail.com.
        </p>

        <p className="text-xs text-slate-500">
          Reference documents linked inside the app (MoRTH, PMGSY, BIS, IRC) open on
          the publisher's own website — they are not downloaded or bundled with the app,
          and this policy does not cover those external sites.
        </p>
      </div>
      <Link href="/">
        <span className="qm-btn qm-btn-primary w-full cursor-pointer">Back to app</span>
      </Link>
    </div>
  );
}
