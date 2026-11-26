import { defineConfig } from 'vitepress'
import { generateDemos, demosPlugin } from '../../scripts/build-demos.mjs'

// Render every demo in docs/demos/*.json once, at config load time. The
// generated HTML is imported by the CjfDemos component as static markup.
generateDemos()

// https://vitepress.dev/reference/site-config
export default defineConfig({
  title: "c-jsonforms",
  description: "classless, c language backend, compact library to convert json-schema to forms.",
  srcExclude: ['demos/README.md'],
  vite: {
    plugins: [demosPlugin()]
  },
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    nav: [
      { text: 'Home', link: '/' },
      { text: 'Examples', link: '/markdown-examples' }
    ],

    sidebar: [
      {
        text: 'Examples',
        items: [
          { text: 'Markdown Examples', link: '/markdown-examples' },
          { text: 'Runtime API Examples', link: '/api-examples' }
        ]
      }
    ],

    socialLinks: [
      { icon: 'github', link: 'https://github.com/vuejs/vitepress' }
    ]
  }
})
