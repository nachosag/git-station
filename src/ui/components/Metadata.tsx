import type { ReactNode } from 'react'

import { homedir } from 'node:os'

import type { RepoRow } from './Table.tsx'

import { THEMES } from '../../theme.ts'

export function Metadata(props: { repo: RepoRow }): ReactNode {
  const { path } = props.repo
  const { ahead, behind, branch, upstream } = props.repo.status

  const left = formatLeft(branch, upstream)
  const center = formatCenter(path)
  const right = formatRight(ahead, behind)

  return (
    <box
      border={['bottom']}
      borderColor={THEMES.border}
      paddingX={2}
      flexDirection='row'>
      <box
        flexBasis={0}
        flexGrow={1}>
        <text>{left}</text>
      </box>

      <box justifyContent='center'>
        <text fg={THEMES.muted}>{center}</text>
      </box>

      <box
        flexBasis={0}
        flexGrow={1}>
        <text
          textAlign='right'
          fg={THEMES.attention}>
          {right}
        </text>
      </box>
    </box>
  )
}
function formatRight(ahead: number | null, behind: number | null): string {
  if (ahead === null || behind === null) return ''

  return `↑ ${ahead} / ↓ ${behind}`
}
function formatCenter(path: string): string {
  const home = homedir()
  if (!path.startsWith(home + '/')) return path

  return '~' + path.slice(home.length)
}
function formatLeft(branch: string | null, upstream: string | null): string {
  if (branch === null || branch === '') return 'detached'

  const upstreamLabel =
    upstream !== null && upstream !== '' ? ' → ' + upstream : ''

  return `${branch}${upstreamLabel}`
}
