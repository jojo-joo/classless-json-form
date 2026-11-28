# Demo data

Each `*.json` file in this directory contains three equal-length arrays:

- `models`: the model (JSON Schema) for each example;
- `views`: the view (UI Schema) for each example;
- `data`: the data instance for each example.

The arrays are zipped by index. Every example is a complete, independent form
instance: the docs build calls `CJF.render(root, model, view, data)` once per
example with the unmodified `cjf.js` in the repository root. The browser only
receives static HTML; `cjf.js` is not part of the client bundle.

## Use in a doc

```md
<script setup>
import demo from './demos/foo.json'
</script>

<CjfDemos :models="demo.models" :views="demo.views" :data="demo.data" />
```

`CjfDemos` is registered globally by the docs theme, so no component import is
needed.

## View shape

A view is a JSON Forms-style UI Schema:

- a `Control` has a mandatory `scope` (a JSON Pointer such as
  `#/properties/name`) and an optional `label`;
- a layout has `elements`, for example `VerticalLayout`, `HorizontalLayout`,
  `Group`, `Categorization` / `Category`;
- the root view is one of those elements. Set `options.form` on the root to
  choose the layout: it defaults to `"stacked"` (labels above controls),
  `"aligned"` puts labels to the left, and `"aligned-A-B"` sets the grid ratio
  (for example `"aligned-1-1"`).

Array controls can use `options.detail` to choose between the table view
(`DEFAULT`), generated detail blocks (`GENERATED`) and an inlined UI Schema
object.

## Regenerate

`npm run docs:dev` and `npm run docs:build` generate the static demo HTML
automatically. To run the generator manually:

```bash
npm run docs:gen
```

Output goes to `docs/.vitepress/generated/demos.json` and is not committed.

## Notes

- All examples are read-only: text controls are rendered with `readonly`,
  checkboxes/radios/selects with `disabled`, interactive buttons are removed,
  and the generated `<form>` is converted to a `<div>`.
- The same model/view/data triple may not be repeated inside one file, because
  the generated DOM ids are derived from its content.
- Files are read from this directory only (no subdirectories).
