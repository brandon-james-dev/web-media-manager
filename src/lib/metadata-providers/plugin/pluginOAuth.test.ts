import { describe, expect, it } from "vitest";
import { createCodeChallenge, createCodeVerifier } from "./pluginOAuth";

describe("createCodeVerifier", () => {
  it("produces an unreserved base64url string of legal length", () => {
    const verifier = createCodeVerifier();

    // RFC 7636 §4.1: 43–128 characters from the unreserved set.
    expect(verifier.length).toBeGreaterThanOrEqual(43);
    expect(verifier.length).toBeLessThanOrEqual(128);
    expect(verifier).toMatch(/^[A-Za-z0-9\-._~]+$/);
  });

  it("does not repeat between calls", () => {
    expect(createCodeVerifier()).not.toBe(createCodeVerifier());
  });
});

describe("createCodeChallenge", () => {
  it("matches the RFC 7636 appendix B vector", async () => {
    // The published example: S256(verifier) is a fixed challenge.
    const challenge = await createCodeChallenge(
      "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"
    );

    expect(challenge).toBe("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM");
  });

  it("emits base64url without padding", async () => {
    const challenge = await createCodeChallenge(createCodeVerifier());

    expect(challenge).not.toContain("=");
    expect(challenge).not.toContain("+");
    expect(challenge).not.toContain("/");
  });
});
