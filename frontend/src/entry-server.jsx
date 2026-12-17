// Build-time only: renders the page to HTML so it arrives with its text in it (scripts/prerender.mjs).
import { renderToString } from 'react-dom/server'
import App from './App.jsx'

export function render() {
  return renderToString(<App />)
}
