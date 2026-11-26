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

export const demoKey = (schema, view, data) => {
  const source = canonical([schema, view, data])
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

export const demoSig = (schema, view, data) => canonical([schema, view, data])
