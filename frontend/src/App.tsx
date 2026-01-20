import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import ClusterView from './pages/ClusterView'

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-white">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/cluster/:id" element={<ClusterView />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

export default App
