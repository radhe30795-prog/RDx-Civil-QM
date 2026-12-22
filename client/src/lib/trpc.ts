import { createTRPCReact } from "@trpc/react-query";
import { httpBatchLink } from "@trpc/client";
import superjson from "superjson";
import type { AppRouter } from "../../../server/routers";

export const AUTH_TOKEN_KEY = "rdx-qm-auth-token";

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null) {
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
    else localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    /* storage unavailable */
  }
}

export const trpc = createTRPCReact<AppRouter>();

export function getTrpcClient() {
  return trpc.createClient({
    links: [
      httpBatchLink({
        url: window.location.protocol === "file:" ? "https://rdx-civil-qm.onrender.com/api/trpc" : "/api/trpc",
        transformer: superjson,
        headers() {
          const token = getAuthToken();
          return token ? { "x-auth-token": token } : {};
        },
      }),
    ],
  });
}
