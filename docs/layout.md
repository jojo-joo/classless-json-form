<script setup>
import horizontalDemo from '../example/layouts_horizontal/build.json'
import verticalDemo from '../example/layouts_vertical/build.json'
import groupDemo from '../example/layouts_group/build.json'
import categorizationDemo from '../example/layouts_categorization/build.json'
</script>

# Layouts

Layout elements in the UI Schema contain other UI Schema elements like controls or other layouts and serve the purpose of defining the layout of those, e.g. a layout could arrange all its contained UI Schema Elements into a horizontal alignment.

## elements

All layouts need to declare an `elements` property which contains the children which are to be arranged by the layout. It is expected to be an array of UI Schema elements, e.g. controls or other layouts.

## type

By default, JSON Forms supports four different kinds of layouts: `VerticalLayout` and `HorizontalLayout`, a slightly modified version of the vertical layout called `Group`, as well as `Categorization`, which is often used to bundle related data into collapsible sections. Those four core layouts are detailed in the following.

On the root layout, `options.form` controls the label placement of the whole form. It defaults to `"stacked"` (labels above the controls); use `"aligned"` to align labels to the left, or `"aligned-A-B"` to set the grid ratio, for example `"aligned-1-1"`.

### HorizontalLayout

Horizontal layouts use the `HorizontalLayout` type and arrange their contained elements in a horizontal fashion. Each child occupies the same amount of space, i.e. for n children a child occupies 1/n space.

```json
{
  "type": "HorizontalLayout",
  "elements": [
    {
      "type": "Control",
      "label": "Name",
      "scope": "#/properties/name"
    },
    {
      "type": "Control",
      "label": "Birth Date",
      "scope": "#/properties/birthDate"
    }
  ]
}
```

<CjfDemos :forms="horizontalDemo.forms" />

### VerticalLayout

Vertical Layouts use the `VerticalLayout` type and arrange their elements in a vertical fashion, i.e. all elements are placed beneath each other.

```json
{
  "type": "VerticalLayout",
  "elements": [
    {
      "type": "Control",
      "label": "Name",
      "scope": "#/properties/name"
    },
    {
      "type": "Control",
      "label": "Birth Date",
      "scope": "#/properties/birthDate"
    },
    {
      "type": "Control",
      "label": "Email",
      "scope": "#/properties/email"
    }
  ]
}
```

<CjfDemos :forms="verticalDemo.forms" />

### Group

Groups are very similar to `VerticalLayout`s but feature an additional mandatory `label` property that is used to describe the `elements`.

```json
{
  "type": "Group",
  "label": "Address",
  "elements": [
    {
      "type": "Control",
      "label": "Street",
      "scope": "#/properties/street"
    },
    {
      "type": "Control",
      "label": "City",
      "scope": "#/properties/city"
    }
  ]
}
```

<CjfDemos :forms="groupDemo.forms" />

### Categorization

Categorization uses the `Categorization` type and can only contain elements of type `Category`. A `Category` itself acts as a container and has an `elements` of its own as well as a `label` that describes the contained data. Each category is rendered as a `details` block with the label as its `summary`; the first category is open by default.

```json
{
  "type": "Categorization",
  "elements": [
    {
      "type": "Category",
      "label": "Personal Data",
      "elements": [
        { "type": "Control", "scope": "#/properties/firstName" },
        { "type": "Control", "scope": "#/properties/lastName" }
      ]
    },
    {
      "type": "Category",
      "label": "Dietary requirements",
      "elements": [
        { "type": "Control", "scope": "#/properties/diet" },
        { "type": "Control", "scope": "allergicToPeanuts" }
      ]
    }
  ]
}
```

<CjfDemos :forms="categorizationDemo.forms" />

In the example above note how each child within the elements is of type `Category`. Click a summary to expand or collapse its section.
