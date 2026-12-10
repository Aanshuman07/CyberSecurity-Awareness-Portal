import { describe, it, expect } from "vitest";
import type { AddressInfo } from "net";
import { createServer } from "./index";

async function withServer(
  fn: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const app = createServer();
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const addr = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  }
}

describe("Express API endpoints", () => {
  it("responds to GET /api/health and GET /api/ping", async () => {
    await withServer(async (baseUrl) => {
      const healthRes = await fetch(`${baseUrl}/api/health`);
      expect(healthRes.status).toBe(200);
      const health = await healthRes.json();
      expect(health.status).toBe("ok");
      expect(typeof health.aiConfigured).toBe("boolean");

      const pingRes = await fetch(`${baseUrl}/api/ping`);
      expect(pingRes.status).toBe(200);
    });
  });

  it("validates POST /api/ai/chat input and rejects empty messages", async () => {
    await withServer(async (baseUrl) => {
      const badRes = await fetch(`${baseUrl}/api/ai/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "   " }),
      });
      expect(badRes.status).toBe(400);
    });
  });

  it("issues and verifies certificates via /api/certificates/*", async () => {
    await withServer(async (baseUrl) => {
      const issueRes = await fetch(`${baseUrl}/api/certificates/issue`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          credentialId: "CS-TEST-VERIFY1",
          courseId: "cybersec-fundamentals",
          courseTitle: "Cybersecurity Fundamentals",
          recipientName: "Anshuman Raj",
        }),
      });
      expect(issueRes.status).toBe(201);

      const verifyRes = await fetch(
        `${baseUrl}/api/certificates/verify/CS-TEST-VERIFY1`,
      );
      expect(verifyRes.status).toBe(200);
      const verified = await verifyRes.json();
      expect(verified.verified).toBe(true);
      expect(verified.certificate.recipientName).toBe("Anshuman Raj");

      const missingRes = await fetch(
        `${baseUrl}/api/certificates/verify/CS-DOES-NOT-EXIST`,
      );
      expect(missingRes.status).toBe(404);
    });
  });
});
