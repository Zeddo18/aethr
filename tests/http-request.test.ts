import { describe, expect, it } from "vitest";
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
