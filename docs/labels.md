<script setup>
import uiLabelDemo from './demos/labels_ui_label.json'
import schemaTitleDemo from './demos/labels_schema_title.json'
import derivedDemo from './demos/labels_derived.json'
import oneOfDemo from './demos/labels_oneof.json'
</script>

# Labels

Labels are determined by JSON Forms in the following way:

- If a UI Schema `label` is set, it will be used as the label
- If there is no UI Schema `label` **but** a JSON Schema `title`, the JSON Schema `title` will be used as the label
- If there is no UI Schema `label` **and** no JSON Schema `title`, the label will be derived from the property name

## UI Schema `label`

Labels can be specified in UI Schemas via the `label` attribute. If both the JSON Schema `title` and the UI Schema `label` are specified, the UI Schema `label` will be used.

```json
{
  "type": "VerticalLayout",
  "elements": [
    {
      "type": "Control",
      "scope": "#/properties/name",
      "label": "First Name"
    }
  ]
}
```

<CjfDemos :models="uiLabelDemo.models" :views="uiLabelDemo.views" :data="uiLabelDemo.data" />

## JSON Schema `title`

When no UI Schema `label` is set, JSON Forms will use the JSON Schema `title` annotation.

```json
{
  "properties": {
    "name": {
      "type": "string",
      "title": "First Name"
    }
  }
}
```

<CjfDemos :models="schemaTitleDemo.models" :views="schemaTitleDemo.views" :data="schemaTitleDemo.data" />

## Derived by property

When no `label` in the UI Schema and no `title` in the JSON Schema is provided, JSON Forms will derive the label directly from the property name. For example if the input name is `firstname`, the label will be `Firstname`. In order to have a label with multiple separated words, camel case can be used. So if the input name is `firstName`, the label will be `First Name`. Separators such as `_` and `-` are treated as word breaks and every word is capitalized, so `main_dns` becomes `Main Dns`.

<CjfDemos :models="derivedDemo.models" :views="derivedDemo.views" :data="derivedDemo.data" />

## `oneOf` enum titles

JSON Schema does not provide a way to specify titles for enum values. However you can use a `oneOf` construct instead in which each entry specifies a `const` for the enum value and `title` for the enum label. JSON Forms will recognize this construct and render it in the same way as usual enums.

```json
{
  "properties": {
    "gender": {
      "oneOf": [
        { "const": "male", "title": "Male" },
        { "const": "female", "title": "Female" },
        { "const": "other", "title": "Diverse" }
      ]
    }
  }
}
```

<CjfDemos :models="oneOfDemo.models" :views="oneOfDemo.views" :data="oneOfDemo.data" />
