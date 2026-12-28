import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { inspectAttr } from 'kimi-plugin-inspect-react'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [inspectAttr(), react()],
  build: {
    rollupOptions: {
      input: {
        automationGuide: path.resolve(__dirname, 'guides/what-should-a-small-team-automate-first/index.html'),
        meeting: path.resolve(__dirname, 'meeting/index.html'),
        main: path.resolve(__dirname, 'index.html'),
        workflowAutomation: path.resolve(__dirname, 'workflow-automation/index.html'),
        softwareWebDevelopment: path.resolve(__dirname, 'software-web-development/index.html'),
        websiteDevelopment: path.resolve(__dirname, 'website-development/index.html'),
        productDemoVideos: path.resolve(__dirname, 'product-demo-videos/index.html'),
        demoVideoGuide: path.resolve(__dirname, 'guides/how-to-make-a-product-demo-video/index.html'),
      },
    },
  },
  server: {
    port: 3000,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
