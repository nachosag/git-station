import type { ReactNode } from 'react'

import type { RepoStatus } from '../../core/status.ts'

import { THEMES } from '../../theme.ts'

export type RepoRow = {
  path: string
  name: string
  status: RepoStatus
}

export function Thead(): ReactNode {
  return (
    <box
      flexShrink={0}
      flexDirection='row'
      gap={1}
      paddingX={2}
      paddingY={1}>
      <box
        alignItems='center'
        justifyContent='center'
        width={5}>
        <text fg={THEMES.muted}>#</text>
      </box>
      <box
        alignItems='center'
        flexGrow={1}
        justifyContent='center'>
        <text fg={THEMES.muted}>repo / branch</text>
      </box>
      <box
        alignItems='center'
        justifyContent='center'
        width={22}>
        <text fg={THEMES.muted}>dirty / ahead / behind</text>
      </box>
    </box>
  )
}

export function Row(props: {
  id: string
  isSelected: boolean
  index: number
  repo: RepoRow
}): ReactNode {
  return (
    <box
      id={props.id}
      border={['bottom']}
      borderColor={THEMES.separator}>
      <box
        backgroundColor={props.isSelected ? THEMES.selection : THEMES.surface}
        width='100%'
        paddingY={1}
        paddingX={2}
        gap={1}
        flexDirection='row'>
        <box
          alignItems='center'
          justifyContent='center'
          width={5}>
          <text fg={THEMES.muted}>
            {String(props.index + 1).padStart(2, '0')}
          </text>
        </box>
        <box
          alignItems='center'
          flexGrow={1}
          justifyContent='center'>
          <text>
            <span fg={THEMES.text}>{props.repo.name}</span>
            <span fg={THEMES.muted}>
              {' '}
              / {props.repo.status.branch ?? 'detached'}
            </span>
          </text>
        </box>
        <box
          alignItems='center'
          justifyContent='center'
          width={22}>
          <SyncCell status={props.repo.status} />
        </box>
      </box>
    </box>
  )
}

function SyncCell(props: { status: RepoStatus }): ReactNode {
  const { dirty, ahead, behind } = props.status

  if (
    !dirty &&
    (ahead === null || ahead === 0) &&
    (behind === null || behind === 0)
  )
    return null

  return (
    <text>
      <Segment
        content='✱'
        has={dirty}
      />
      <Sep />
      <Segment
        content={ahead === null ? '' : `↑${ahead}`}
        has={Boolean(ahead)}
      />
      <Sep />
      <Segment
        content={behind === null ? '' : `↓${behind}`}
        has={Boolean(behind)}
      />
    </text>
  )
}

function Segment(props: { content: string; has: boolean }): ReactNode {
  if (props.has) return <span fg={THEMES.attention}>{props.content}</span>
  return <span fg={THEMES.muted}>—</span>
}

function Sep(): ReactNode {
  return <span fg={THEMES.muted}> / </span>
}
