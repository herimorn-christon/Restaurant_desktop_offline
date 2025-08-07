import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { LoginScreen } from './components/LoginScreen';
import { MainPOS } from './components/MainPOS';
import { KitchenDisplay } from './components/KitchenDisplay';
import { WaiterTerminal } from './components/WaiterTerminal';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DatabaseProvider, useDatabase } from './contexts/DatabaseContext';

function DatabaseLoader({ children }: { children: React.ReactNode }) {
  const { isReady } = useDatabase();

  if (!isReady) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="animate-spin rounded-full h-20 w-20 border-4 border-blue-500 border-t-transparent mx-auto mb-6"></div>
            <div className="absolute inset-0 rounded-full h-20 w-20 border-4 border-purple-500 border-b-transparent mx-auto animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
          </div>
          <div className="text-white text-2xl font-bold mb-2">Initializing Database...</div>
          <div className="text-blue-300">Setting up tables and sample data</div>
          <div className="mt-4 w-64 bg-gray-700 rounded-full h-2 mx-auto">
            <div className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full animate-pulse" style={{ width: '75%' }}></div>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

function AppContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent mx-auto mb-4"></div>
          <div className="text-white text-xl">Loading...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <Routes>
        <Route path="/login" element={!user ? <LoginScreen /> : <Navigate to="/" />} />
        <Route path="/" element={user ? <MainPOS /> : <Navigate to="/login" />} />
        <Route path="/kds" element={<KitchenDisplay />} />
        <Route path="/waiter" element={<WaiterTerminal />} />
      </Routes>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <DatabaseProvider>
        <DatabaseLoader>
          <Router>
            <AppContent />
          </Router>
        </DatabaseLoader>
      </DatabaseProvider>
    </AuthProvider>
  );
}

export default App;