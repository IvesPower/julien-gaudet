import { describe, expect, it } from "vitest";
import {
  boundCenter,
  landingPoint,
  releaseVelocity,
  SAMPLES_PER_SECOND,
  type SpringState,
  springPath,
  stepSpring,
  widthAt,
} from "./slide-pill";

describe("widthAt", () => {
  const centers = [50, 150, 270];
  const widths = [80, 100, 60];

  it("gives a section its own width", () => {
    expect(centers.map((c) => widthAt(c, centers, widths))).toEqual(widths);
  });

  it("blends the widths between two sections", () => {
    expect(widthAt(100, centers, widths)).toBe(90);
    expect(widthAt(210, centers, widths)).toBe(80);
  });

  it("keeps the end widths outside the bar", () => {
    expect(widthAt(-20, centers, widths)).toBe(80);
    expect(widthAt(400, centers, widths)).toBe(60);
  });
});

describe("boundCenter", () => {
  it("follows the pointer between the first and the last section", () => {
    expect(boundCenter(120, 50, 270)).toBe(120);
  });

  it("resists more and more past the ends", () => {
    const near = 270 - boundCenter(280, 50, 270);
    const far = 270 - boundCenter(470, 50, 270);
    expect(near).toBeLessThan(0);
    expect(near).toBeGreaterThan(-10);
    expect(far).toBeGreaterThan(-60);
    expect(50 - boundCenter(40, 50, 270)).toBeCloseTo(-near);
  });
});

describe("releaseVelocity", () => {
  const history = [
    { time: 0, x: 0 },
    { time: 50, x: 40 },
  ];

  it("reads the speed of the last moves, in pixels per second", () => {
    expect(releaseVelocity(history, 60)).toBe(800);
  });

  it("is zero when the pointer paused before the release", () => {
    expect(releaseVelocity(history, 400)).toBe(0);
  });

  it("is zero without two moves and capped for a violent one", () => {
    expect(releaseVelocity(history.slice(1), 60)).toBe(0);
    expect(
      releaseVelocity(
        [
          { time: 0, x: 0 },
          { time: 10, x: -900 },
        ],
        10,
      ),
    ).toBe(-2500);
  });
});

describe("landingPoint", () => {
  it("throws the pill in the direction of the gesture", () => {
    expect(landingPoint(100, 0)).toBe(100);
    expect(landingPoint(100, 1000)).toBeGreaterThan(140);
    expect(landingPoint(100, -1000)).toBeLessThan(60);
  });
});

/** Runs a spring from 0 to 100 at 60 frames per second until it rests. */
const run = (damping: number) => {
  let state: SpringState = { x: 0, v: 0 };
  let highest = 0;
  let frames = 0;
  while (!(state.x === 100 && state.v === 0) && frames < 600) {
    state = stepSpring(state, 100, 1 / 60, damping);
    highest = Math.max(highest, state.x);
    frames += 1;
  }
  return { state, highest, frames };
};

describe("stepSpring", () => {
  it("settles exactly on its target, within a second", () => {
    const { state, highest, frames } = run(1);
    expect(state).toEqual({ x: 100, v: 0 });
    expect(highest).toBeLessThanOrEqual(100.1);
    expect(frames).toBeLessThan(60);
  });

  it("goes a little past its target after a throw", () => {
    expect(run(0.8).highest).toBeGreaterThan(100.5);
  });

  it("stays stable after a long frame", () => {
    const state = stepSpring({ x: 0, v: 0 }, 100, 5, 1);
    expect(state.x).toBeGreaterThan(0);
    expect(state.x).toBeLessThanOrEqual(100);
  });
});

describe("springPath", () => {
  it("goes from the current state to exactly the target", () => {
    const path = springPath({ x: 0, v: 0 }, 100, 1);
    expect(path[0]).toEqual({ x: 0, v: 0 });
    expect(path.at(-1)).toEqual({ x: 100, v: 0 });
    expect(path.length).toBeLessThan(SAMPLES_PER_SECOND);
  });

  it("starts at the speed of the gesture", () => {
    const [, thrown] = springPath({ x: 0, v: 2000 }, 100, 0.8);
    const [, still] = springPath({ x: 0, v: 0 }, 100, 0.8);
    expect(thrown?.x).toBeGreaterThan((still?.x ?? 0) + 10);
  });

  it("does not move when it is already there", () => {
    expect(springPath({ x: 100, v: 0 }, 100, 1)).toEqual([{ x: 100, v: 0 }]);
  });
});
