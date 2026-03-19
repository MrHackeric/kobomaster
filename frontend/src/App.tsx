// App.tsx
import React, { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import { AppProvider, useApp } from './context/AppContext'
import { Navbar, PageTransition } from './views/components/Shared'
import { LandingPage } from './views/pages/LandingPage'
import { AppPage } from './views/pages/AppPage'

type Page = 'landing' | 'app'

function Inner() {
  const [page,       setPage]       = useState<Page>('landing')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { connect } = useApp()

  return (
    <>
      <Navbar
        page={page}
        onNav={setPage}
        connected={connect.connected}
        username={connect.username}
        onMenuClick={() => setDrawerOpen(v => !v)}
      />
      <AnimatePresence mode="wait">
        <PageTransition k={page}>
          {page === 'landing'
            ? <LandingPage onLaunch={() => setPage('app')} />
            : <AppPage drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen} />
          }
        </PageTransition>
      </AnimatePresence>
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      <Inner />
    </AppProvider>
  )
}
