import type { ReactNode } from 'react'

import { homedir } from 'os'

import type { FileEntry, RepoFiles } from '../../core/files.ts'
import type { RepoRow } from '../components/Table.tsx'

import { THEMES } from '../../theme.ts'
import { HintBar } from '../components/HintBar.tsx'

type Label = 'unstaged' | 'untracked' | 'staged'
type GroupObj = {
  label: Label
  entries: FileEntry[]
}

export function Detail(props: {
  repo: RepoRow | null
  files: RepoFiles | null
}): ReactNode {
  if (!props.repo || !props.files) return

  const all: GroupObj[] = [
    { label: 'staged', entries: props.files.staged },
    { label: 'unstaged', entries: props.files.unstaged },
    { label: 'untracked', entries: props.files.untracked },
  ]

  const groups = all.filter((g) => g.entries.length > 0)

  return (
    <box
      border
      borderColor={THEMES.border}
      backgroundColor={THEMES.surface}
      flexDirection='column'
      height='94%'
      width='92%'>
      <Metadata repo={props.repo} />
      <scrollbox
        flexBasis={0}
        flexGrow={1}>
        {groups.map((g, i) => (
          <Group
            key={g.label}
            group={g.entries}
            label={g.label}
            isLast={i === groups.length - 1}
          />
        ))}
      </scrollbox>
      <HintBar
        hints={[
          { action: 'move', key: '↑↓' },
          { action: 'unstage', key: 'space' },
          { action: 'panel', key: 'p' },
          { action: 'graph', key: 'g' },
          { action: 'back', key: 'esc' },
          { action: 'quit', key: 'q' },
        ]}
      />
    </box>
  )
}

function Group(props: {
  group: FileEntry[]
  label: Label
  isLast: boolean
}): ReactNode {
  return (
    <box
      border={props.isLast ? [] : ['bottom']}
      borderColor={THEMES.separator}
      gap={1}
      paddingY={1}
      paddingX={2}>
      <text fg={THEMES.muted}>
        {props.label} ({props.group.length})
      </text>
      {props.group.map((file) => (
        <box
          gap={2}
          flexDirection='row'
          key={file.path}>
          <text fg={THEMES.attention}>{file.mark}</text>
          <text>
            {file.oldPath ? `${file.oldPath} → ${file.path}` : file.path}
          </text>
        </box>
      ))}
    </box>
  )
}

function Metadata(props: { repo: RepoRow }): ReactNode {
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
  if (!branch) return 'detached'

  const upstreamLabel = upstream ? ' → ' + upstream : ''

  return `${branch}${upstreamLabel}`
}
