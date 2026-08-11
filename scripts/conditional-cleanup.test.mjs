import { describe, expect, it, vi } from "vitest";
import { withConditionalCleanup } from "./conditional-cleanup.mjs";

describe("conditional cleanup", () => {
  it("does not clean up when startup failed before the container ran", async () => {
    const original = new Error("docker permission denied");
    const cleanup = vi.fn();
    await expect(withConditionalCleanup({
      start: async () => { throw original; },
      isStarted: async () => false,
      work: vi.fn(),
      cleanup,
    })).rejects.toBe(original);
    expect(cleanup).not.toHaveBeenCalled();
  });

  it("cleans a container that started before startup reported failure", async () => {
    const original = new Error("health check failed");
    const cleanup = vi.fn();
    await expect(withConditionalCleanup({
      start: async () => { throw original; },
      isStarted: async () => true,
      work: vi.fn(),
      cleanup,
    })).rejects.toBe(original);
    expect(cleanup).toHaveBeenCalledOnce();
  });

  it("keeps the primary error when cleanup also fails", async () => {
    const original = new Error("integration failed");
    const cleanupError = new Error("cleanup failed");
    const reported = vi.fn();
    await expect(withConditionalCleanup({
      start: async () => {},
      isStarted: async () => true,
      work: async () => { throw original; },
      cleanup: async () => { throw cleanupError; },
      onCleanupError: reported,
    })).rejects.toBe(original);
    expect(reported).toHaveBeenCalledWith(cleanupError);
  });

  it("reports cleanup failure when there was no earlier error", async () => {
    const cleanupError = new Error("cleanup failed");
    await expect(withConditionalCleanup({
      start: async () => {},
      isStarted: async () => true,
      work: async () => "ok",
      cleanup: async () => { throw cleanupError; },
    })).rejects.toBe(cleanupError);
  });
});
