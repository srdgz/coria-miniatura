import { describe, expect, it } from "vitest";
import { splitLead } from "./lead.ts";

describe("splitLead", () => {
  it("takes the first sentence as the lead and keeps the rest", () => {
    expect(splitLead("La torre domina el norte. Se hizo en 1473. Es privada.")).toEqual({
      lead: "La torre domina el norte.",
      rest: "Se hizo en 1473. Es privada.",
    });
  });

  it("keeps a single sentence whole", () => {
    expect(splitLead("Una sola frase.")).toEqual({ lead: "Una sola frase.", rest: "" });
    expect(splitLead("Sin punto final")).toEqual({ lead: "Sin punto final", rest: "" });
  });
});
