import { spawn, ChildProcess } from "child_process";
import path from "path";

// Starts the real pin server with dummy local values. No request here carries a token,
// so the server must refuse each one with the reason "Missing bearer token" and must
// not crash. Before the fix, the auth helpers returned the response object instead of
// null, so the route kept running after the 401 and the process died.
const PORT = 3999;
const BASE = `http://127.0.0.1:${PORT}`;
let server: ChildProcess;

beforeAll(async () => {
  server = spawn(process.execPath, [path.join(__dirname, "..", "server", "pin.js")], {
    env: {
      ...process.env,
      PORT: String(PORT),
      SUPABASE_URL: "http://127.0.0.1:9",
      SUPABASE_SERVICE_ROLE_KEY: "dummy-local-only",
      PINATA_JWT: "dummy-local-only",
      ADMIN_EMAIL: "admin@example.com",
    },
    stdio: "ignore",
  });
  for (let i = 0; i < 50; i++) {
    try {
      await fetch(`${BASE}/api/txlist`);
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  throw new Error("pin server did not start");
});

afterAll(() => {
  server?.kill();
});

const routes = ["/api/admin/pending-users", "/api/admin/users", "/api/pending", "/api/search/users"];

for (const route of routes) {
  it(`GET ${route} without a token is refused for a missing token`, async () => {
    const res = await fetch(`${BASE}${route}`);
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Missing bearer token" });
  });
}

it("the server is still running after the refused requests", async () => {
  expect(server.exitCode).toBeNull();
  const res = await fetch(`${BASE}/api/pending`);
  expect(res.status).toBe(401);
  expect(await res.json()).toEqual({ error: "Missing bearer token" });
});
