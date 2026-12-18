import { CliRenderer } from '@opentui/core'
import { type ReactNode, useState } from 'react'

import { readFiles, type RepoFiles } from '../core/files.ts'
import { THEMES } from '../theme.ts'
import { type RepoRow } from './components/Table.tsx'
import { Detail } from './pages/Detail.tsx'
import { Listing } from './pages/Listing.tsx'

export type View = 'listing' | 'detail'

export function App(props: {
  renderer: CliRenderer
  results: RepoRow[]
}): ReactNode {
  const [repo, setRepo] = useState<RepoRow | null>(null)
  const [page, setPage] = useState<View>('listing')
  const [files, setFiles] = useState<RepoFiles | null>(null)

  const enter = async (r: RepoRow): Promise<void> => {
    try {
      const f = await readFiles(r.path)
      setRepo(r)
      setFiles(f)
      setPage('detail')
    } catch (error) {
      console.error(error)
    }
  }

  const refresh = async (): Promise<void> => {
    if (!repo) return

    try {
      setFiles(await readFiles(repo.path))
    } catch (error) {
      console.error(error)
    }
  }

  const pages: Record<View, ReactNode> = {
    listing: (
      <Listing
        renderer={props.renderer}
        repos={props.results}
        onEnter={enter}
      />
    ),
    detail: (
      <Detail
        repo={repo}
        files={files}
        onRefresh={refresh}
      />
    ),
  } as const

  return (
    <box
      alignItems='center'
      height='100%'
      justifyContent='center'
      width='100%'
      backgroundColor={THEMES.backgroundColor}>
      {pages[page]}
    </box>
  )
}
