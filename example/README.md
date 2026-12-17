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
      "upload": {
        "url": "/api/up",
        "method": "POST"
      },
      "download": {
        "url": "/api/down",
        "method": "GET",
        "auto": true
      }
    }
  ],
  "options": {
    "classless": "capsule.min.css",
    "compression": "brotli"
  }
}
```

- `options.classless`: a file name inside `css/`; the build fails if it is missing.
- `options.compression`: `"brotli"` (default) or `"gz"`.
- `forms[].name`: optional tab label; used only when a build has more than one form.
- `forms[].data`: optional initial data (defaults to `{}`).
- `forms[].upload`: optional JSON upload endpoint. `url` and `method` are required; `method` is `POST` or `PUT`.
- `forms[].download`: optional JSON download endpoint. `url` and `method` are required; `method` is `GET`. `auto` defaults to `true`, which downloads the whole model once when the form mounts. Set `auto: false` to download only from a button.
- There is no `options.url` / `options.method` and no `download.payload`.
- Buttons use `options.action: "upload"` or `"download"`; see [Controls](../docs/controls.md#buttons). The endpoint is always configured on the form, never on a button.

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
