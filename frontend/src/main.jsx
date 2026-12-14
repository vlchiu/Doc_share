import React from 'react'
import ReactDOM from 'react-dom/client'
import './index.css'
import './docshare.css'
import './workspace.css'
import { MotionConfig } from 'framer-motion'
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </React.StrictMode>,
)