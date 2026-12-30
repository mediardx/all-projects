import { Profiler, StrictMode, type ProfilerOnRenderCallback } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource-variable/dm-sans/wght.css'
import './styles.css'
import './styles/motion.css'
import App from './App'

const profile: ProfilerOnRenderCallback = (id, phase, actualDuration, baseDuration) => {
  const target = window as Window & { __reactProfile?: unknown[] }
  ;(target.__reactProfile ??= []).push({ id, phase, actualDuration, baseDuration })
}

createRoot(document.getElementById('root')!).render(
  import.meta.env.MODE === 'profile'
    ? <Profiler id="App" onRender={profile}><App /></Profiler>
    : <StrictMode><App /></StrictMode>,
)
