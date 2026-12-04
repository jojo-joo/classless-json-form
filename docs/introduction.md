# What is c-jsonforms?
c-jsonforms, the character `c` means **C**ompact, **C**lassless, **C**-backend, **C**ompatiability
  - **C**ompact
    - Minimum footprint
    - Zero dependency to js lib
    - Compact layout.
  - **C**lassless
    - zero dependency to css lib
    - not using any class
    - support multiple themes by classless css
  - **C**-backend
    - HTTP server
    - Server-side  validation
    - JSON parsing and serialization.
  - **C**ompatiability
    - Compatible with C99
    - Compatible with json-schema(2020-12) 
    - Compatible with Jsonforms syntax and semantics.

# Why do we need such a framework?
Writing HTML templates and Javascript for data binding by hand is hard, especially in applications of reasonable size. Furthermore, a form is often more than just a collection of input fields and more advanced functionality is required, e.g. validation or conditional visibility.

c-jsonforms is built for embedded developers, who often have little or no HTML, JavaScript or CSS experience. It hides the browser layer: HTML, JavaScript and CSS ship as one black-box file, and the developer only writes JSON configuration. There is no framework, page or build setup to assemble. Renderer libraries such as JSON Forms leave that application work to the user; c-jsonforms is meant to remove it.

c-jsonforms utilizes the capabilities of JSON and JSON schema and provides a simple and declarative way of describing forms. Forms are rendered directly to plain HTML, so they can be styled with any classless CSS framework.

# How does it work?
A form demo is defined by three artifacts:

- the model defines the underlying data (a JSON Schema: objects, properties, and their types);
- the view defines how this data is rendered as a form, e.g. the order of controls, their visibility, and the layout;
- the data is the instance shown in the form.

All three artifacts are used by the bundled runtime and mapped to native HTML elements. In this documentation the forms are pre-rendered at build time, so the browser only receives static HTML.

The view follows the JSON Forms UI Schema subset: controls use `scope` JSON Pointers, and layouts/options mirror the JSON Forms vocabulary. This keeps the artifacts portable: a project that needs a richer, framework-specific look can render the same model and view with JSON Forms, while c-jsonforms stays classless and compact.

## Browser requirements

The runtime uses native `<details name="...">` for mutually exclusive categories and modern CSS color functions (`light-dark()` and `color-mix()`) for theming. The minimum versions are:

- Chrome / Edge: 123+
- Firefox: 130+
- Safari / iOS Safari: 17.5+

In older browsers the form still renders, but categories may stay open together and dark-mode colors may not apply.

Let's look at an example: below is a model describing a task, a view which defines four controls, and the data behind it. Use the tabs to switch between the rendered form, the model, the view, and the data.

<script setup>
import demo from './demos/task.json'
</script>

<CjfDemos :models="demo.models" :views="demo.views" :data="demo.data" />
