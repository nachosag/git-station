import type { CliRenderer, ScrollBoxRenderable } from '@opentui/core'

import { useKeyboard } from '@opentui/react'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'

import type { RepoRow } from '../components/Table.tsx'

import {
  type FileEntry,
  type RepoFiles,
  stageFile,
  unstageFile,
} from '../../core/files.ts'
import { type ActionID, FILE_OPERATIONS, operationFor } from '../actions.ts'
import { HintBar } from '../components/HintBar.tsx'
import { Metadata } from '../components/Metadata.tsx'
import { THEMES } from '../theme.ts'
import { handleScrollbar } from './Listing.tsx'
import { Panel } from './Panel.tsx'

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
  const [open, setOpen] = useState<boolean>(false)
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
      console.error(
        error instanceof Error ? error.message.trim() : String(error),
      )
    } finally {
      writing.current = false
    }
  }

  const runAction = async (id: ActionID | undefined): Promise<void> => {
    if (!id || writing.current || !props.repo) return

    const row = rows[selected]
    const operation = operationFor(id, row?.file)

    if (operation === null) return

    writing.current = true

    if (FILE_OPERATIONS[id] !== undefined && row !== undefined)
      followPath.current = row.file.path

    try {
      await operation(props.repo.path)
      await props.onRefresh()
      setOpen(false)
    } catch (e) {
      followPath.current = null
      console.error(e instanceof Error ? e.message.trim() : String(e))
    } finally {
      writing.current = false
    }
  }

  useKeyboard((key) => {
    if (!open && key.name === 'c' && key.sequence === 'c') {
      if (props.renderer.console.visible) props.renderer.console.hide()
      else props.renderer.console.show()
      return
    }

    if (props.renderer.console.visible) return

    if (open) return

    if (key.name === 'escape') {
      if (writing.current) return
      props.onBack()
      return
    }

    if (key.name === 'q' || key.name === 'Q') {
      props.renderer.destroy()
      return
    }

    if (key.name === 'p' || key.name === 'P') {
      if (writing.current) return

      setOpen(true)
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
      {open ? (
        <Panel
          renderer={props.renderer}
          groups={groups.map((g) => g.label)}
          file={rows[selected]?.file ?? null}
          group={rows[selected]?.group ?? null}
          onClose={() => {
            setOpen(false)
          }}
          onAction={(id) => {
            void runAction(id)
          }}
        />
      ) : null}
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
            isFirst={i === 0}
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
  isFirst: boolean
}): ReactNode {
  return (
    <box
      border={props.isFirst ? [] : ['top']}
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
