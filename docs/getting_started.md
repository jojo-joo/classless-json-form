# What is c-jsonforms?
c-jsonforms is a declarative, classless framework for efficiently building form-based web UIs. These UIs are targeted at entering, modifying and viewing data and are usually embedded within an application.

# Why do we need such a framework?
Writing HTML templates and Javascript for data binding by hand is hard, especially in applications of reasonable size. Furthermore, a form is often more than just a collection of input fields and more advanced functionality is required, e.g. validation or conditional visibility.

c-jsonforms utilizes the capabilities of JSON and JSON schema and provides a simple and declarative way of describing forms. Forms are rendered directly to plain HTML, so they can be styled with any classless CSS framework.

# How does it work?
Any UI is defined by using two schemata:

- the model schema defines the underlying data to be shown in the UI (objects, properties, and their types);
- the view schema defines how this data is rendered as a form, e.g. the order of controls, their visibility, and the layout.

Both artifacts are interpreted during runtime by `cjf.js` and mapped to native HTML elements, which already feature data binding.

Let's look at an example: below is a model schema describing a task and a view schema which defines four controls. The preview on the left is the rendered form; the tabs on the right show the schemas and the data behind it.

<div class="cjf-demo">
  <div class="cjf-demo__preview">
    <div class="cjf-demo__head"><span class="cjf-demo__demo">Demo</span></div>
    <iframe :srcdoc="demoHtml" title="Rendered task form" sandbox="allow-scripts"></iframe>
  </div>
  <div class="cjf-demo__panel">
    <div class="cjf-demo__head cjf-demo__tabs" role="tablist">
      <button
        v-for="t in tabs"
        :key="t.id"
        role="tab"
        :aria-selected="tab === t.id"
        :class="{ active: tab === t.id }"
        @click="tab = t.id"
      >{{ t.label }}</button>
    </div>
    <pre class="cjf-demo__code"><code>{{ code[tab] }}</code></pre>
  </div>
</div>

<script setup>
import { ref } from 'vue'
import cjfSource from '../cjf.js?raw'

const schema = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    description: { type: 'string' },
    rating: { type: 'number' },
    done: { type: 'boolean' }
  },
  required: ['name']
}

const view = {
  title: 'Task',
  type: 'form-stacked',
  elements: [
    { label: 'Name', bind: 'name' },
    { label: 'Description', bind: 'description' },
    { label: 'Rating', bind: 'rating' },
    { label: 'Done?', bind: 'done' }
  ]
}

const data = {
  name: 'Buy milk',
  description: '2 liters',
  rating: 4,
  done: false
}

const tabs = [
  { id: 'schema', label: 'Schema' },
  { id: 'view', label: 'UI Schema' },
  { id: 'data', label: 'Data' }
]

const code = {
  schema: JSON.stringify(schema, null, 2),
  view: JSON.stringify(view, null, 2),
  data: JSON.stringify(data, null, 2)
}

const tab = ref('schema')

const safeCjf = cjfSource.replace(/<\/script/gi, '<\\/script')

const demoHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  :root { color-scheme: light dark }
  body { margin: 0; padding: 20px; background: Canvas; color: CanvasText; font: 16px/1.5 system-ui, sans-serif }
  main > header { display: none }
  v { display: block; margin: 0 0 12px }
  v > label { display: block; margin: 0 0 4px; font-size: 14px; color: GrayText }
  label[data-req]::after { content: " *"; color: #dc2626 }
  input:not([type=checkbox]), select { width: 100%; box-sizing: border-box; padding: 8px 10px; font: inherit; color: FieldText; background: Field; border: 1px solid #8886; border-radius: 6px }
  input:focus, select:focus { outline: 2px solid AccentColor; outline-offset: 1px }
  input[type=checkbox] { width: 18px; height: 18px; margin: 0; accent-color: AccentColor }
  [hidden] { display: none }
<\/style>
</head>
<body>
<main></main>
<script>${safeCjf}<\/script>
<script>
CJF.register(${JSON.stringify(schema)}, ${JSON.stringify(view)}, ${JSON.stringify(data)});
CJF.render(document.querySelector('main'));
<\/script>
</body>
</html>`
</script>

<style>
.cjf-demo {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
  margin: 24px 0;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  overflow: hidden;
}
.cjf-demo__preview,
.cjf-demo__panel {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.cjf-demo__panel {
  border-left: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-alt);
}
.cjf-demo__head {
  display: flex;
  align-items: center;
  height: 44px;
  padding: 0 10px;
  border-bottom: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-alt);
}
.cjf-demo__demo {
  padding: 6px 10px;
  border-radius: 6px;
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
  font-size: 13px;
  font-weight: 600;
}
.cjf-demo__tabs button {
  appearance: none;
  padding: 6px 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--vp-c-text-2);
  font: inherit;
  font-size: 13px;
  white-space: nowrap;
  cursor: pointer;
}
.cjf-demo__tabs button:hover {
  background: var(--vp-c-default-soft);
  color: var(--vp-c-text-1);
}
.cjf-demo__tabs button.active {
  background: var(--vp-c-brand-soft);
  color: var(--vp-c-brand-1);
}
.cjf-demo__preview iframe {
  flex: 1;
  width: 100%;
  min-height: 344px;
  border: 0;
}
.cjf-demo .cjf-demo__code {
  flex: 1;
  margin: 0;
  padding: 14px 16px;
  overflow: auto;
  background: transparent;
  font-size: 12.5px;
  line-height: 1.55;
  tab-size: 2;
}
.cjf-demo .cjf-demo__code code {
  font-family: var(--vp-font-family-mono);
  white-space: pre;
}
@media (max-width: 640px) {
  .cjf-demo {
    grid-template-columns: 1fr;
  }
  .cjf-demo__panel {
    border-top: 1px solid var(--vp-c-divider);
    border-left: 0;
  }
  .cjf-demo__preview iframe {
    min-height: 360px;
  }
  .cjf-demo .cjf-demo__code {
    max-height: 300px;
  }
}
</style>
