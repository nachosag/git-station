import { CliRenderer } from '@opentui/core'
import { type ReactNode, useState } from 'react'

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
  const pages: Record<View, ReactNode> = {
    listing: (
      <Listing
        renderer={props.renderer}
        repos={props.results}
        onEnter={{ setPage, setRepo }}
      />
    ),
    detail: <Detail repo={repo} />,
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
