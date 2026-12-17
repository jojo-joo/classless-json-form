<script setup>
import scopeDemo from '../example/controls_scope/build.json'
import labelDemo from '../example/controls_label/build.json'
import arraysDefault from '../example/arrays_default/build.json'
import arraysGenerated from '../example/arrays_generated/build.json'
import arraysInline from '../example/arrays_inline/build.json'
import radioDemo from '../example/controls_radio/build.json'
import switchDemo from '../example/controls_switch/build.json'
import readonlyDemo from '../example/controls_readonly/build.json'
import sliderDemo from '../example/controls_slider/build.json'
</script>

# Controls

Controls represent the basic building blocks for creating forms.

A control is usually displaying the value of one property from the data in an UI element such as an input field. How a control is rendered depends on the type of the property as defined in the JSON Schema, e.g. a property of type boolean is rendered as a Checkbox by default.

A control is the smallest view element. It always has a `scope` and a label (either an explicit `label`, or a humanized property name used as the default label).

`type: "Control"` is optional in c-jsonforms: it is the default for a view element that does not declare a layout type. Layout elements still need their explicit `type`. For JSON Forms compatibility, set `type: "Control"` explicitly, because JSON Forms does not default it.

## `scope`

The mandatory `scope` property, which expects a [JSON schema reference value](https://spacetelescope.github.io/understanding-json-schema/structuring.html#reuse), defines to which property of the data the control should be bound to.

For instance, let's suppose we want to create a control for the `name` property in this schema:

```json
{
  "properties": {
    "name": {
      "type": "string"
    }
  }
}
```

The corresponding view needs to set the type of the UI Schema Element to `Control` and set the scope to point to the `name` property from the JSON schema as follows:

```json
{
  "type": "Control",
  "scope": "#/properties/name"
}
```

c-jsonforms will render the following form from this view:

<CjfDemos :forms="scopeDemo.forms" />

c-jsonforms ships with a default renderer set which consists of renderers for all primitive types as well as for arrays. A view can also be a single `Control` at the root; it is then wrapped in a form automatically. There is no global form registry: every `CJF.render` call takes exactly one model, one view and one data object. To show several forms, create several instances.

## `label`

By default, controls use the humanized name of the property they point to as a label. You can customize this behaviour by specifying a `label` property:

```json
{
  "type": "Control",
  "scope": "#/properties/name",
  "label": "First name"
}
```

Here's the rendered form:

<CjfDemos :forms="labelDemo.forms" />

You can also completely disable the label by setting it to `false`. See [Labels](/labels) for the full precedence rules, including JSON Schema `title` and `oneOf` enum titles.

## Options

Controls can have an optional attribute `options` specifying how the control shall be rendered. Among the default renderers that support customization via the `options` attribute are the array and enum renderers.

### The `detail` option

When using the `detail` option, the items in the array will have a detail view. The `detail` element can have one of the values:

#### DEFAULT

```json
{
  "options": {
    "detail": "DEFAULT"
  }
}
```

The array is rendered as a table, one row per element. The string is case insensitive.

<CjfDemos :forms="arraysDefault.forms" />

#### GENERATED

```json
{
  "options": {
    "detail": "GENERATED"
  }
}
```

The array is rendered using the nested array renderer. The nested renderer uses a generated UI Schema to render the array elements: every element becomes its own detail block, and the fields inside it are derived from the item schema. The string is case insensitive.

<CjfDemos :forms="arraysGenerated.forms" />

#### Inlined UI schema

```json
{
  "options": {
    "detail": {
      "type": "HorizontalLayout",
      "elements": [
        { "type": "Control", "scope": "#/properties/name" },
        { "type": "Control", "scope": "#/properties/age" }
      ]
    }
  }
}
```

The array is rendered using the nested array renderer. The nested renderer uses the specified UI Schema to render the array elements. In a detail UI schema, scopes are resolved relative to the array item, so `#/properties/name` points to the `name` of the current element.

<CjfDemos :forms="arraysInline.forms" />

See [Layouts](/layout) for the layout elements that can be used inside a `detail` UI Schema.

## Radio groups

```json
{
  "options": {
    "format": "radio"
  }
}
```

Use the `format: "radio"` option to display an enum as a radio group.

<CjfDemos :forms="radioDemo.forms" />

## readonly

```json
{
  "options": {
    "readonly": true
  }
}
```

When using the `readonly` option, you can disable the control or the whole layout. A layout marked `readonly` passes the flag down to all controls inside it. The same visual state is also produced by `readOnly: true` in the JSON Schema.

<CjfDemos :forms="readonlyDemo.forms" />

## switch

```json
{
  "options": {
    "format": "switch"
  }
}
```

When using `format: "switch"`, only the checkbox is affected: a boolean control is rendered as a toggle switch button. Other control types ignore this option.

<CjfDemos :forms="switchDemo.forms" />

## slider

```json
{
  "options": {
    "format": "slider"
  }
}
```

When using `format: "slider"` on a `number` schema, the control is rendered as an `<input type="range">`.

The schema must define both a numeric `minimum` and a numeric `maximum`, with `minimum` less than `maximum`; otherwise the build fails. If the schema has a positive `multipleOf`, it is used as the range input's `step`; otherwise `step` is `"any"`.

```json
{
  "type": "number",
  "minimum": 0,
  "maximum": 100,
  "multipleOf": 1
}
```

<CjfDemos :forms="sliderDemo.forms" />

## Buttons

Buttons come in two shapes:

- `format: "button"` always renders a single `input[type=button]`, with the button text taken from the control's `title`.
- `format: "buttons"` renders one `input[type=button]` per `enum` / `oneOf const` option of the target schema.

`format` only decides the UI. Network behavior is opt-in through `options.action`. Currently only the button formats support `action`:

| format | allowed `action` |
|---|---|
| `button` | omitted, `"upload"`, `"download"` |
| `buttons` | omitted, `"upload"` |

The endpoints are configured on the form, not on the button. See [Upload and download endpoints](/view#upload-and-download-endpoints).

### Single button: `format: "button"`

```json
{
  "type": "Control",
  "scope": "#",
  "title": "Save",
  "options": {
    "format": "button",
    "action": "upload"
  }
}
```

`format: "button"` always renders one button, regardless of the target schema or whether its scope is the root. The `title` is required and is the button text. `scope` selects the data the action operates on: `#` is the whole model, any other scope is a subtree.

- No `action`: a plain button that only displays; no request is made.
- `action: "upload"`: sends the JSON value at `scope` to the form's `upload` URL using its `method` (`POST` or `PUT`). With `scope: "#"` the whole collected model is sent; with a subtree scope only that value is sent. A 2xx JSON response replaces the value at the same scope; 204 or an empty body keeps the current data; non-2xx keeps the data and logs an error.
- `action: "download"`: `GET`s the form's `download` URL. A 2xx JSON response replaces the value at `scope` the same way.

```json
{
  "type": "Control",
  "scope": "#/properties/address",
  "title": "Load address",
  "options": {
    "format": "button",
    "action": "download"
  }
}
```

### Enum buttons: `format: "buttons"`

```json
{
  "type": "Control",
  "scope": "#/properties/status/properties/ir1",
  "options": {
    "format": "buttons",
    "action": "upload"
  }
}
```

`format: "buttons"` renders one button per option. It is limited to `boolean`, `number` and `string` schemas that provide `enum` or `oneOf` values.

For example, this schema produces `Erase`, `Study` and `Send` buttons:

```json
"ir1": {
  "type": "number",
  "oneOf": [
    { "const": 0, "title": "Erase" },
    { "const": 1, "title": "Study" },
    { "const": 2, "title": "Send" }
  ]
}
```

- No `action`: the option buttons are display-only.
- `action: "upload"`: clicking an option sends that option's `const` value as JSON to the form's `upload` URL, using its `method` (`POST` or `PUT`). The payload keeps the original property key. For the example above it is:

  ```json
  { "ir1": 2 }
  ```

  A 2xx JSON response replaces the value at the control's scope; 204 or an empty body keeps the current data; non-2xx keeps the data and logs an error. Return 204 when the click should only trigger an action on the server.
- `action: "download"` is not supported for `buttons`. Use `format: "button"` with `action: "download"` to load a value into an enum property.

Enum buttons keep the normal control label. If `buttons` is used on an enum schema at the root scope, there is no property key, so the clicked `const` value itself is sent.
