import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import ClientView from './pages/ClientView';
import AdminDashboard from './pages/AdminDashboard';
import Login from './pages/Login';
import './index.css';

function App() {
  return (
    <Router>
      <Routes>
        {/* Vista pública para clientes */}
        <Route path="/" element={<ClientView />} />
        
        {/* Panel de administración privado */}
        <Route path="/login" element={<Login />} />
        <Route path="/admin" element={<AdminDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
