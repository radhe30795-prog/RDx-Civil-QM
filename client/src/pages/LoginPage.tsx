import { useEffect, useRef, useState } from "react";
import { FlaskConical, User, Lock, UserPlus, LogIn, ShieldCheck } from "lucide-react";
import { trpc } from "../lib/trpc";
import { useAuth } from "../lib/auth";

export default function LoginPage() {
  const { login, googleLogin, registerAdmin } = useAuth();
  const { data: googleCfg } = trpc.auth.googleConfig.useQuery();
  const googleBtnRef = useRef<HTMLDivElement>(null);

  // Google Identity Services button — anyone can sign up/in with Gmail.
  useEffect(() => {
    const clientId = (window as any).RDxPrint ? "" : googleCfg?.clientId; // Google Sign-In does not work inside the app WebView
    if (!clientId || !googleBtnRef.current) return;
    const render = () => {
      const g = (window as any).google;
      if (!g?.accounts?.id || !googleBtnRef.current) return;
      g.accounts.id.initialize({
        client_id: clientId,
        callback: async (resp: any) => {
          setError(""); setBusy(true);
          try { await googleLogin(resp.credential); }
          catch (err: any) { setError(err?.message || "Google sign-in failed"); }
          finally { setBusy(false); }
        },
      });
      googleBtnRef.current.innerHTML = "";
      g.accounts.id.renderButton(googleBtnRef.current, {
        theme: "outline", size: "large", width: 320,
        text: "continue_with", shape: "rectangular",
      });
    };
    if ((window as any).google?.accounts?.id) { render(); return; }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = render;
    document.head.appendChild(script);
  }, [googleCfg?.clientId, googleLogin]);
  const { data: needsSetup, isLoading: checkingSetup } = trpc.auth.needsSetup.useQuery();

  const [mode, setMode] = useState<"login" | "setup">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const isSetup = needsSetup || mode === "setup";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!username.trim()) return setError("Please enter your username.");
    if (password.length < 6) return setError("Password must be at least 6 characters.");
    if (isSetup && !name.trim()) return setError("Please enter your name.");
    setBusy(true);
    try {
      if (isSetup) {
        await registerAdmin(username.trim(), password, name.trim());
      } else {
        await login(username.trim(), password);
      }
    } catch (err: any) {
      setError(err?.message || "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "w-full border border-slate-300 rounded-xl px-4 py-3 text-[15px] focus:outline-none focus:ring-2 focus:ring-[#1e3a5f] focus:border-[#1e3a5f] bg-white";

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto bg-slate-100">
      <div className="flex-1 flex flex-col justify-center px-6 py-10">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#1e3a5f] text-white mb-4 shadow-lg">
            <FlaskConical size={32} />
          </div>
          <h1 className="text-2xl font-bold text-[#1e3a5f]">RDx Civil QM</h1>
          <p className="text-sm text-slate-500 mt-1">Quality Control &amp; Lab Testing</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 mb-1">
            {isSetup ? <UserPlus size={20} className="text-[#1e3a5f]" /> : <LogIn size={20} className="text-[#1e3a5f]" />}
            {isSetup ? "Create Admin Account" : "Sign In"}
          </h2>
          <p className="text-[13px] text-slate-500 mb-5">
            {isSetup
              ? "First-time setup — this account will manage all users."
              : "Enter your credentials to access your workspace."}
          </p>

          {checkingSetup ? (
            <p className="text-sm text-slate-400 text-center py-6">Checking…</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {isSetup && (
                <div>
                  <label className="text-[13px] font-semibold text-slate-600 block mb-1.5">Full Name</label>
                  <div className="relative">
                    <ShieldCheck size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Radheshyam Tripathi"
                      className={`${inputCls} pl-11`}
                      autoComplete="name"
                    />
                  </div>
                </div>
              )}
              <div>
                <label className="text-[13px] font-semibold text-slate-600 block mb-1.5">Username</label>
                <div className="relative">
                  <User size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="username"
                    className={`${inputCls} pl-11`}
                    autoComplete="username"
                    autoCapitalize="none"
                  />
                </div>
              </div>
              <div>
                <label className="text-[13px] font-semibold text-slate-600 block mb-1.5">Password</label>
                <div className="relative">
                  <Lock size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isSetup ? "Min 6 characters" : "Your password"}
                    className={`${inputCls} pl-11`}
                    autoComplete={isSetup ? "new-password" : "current-password"}
                  />
                </div>
              </div>

              {error && (
                <div className="text-[13px] text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full bg-[#1e3a5f] text-white font-bold rounded-xl py-3.5 text-[15px] disabled:opacity-50 active:scale-[0.99] transition"
              >
                {busy ? "Please wait…" : isSetup ? "Create Admin Account" : "Sign In"}
              </button>

              {!isSetup && (
                <p className="text-center text-[12px] text-slate-400">
                  {(window as any).RDxPrint ? "Forgot password? Ask your admin to reset it." : "Forgot password? Sign in with Gmail, or ask your admin to reset it."}
                </p>
              )}
              {!needsSetup && (
                <button
                  type="button"
                  onClick={() => { setMode(mode === "setup" ? "login" : "setup"); setError(""); }}
                  className="w-full text-[13px] text-slate-500 underline underline-offset-2"
                >
                  {mode === "setup" ? "Back to sign in" : "First time? Create your account"}
                </button>
              )}
            </form>
          )}

          {(window as any).RDxGoogle ? (<div className="mt-5"><div className="flex items-center gap-3 mb-4"><div className="flex-1 border-t border-slate-200" /><span className="text-[11px] font-semibold text-slate-400 uppercase">or</span><div className="flex-1 border-t border-slate-200" /></div><button type="button" onClick={() => (window as any).RDxGoogle.login()} className="w-full bg-white border-2 border-slate-200 rounded-xl py-3 font-semibold text-slate-700">Continue with Gmail</button><p className="text-center text-[12px] text-slate-400 mt-3">Anyone can sign up with Gmail — the account is created automatically on first sign-in.</p></div>) : googleCfg?.clientId && !(window as any).RDxPrint ? (
            <div className="mt-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-1 border-t border-slate-200" />
                <span className="text-[11px] font-semibold text-slate-400 uppercase">or</span>
                <div className="flex-1 border-t border-slate-200" />
              </div>
              <div ref={googleBtnRef} className="flex justify-center" />
              <p className="text-center text-[12px] text-slate-400 mt-3">
                Anyone can sign up with Gmail — the account is created automatically on first sign-in.
              </p>
            </div>
          ) : null}
        </div>

        <p className="text-center text-[11px] text-slate-400 mt-6">
          Your data is private — each user sees only their own projects and records.
          <br />
          <a href="/privacy" className="underline underline-offset-2">Privacy Policy</a>
        </p>
      </div>
    </div>
  );
}
