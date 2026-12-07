import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCountdown } from "./countdown";

describe("createCountdown", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("fires once after the duration", () => {
    const done = vi.fn<() => void>();
    createCountdown(20_000, done).restart();
    vi.advanceTimersByTime(19_999);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_000);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("holds while paused and resumes with the time left", () => {
    const done = vi.fn<() => void>();
    const countdown = createCountdown(20_000, done);
    countdown.restart();
    vi.advanceTimersByTime(5_000);
    countdown.pause();
    vi.advanceTimersByTime(60_000);
    expect(done).not.toHaveBeenCalled();
    expect(countdown.remaining()).toBe(15_000);
    countdown.resume();
    vi.advanceTimersByTime(14_999);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("starts again from the full duration", () => {
    const done = vi.fn<() => void>();
    const countdown = createCountdown(20_000, done);
    countdown.restart();
    vi.advanceTimersByTime(19_000);
    countdown.restart();
    vi.advanceTimersByTime(19_999);
    expect(done).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(done).toHaveBeenCalledTimes(1);
  });

  it("stays paused with the full time when restarted while paused", () => {
    const done = vi.fn<() => void>();
    const countdown = createCountdown(20_000, done);
    countdown.restart();
    countdown.pause();
    countdown.restart();
    vi.advanceTimersByTime(60_000);
    expect(done).not.toHaveBeenCalled();
    expect(countdown.remaining()).toBe(20_000);
  });

  it("never fires once stopped", () => {
    const done = vi.fn<() => void>();
    const countdown = createCountdown(20_000, done);
    countdown.restart();
    countdown.stop();
    vi.advanceTimersByTime(60_000);
    expect(done).not.toHaveBeenCalled();
  });
});
