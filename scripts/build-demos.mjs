import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'
import { demoKey, demoSig, demoTitle } from '../docs/.vitepress/theme/lib/demo-key.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const EXAMPLES_DIR = path.join(ROOT, 'example')
const OUT_DIR = path.join(ROOT, 'docs', '.vitepress', 'generated')
const OUT_FILE = path.join(OUT_DIR, 'demos.json')
const RUNTIME_FILE = path.join(ROOT, 'cjf.js')

const fail = message => {
  throw new Error(`[cjf-demos] ${message}`)
}

const readDemos = () => {
  const demos = []
  const signatures = new Map()

  for (const name of fs.readdirSync(EXAMPLES_DIR).sort()) {
    const file = path.join(EXAMPLES_DIR, name, 'build.json')
    if (!fs.existsSync(file)) continue

    let payload
    try {
      payload = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
    } catch (error) {
      fail(`example/${name}/build.json: ${error.message}`)
    }

    const forms = Array.isArray(payload && payload.forms) ? payload.forms : []
    forms.forEach((form, index) => {
      if (!form || !form.model || !form.view) {
        fail(`example/${name}/build.json[${index}]: model/view missing`)
      }
      const data = form.data || {}
      const key = demoKey(form.model, form.view, data)
      const signature = demoSig(form.model, form.view, data)
      if (signatures.has(key) && signatures.get(key) !== signature) {
        fail(`example/${name}/build.json[${index}]: demo hash collision`)
      }
      signatures.set(key, signature)
      demos.push({ key, file: `example/${name}/build.json`, index, model: form.model, view: form.view, data })
    })
  }

  return demos
}

const renderDemos = demos => {
  const source = fs.readFileSync(RUNTIME_FILE, 'utf8')
  const dom = new JSDOM(
    '<!doctype html><html><body></body></html>',
    { runScripts: 'outside-only', url: 'https://example.org/' }
  )
  const { window } = dom
  const { document } = window

  window.eval(source)
  if (!window.CJF) fail('cjf.js did not expose window.CJF')

  const output = {}

  demos.forEach(demo => {
    const root = document.createElement('div')
    document.body.appendChild(root)

    let form
    try {
      form = window.CJF.render(root, demo.model, demo.view, demo.data)
    } catch (error) {
      fail(`${demo.file}[${demo.index}]: ${error.message}`)
    }
    if (!form) fail(`${demo.file}[${demo.index}]: render produced no form`)

    const container = document.createElement('div')
    for (const attr of Array.from(form.attributes)) {
      if (attr.name === 'data-url' || attr.name === 'data-method') continue
      container.setAttribute(attr.name, attr.value)
    }

    container.innerHTML = form.innerHTML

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
    const watched = [EXAMPLES_DIR, RUNTIME_FILE]
    server.watcher.add(watched)
    let timer

    const schedule = file => {
      if (!file) return
      const resolved = path.resolve(file)
      const inExamples = resolved.startsWith(EXAMPLES_DIR + path.sep) && resolved.endsWith('build.json')
      if (resolved !== RUNTIME_FILE && !inExamples) return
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
