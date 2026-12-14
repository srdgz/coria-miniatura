import { describe, expect, it } from "vitest";
import { MODEL_DISC } from "../model/area.ts";
import { CLOUDS, cloudAt, cloudSpan, formClouds } from "./clouds.ts";

describe("clouds", () => {
  const clouds = formClouds(MODEL_DISC);

  it("are always the same few clouds", () => {
    expect(clouds).toHaveLength(CLOUDS.count);
    expect(formClouds(MODEL_DISC)).toEqual(clouds);
  });

  it("drift with the wind and come round again", () => {
    for (const cloud of clouds) {
      const now = cloudAt(cloud, MODEL_DISC, 0);
      const later = cloudAt(cloud, MODEL_DISC, 10);
      expect(Math.hypot(later.x - now.x, later.z - now.z)).toBeCloseTo(cloud.speed * 10, 0);
      const round = cloudAt(cloud, MODEL_DISC, cloudSpan(MODEL_DISC, cloud.size) / cloud.speed);
      expect(round.x).toBeCloseTo(now.x);
      expect(round.z).toBeCloseTo(now.z);
    }
  });

  it("fade out beyond the edge of the model and are solid over it", () => {
    const cloud = clouds[2] as (typeof clouds)[number];
    let faded = 0;
    let solid = 0;
    for (let time = 0; time < 400; time += 1) {
      const { x, z, opacity } = cloudAt(cloud, MODEL_DISC, time);
      const away = Math.hypot(x - MODEL_DISC.centerX, z - MODEL_DISC.centerZ);
      expect(opacity).toBeGreaterThanOrEqual(0);
      expect(opacity).toBeLessThanOrEqual(1);
      if (away > MODEL_DISC.radius + cloud.size * 0.2) faded += opacity === 0 ? 1 : 0;
      if (away < MODEL_DISC.radius - cloud.size * 0.4) solid += opacity === 1 ? 1 : 0;
    }
    expect(faded).toBeGreaterThan(0);
    expect(solid).toBeGreaterThan(0);
  });
});
