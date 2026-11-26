import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'
import { demoKey, demoSig } from '../docs/.vitepress/theme/lib/demo-key.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DEMOS_DIR = path.join(ROOT, 'docs', 'demos')
const OUT_DIR = path.join(ROOT, 'docs', '.vitepress', 'generated')
const OUT_FILE = path.join(OUT_DIR, 'demos.json')
const CJF_FILE = path.join(ROOT, 'cjf.js')

const fail = message => {
  throw new Error(`[cjf-demos] ${message}`)
}

const resolveBind = (schema, bind) => {
  let current = schema
  for (const part of bind.split('.')) {
    if (!current || typeof current !== 'object') return false
    if (current.items) {
      current = current.items
      continue
    }
    const next = current.properties && current.properties[part]
    if (!next) return false
    current = next
  }
  return true
}

const walkView = (elements, visit, where) => {
  for (const element of elements) {
    if (!element || typeof element !== 'object') {
      fail(`${where}: view elements must be objects`)
    }
    if (element.bind) visit(element.bind)
    if (element.elements !== undefined) {
      if (!Array.isArray(element.elements)) {
        fail(`${where}: view element "elements" must be an array`)
      }
      walkView(element.elements, visit, where)
    }
  }
}

const validateDemo = (schema, view, data, where) => {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
    fail(`${where}: schema must be an object`)
  }
  if (!view || typeof view !== 'object' || Array.isArray(view)) {
    fail(`${where}: view must be an object`)
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    fail(`${where}: data must be an object`)
  }
  if (typeof view.type !== 'string' || !view.type.startsWith('form-')) {
    fail(`${where}: view.type must start with "form-"`)
  }
  if (view.elements !== undefined && !Array.isArray(view.elements)) {
    fail(`${where}: view.elements must be an array`)
  }
  walkView(view.elements || [], bind => {
    if (!resolveBind(schema, bind)) {
      fail(`${where}: bind "${bind}" does not resolve in the schema`)
    }
  }, where)
}

const readDemos = () => {
  if (!fs.existsSync(DEMOS_DIR)) fs.mkdirSync(DEMOS_DIR, { recursive: true })

  const files = fs.readdirSync(DEMOS_DIR)
    .filter(name => name.endsWith('.json'))
    .sort()

  const demos = []
  const signatures = new Map()

  for (const file of files) {
    const fullPath = path.join(DEMOS_DIR, file)
    let payload
    try {
      payload = JSON.parse(fs.readFileSync(fullPath, 'utf8').replace(/^\uFEFF/, ''))
    } catch (error) {
      fail(`${file}: ${error.message}`)
    }

    const { schemas, views, data } = payload || {}
    if (!Array.isArray(schemas) || !Array.isArray(views) || !Array.isArray(data)) {
      fail(`${file}: expected "schemas", "views" and "data" arrays`)
    }
    if (schemas.length !== views.length || schemas.length !== data.length) {
      fail(`${file}: schemas/views/data must have the same length`)
    }

    const keys = new Set()
    schemas.forEach((schema, index) => {
      const view = views[index]
      const value = data[index]
      const where = `${file}[${index}]`
      validateDemo(schema, view, value, where)

      const key = demoKey(schema, view, value)
      const signature = demoSig(schema, view, value)
      if (keys.has(key)) {
        fail(`${where}: duplicate demo in this file (same schema/view/data)`)
      }
      if (signatures.has(key) && signatures.get(key) !== signature) {
        fail(`${where}: demo hash collision with another demo`)
      }
      keys.add(key)
      signatures.set(key, signature)
      demos.push({ key, file, index, schema, view, data: value })
    })
  }

  return demos
}

const renderDemos = demos => {
  if (!demos.length) return {}

  const source = fs.readFileSync(CJF_FILE, 'utf8')
  const dom = new JSDOM(
    '<!doctype html><html><body><main id="cjf-root"></main></body></html>',
    { runScripts: 'outside-only', url: 'https://example.org/' }
  )
  const { window } = dom
  const { document } = window

  window.eval(source)
  if (!window.CJF) fail('cjf.js did not expose window.CJF')

  const main = document.getElementById('cjf-root')
  const title = document.title

  try {
    for (const demo of demos) {
      window.CJF.register(demo.schema, demo.view, demo.data)
    }
    window.CJF.render(main)
  } finally {
    document.title = title
  }

  const forms = Array.from(main.querySelectorAll('form'))
  if (forms.length !== demos.length) {
    fail(`rendered ${forms.length} forms for ${demos.length} demos`)
  }

  const output = {}

  demos.forEach((demo, index) => {
    const form = forms[index]
    const container = document.createElement('div')

    for (const attr of Array.from(form.attributes)) {
      if (attr.name === 'hidden' || attr.name === 'data-url' || attr.name === 'data-method') {
        continue
      }
      container.setAttribute(attr.name, attr.value)
    }

    container.innerHTML = form.innerHTML

    // Buttons are interactive by definition; read-only docs don't ship them.
    container.querySelectorAll(
      'button, input[type=button], input[type=submit], input[type=reset]'
    ).forEach(element => element.remove())

    // Force the form controls read-only. Text-like controls can stay focusable
    // so values remain selectable; checkboxes/selects have to be disabled.
    container.querySelectorAll('input, select, textarea').forEach(element => {
      const type = (element.getAttribute('type') || '').toLowerCase()
      if (element.tagName === 'SELECT' || type === 'checkbox' || type === 'radio' || type === 'file') {
        element.setAttribute('disabled', '')
      } else {
        element.setAttribute('readonly', '')
      }
    })

    const prefix = `cjf-${demo.key}-`
    if (container.id) container.id = prefix + container.id
    container.querySelectorAll('[id]').forEach(element => {
      element.id = prefix + element.id
    })
    container.querySelectorAll('[for]').forEach(element => {
      const value = element.getAttribute('for')
      if (value) element.setAttribute('for', prefix + value)
    })
    container.querySelectorAll('details[name]').forEach(element => {
      element.setAttribute('name', prefix + element.getAttribute('name'))
    })

    output[demo.key] = {
      title: demo.view.title || '',
      html: container.outerHTML
    }
  })

  return output
}

export const generateDemos = () => {
  const demos = readDemos()
  const output = renderDemos(demos)
  const json = JSON.stringify(output) + '\n'

  fs.mkdirSync(OUT_DIR, { recursive: true })
  if (!fs.existsSync(OUT_FILE) || fs.readFileSync(OUT_FILE, 'utf8') !== json) {
    fs.writeFileSync(OUT_FILE, json)
  }

  console.log(`[cjf-demos] generated ${demos.length} demo(s) -> ${path.relative(ROOT, OUT_FILE)}`)
  return output
}

export const demosPlugin = () => ({
  name: 'cjf-demos-generator',
  configureServer (server) {
    const watched = [DEMOS_DIR, CJF_FILE]
    server.watcher.add(watched)
    let timer

    const schedule = file => {
      if (!file) return
      const resolved = path.resolve(file)
      const inDemos = resolved.startsWith(DEMOS_DIR + path.sep) && resolved.endsWith('.json')
      if (resolved !== CJF_FILE && !inDemos) return
      clearTimeout(timer)
      timer = setTimeout(() => {
        try {
          generateDemos()
          server.ws.send({ type: 'full-reload' })
        } catch (error) {
          console.error(error.message)
        }
      }, 80)
    }

    server.watcher.on('change', schedule)
    server.watcher.on('add', schedule)
    server.watcher.on('unlink', schedule)
  }
})

const invokedDirectly = process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)

if (invokedDirectly) {
  try {
    generateDemos()
  } catch (error) {
    console.error(error.message)
    process.exit(1)
  }
}

