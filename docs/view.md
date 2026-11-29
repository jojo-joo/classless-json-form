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

## Buttons

A `Button` uses a `title` and an optional `action` object:

```json
{
  "type": "Button",
  "title": "Config",
  "action": { "method": "GET", "url": "/config" }
}
```

`action` is separate from `options` because it describes one operation, not an independent renderer option. `method` defaults to `GET`.

- `GET`: navigate to `url`; `data` and `scope` are not allowed.
- `POST`: send JSON to `url`. Without `data` or `scope`, the full form data is sent.
- `action.data`: use a literal JSON payload.
- `action.scope`: use the value at that data path as the payload.
- No `action`: the button is display-only.

## Available elements

- [Controls](/controls): `Control` with a `scope` (and a `label`); `type` may be omitted because `Control` is the default element type
- Buttons: `Button` with `title` and an optional `action`
- [Labels](/labels): UI Schema label, JSON Schema `title`, derived property names, and `oneOf` enum titles
- [Layouts](/layout): `VerticalLayout`, `HorizontalLayout`, `Group`, `Categorization` / `Category`
- [Rules](/rules): `rule` with `HIDE` / `SHOW` / `DISABLE` / `ENABLE` and a `const` / `not` condition
