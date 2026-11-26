# What is c-jsonforms?
c-jsonforms is a declarative, classless framework for efficiently building form-based web UIs. These UIs are targeted at entering, modifying and viewing data and are usually embedded within an application.

# Why do we need such a framework?
Writing HTML templates and Javascript for data binding by hand is hard, especially in applications of reasonable size. Furthermore, a form is often more than just a collection of input fields and more advanced functionality is required, e.g. validation or conditional visibility.

c-jsonforms utilizes the capabilities of JSON and JSON schema and provides a simple and declarative way of describing forms. Forms are rendered directly to plain HTML, so they can be styled with any classless CSS framework.

# How does it work?
Any UI is defined by using two schemata:

- the model schema defines the underlying data to be shown in the UI (objects, properties, and their types);
- the view schema defines how this data is rendered as a form, e.g. the order of controls, their visibility, and the layout.

Both artifacts are interpreted by `cjf.js` and mapped to native HTML elements. In this documentation the forms are pre-rendered at build time, so the browser only receives static HTML.

Let's look at an example: below is a model schema describing a task and a view schema which defines four controls. Use the tabs to switch between the rendered form, the model schema, the view schema, and the data behind it.

<script setup>
import demo from './demos/task.json'
</script>

<CjfDemos :schemas="demo.schemas" :views="demo.views" :data="demo.data" />
