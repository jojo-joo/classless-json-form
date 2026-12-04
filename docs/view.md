# View

Our `view` is a subset of the JSON Forms UI Schema. It describes the general layout of a form and is a regular JSON object. It is built from UI Schema elements, which can be categorized into Controls and Layouts.

Some UI Schema elements allow an `options` property which allows for further configuration of the rendering result. The actual configuration options are often renderer specific and hence need to be looked up. See [Controls](/controls) for the options implemented by c-jsonforms.

## One instance, one model/view/data

c-jsonforms deliberately has no global form registry. Each call creates exactly one independent form instance:

```js
const account = CJF.render(target, model, view, data)
account.collect() // { ... }
```

To show several forms, call `CJF.render` several times with different targets, models, views and data objects. This keeps instances isolated and makes it explicit which data belongs to which form.

## Form layout

The root view controls the form-wide label placement with `options.form`:

- omitted or `"stacked"` (default): labels are placed above their controls;
- `"aligned"`: labels are placed to the left of their controls;
- `"aligned-A-B"`: like `"aligned"`, with a custom grid ratio, e.g.
  `"aligned-1-1"` or `"aligned-1-2"`.

```json
{
  "type": "VerticalLayout",
  "options": { "form": "aligned-1-1" },
  "elements": [
    { "type": "Control", "scope": "#/properties/name" }
  ]
}
```

### Upload URL

The root view can define one form-level upload URL with `options.post`:

```json
{
  "type": "VerticalLayout",
  "options": {
    "form": "aligned-1-1",
    "post": "/api/config"
  },
  "elements": []
}
```

`post` is a non-empty string and there can only be one per form. Only POST is supported for now; PUT may be added later. Enum buttons (`options.format: "button"`) send the clicked value keyed by their property name to this URL; a button with `scope: "#"` sends the whole form data.

## Available elements

- [Controls](/controls): `Control` with a `scope` (and a `label`); `type` may be omitted because `Control` is the default element type. For JSON Forms compatibility, include `"type": "Control"` explicitly.
- [Labels](/labels): UI Schema label, JSON Schema `title`, derived property names, and `oneOf` enum titles
- [Layouts](/layout): `VerticalLayout`, `HorizontalLayout`, `Group`, `Categorization` / `Category`
- [Rules](/rules): `rule` with `HIDE` / `SHOW` / `DISABLE` / `ENABLE` and a `const` / `not` condition

## JSON Forms compatibility

The model, view and data use the JSON Forms vocabulary. To keep a view portable:

- write `"type": "Control"` explicitly; JSON Forms does not default it,
- use `enum` or `oneOf` with `const` / `title` for choices,
- keep `Categorization` children as `Category`.

Options such as `form`, `post` and `format` are c-jsonforms extensions; JSON Forms ignores them. JSON Forms renders `Categorization` as tabs, while c-jsonforms renders it as collapsible details.
