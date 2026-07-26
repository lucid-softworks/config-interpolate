import { describe, expect, it } from "vitest";

import { ConfigInterpolationError, interpolateConfig } from "../src/index.js";

describe("interpolateConfig", () => {
  it("resolves exact and embedded references immutably", () => {
    const input = {
      base: 3000,
      copy: "${base}",
      nested: {
        label: "port-${base}",
        list: ["${base}", true],
      },
    };
    expect(interpolateConfig(input)).toEqual({
      base: 3000,
      copy: 3000,
      nested: { label: "port-3000", list: [3000, true] },
    });
    expect(input.copy).toBe("${base}");
  });

  it("resolves reference chains once", () => {
    expect(interpolateConfig({ a: "${b}", b: "${c}", c: "done" })).toEqual({
      a: "done",
      b: "done",
      c: "done",
    });
  });

  it.each([
    [{ value: "${missing}" }, "Missing configuration interpolation"],
    [{ a: "${b}", b: "${a}" }, "Configuration interpolation cycle"],
    [{ object: {}, value: "prefix-${object}" }, "Cannot embed non-scalar"],
  ])("reports invalid interpolation", (input, message) => {
    expect(() => interpolateConfig(input)).toThrow(message);
    expect(() => interpolateConfig(input)).toThrow(ConfigInterpolationError);
  });

  it("copies dangerous property names safely", () => {
    const input = JSON.parse('{"__proto__":"safe"}') as Record<string, unknown>;
    expect(interpolateConfig(input)["__proto__"]).toBe("safe");
  });
});
