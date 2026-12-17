# View

Our `view` is a subset of the JSON Forms UI Schema. It describes the general layout of a form and is a regular JSON object. It is built from UI Schema elements, which can be categorized into Controls and Layouts.

Some UI Schema elements allow an `options` property which allows for further configuration of the rendering result. The actual configuration options are often renderer specific and hence need to be looked up. See [Controls](/controls) for the options implemented by c-jsonforms.

## One instance, one model/view/data

c-jsonforms deliberately has no global form registry. Each call creates exactly one independent form instance:

```js
const form = CJF.render(target, model, view, data)
CJF.collect(form) // { ... }
```

To show several forms, call `CJF.render` several times with different targets, models, views and data objects. This keeps instances isolated and makes it explicit which data belongs to which form. A fifth argument can carry the form-level endpoints: `CJF.render(target, model, view, data, { upload, download })`. The runtime startup passes each form's `upload` / `download` config automatically.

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

### Upload and download endpoints

Communication endpoints are form-level. They live next to `model`, `view` and `data` in the form definition, never in the view or on a button:

```json
{
  "model": { "...": "..." },
  "view": { "...": "..." },
  "data": {},
  "upload": {
    "url": "/api/up",
    "method": "POST"
  },
  "download": {
    "url": "/api/down",
    "method": "GET",
    "auto": true
  }
}
```

- `upload` is optional. `url` and `method` are required; `method` must be `POST` or `PUT`.
- `download` is optional. `url` and `method` are required; `method` must be `GET`. There is no payload for a download.
- `download.auto` defaults to `true`. On first mount the form performs one `GET` to the download URL and replaces the whole model data with the returned JSON. Set `auto: false` to download only from a button.
- Upload and download requests use JSON responses. A 2xx JSON response replaces the data at the target scope; 204 or an empty body keeps the current data; non-2xx keeps the current data and logs an error.
- Buttons trigger these endpoints through `options.action: "upload"` or `options.action: "download"`. See [Controls](/controls#buttons) for `format: "button"` and `format: "buttons"`.

The old `options.post` and form-level `url` / `method` fields are removed. Configure the endpoints on each form instead.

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

Options such as `form`, `format` and `action` are c-jsonforms extensions; JSON Forms ignores them. JSON Forms renders `Categorization` as tabs, while c-jsonforms renders it as collapsible details.
