<script setup>
import { computed, reactive } from 'vue'
import generated from '../../generated/demos.json'
import { demoKey, demoTitle } from '../lib/demo-key.mjs'

const props = defineProps({
  models: { type: Array, required: true },
  views: { type: Array, required: true },
  data: { type: Array, required: true },
  defaultTab: { type: String, default: 'demo' }
})

if (props.models.length !== props.views.length || props.models.length !== props.data.length) {
  throw new Error('[CjfDemos] models, views and data must have the same length')
}

const tabs = [
  { id: 'demo', label: 'Demo' },
  { id: 'model', label: 'Model' },
  { id: 'view', label: 'View' },
  { id: 'data', label: 'Data' }
]

const active = reactive({})

const current = item => {
  const value = active[item.key] || props.defaultTab
  return tabs.some(tab => tab.id === value) ? value : 'demo'
}

const items = computed(() => {
  const seen = new Set()
  return props.models.map((model, index) => {
    const view = props.views[index]
    const data = props.data[index]
    const key = demoKey(model, view, data)

    if (seen.has(key)) {
      throw new Error(`[CjfDemos] duplicate model/view/data at index ${index}`)
    }
    seen.add(key)

    const entry = generated[key]

    return {
      key,
      title: demoTitle(view),
      html: entry ? entry.html : '',
      missing: !entry,
      code: {
        model: JSON.stringify(model, null, 2),
        view: JSON.stringify(view, null, 2),
        data: JSON.stringify(data, null, 2)
      }
    }
  })
})

const selectCategory = event => {
  const target = event.target
  if (!target || typeof target.closest !== 'function') return

  const tab = target.closest('button[data-tab]')
  if (!tab) return

  const group = tab.closest('[data-layout="categorization"]')
  if (!group) return

  event.preventDefault()
  const index = Number(tab.dataset.tab)

  group.querySelectorAll('button[data-tab]').forEach((button, i) => {
    const label = button.dataset.label || ''
    button.textContent = ''
    if (i === index) {
      const kbd = document.createElement('kbd')
      kbd.textContent = label
      button.appendChild(kbd)
      button.setAttribute('aria-current', 'page')
    } else {
      button.textContent = label
      button.removeAttribute('aria-current')
    }
  })

  group.querySelectorAll('[data-tab-panel]').forEach((panel, i) => {
    panel.hidden = i !== index
  })
}
</script>

<template>
  <div class="cjf-demos">
    <section
      v-for="item in items"
      :key="item.key"
      class="cjf-demo"
      :aria-labelledby="`cjf-demo-title-${item.key}`"
    >
      <div class="cjf-demo__head">
        <h3 :id="`cjf-demo-title-${item.key}`" class="cjf-demo__title">{{ item.title }}</h3>
        <div class="cjf-demo__tabs" role="tablist">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            type="button"
            role="tab"
            :aria-selected="current(item) === tab.id"
            :class="{ active: current(item) === tab.id }"
            @click="active[item.key] = tab.id"
          >{{ tab.label }}</button>
        </div>
      </div>
      <div
        class="cjf-demo__body"
        :class="{ 'cjf-demo__body--code': current(item) !== 'demo' }"
        role="tabpanel"
      >
        <div
          v-if="current(item) === 'demo'"
          class="cjf-demo__form"
          v-html="item.html"
          @click="selectCategory"
        ></div>
        <pre v-else class="cjf-demo__code"><code>{{ item.code[current(item)] }}</code></pre>
        <p v-if="item.missing" class="cjf-demo__missing">
          Demo HTML is missing for this example. Run <code>npm run docs:dev</code>
          or <code>npm run docs:gen</code>.
        </p>
      </div>
    </section>
  </div>
</template>

