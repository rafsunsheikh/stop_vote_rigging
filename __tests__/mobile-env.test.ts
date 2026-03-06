import { envIssues, normalizePinBase } from "../mobile/lib/env";

describe("mobile env helpers", () => {
  it("normalizes pin base URL", () => {
    expect(normalizePinBase("https://example.com")).toBe("https://example.com/api");
    expect(normalizePinBase("https://example.com/api/")).toBe("https://example.com/api");
    expect(normalizePinBase("")).toBe("");
  });

  it("reports missing env values", () => {
    const issues = envIssues();
    expect(Array.isArray(issues)).toBe(true);
  });
});
