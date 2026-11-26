# Demo data

Each `*.json` file in this directory contains three equal-length arrays:

- `schemas`: the model (JSON Schema) for each example;
- `views`: the view (layout) for each example;
- `data`: the data instance for each example.

The arrays are zipped by index. Examples are rendered **once**, at docs build
time, by the unmodified `cjf.js` in the repository root. The browser only
receives static HTML; `cjf.js` is not part of the client bundle.

## Use in a doc

```md
<script setup>
import demo from '../demos/foo.json'
</script>

<CjfDemos :schemas="demo.schemas" :views="demo.views" :data="demo.data" />
```

`CjfDemos` is registered globally by the docs theme, so no component import is
needed.

## Regenerate

`npm run docs:dev` and `npm run docs:build` generate the static demo HTML
automatically. To run the generator manually:

```bash
npm run docs:gen
```

Output goes to `docs/.vitepress/generated/demos.json` and is not committed.

## Notes

- All examples are read-only: text controls are rendered with `readonly`,
  checkboxes/selects with `disabled`, interactive buttons are removed, and the
  generated `<form>` is converted to a `<div>`.
- The same schema/view/data triple may not be repeated inside one file, because
  the generated DOM ids are derived from its content.
- Files are read from this directory only (no subdirectories).
