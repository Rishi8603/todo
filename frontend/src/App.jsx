import React, { useState, useEffect, useCallback } from 'react'
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";

import { TasksProvider } from './Components/context/TasksContext.jsx';
import SidebarLeft from './Components/layout/SidebarLeft.jsx'
import Header from './Components/ui/Header.jsx'
import Card from './Components/ui/Card.jsx'
import Layout from './Components/layout/Layout.jsx'
import FinishedList from './Components/tasks/FinishedList.jsx'
import WakeUpScreen from './Components/ui/WakeUpScreen.jsx'
import './Components/ui/WakeUpScreen.css'

const backendUrl = import.meta.env.VITE_BACKEND_URL;

function App() {
  const [backendReady, setBackendReady] = useState(false);
  const [checkingBackend, setCheckingBackend] = useState(true);

  // Quick check: if backend responds fast, skip the wake-up screen entirely
  useEffect(() => {
    let cancelled = false;
    const quickCheck = async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000); // 3s timeout
        const res = await fetch(`${backendUrl}/health`, { signal: controller.signal });
        clearTimeout(timeoutId);
        if (res.ok && !cancelled) {
          setBackendReady(true);
          setCheckingBackend(false);
        }
      } catch {
        // Backend not ready, show wake-up screen
        if (!cancelled) {
          setCheckingBackend(false);
        }
      }
    };
    quickCheck();
    return () => { cancelled = true; };
  }, []);

  const handleBackendReady = useCallback(() => {
    setBackendReady(true);
  }, []);

  // During quick check, show nothing (prevents flash)
  if (checkingBackend) {
    return null;
  }

  // If backend is not ready, show the wake-up screen
  if (!backendReady) {
    return <WakeUpScreen onReady={handleBackendReady} />;
  }

  // Backend is ready — render the actual app
  return (
    <BrowserRouter>
      <TasksProvider>
        <Header></Header>
        <SidebarLeft></SidebarLeft>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={null} />{/*by this we set tasklist to background*/}
            <Route path="add" element={<Card />} />
            <Route path="finished" element={<FinishedList />} />
          </Route>
        </Routes>
      </TasksProvider>
    </BrowserRouter>
  )
}

export default App
