// Minimal in-memory stand-in for the two Supabase endpoints Moonii uses for
// sync: GET /auth/v1/user and /rest/v1/user_onboarding (select + upsert).
// Test-only. Tokens are "token-<userId>". POST /__control {"offline":true}
// makes every data request fail with 503 to simulate a dropped connection.
import http from "node:http";

export function startFakeSupabase(port = 9999) {
  const rows = new Map(); // user_id -> row
  const state = { offline: false, reads: 0, writes: 0 };
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "*",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,OPTIONS",
    "Access-Control-Expose-Headers": "*",
  };
  const send = (res, code, body) => {
    res.writeHead(code, { ...cors, "Content-Type": "application/json" });
    res.end(body === undefined ? "" : JSON.stringify(body));
  };
  const userFrom = (req) => {
    const m = /^Bearer token-(.+)$/.exec(req.headers.authorization ?? "");
    return m ? m[1] : null;
  };
  const server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      if (req.method === "OPTIONS") return send(res, 204);
      const url = new URL(req.url, "http://x");
      if (url.pathname === "/__control") {
        Object.assign(state, JSON.parse(raw || "{}"));
        return send(res, 200, state);
      }
      if (url.pathname === "/__dump") return send(res, 200, Object.fromEntries(rows));
      if (state.offline) return send(res, 503, { message: "offline (simulated)" });
      const uid = userFrom(req);
      if (url.pathname === "/auth/v1/user") {
        return uid ? send(res, 200, { id: uid, aud: "authenticated", role: "authenticated", email: `${uid}@test.local` }) : send(res, 401, { message: "no token" });
      }
      if (url.pathname === "/rest/v1/rpc/delete_my_account" && req.method === "POST") {
        if (!uid) return send(res, 401, { message: "not authenticated" });
        // Mirrors supabase/migrations/20261214_account_deletion.sql: only the caller.
        rows.delete(uid);
        state.deletedUsers = [...(state.deletedUsers ?? []), uid];
        return send(res, 204);
      }
      if (url.pathname === "/auth/v1/logout") return send(res, 204);
      if (url.pathname === "/rest/v1/user_onboarding") {
        if (!uid) return send(res, 401, { message: "no token" });
        if (req.method === "GET") {
          state.reads += 1;
          const wanted = (url.searchParams.get("user_id") ?? "").replace(/^eq\./, "");
          // Row level security: a user only ever sees their own row.
          const row = wanted === uid ? rows.get(uid) : undefined;
          return send(res, 200, row ? [{ responses: row.responses }] : []);
        }
        if (req.method === "POST") {
          const body = JSON.parse(raw || "{}");
          const item = Array.isArray(body) ? body[0] : body;
          if (item.user_id !== uid) return send(res, 403, { message: "RLS violation" });
          state.writes += 1;
          rows.set(uid, item);
          return send(res, 201, []);
        }
      }
      send(res, 404, { message: "not found" });
    });
  });
  return new Promise((ok) => server.listen(port, "127.0.0.1", () => ok({ server, rows, state })));
}
