import ReactDOM from 'react-dom/client'
import App from './App'
import '@xterm/xterm/css/xterm.css'
import './styles/globals.css'

// StrictMode is disabled: TerminalPane kills its PTY in the effect cleanup,
// and StrictMode simulates an unmount right after mount in dev builds.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <App />,
)
