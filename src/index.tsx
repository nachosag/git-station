import { createCliRenderer } from '@opentui/core'
import { createRoot } from '@opentui/react'
import { basename } from 'path'

import { Config } from './core/config.ts'
import { Discovery } from './core/discovery.ts'
import { readStatus } from './core/status.ts'
import { App } from './ui/App.tsx'

const config = await new Config().loadConfig()
const paths = await new Discovery(config).discover()

const results = await Promise.all(
  paths.map(async (path) => ({
    path,
    name: basename(path),
    status: await readStatus(path),
  })),
)

const renderer = await createCliRenderer({ exitOnCtrlC: true })
createRoot(renderer).render(
  <App
    results={results}
    renderer={renderer}
  />,
)
