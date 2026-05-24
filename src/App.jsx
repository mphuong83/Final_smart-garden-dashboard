import { useState, useEffect } from 'react';
import { useNavigate, BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import reactLogo from './assets/react.svg';
import viteLogo from './assets/vite.svg';
import heroImg from './assets/hero.png';
import './App.css';

import Dashboard from './pages/dashboard/Dashboard';
import Auth from './pages/auth/Auth';


function AppRoutes() {
  const [user, setUser] = useState(undefined); // undefined: loading, null: not logged in, object: logged in
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (user === undefined) return;
    if (user && location.pathname !== '/dashboard') {
      navigate('/dashboard', { replace: true });
    } else if (!user && location.pathname !== '/auth') {
      navigate('/auth', { replace: true });
    }
  }, [user, location.pathname, navigate]);

  // Optional: loading indicator
  if (user === undefined) return <div>Đang kiểm tra đăng nhập…</div>;

  return (
    <Routes>
      <Route path="/auth" element={<Auth />} />
      <Route path="/dashboard" element={<Dashboard />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App


