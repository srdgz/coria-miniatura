import ReactThreeTestRenderer from "@react-three/test-renderer";
import { afterEach, describe, expect, it } from "vitest";
import data from "../../data/city/coria.city.json";
import { cityDataSchema } from "../../domain/city/schema.ts";
import { useAppStore } from "../../state/store.ts";
import { FiestaLayer } from "./Fiesta.tsx";

const city = cityDataSchema.parse(data);

const PIECES = ["talanqueras", "fences", "scarves", "toril", "encierro", "capazo"];

afterEach(() => {
  useAppStore.setState({ fiesta: false });
});

async function layer() {
  const renderer = await ReactThreeTestRenderer.create(
    <FiestaLayer
      squares={city.squares}
      streets={city.streets}
      buildings={city.buildings}
      walls={city.walls}
      walled={city.walledArea}
      heightAt={() => 0}
      datum={0}
    />,
  );
  return (name: string) =>
    renderer.scene.findAll((item) => (item.instance as { name?: unknown }).name === name).length;
}

describe("FiestaLayer", () => {
  it("puts up nothing on an ordinary day", async () => {
    const count = await layer();
    for (const name of PIECES) expect(count(name)).toBe(0);
  });

  it("puts up the talanqueras, the fences, the scarves, the toril, the encierro and the Capazo in the Sanjuanes", async () => {
    useAppStore.setState({ fiesta: true });
    const count = await layer();
    for (const name of PIECES) expect(count(name)).toBe(1);
  });
});
