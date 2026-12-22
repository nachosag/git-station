export type Category = 'staged' | 'unstaged' | 'untracked' | 'repo' | 'file'

export type FileGroup = 'staged' | 'unstaged' | 'untracked'

export type Action = {
  id: string
  category: Category
  label: string
  key?: string
  danger?: boolean
}

export const CATEGORIES: readonly Category[] = [
  'staged',
  'unstaged',
  'untracked',
  'repo',
  'file',
]

export const ACTIONS: readonly Action[] = [
  { id: 'commit', category: 'staged', label: 'commit', key: 'C' },
  { id: 'unstage-all', category: 'staged', label: 'unstage all' },
  {
    id: 'stage-all-unstaged',
    category: 'unstaged',
    label: 'stage all',
    key: 's',
  },
  { id: 'stage-all-untracked', category: 'untracked', label: 'stage all' },
  { id: 'fetch', category: 'repo', label: 'fetch', key: 'f' },
  { id: 'pull', category: 'repo', label: 'pull', key: 'p' },
  { id: 'push', category: 'repo', label: 'push', key: 'P' },
  { id: 'refresh-status', category: 'repo', label: 'refresh status' },
  { id: 'file-stage', category: 'file', label: 'stage/unstage' },
  {
    id: 'file-discard',
    category: 'file',
    label: 'discard changes',
    danger: true,
  },
]
