# Rules

[API](https://jsonforms.io/api/core/interfaces/rule.html)

Rules allow for dynamic aspects for a form, e.g. by hiding or disabling UI schema elements.

A rule may be attached to any UI schema element and can be defined with the `rule` property:

```json
"rule": {
  "effect": "HIDE",
  "condition": {
    "scope": "#/properties/counter",
    "schema": { "const": 10 }
  }
}
```

A rule works by evaluating the `condition`; when it is true, the associated `effect` is applied.

## Rule Effect

The supported effects are:

- `HIDE`: hide the UI schema element
- `SHOW`: show the UI schema element
- `DISABLE`: disable the UI schema element
- `ENABLE`: enable the UI schema element

## Rule Condition

A condition contains:

- `scope`: the data path to evaluate
- `schema`: the condition schema
- `failWhenUndefined`: optional boolean

The current runtime supports a deliberately small JSON Schema subset:

- `const`: strict equality, `value === schema.const`
- `not`: invert a nested condition
- boolean schemas: `true` always matches, `false` never matches

Other JSON Schema keywords such as `enum`, `type`, `minimum`, `properties`, `required`, `contains`, `allOf` or `if` are not evaluated yet.

Because `const` uses strict equality, it is intended for primitive values:

```json
"rule": {
  "effect": "HIDE",
  "condition": {
    "scope": "#/properties/counter",
    "schema": { "const": 10 }
  }
}
```

The control is hidden when `counter` is exactly `10`.

`not` can be used to invert a condition:

```json
"rule": {
  "effect": "SHOW",
  "condition": {
    "scope": "#/properties/counter",
    "schema": { "not": { "const": 10 } }
  }
}
```

The control is shown when `counter` is not `10`.

If the `scope` resolves to `undefined`, the condition is true unless `failWhenUndefined` is set:

```json
"rule": {
  "effect": "SHOW",
  "condition": {
    "scope": "#/properties/counter",
    "schema": { "const": 1 },
    "failWhenUndefined": true
  }
}
```

With `failWhenUndefined: true`, a missing value makes the condition false.
