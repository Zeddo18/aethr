import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readJsonBody, readRequestBytes } from "../lib/http-request";

const jsonRequest = (body: string, headers: Record<string, string> = {}) =>
  new Request("https://aethr.example.test/api/test", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body,
  });

describe("bounded HTTP request parsing", () => {
  it("parses a valid JSON body within its byte budget", async () => {
    const result = await readJsonBody(jsonRequest('{"meal":"lunch"}'), 128);
    expect(result).toEqual({ ok: true, value: { meal: "lunch" } });
  });

  it("rejects JSON bodies larger than the configured limit", async () => {
    const result = await readJsonBody(jsonRequest('{"notes":"' + "x".repeat(40) + '"}'), 24);
    expect(result).toMatchObject({ ok: false, status: 413 });
  });

  it("checks a declared Content-Length before reading the stream", async () => {
    const result = await readRequestBytes(
      jsonRequest("{}", { "Content-Length": "2048" }),
      64,
    );
    expect(result).toMatchObject({ ok: false, status: 413 });
  });

  it("rejects malformed Content-Length values", async () => {
    const result = await readRequestBytes(
      jsonRequest("{}", { "Content-Length": "2e3" }),
      64,
    );
    expect(result).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects unsupported content types", async () => {
    const request = new Request("https://aethr.example.test/api/test", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: "{}",
    });
    const result = await readJsonBody(request, 64);
    expect(result).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects malformed JSON and empty bodies", async () => {
    expect(await readJsonBody(jsonRequest("{bad"), 64))
      .toMatchObject({ ok: false, status: 400 });
    expect(await readJsonBody(jsonRequest(""), 64))
      .toMatchObject({ ok: false, status: 400 });
  });

  it("rejects invalid UTF-8 rather than silently replacing bytes", async () => {
    const request = new Request("https://aethr.example.test/api/test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: new Uint8Array([0xff, 0xfe]),
    });
    expect(await readJsonBody(request, 64)).toMatchObject({ ok: false, status: 400 });
  });

  it("rejects invalid byte budgets", async () => {
    await expect(readRequestBytes(jsonRequest("{}"), 0)).rejects.toThrow(RangeError);
  });
});

describe("state-changing API request protections", () => {
  const routes = [
    "app/api/activities/route.ts",
    "app/api/ai/confirm/route.ts",
    "app/api/ai/parse/route.ts",
    "app/api/ai/transcribe/route.ts",
    "app/api/nutrition/library/route.ts",
    "app/api/nutrition/log-saved/route.ts",
    "app/api/reminders/route.ts",
    "app/api/wellness/route.ts",
    "app/api/account/delete/route.ts",
  ];

  it("requires a same-origin check on every account-mutating API route", () => {
    for (const path of routes) {
      const source = readFileSync(join(process.cwd(), path), "utf8");
      expect(source, path).toContain("isSameOriginRequest(request)");
    }
  });


  it("marks every authenticated API response as private and non-cacheable", () => {
    const middleware = readFileSync(join(process.cwd(), "lib/supabase/middleware.ts"), "utf8");
    expect(middleware).toContain('response.headers.set("Cache-Control", "private, no-store")');
    expect(middleware).toContain('response.headers.set("Vary", "Cookie")');
  });

  it("uses bounded streaming reads for every JSON or multipart mutation", () => {
    const jsonRoutes = routes.filter(path => !path.endsWith("ai/transcribe/route.ts"));
    for (const path of jsonRoutes) {
      const source = readFileSync(join(process.cwd(), path), "utf8");
      expect(source, path).toContain("readJsonBody(request");
    }
    const audio = readFileSync(join(process.cwd(), "app/api/ai/transcribe/route.ts"), "utf8");
    expect(audio).toContain("readRequestBytes(request");
    expect(audio).toContain("boundedRequest.formData()");
  });
});
