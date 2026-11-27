// Shared by the docs build script and the Vue component. Keep this file
// dependency-free so it can run in Node and in the browser.
const canonical = value => {
  if (Array.isArray(value)) {
    return '[' + value.map(canonical).join(',') + ']'
  }
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(key =>
      JSON.stringify(key) + ':' + canonical(value[key])
    ).join(',') + '}'
  }
  const json = JSON.stringify(value)
  return json === undefined ? 'null' : json
}

export const demoKey = (model, view, data) => {
  const source = canonical([model, view, data])
  let h1 = 0xdeadbeef ^ source.length
  let h2 = 0x41c6ce57 ^ source.length

  for (let i = 0; i < source.length; i++) {
    const ch = source.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }

  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)

  return source.length.toString(36) + '-' +
    (h2 >>> 0).toString(36).padStart(7, '0') +
    (h1 >>> 0).toString(36).padStart(7, '0')
}

export const demoSig = (model, view, data) => canonical([model, view, data])

export const demoTitle = view => {
  if (!view) return 'Example'
  if (typeof view.title === 'string' && view.title) return view.title
  if (typeof view.label === 'string' && view.label) return view.label
  if (typeof view.scope === 'string') {
    const key = view.scope.split('/').pop().replace(/~1/g, '/').replace(/~0/g, '~')
    return key
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/[_-]+/g, ' ')
      .replace(/^\s*./, ch => ch.toUpperCase())
      .trim() || 'Example'
  }
  return 'Example'
}
