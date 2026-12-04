<script setup>
import scopeDemo from './demos/controls_scope.json'
import labelDemo from './demos/controls_label.json'
import arraysDefault from './demos/arrays_default.json'
import arraysGenerated from './demos/arrays_generated.json'
import arraysInline from './demos/arrays_inline.json'
import radioDemo from './demos/controls_radio.json'
import switchDemo from './demos/controls_switch.json'
import readonlyDemo from './demos/controls_readonly.json'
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

<CjfDemos :models="scopeDemo.models" :views="scopeDemo.views" :data="scopeDemo.data" />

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

<CjfDemos :models="labelDemo.models" :views="labelDemo.views" :data="labelDemo.data" />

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

<CjfDemos :models="arraysDefault.models" :views="arraysDefault.views" :data="arraysDefault.data" />

#### GENERATED

```json
{
  "options": {
    "detail": "GENERATED"
  }
}
```

The array is rendered using the nested array renderer. The nested renderer uses a generated UI Schema to render the array elements: every element becomes its own detail block, and the fields inside it are derived from the item schema. The string is case insensitive.

<CjfDemos :models="arraysGenerated.models" :views="arraysGenerated.views" :data="arraysGenerated.data" />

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

<CjfDemos :models="arraysInline.models" :views="arraysInline.views" :data="arraysInline.data" />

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

<CjfDemos :models="radioDemo.models" :views="radioDemo.views" :data="radioDemo.data" />

## readonly

```json
{
  "options": {
    "readonly": true
  }
}
```

When using the `readonly` option, you can disable the control or the whole layout. A layout marked `readonly` passes the flag down to all controls inside it. The same visual state is also produced by `readOnly: true` in the JSON Schema.

<CjfDemos :models="readonlyDemo.models" :views="readonlyDemo.views" :data="readonlyDemo.data" />

## switch

```json
{
  "options": {
    "format": "switch"
  }
}
```

When using `format: "switch"`, only the checkbox is affected: a boolean control is rendered as a toggle switch button. Other control types ignore this option.

<CjfDemos :models="switchDemo.models" :views="switchDemo.views" :data="switchDemo.data" />

## format button

```json
{
  "type": "Control",
  "scope": "#/properties/status/properties/ir1",
  "options": {
    "format": "button"
  }
}
```

`format: "button"` renders one `input type="button"` per enum option. It is limited to `boolean`, `number` and `string` schemas, and the schema must provide `enum` or `oneOf` values.

The clicked value is sent as JSON with POST to the form-level `options.post` URL, keyed by the control's property name:

```json
{
  "restart": 10
}
```

For example, this schema produces a `Restart` button that sends `{ "restart": 10 }`:

```json
"restart": {
  "type": "number",
  "oneOf": [
    { "const": 10, "title": "Restart" }
  ]
}
```

Without `options.post`, the buttons are display-only. The root view may define only one `post` URL.

Enum buttons keep the normal control label. The root form button (`scope: "#"`) has no separate label; its text is the control `title`.

### Submit the whole form

Use `scope: "#"` (or `"#/"`) when the button should submit the form data instead of one field value:

```json
{
  "type": "Control",
  "scope": "#",
  "title": "Save",
  "options": {
    "format": "button"
  }
}
```

This needs no model property and no `data` entry. The button text is the control's `title`. Clicking it sends the complete form data to the form-level `options.post` URL.

There is no separate `options.submit` flag.

