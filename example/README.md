# Examples

Each folder contains a `build.json`:

```json
{
  "forms": [
    {
      "name": "Optional tab label",
      "model": { "...": "JSON Schema" },
      "view": { "...": "UI Schema" },
      "data": {},
      "url": "/optional/form/override",
      "method": "post"
    }
  ],
  "options": {
    "classless": "capsule.min.css",
    "compression": "brotli",
    "url": "/api/config",
    "method": "post"
  }
}
```

- `options.classless`: a file name inside `css/`; the build fails if it is missing.
- `options.compression`: `"brotli"` (default) or `"gz"`.
- `options.url` / `options.method`: optional submit endpoint and method (`post` / `put`).
- `forms[].url` / `forms[].method`: optional per-form overrides.
- `forms[].name`: optional tab label; used only when a build has more than one form.
- `forms[].data`: optional initial data (defaults to `{}`).

`npm run build` validates every `build.json` (Ajv for models, a structural
walker for views), inlines `cjf.html` / `cjf.css` / `cjf.js` / the selected
theme, and writes `example/<name>/index.html` plus `index.html.br` or
`index.html.gz`. Those generated files are ignored by git.

The docs site imports these files directly:

```md
<script setup>
import demo from '../example/task/build.json'
</script>

<CjfDemos :forms="demo.forms" />
```

`npm run docs:gen` renders the demo HTML for the docs pages.
