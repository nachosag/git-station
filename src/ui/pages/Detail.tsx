import type { ReactNode } from 'react'

import type { RepoRow } from '../components/Table.tsx'

export function Detail(props: { repo: RepoRow | null }): ReactNode {
  if (!props.repo) return

  return (
    <box justifyContent='center'>
      <box>
        <text>Name: {props.repo.name}</text>
      </box>
      <box>
        <text>Path: {props.repo.path}</text>
      </box>
      <box>
        <text>Ahead: {props.repo.status.ahead}</text>
        <text>Behind: {props.repo.status.behind}</text>
        <text>Branch: {props.repo.status.branch}</text>
        <text>Dirty: {props.repo.status.dirty}</text>
      </box>
    </box>
  )
}
