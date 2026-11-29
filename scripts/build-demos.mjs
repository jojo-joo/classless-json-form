import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'
import { demoKey, demoSig, demoTitle } from '../docs/.vitepress/theme/lib/demo-key.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const DEMOS_DIR = path.join(ROOT, 'docs', 'demos')
const OUT_DIR = path.join(ROOT, 'docs', '.vitepress', 'generated')
const OUT_FILE = path.join(OUT_DIR, 'demos.json')
const APP_FILE = path.join(ROOT, 'index.html')

const fail = message => {
  throw new Error(`[cjf-demos] ${message}`)
}

const readRuntimeSource = () => {
  const html = fs.readFileSync(APP_FILE, 'utf8')
  const match = html.match(/<script id="cjf-lib">([\s\S]*?)<\/script>/)
  if (!match) fail('inline cjf-lib script not found in index.html')
  return match[1]
}

const decode = token => token.replace(/~1/g, '/').replace(/~0/g, '~')

const scopeTokens = scope => {
  if (typeof scope !== 'string' || !scope) {
    fail(`invalid scope ${JSON.stringify(scope)}; expected a JSON Pointer or a property name`)
  }
  if (scope === '#') return []
  if (scope.charAt(0) !== '#') return [decode(scope)]
  if (scope.slice(0, 2) !== '#/') {
    fail(`invalid scope ${JSON.stringify(scope)}; expected a JSON Pointer like "#/properties/name"`)
  }
  return scope.slice(2).split('/').map(decode)
}

const resolveScope = (base, scope) => {
  let schema = base
  const tokens = scopeTokens(scope)

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]
    if (token === 'properties') {
      const key = tokens[++i]
      schema = schema && schema.properties && schema.properties[key]
    } else if (token === 'items') {
      schema = schema && schema.items
    } else if (token === 'prefixItems') {
      schema = schema && schema.prefixItems && schema.prefixItems[+tokens[++i]]
    } else {
      schema = schema && (schema.properties ? schema.properties[token] : schema[token])
    }
    if (!schema) return null
  }
  return schema
}

const RULE_EFFECTS = ['HIDE', 'SHOW', 'DISABLE', 'ENABLE']

const validateRule = (rule, baseSchema, where) => {
  if (!rule || typeof rule !== 'object' || Array.isArray(rule)) {
    fail(`${where}: "rule" must be an object`)
  }

  const effect = String(rule.effect || '').toUpperCase()
  if (RULE_EFFECTS.indexOf(effect) === -1) {
    fail(`${where}: invalid rule effect ${JSON.stringify(rule.effect)}`)
  }

  const condition = rule.condition
  if (!condition || typeof condition !== 'object' || Array.isArray(condition)) {
    fail(`${where}: rule needs a "condition" object`)
  }
  if (typeof condition.scope !== 'string' || !condition.scope) {
    fail(`${where}: rule.condition needs a "scope"`)
  }
  if (!Object.prototype.hasOwnProperty.call(condition, 'schema')) {
    fail(`${where}: rule.condition needs a "schema"`)
  }
  if (condition.failWhenUndefined !== undefined && typeof condition.failWhenUndefined !== 'boolean') {
    fail(`${where}: rule.condition.failWhenUndefined must be a boolean`)
  }
  if (!resolveScope(baseSchema, condition.scope)) {
    fail(`${where}: rule scope "${condition.scope}" does not resolve in the model`)
  }
}

const walkView = (element, baseSchema, where) => {
  if (!element || typeof element !== 'object' || Array.isArray(element)) {
    fail(`${where}: view elements must be objects`)
  }

  if (element.rule !== undefined) {
    validateRule(element.rule, baseSchema, where)
  }

  const type = element.type || 'Control'

  if (type === 'Control') {
    if (typeof element.scope !== 'string' || !element.scope) {
      fail(`${where}: every Control needs a "scope"`)
    }

    const schema = resolveScope(baseSchema, element.scope)
    if (!schema) {
      fail(`${where}: scope "${element.scope}" does not resolve in the model`)
    }

    const detail = element.options && element.options.detail
    if (detail && typeof detail === 'object') {
      if (!schema.items) {
        fail(`${where}: options.detail needs an array scope`)
      }
      walkView(detail, schema.items, where)
    }
    return
  }

  const layouts = ['VerticalLayout', 'HorizontalLayout', 'Group', 'Categorization', 'Category']
  if (layouts.indexOf(type) === -1) {
    fail(`${where}: unknown view element ${JSON.stringify(type)}`)
  }

  if (!Array.isArray(element.elements)) {
    fail(`${where}: layout "${type}" needs an "elements" array`)
  }
  if (type === 'Categorization') {
    for (const child of element.elements) {
      if (!child || child.type !== 'Category') {
        fail(`${where}: Categorization may only contain Category elements`)
      }
    }
  }
  for (const child of element.elements) {
    walkView(child, baseSchema, where)
  }
}

const validateDemo = (model, view, data, where) => {
  if (!model || typeof model !== 'object' || Array.isArray(model)) {
    fail(`${where}: model must be an object`)
  }
  if (!view || typeof view !== 'object' || Array.isArray(view)) {
    fail(`${where}: view must be an object`)
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    fail(`${where}: data must be an object`)
  }
  const formOptions = view.options || {}
  if (formOptions.form !== undefined) {
    if (typeof formOptions.form !== 'string') {
      fail(`${where}: invalid form layout ${JSON.stringify(formOptions.form)}`)
    }
    const form = formOptions.form
    const valid = form === 'stacked' || form === 'aligned' ||
      /^aligned-\d+(?:\.\d+)?-\d+(?:\.\d+)?$/.test(form)
    if (!valid) fail(`${where}: invalid form layout ${JSON.stringify(formOptions.form)}`)
  }
  walkView(view, model, where)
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

    const { models, views, data } = payload || {}
    if (!Array.isArray(models) || !Array.isArray(views) || !Array.isArray(data)) {
      fail(`${file}: expected "models", "views" and "data" arrays`)
    }
    if (models.length !== views.length || models.length !== data.length) {
      fail(`${file}: models/views/data must have the same length`)
    }

    const keys = new Set()
    models.forEach((model, index) => {
      const view = views[index]
      const value = data[index]
      const where = `${file}[${index}]`
      validateDemo(model, view, value, where)

      const key = demoKey(model, view, value)
      const signature = demoSig(model, view, value)
      if (keys.has(key)) {
        fail(`${where}: duplicate demo in this file (same model/view/data)`)
      }
      if (signatures.has(key) && signatures.get(key) !== signature) {
        fail(`${where}: demo hash collision with another demo`)
      }
      keys.add(key)
      signatures.set(key, signature)
      demos.push({ key, file, index, model, view, data: value })
    })
  }

  return demos
}

const renderDemos = demos => {
  const source = readRuntimeSource()
  const dom = new JSDOM(
    '<!doctype html><html><body></body></html>',
    { runScripts: 'outside-only', url: 'https://example.org/' }
  )
  const { window } = dom
  const { document } = window

  window.eval(source)
  if (!window.CJF) fail('inline CJF runtime did not expose window.CJF')

  const output = {}

  demos.forEach(demo => {
    const root = document.createElement('div')
    document.body.appendChild(root)

    let instance
    try {
      instance = window.CJF.render(root, demo.model, demo.view, demo.data)
    } catch (error) {
      fail(`${demo.file}[${demo.index}]: ${error.message}`)
    }

    const form = instance && instance.form
    if (!form) fail(`${demo.file}[${demo.index}]: render produced no form`)

    const container = document.createElement('div')
    for (const attr of Array.from(form.attributes)) {
      if (attr.name === 'data-url' || attr.name === 'data-method') continue
      container.setAttribute(attr.name, attr.value)
    }

    container.innerHTML = form.innerHTML

    // Interactive buttons are removed, except the classless categorization tabs.
    container.querySelectorAll(
      'button:not([data-tab]), input[type=button], input[type=submit], input[type=reset]'
    ).forEach(element => element.remove())

    // Force the form controls read-only. Text-like controls can stay focusable
    // so values remain selectable; checkboxes/selects/radios have to be disabled.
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
      title: demoTitle(demo.view),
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
    const watched = [DEMOS_DIR, APP_FILE]
    server.watcher.add(watched)
    let timer

    const schedule = file => {
      if (!file) return
      const resolved = path.resolve(file)
      const inDemos = resolved.startsWith(DEMOS_DIR + path.sep) && resolved.endsWith('.json')
      if (resolved !== APP_FILE && !inDemos) return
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
