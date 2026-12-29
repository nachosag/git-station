import {
  stageAllUnstaged,
  stageAllUntracked,
  unstageAll,
} from '../core/files.ts'

export type Category = 'staged' | 'unstaged' | 'untracked' | 'repo' | 'file'

export type FileGroup = 'staged' | 'unstaged' | 'untracked'

export type Action = {
  id: ActionID
  category: Category
  label: string
  desc?: string
  key?: string
  danger?: boolean
}

export type ActionID =
  | 'unstage-all'
  | 'stage-all-unstaged'
  | 'stage-all-untracked'
  | 'commit'
  | 'fetch'
  | 'pull'
  | 'push'
  | 'refresh-status'
  | 'file-discard'
  | 'file-stage'

export const CATEGORIES: readonly Category[] = [
  'staged',
  'unstaged',
  'untracked',
  'repo',
  'file',
]

export const ACTIONS: readonly Action[] = [
  {
    id: 'commit',
    category: 'staged',
    label: 'commit',
    desc: 'write a commit with the staged files',
    key: 'C',
  },
  {
    id: 'unstage-all',
    category: 'staged',
    label: 'unstage all',
    desc: 'empty the staged group',
  },
  {
    id: 'stage-all-unstaged',
    category: 'unstaged',
    label: 'stage all',
    desc: 'stage every pending file',
    key: 's',
  },
  {
    id: 'stage-all-untracked',
    category: 'untracked',
    label: 'stage all',
    desc: 'stage the untracked files',
  },
  {
    id: 'fetch',
    category: 'repo',
    label: 'fetch',
    desc: 'refresh upstream state',
    key: 'f',
  },
  {
    id: 'pull',
    category: 'repo',
    label: 'pull',
    desc: 'integrate upstream commits',
    key: 'p',
  },
  {
    id: 'push',
    category: 'repo',
    label: 'push',
    desc: 'send local commits',
    key: 'P',
  },
  {
    id: 'refresh-status',
    category: 'repo',
    label: 'refresh status',
    desc: 're-read every file group',
  },
  {
    id: 'file-stage',
    category: 'file',
    label: 'stage/unstage',
    desc: 'toggle this file between staged and unstaged',
  },
  {
    id: 'file-discard',
    category: 'file',
    label: 'discard changes',
    desc: "drop this file's changes",
    danger: true,
  },
]

export const OPERATIONS: Partial<
  Record<ActionID, (path: string) => Promise<void>>
> = {
  'stage-all-unstaged': stageAllUnstaged,
  'stage-all-untracked': stageAllUntracked,
  'unstage-all': unstageAll,
}
