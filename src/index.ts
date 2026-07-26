import {
  getConfigValue,
  isConfigObject,
  type ConfigObject,
  type ConfigPath,
} from "@lucid-softworks/config-core";

export class ConfigInterpolationError extends Error {
  override readonly name = "ConfigInterpolationError";
}

const referencePattern = /\$\{([^}]+)\}/gu;
const exactReferencePattern = /^\$\{([^}]+)\}$/u;

export function interpolateConfig(values: ConfigObject): ConfigObject {
  const cache = new Map<string, unknown>();
  const active = new Set<string>();

  const resolvePath = (path: ConfigPath): unknown => {
    const key = path.join(".");
    if (cache.has(key)) return cache.get(key);
    if (active.has(key))
      throw new ConfigInterpolationError(
        `Configuration interpolation cycle at ${key}`,
      );
    const raw = getConfigValue(values, path);
    if (raw === undefined)
      throw new ConfigInterpolationError(
        `Missing configuration interpolation: ${key}`,
      );
    active.add(key);
    const output = resolveValue(raw, path);
    active.delete(key);
    cache.set(key, output);
    return output;
  };

  const resolveString = (value: string): unknown => {
    const exact = exactReferencePattern.exec(value);
    if (exact) return resolvePath(exact[1]!.split("."));
    return value.replace(referencePattern, (_match, reference: string) => {
      const resolved = resolvePath(reference.split("."));
      if (resolved !== null && typeof resolved === "object")
        throw new ConfigInterpolationError(
          `Cannot embed non-scalar configuration: ${reference}`,
        );
      return String(resolved);
    });
  };

  const resolveValue = (value: unknown, path: ConfigPath): unknown => {
    if (typeof value === "string") return resolveString(value);
    if (Array.isArray(value))
      return value.map((child, index) =>
        resolveValue(child, [...path, String(index)]),
      );
    if (!isConfigObject(value)) return value;
    const output: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      Object.defineProperty(output, key, {
        configurable: true,
        enumerable: true,
        value: resolveValue(child, [...path, key]),
        writable: true,
      });
    }
    return output;
  };

  return resolveValue(values, []) as ConfigObject;
}
