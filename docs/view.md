# View

Our `view` is a subset of the JSON Forms UI Schema. It describes the general layout of a form and is a regular JSON object. It is built from UI Schema elements, which can be categorized into Controls and Layouts.

Some UI Schema elements allow an `options` property which allows for further configuration of the rendering result. The actual configuration options are often renderer specific and hence need to be looked up. See [Controls](/controls) for the options implemented by `cjf.js`.

## One instance, one model/view/data

`cjf.js` deliberately has no global form registry. Each call creates exactly one independent form instance:

```js
const account = CJF.render(target, model, view, data)
account.collect() // { ... }
```

To show several forms, call `CJF.render` several times with different targets, models, views and data objects. This keeps instances isolated and makes it explicit which data belongs to which form.

## Available elements

- [Controls](/controls): `Control` with a `scope` (and a `label`)
- Layouts: `VerticalLayout`, `Group`, and the compact `horizontal` / `accordion` elements
- Rules: conditional `hide` / `disable` on a control

`HorizontalLayout` is reserved for a later revision.
