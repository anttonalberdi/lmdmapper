import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'LMDmapper',
  description:
    'Laser microdissection mapping: .lif images, plate layouts, stage coordinates and microsample metadata.',
  base: '/lmdmapper/',
  appearance: 'dark',
  cleanUrls: true,
  srcExclude: ['scripts/**'],
  lastUpdated: true,
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/lmdmapper/favicon.svg', media: '(prefers-color-scheme: light)' }],
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/lmdmapper/favicon-dark.svg', media: '(prefers-color-scheme: dark)' }],
    ['meta', { name: 'theme-color', content: '#1f2023' }]
  ],
  themeConfig: {
    logo: { light: '/logo.svg', dark: '/logo-dark.svg', alt: 'LMDmapper' },
    nav: [
      { text: 'Guide', link: '/guide/getting-started' },
      { text: 'Reference', link: '/reference/interoperability' }
    ],
    sidebar: [
      {
        text: 'Guide',
        items: [
          { text: 'Getting started', link: '/guide/getting-started' },
          { text: 'Session, plates and cryosections', link: '/guide/session-plates-cryosections' },
          { text: 'Design and sample types', link: '/guide/design-sample-types' },
          { text: 'Collection CSV', link: '/guide/collection-csv' },
          { text: 'Opening .lif files and Coordinates', link: '/guide/opening-lif-files' },
          { text: 'Overview alignment', link: '/guide/overview-alignment' },
          { text: 'Contours and cut points', link: '/guide/contours-cut-points' },
          { text: 'Metadata', link: '/guide/metadata' },
          { text: 'Keyword Library', link: '/guide/keyword-library' },
          { text: 'Exports', link: '/guide/exports' }
        ]
      },
      {
        text: 'Reference',
        items: [
          { text: 'Interoperability', link: '/reference/interoperability' },
          { text: 'Session file format', link: '/reference/session-file-format' },
          { text: 'Benchmark', link: '/reference/benchmark' },
          { text: 'Release process', link: '/reference/release-process' }
        ]
      }
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/anttonalberdi/lmdmapper' }],
    search: { provider: 'local' },
    editLink: {
      pattern: 'https://github.com/anttonalberdi/lmdmapper/edit/main/docs/:path',
      text: 'Edit this page on GitHub'
    },
    outline: [2, 3]
  }
})
