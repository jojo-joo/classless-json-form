import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import { generateDemos, demosPlugin } from '../../scripts/build-demos.mjs'

// Render every demo in docs/demos/*.json once, at config load time. The
// generated HTML is imported by the CjfDemos component as static markup.
generateDemos()

// https://vitepress.dev/reference/site-config
export default withMermaid(defineConfig({
  title: "c-jsonforms",
  description: "classless, c language backend, compact library to convert json-schema to forms.",
  srcExclude: ['demos/README.md'],
  vite: {
    // mermaid pulls in the CommonJS `fastdom`; prebundle both so Vite dev
    // does not fail on fastdom's missing ESM default export.
    optimizeDeps: {
      include: ['mermaid', 'fastdom']
    },
    plugins: [demosPlugin()]
  },
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    nav: [
      { text: 'Home', link: '/' }
    ],

    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Introduction', link: '/introduction' },
          { text: 'Architecture', link: '/architecture' },
          { text: 'Getting Started', link: '/getting-started' },
          { text: 'Model', link: '/model' },
          { text: 'View', 
            items: [
              { text: 'View', link: '/view' },
              { text: 'Controls', link: '/controls' },
              { text: 'Labels', link: '/labels' },
              { text: 'Layouts', link: '/layout' },
              { text: 'Rules', link: '/rules' }
            ]
          }
        ]
      },
      {
        text: 'Examples',
        items: [
          { text: 'Runtime API Examples', link: '/api-examples' }
        ]
      }
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/vuejs/vitepress' }
    ]
  }
}))
