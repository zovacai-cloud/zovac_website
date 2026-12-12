import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router'
import { createServer } from 'vite'
import react from '@vitejs/plugin-react'

const vite = await createServer({ configFile: false, plugins: [react()], server: { middlewareMode: true, hmr: false }, appType: 'custom' })

try {
  const { default: App } = await vite.ssrLoadModule('/src/App.tsx')
  const markup = renderToStaticMarkup(
    React.createElement(MemoryRouter, null, React.createElement(App)),
  )
  const file = resolve('dist/index.html')
  const html = await readFile(file, 'utf8')
  const next = html.replace(/<div id="root">[\s\S]*?<\/div>/, `<div id="root">${markup}</div>`)

  if (next === html) throw new Error('Could not find the homepage root in the build')
  await writeFile(file, next)
} finally {
  await vite.close()
}
