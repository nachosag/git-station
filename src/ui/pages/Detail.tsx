import type { CliRenderer, ScrollBoxRenderable } from '@opentui/core'

import { useKeyboard } from '@opentui/react'
import { homedir } from 'os'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'

import type { RepoRow } from '../components/Table.tsx'

import {
  type FileEntry,
  type RepoFiles,
  stageFile,
  unstageFile,
} from '../../core/files.ts'
import { THEMES } from '../../theme.ts'
import { HintBar } from '../components/HintBar.tsx'
import { handleScrollbar } from './Listing.tsx'

type Label = 'unstaged' | 'untracked' | 'staged'
type GroupObj = {
  label: Label
  entries: FileEntry[]
}
type Row = {
  group: Label
  file: FileEntry
}

export function Detail(props: {
  repo: RepoRow | null
  files: RepoFiles | null
  renderer: CliRenderer
  onRefresh: () => Promise<void>
  onBack: () => void
}): ReactNode {
  const [selected, setSelected] = useState<number>(0)
  const rowRef = useRef<ScrollBoxRenderable | null>(null)
  const writing = useRef<boolean>(false)
  const followPath = useRef<string | null>(null)

  const { groups, rows } = useMemo(() => {
    const all: GroupObj[] = props.files
      ? [
          { label: 'staged', entries: props.files.staged },
          { label: 'unstaged', entries: props.files.unstaged },
          { label: 'untracked', entries: props.files.untracked },
        ]
      : []
    const filtered = all.filter((g) => g.entries.length > 0)
    const flat: Row[] = filtered.flatMap((g) =>
      g.entries.map((file) => ({ group: g.label, file })),
    )
    return { groups: filtered, rows: flat }
  }, [props.files])

  const toggleStage = async (): Promise<void> => {
    if (writing.current || !props.repo) return

    const row = rows[selected]
    if (!row) return

    writing.current = true
    const entry = row.file
    followPath.current = entry.path

    try {
      if (row.group === 'staged') {
        await unstageFile(props.repo.path, entry.path, entry.oldPath)
      } else {
        await stageFile(props.repo.path, entry.path)
      }

      await props.onRefresh()
    } catch (error) {
      followPath.current = null
      console.error(error)
    } finally {
      writing.current = false
    }
  }

  useKeyboard((key) => {
    if (key.name === 'c' || key.name === 'C') {
      if (props.renderer.console.visible) props.renderer.console.hide()
      else props.renderer.console.show()
      return
    }

    if (props.renderer.console.visible) return

    if (key.name === 'escape') {
      if (writing.current) return
      props.onBack()
      return
    }

    if (key.name === 'q' || key.name === 'Q') {
      props.renderer.destroy()
      return
    }

    if (rows.length === 0) return
    if (key.name === 'j' || key.name === 'down')
      setSelected((prev) => (prev + 1) % rows.length)

    if (key.name === 'k' || key.name === 'up')
      setSelected((prev) => (prev - 1 + rows.length) % rows.length)

    if (key.name === 'space') void toggleStage()
  })

  useEffect(() => {
    const target = followPath.current
    if (target === null) return

    followPath.current = null
    const next = rows.findIndex((r) => r.file.path === target)
    setSelected((prev) =>
      next === -1 ? Math.max(0, Math.min(prev, rows.length - 1)) : next,
    )
  }, [rows])

  useEffect(() => {
    if (rowRef.current === null) return

    if (!rows[selected]) return

    const path = rows[selected].file.path
    const group = rows[selected].group
    const id = `${group}:${path}`

    rowRef.current.scrollChildIntoView(id)
  }, [selected, rows])

  if (!props.repo || !props.files) return null

  const spaceAction = rows[selected]?.group === 'staged' ? 'unstage' : 'stage'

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
        ref={(sb) => {
          handleScrollbar(sb, rowRef)
        }}
        flexBasis={0}
        flexGrow={1}>
        {groups.map((g, i) => (
          <Group
            offset={rows.findIndex((r) => r.group === g.label)}
            selected={selected}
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
          { action: spaceAction, key: 'space' },
          { action: 'panel', key: 'p' },
          { action: 'graph', key: 'g' },
          { action: 'back', key: 'esc' },
          { action: 'console', key: 'c' },
          { action: 'quit', key: 'q' },
        ]}
      />
    </box>
  )
}

function Group(props: {
  offset: number
  selected: number
  group: FileEntry[]
  label: Label
  isLast: boolean
}): ReactNode {
  return (
    <box
      border={props.isLast ? [] : ['bottom']}
      borderColor={THEMES.separator}
      gap={1}
      paddingY={1}>
      <box paddingX={2}>
        <text fg={THEMES.muted}>
          {props.label} ({props.group.length})
        </text>
      </box>
      {props.group.map((file, index) => (
        <Entry
          id={`${props.label}:${file.path}`}
          key={file.path}
          selected={props.selected}
          offset={props.offset}
          index={index}
          file={file}
        />
      ))}
    </box>
  )
}

function Entry(props: {
  id: string
  selected: number
  offset: number
  index: number
  file: FileEntry
}): ReactNode {
  return (
    <box
      id={props.id}
      backgroundColor={
        props.selected === props.offset + props.index
          ? THEMES.selection
          : THEMES.surface
      }
      gap={2}
      paddingX={2}
      paddingY={1}
      flexDirection='row'>
      <text fg={THEMES.attention}>{props.file.mark}</text>
      <text>
        {props.file.oldPath !== undefined && props.file.oldPath !== ''
          ? `${props.file.oldPath} → ${props.file.path}`
          : props.file.path}
      </text>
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
  if (branch === null || branch === '') return 'detached'

  const upstreamLabel =
    upstream !== null && upstream !== '' ? ' → ' + upstream : ''

  return `${branch}${upstreamLabel}`
}
