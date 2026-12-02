import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import './styles/appShellLayout.css'
import App from './App.jsx'
import { LanguageProvider } from './i18n'
import MyProvider from './context/MyContext.jsx'
import { migrateAuthFromLocalStorage } from './utils/authSessionStorage.js'
import { initAppViewportHeight } from './utils/appViewportHeight.js'

migrateAuthFromLocalStorage()
initAppViewportHeight()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <MyProvider>
          <App />
        </MyProvider>
      </LanguageProvider>
    </BrowserRouter>
  </StrictMode>,
)
