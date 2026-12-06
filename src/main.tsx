import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Root element was not found.')

const app = (
  <StrictMode>
    <App />
  </StrictMode>
)

try {
  if (rootElement.childElementCount > 0) hydrateRoot(rootElement, app)
  else createRoot(rootElement).render(app)
} finally {
  document.documentElement.classList.add('app-ready')
}
