import { existsSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

const chrome = process.env.OPTIMERCADO_CHROME ?? (process.platform === 'win32'
  ? [process.env.ProgramFiles, process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA]
    .filter(Boolean).map(root => `${root}/Google/Chrome/Application/chrome.exe`).find(path => existsSync(path))
  : undefined)
const port = process.env.OPTIMERCADO_E2E_PORT ?? '4179'
const baseURL = 'http://127.0.0.1:' + port

export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  workers: 1,
  reporter: 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    trace: 'retain-on-failure',
    launchOptions: chrome ? { executablePath: chrome } : {},
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port ' + port + ' --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 45_000,
  },
})
