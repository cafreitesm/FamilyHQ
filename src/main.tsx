import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Gate } from './App'
import { AuthProvider } from './data/auth'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <Gate />
    </AuthProvider>
  </StrictMode>,
)
