import { BrowserRouter, Routes, Route } from 'react-router-dom'

import Login from './assets/components/pages/Login'
import Home from './assets/components/pages/Home'
import Schedule from './assets/components/pages/Schedule'
import Cadastro from './assets/components/pages/Cadastro'
import Confirmacao from './assets/components/pages/Confirmacao'

export default function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>

        <Route path="/" element={<Login />} />

        <Route path="/cadastro" element={<Cadastro />} />

        <Route path="/confirmacao" element={<Confirmacao />} />

        <Route path="/home" element={<Home />} />

        <Route path="/agenda" element={<Schedule />} />

      </Routes>
    </BrowserRouter>
  )
}