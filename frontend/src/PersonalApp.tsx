import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App'
import { AuthProvider } from './shared/auth'

export default function PersonalApp() {
  return (
    <BrowserRouter>
      <AuthProvider><App /></AuthProvider>
    </BrowserRouter>
  )
}
