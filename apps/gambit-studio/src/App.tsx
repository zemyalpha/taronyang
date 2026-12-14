import { useMemo, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { BackgroundContext } from './context/BackgroundContext'
import { DEFAULT_DARK_BG } from './lib/gradient'
import Layout from './components/Layout'
import Home from './pages/Home'
import Solver from './pages/Solver'
import Generator from './pages/Generator'

export default function App() {
  const [backgroundCss, setBackgroundCss] = useState<string>(DEFAULT_DARK_BG)
  const contextValue = useMemo(
    () => ({ backgroundCss, setBackgroundCss }),
    [backgroundCss],
  )

  return (
    <BackgroundContext.Provider value={contextValue}>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/solver" element={<Solver />} />
          <Route path="/generator" element={<Generator />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BackgroundContext.Provider>
  )
}
