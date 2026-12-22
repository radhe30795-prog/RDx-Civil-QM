import "dotenv/config";
import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { appRouter } from "./routers";
import { getDb } from "./db";
import { runMigrations } from "./migrate";
import { sessions, users } from "../drizzle/schema";
import { eq, and, gt } from "drizzle-orm";
import type { Context } from "./trpc";
import type { SafeUser } from "../drizzle/schema";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Resolve the logged-in user from the x-auth-token header.
// Returns null when there is no token, it is expired, or the user is inactive.
async function resolveUser(req: express.Request): Promise<SafeUser | null> {
  const token = req.header("x-auth-token");
  if (!token) return null;
  const db = await getDb();
  if (!db) return null;
  try {
    const rows = await db
      .select({ session: sessions, user: users })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.token, token), gt(sessions.expiresAt, new Date())));
    const row = rows[0] as any;
    if (!row?.user || !row.user.isActive) return null;
    const { passwordHash, ...safe } = row.user;
    return safe as SafeUser;
  } catch {
    return null;
  }
}

async function start() {
  // Apply pending DB migrations on every boot. Render's Node runtime never
  // runs the Docker entrypoint, so without this the production DB keeps
  // missing tables (testMasters.list 500 on 2026-11-29: test_masters did
  // not exist). A failure must not take the whole site down — it is logged
  // loudly and the server still starts.
  try {
    await runMigrations();
  } catch (e) {
    console.error(
      "[qm] startup migrations FAILED — starting anyway, DB-backed endpoints may 500:",
      e
    );
  }

  const app = express();
  app.use(express.json({ limit: "10mb" }));
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Headers", "content-type, x-auth-token");
    res.header("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    if (req.method === "OPTIONS") return res.sendStatus(204);
    next();
  });

  app.get("/api/health", (_req, res) => res.json({ ok: true, app: "rdx-civil-qm" }));

  app.get("/google-app", (_req, res) => {
    const cid = process.env.GOOGLE_CLIENT_ID || "";
    res.type("html").send(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">
<title>RDx Civil QM — Gmail Sign In</title>
<body style="font-family:sans-serif;text-align:center;padding:40px 20px;background:#0f2040;color:#fff">
<h2>RDx Civil QM</h2><p>Sign in / sign up with your Gmail account</p>
<div id="g" style="display:flex;justify-content:center;margin-top:24px"></div>
<p id="m"></p>
<script src="https://accounts.google.com/gsi/client" async></script>
<script>
window.onload=function(){var t=setInterval(function(){if(window.google&&google.accounts){clearInterval(t);
google.accounts.id.initialize({client_id:"${cid}",callback:function(r){
document.getElementById("m").textContent="Signing in...";
fetch("/api/trpc/auth.googleLogin",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({json:{credential:r.credential}})})
.then(function(x){return x.json()}).then(function(j){
var d=j.result&&j.result.data&&j.result.data.json;
if(d&&d.token){location.href="rdxqm://auth?token="+encodeURIComponent(d.token);}
else{document.getElementById("m").textContent="Sign-in failed. Please try again.";}
}).catch(function(){document.getElementById("m").textContent="Sign-in failed. Please try again.";});
}});
google.accounts.id.renderButton(document.getElementById("g"),{theme:"filled_blue",size:"large",text:"continue_with",width:280});
}},200);};
</script></body>`);
  });
  app.use(
    "/api/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext: async ({ req }): Promise<Context> => ({
        user: await resolveUser(req),
      }),
    })
  );

  // Serve built PWA
  const pub = path.join(__dirname, "public");
  // Digital Asset Links for Android TWA verification (explicit route: express.static ignores dotfiles by default)
  app.get("/.well-known/assetlinks.json", (_req, res) => {
    res.type("application/json");
    res.sendFile(path.join(pub, ".well-known", "assetlinks.json"));
  });
  app.use(express.static(pub));
  app.get("*", (_req, res) => res.sendFile(path.join(pub, "index.html")));

  const port = parseInt(process.env.PORT || "3000");
  createServer(app).listen(port, () => console.log(`[qm] listening on :${port}`));
}

start().catch((e) => {
  console.error(e);
  process.exit(1);
});
