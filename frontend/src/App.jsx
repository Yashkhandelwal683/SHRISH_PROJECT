import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import Analytics from './pages/Analytics'
import DataQuality from './pages/DataQuality'
import Forecasting from './pages/Forecasting'
import RealDashboard from './pages/RealDashboard'

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/" element={<RealDashboard />} />
        <Route path="/analytics" element={<Analytics />} />
        <Route path="/model-lab" element={<Forecasting />} />
        <Route path="/data-quality" element={<DataQuality />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
