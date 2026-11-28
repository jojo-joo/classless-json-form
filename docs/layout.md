<script setup>
import horizontalDemo from './demos/layouts_horizontal.json'
import verticalDemo from './demos/layouts_vertical.json'
import groupDemo from './demos/layouts_group.json'
import categorizationDemo from './demos/layouts_categorization.json'
</script>

# Layouts

Layout elements in the UI Schema contain other UI Schema elements like controls or other layouts and serve the purpose of defining the layout of those, e.g. a layout could arrange all its contained UI Schema Elements into a horizontal alignment.

## elements

All layouts need to declare an `elements` property which contains the children which are to be arranged by the layout. It is expected to be an array of UI Schema elements, e.g. controls or other layouts.

## type

By default, JSON Forms supports four different kinds of layouts: `VerticalLayout` and `HorizontalLayout`, a slightly modified version of the vertical layout called `Group`, as well as `Categorization`, which is often used to bundle related data, for instance by means of Tabs. Those four core layouts are detailed in the following.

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

<CjfDemos :models="horizontalDemo.models" :views="horizontalDemo.views" :data="horizontalDemo.data" />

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

<CjfDemos :models="verticalDemo.models" :views="verticalDemo.views" :data="verticalDemo.data" />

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

<CjfDemos :models="groupDemo.models" :views="groupDemo.views" :data="groupDemo.data" />

### Categorization

Categorization uses the `Categorization` type and can only contain elements of type `Category`. A `Category` itself acts as a container and has an `elements` of its own as well as a `label` that describes the contained data. Categorizations are typically used to structure controls with related data, e.g. 'Personal Data' and 'Dietary requirements' as demonstrated in example below.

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

<CjfDemos :models="categorizationDemo.models" :views="categorizationDemo.views" :data="categorizationDemo.data" />

In the example above note how each child within the elements is of type `Category`. The selected category is marked with `<kbd>`; click another label to switch panels.
