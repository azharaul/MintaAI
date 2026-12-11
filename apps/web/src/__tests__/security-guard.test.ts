import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import {
  isAllowedLocalHost,
  isAllowedLocalOrigin,
  validateLocalApiRequest,
} from "@/lib/server/http";
import { config as proxyConfig, proxy } from "@/proxy";
import nextConfig, {
  CONTENT_SECURITY_POLICY,
  SECURITY_HEADERS,
} from "../../next.config";

describe("isAllowedLocalHost", () => {
  it.each([
    "127.0.0.1",
    "127.0.0.1:3000",
    "127.0.0.1:65535",
    "localhost",
    "localhost:3000",
    "LOCALHOST:8080",
    "[::1]",
    "[::1]:3000",
    "  localhost:3000  ",
  ])("allows loopback host %s", (host) => {
    expect(isAllowedLocalHost(host)).toBe(true);
  });

  it.each([
    null,
    "",
    "   ",
    "evil.com",
    "evil.com:3000",
    "localhost.evil.com",
    "localhost.evil.com:3000",
    "evil.localhost",
    "127.0.0.1.nip.io",
    "127.0.0.1.evil.com:3000",
    "127.0.0.2",
    "127.0.0.2:3000",
    "0.0.0.0:3000",
    "192.168.1.10:3000",
    "::1",
    "localhost:",
    "localhost:0",
    "localhost:65536",
    "localhost:abc",
    "localhost:3000@evil.com",
    "evil.com@localhost:3000",
    "localhost/api",
    "localhost:3000, evil.com",
    "http://localhost:3000",
    "localhost\r\nX-Injected: 1",
  ])("rejects non-loopback or malformed host %j", (host) => {
    expect(isAllowedLocalHost(host)).toBe(false);
  });
});

describe("isAllowedLocalOrigin", () => {
  it.each([
    "http://127.0.0.1",
    "http://127.0.0.1:3000",
    "https://127.0.0.1",
    "https://127.0.0.1:3443",
    "http://localhost",
    "http://localhost:3000",
    "https://localhost",
    "https://localhost:3000",
    "HTTP://LOCALHOST:3000",
    "http://[::1]",
    "http://[::1]:3000",
    "https://[::1]:8443",
  ])("allows loopback origin %s", (origin) => {
    expect(isAllowedLocalOrigin(origin)).toBe(true);
  });

  it.each([
    null,
    "",
    "null",
    "https://evil.com",
    "http://attacker.example:3000",
    "http://localhost.evil.com",
    "http://localhost.evil.com:3000",
    "http://evil.localhost:3000",
    "http://127.0.0.1.evil.com",
    "http://127.0.0.2:3000",
    "http://0.0.0.0:3000",
    "http://localhost:3000/",
    "http://localhost:3000/api",
    "http://localhost@evil.com",
    "http://evil.com@localhost:3000",
    "file://localhost",
    "ws://localhost:3000",
    "javascript:alert(1)",
    "http://localhost:0",
    "http://localhost:70000",
    "http://localhost:3000\r\nX-Injected: 1",
  ])("rejects non-loopback or malformed origin %j", (origin) => {
    expect(isAllowedLocalOrigin(origin)).toBe(false);
  });
});

describe("validateLocalApiRequest", () => {
  it("rejects DNS rebinding requests with non-loopback Host on GET and mutating methods", () => {
    for (const method of ["GET", "POST", "PUT", "PATCH", "DELETE"]) {
      const result = validateLocalApiRequest({
        method,
        host: "rebind.evil.com:3000",
        origin: null,
        secFetchSite: null,
      });

      expect(result).toEqual({
        ok: false,
        status: 403,
        code: "FORBIDDEN_HOST",
        message: expect.any(String),
      });
    }
  });

  it("rejects empty Host header", () => {
    const result = validateLocalApiRequest({
      method: "GET",
      host: "",
      origin: null,
      secFetchSite: null,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe(403);
      expect(result.code).toBe("FORBIDDEN_HOST");
    }
  });

  it("allows legitimate loopback browser GET and mutating requests", () => {
    expect(
      validateLocalApiRequest({
        method: "GET",
        host: "127.0.0.1:3000",
        origin: null,
        secFetchSite: "same-origin",
      }),
    ).toEqual({ ok: true });

    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      expect(
        validateLocalApiRequest({
          method,
          host: "localhost:3000",
          origin: "http://localhost:3000",
          secFetchSite: "same-origin",
        }),
      ).toEqual({ ok: true });

      expect(
        validateLocalApiRequest({
          method,
          host: "[::1]:3000",
          origin: "http://[::1]:3000",
          secFetchSite: "none",
        }),
      ).toEqual({ ok: true });
    }
  });

  it("allows legitimate CLI/MCP loopback requests without Origin or Sec-Fetch-Site", () => {
    for (const method of ["GET", "POST", "PUT", "PATCH", "DELETE"]) {
      expect(
        validateLocalApiRequest({
          method,
          host: "127.0.0.1:3000",
          origin: null,
          secFetchSite: null,
        }),
      ).toEqual({ ok: true });
    }
  });

  it("rejects CSRF requests with non-loopback or opaque Origin on mutating methods", () => {
    for (const method of ["POST", "PUT", "PATCH", "DELETE", "post"]) {
      for (const origin of ["https://evil.com", "null", "http://localhost.evil.com"]) {
        const result = validateLocalApiRequest({
          method,
          host: "127.0.0.1:3000",
          origin,
          secFetchSite: "same-origin",
        });

        expect(result).toEqual({
          ok: false,
          status: 403,
          code: "FORBIDDEN_ORIGIN",
          message: expect.any(String),
        });
      }
    }
  });

  it("rejects cross-site Sec-Fetch-Site headers on mutating methods", () => {
    for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
      for (const secFetchSite of ["cross-site", "same-site", ""]) {
        const result = validateLocalApiRequest({
          method,
          host: "127.0.0.1:3000",
          origin: "http://127.0.0.1:3000",
          secFetchSite,
        });

        expect(result).toEqual({
          ok: false,
          status: 403,
          code: "FORBIDDEN_CROSS_SITE",
          message: expect.any(String),
        });
      }
    }
  });

  it("allows safe GET requests with loopback Host even if Sec-Fetch-Site is cross-site", () => {
    expect(
      validateLocalApiRequest({
        method: "GET",
        host: "127.0.0.1:3000",
        origin: null,
        secFetchSite: "cross-site",
      }),
    ).toEqual({ ok: true });
  });
});

describe("Next.js API security proxy", () => {
  it("matches all /api/* routes", () => {
    expect(proxyConfig.matcher).toEqual(["/api/:path*"]);
  });

  it("blocks DNS rebinding requests with 403 FORBIDDEN_HOST JSON response", async () => {
    const req = new NextRequest("http://127.0.0.1:3000/api/projects", {
      method: "GET",
      headers: { host: "attacker.example:3000" },
    });

    const res = proxy(req);
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe("FORBIDDEN_HOST");
    expect(body.error.message).toBeTruthy();
  });

  it("blocks evil Origin POST requests with 403 FORBIDDEN_ORIGIN", async () => {
    const req = new NextRequest("http://127.0.0.1:3000/api/projects", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3000",
        origin: "https://evil.example",
      },
    });

    const res = proxy(req);
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe("FORBIDDEN_ORIGIN");
  });

  it("blocks cross-site Sec-Fetch-Site DELETE requests with 403 FORBIDDEN_CROSS_SITE", async () => {
    const req = new NextRequest("http://127.0.0.1:3000/api/projects/1", {
      method: "DELETE",
      headers: {
        host: "127.0.0.1:3000",
        origin: "http://127.0.0.1:3000",
        "sec-fetch-site": "cross-site",
      },
    });

    const res = proxy(req);
    expect(res.status).toBe(403);
    const body = (await res.json()) as { error: { code: string; message: string } };
    expect(body.error.code).toBe("FORBIDDEN_CROSS_SITE");
  });

  it("allows legitimate loopback browser and CLI/MCP requests through", () => {
    const browserReq = new NextRequest("http://127.0.0.1:3000/api/projects", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3000",
        origin: "http://127.0.0.1:3000",
        "sec-fetch-site": "same-origin",
      },
    });
    expect(proxy(browserReq).status).toBe(200);

    const cliReq = new NextRequest("http://127.0.0.1:3000/api/projects", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3000",
      },
    });
    expect(proxy(cliReq).status).toBe(200);
  });
});

describe("next.config.ts CSP and security headers", () => {
  it("disables X-Powered-By header and returns all 7 security headers on /:path*", async () => {
    expect(nextConfig.poweredByHeader).toBe(false);
    expect(typeof nextConfig.headers).toBe("function");

    const rules = await nextConfig.headers!();
    expect(rules).toHaveLength(1);
    expect(rules[0]?.source).toBe("/:path*");
    expect(rules[0]?.headers).toEqual(SECURITY_HEADERS);
    expect(SECURITY_HEADERS).toHaveLength(7);

    const headerMap = new Map(SECURITY_HEADERS.map((h) => [h.key, h.value]));
    expect(headerMap.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headerMap.get("X-Frame-Options")).toBe("DENY");
    expect(headerMap.get("Referrer-Policy")).toBe("no-referrer");
    expect(headerMap.get("Permissions-Policy")).toBe(
      "camera=(), microphone=(), geolocation=(), interest-cohort=()",
    );
    expect(headerMap.get("Cross-Origin-Opener-Policy")).toBe("same-origin");
    expect(headerMap.get("Cross-Origin-Resource-Policy")).toBe("same-origin");

    const csp = headerMap.get("Content-Security-Policy");
    expect(csp).toBe(CONTENT_SECURITY_POLICY);
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("script-src 'self' 'unsafe-inline' 'unsafe-eval'");
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp).toContain("img-src 'self' data: blob:");
    expect(csp).toContain("font-src 'self' data:");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
  });
});
