# `@lucid-softworks/config-interpolate`

Immutable `${path.to.value}` references across a merged configuration object.

```ts
interpolateConfig({
  host: "localhost",
  origin: "https://${host}:${port}",
  port: 3000,
});
```

Exact references preserve the referenced value's type. Embedded references must
be scalar. Missing paths and cycles produce focused errors.
