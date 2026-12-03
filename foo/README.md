# JSON Forms React Material demo

One JSON Forms renderer demo built from `../example/index.json`.

```bash
npm run foo
```

Open:

```text
http://localhost:3002/
```

The top-right button switches between light and dark mode. The choice is stored
in `localStorage` and falls back to the system color scheme.

All JavaScript and CSS are bundled locally. The demo does not load anything
from a CDN.

The page fetches `example/index.json` at runtime; edit that file and refresh to
update the form.

Source: `react-material-src`. Run `npm install` inside it and then `vite build`
to rebuild.
