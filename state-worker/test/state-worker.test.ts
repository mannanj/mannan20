import { env, runInDurableObject, SELF } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { migratePortfolioState, PortfolioState } from "../src/index";

function state() {
  return env.PORTFOLIO_STATE.getByName(`portfolio-state-test-${crypto.randomUUID()}`);
}

describe("portfolio state durable object", () => {
  it("upgrades an existing garden view table without losing browser views", async () => {
    const stub = state();
    await runInDurableObject(stub, (_instance: PortfolioState, objectState) => {
      objectState.storage.sql.exec("DROP TABLE garden_views");
      objectState.storage.sql.exec(
        "CREATE TABLE garden_views (slug TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0)",
      );
      objectState.storage.sql.exec(
        "INSERT INTO garden_views(slug, views) VALUES ('health-longevity', 17)",
      );

      migratePortfolioState(objectState.storage.sql);

      expect(
        objectState.storage.sql
          .exec<{ views: number; mcp_fetches: number }>(
            "SELECT views, mcp_fetches FROM garden_views WHERE slug = 'health-longevity'",
          )
          .one(),
      ).toEqual({ views: 17, mcp_fetches: 0 });
    });
  });

  it("keeps score ownership transactional and idempotent", async () => {
    const stub = state();
    await expect(stub.submitScore({ opId: "submit-owner-0001", kind: "human", name: "Ada", score: 80, ownerId: "owner_abcdefgh" })).resolves.toEqual({ ok: true, finalName: "Ada" });
    await expect(stub.submitScore({ opId: "submit-owner-0001", kind: "human", name: "Ada", score: 80, ownerId: "owner_abcdefgh" })).resolves.toEqual({ ok: true, finalName: "Ada" });
    await expect(stub.submitScore({ opId: "submit-owner-0002", kind: "agent", name: "Ada", score: 99, ownerId: "owner_ijklmnop" })).resolves.toEqual({ ok: false, code: "taken", emailBound: false });
    await expect(stub.boards()).resolves.toEqual({ human: [{ name: "Ada", score: 80 }], agent: [] });
  });

  it("keeps a separate board per game version, defaulting to v2", async () => {
    const stub = state();
    await stub.submitScore({ opId: "board-ver-00001", kind: "human", name: "Ada", score: 40, ownerId: "owner_abcdefgh" });
    await stub.submitScore({ opId: "board-ver-00002", kind: "human", name: "Ada", score: 900, ownerId: "owner_abcdefgh", board: "v3" });
    await expect(stub.boards()).resolves.toEqual({ human: [{ name: "Ada", score: 40 }], agent: [] });
    await expect(stub.boards("v3")).resolves.toEqual({ human: [{ name: "Ada", score: 900 }], agent: [] });
    await expect(stub.boards("v4")).resolves.toEqual({ human: [], agent: [] });
  });

  it("rejects a malformed board key on the wire", async () => {
    const res = await SELF.fetch("https://portfolio-state-worker/v1/boards", { method: "POST", headers: { "x-state-service-key": env.STATE_SERVICE_SECRET }, body: JSON.stringify({ board: "../x" }) });
    expect(res.status).toBe(400);
  });

  it("admin board rename moves a name's rows to a new owned name, once", async () => {
    const stub = state();
    await stub.submitScore({ opId: "admin-rename-s1", kind: "agent", name: "jev", score: 1098, ownerId: "lost_owner_0001" });
    await stub.submitScore({ opId: "admin-rename-s2", kind: "human", name: "Ada", score: 5, ownerId: "ada_owner_00001" });
    await expect(stub.adminBoardRename({ opId: "admin-rename-1", from: "jev", to: "My Name Jev", ownerId: "jev_owner_00001" })).resolves.toEqual({ ok: true, moved: 1 });
    await expect(stub.adminBoardRename({ opId: "admin-rename-1", from: "jev", to: "My Name Jev", ownerId: "jev_owner_00001" })).resolves.toEqual({ ok: true, moved: 1 });
    await expect(stub.adminBoardRename({ opId: "admin-rename-2", from: "nobody", to: "X", ownerId: "jev_owner_00001" })).resolves.toEqual({ ok: false, code: "not-found" });
    await expect(stub.adminBoardRename({ opId: "admin-rename-3", from: "My Name Jev", to: "Ada", ownerId: "jev_owner_00001" })).resolves.toEqual({ ok: false, code: "taken" });
    const boards = await stub.boards();
    expect(boards.agent).toEqual([{ name: "My Name Jev", score: 1098 }]);
    await expect(stub.submitScore({ opId: "admin-rename-s3", kind: "agent", name: "My Name Jev", score: 1200, ownerId: "jev_owner_00001" })).resolves.toEqual({ ok: true, finalName: "My Name Jev" });
    await expect(stub.submitScore({ opId: "admin-rename-s4", kind: "agent", name: "My Name Jev", score: 1, ownerId: "someone_else_01" })).resolves.toMatchObject({ ok: false, code: "taken" });
  });

  it("rejects admin board rename without the service key", async () => {
    const res = await SELF.fetch("https://portfolio-state-worker/v1/admin/board-rename", { method: "POST", body: JSON.stringify({ opId: "x".repeat(16), from: "jev", to: "My Name Jev", ownerId: "jev_owner_00001" }) });
    expect(res.status).toBe(401);
  });

  it("consumes do1 magic tokens once, merges identity names, and renames scores", async () => {
    const stub = state();
    await stub.submitScore({ opId: "magic-score-0001", kind: "human", name: "Before", score: 8, ownerId: "device_owner_001" });
    const magic = await stub.createMagic({ opId: "magic-create-0001", email: "ada@example.test" });
    expect(magic.token).toMatch(/^do1_[a-f0-9]{64}$/);
    expect(await stub.createMagic({ opId: "magic-create-0001", email: "ada@example.test" })).toEqual(magic);
    await runInDurableObject(stub, (_instance: PortfolioState, objectState) => {
      expect(objectState.storage.sql.exec<{ token_hash: string }>("SELECT token_hash FROM magic_tokens").one().token_hash).not.toBe(magic.token);
      expect(objectState.storage.sql.exec<{ response_json: string }>("SELECT response_json FROM operations WHERE endpoint = 'magic.create'").toArray()).toEqual([]);
    });
    const claimed = await stub.consumeMagic({ opId: "magic-consume-001", token: magic.token, deviceOwnerId: "device_owner_001" });
    expect(claimed).not.toBeNull();
    expect(claimed?.names).toEqual(["Before"]);
    expect(await stub.consumeMagic({ opId: "magic-consume-002", token: magic.token })).toBeNull();
    await expect(stub.renameIdentity({ opId: "rename-identity-001", ownerId: claimed!.ownerId, to: "After" })).resolves.toEqual({ ok: true });
    expect(await stub.boards()).toEqual({ human: [{ name: "After", score: 8 }], agent: [] });
    expect(await stub.identityInfo(claimed!.ownerId)).toEqual({ email: "ada@example.test", names: ["After"] });
    await expect(stub.renameIdentity({ opId: "rename-identity-002", ownerId: claimed!.ownerId, to: "Before" })).resolves.toEqual({ ok: true });
    expect(await stub.boards()).toEqual({ human: [{ name: "Before", score: 8 }], agent: [] });
    expect(await stub.identityInfo(claimed!.ownerId)).toEqual({ email: "ada@example.test", names: ["Before"] });
  });

  it("uses exact rolling limits, tracks garden views, and caps feedback", async () => {
    const stub = state();
    for (let index = 0; index < 6; index += 1) {
      await expect(stub.limit({ opId: `limit-op-000${index}`, kind: "leaderboard", subject: "198.51.100.1" })).resolves.toMatchObject({ success: true, remaining: 5 - index });
    }
    await expect(stub.limit({ opId: "limit-op-0010", kind: "leaderboard", subject: "198.51.100.1" })).resolves.toMatchObject({ success: false, remaining: 0, limit: 6 });
    expect(await stub.gardenGet("health-longevity")).toEqual({
      slug: "health-longevity",
      views: 0,
      mcpFetches: 0,
    });
    await stub.gardenMcpIncrement({ opId: "mcp-fetch-0001", slug: "health-longevity" });
    await stub.gardenMcpIncrement({ opId: "mcp-fetch-0001", slug: "health-longevity" });
    expect((await stub.gardenGet("health-longevity")).mcpFetches).toBe(1);
    await stub.gardenMcpReset({ opId: "mcp-reset-0001", slug: "health-longevity" });
    expect((await stub.gardenGet("health-longevity")).mcpFetches).toBe(0);
    await stub.gardenIncrement({ opId: "garden-view-0001", slug: "taken" });
    await stub.gardenIncrement({ opId: "garden-view-0002", slug: "taken" });
    expect(await stub.gardenGet("taken")).toEqual({ slug: "taken", views: 2, mcpFetches: 0 });
    for (let index = 0; index < 501; index += 1) await stub.pushFeedback({ opId: `feedback-op-${index.toString().padStart(4, "0")}`, message: `feedback ${index}`, ip: "198.51.100.1", validated: true });
    await runInDurableObject(stub, (_instance: PortfolioState, objectState) => {
      expect(objectState.storage.sql.exec<{ count: number }>("SELECT COUNT(*) AS count FROM feedback").one().count).toBe(500);
      expect(objectState.storage.sql.exec<{ raw: string }>("SELECT ip_hash AS raw FROM feedback LIMIT 1").one().raw).not.toBe("198.51.100.1");
      for (let index = 0; index <= 10_000; index += 1) objectState.storage.sql.exec("INSERT OR REPLACE INTO operations(op_id, endpoint, response_json, created_at) VALUES (?, 'seed', '{}', ?)", `seed-${index}`, Date.now());
    });
    await stub.limit({ opId: "limit-op-compaction", kind: "download", subject: "198.51.100.2" });
    await runInDurableObject(stub, (_instance: PortfolioState, objectState) => {
      expect(objectState.storage.sql.exec<{ count: number }>("SELECT COUNT(*) AS count FROM operations").one().count).toBeLessThanOrEqual(10_000);
    });
  });

  it("authenticates MCP article fetch mutations and rejects malformed slugs", async () => {
    const slug = "health-longevity";
    const call = (path: string, body: Record<string, unknown>) =>
      SELF.fetch(`https://portfolio-state-worker${path}`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-state-service-key": "test-state-key" },
        body: JSON.stringify(body),
      });

    const initialReset = await call("/v1/garden/mcp-fetches/reset", {
      opId: "mcp-http-reset-initial-0001",
      slug,
    });
    expect(initialReset.status).toBe(200);

    const increment = await call("/v1/garden/mcp-fetches/increment", {
      opId: "mcp-http-increment-0001",
      slug,
    });
    expect(increment.status).toBe(200);
    await expect(increment.json()).resolves.toMatchObject({ slug, mcpFetches: 1 });

    const reset = await call("/v1/garden/mcp-fetches/reset", {
      opId: "mcp-http-reset-0001",
      slug,
    });
    expect(reset.status).toBe(200);
    await expect(reset.json()).resolves.toMatchObject({ slug, mcpFetches: 0 });

    for (const [index, excludedSlug] of ["taken", "ai-false-positives", "well-formed-but-unknown", "../taken"].entries()) {
      for (const action of ["increment", "reset"]) {
        const invalid = await call(`/v1/garden/mcp-fetches/${action}`, {
          opId: `mcp-http-invalid-${index}-${action}`,
          slug: excludedSlug,
        });
        expect(invalid.status).toBe(400);
        await expect(invalid.json()).resolves.toEqual({ ok: false, code: "invalid_input" });
      }
    }
  });

  it("enforces both contact limits at exactly ten requests per hour", async () => {
    const stub = state();
    for (const kind of ["contact-intent", "validate-contact"] as const) {
      for (let index = 0; index < 10; index += 1) {
        await expect(stub.limit({
          opId: `${kind.replaceAll("-", "")}-${index.toString().padStart(2, "0")}`,
          kind,
          subject: `subject-${kind}`,
        })).resolves.toMatchObject({ success: true, limit: 10, remaining: 9 - index });
      }
      await expect(stub.limit({
        opId: `${kind.replaceAll("-", "")}-blocked`,
        kind,
        subject: `subject-${kind}`,
      })).resolves.toMatchObject({ success: false, limit: 10, remaining: 0 });
    }
  });

  it("enforces the cloud file boundary at exactly 120 requests per minute", async () => {
    const stub = state();
    for (let index = 0; index < 120; index += 1) {
      await expect(stub.limit({
        opId: `cloud-files-${index.toString().padStart(3, "0")}`,
        kind: "cloud-files",
        subject: "person@example.test:198.51.100.7",
      })).resolves.toMatchObject({ success: true, limit: 120, remaining: 119 - index });
    }
    await expect(stub.limit({
      opId: "cloud-files-blocked",
      kind: "cloud-files",
      subject: "person@example.test:198.51.100.7",
    })).resolves.toMatchObject({ success: false, limit: 120, remaining: 0 });
  });

  it("expires cloud file hits on a true rolling-window boundary", async () => {
    const stub = state();
    const subject = "rolling@example.test:198.51.100.8";
    const subjectBytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(subject));
    const subjectHash = [...new Uint8Array(subjectBytes)]
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
    await runInDurableObject(stub, (_instance: PortfolioState, objectState) => {
      objectState.storage.sql.exec(
        "INSERT INTO rate_hits(bucket, subject_hash, occurred_at) VALUES ('cloud-files', ?, ?)",
        subjectHash,
        Date.now() - 60_001,
      );
    });

    await expect(stub.limit({
      opId: "cloud-files-after-expiry",
      kind: "cloud-files",
      subject,
    })).resolves.toMatchObject({ success: true, limit: 120, remaining: 119 });
    await runInDurableObject(stub, (_instance: PortfolioState, objectState) => {
      expect(objectState.storage.sql.exec<{ count: number }>(
        "SELECT COUNT(*) AS count FROM rate_hits WHERE bucket = 'cloud-files' AND subject_hash = ?",
        subjectHash,
      ).one().count).toBe(1);
    });
  });

  it("globally compacts expired rate hits and fails closed at the storage cap", async () => {
    const expiredStub = state();
    await runInDurableObject(expiredStub, (_instance: PortfolioState, objectState) => {
      objectState.storage.sql.exec(
        "INSERT INTO rate_hits(bucket, subject_hash, occurred_at) VALUES ('download', 'expired-subject', ?)",
        Date.now() - 2 * 60 * 1000 - 1_001,
      );
    });
    await expiredStub.limit({ opId: "global-rate-compact-01", kind: "download", subject: "fresh-subject" });
    await runInDurableObject(expiredStub, (_instance: PortfolioState, objectState) => {
      expect(objectState.storage.sql.exec<{ count: number }>("SELECT COUNT(*) AS count FROM rate_hits WHERE subject_hash = 'expired-subject'").one().count).toBe(0);
    });

    const cappedStub = env.PORTFOLIO_STATE.getByName("portfolio-state-v1");
    await runInDurableObject(cappedStub, (_instance: PortfolioState, objectState) => {
      objectState.storage.sql.exec(`
        WITH RECURSIVE sequence(value) AS (
          SELECT 1 UNION ALL SELECT value + 1 FROM sequence WHERE value < 10000
        )
        INSERT INTO rate_hits(bucket, subject_hash, occurred_at)
        SELECT 'download', printf('subject-%05d', value), ? FROM sequence
      `, Date.now());
    });
    const response = await SELF.fetch("https://portfolio-state-worker/v1/rate/check", {
      method: "POST",
      headers: { "content-type": "application/json", "x-state-service-key": "test-state-key" },
      body: JSON.stringify({
        opId: "global-rate-capacity-01",
        kind: "download",
        subject: "new-subject",
      }),
    });
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ ok: false, code: "rate_limit_capacity" });
  });
});
