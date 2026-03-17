import React, { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from './store/store';
import { supabase } from './supabase';
import { Spinner, ErrorBoundary } from './components/ui';
import { AuthProvider, useAuth } from './providers/AuthProvider';

// ── Lazy Pages ───────────────────────────────────────────────────────────────
const AppLayout = lazy(() => import('./components/AppLayout'));
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
const CheckEmail = lazy(() => import('./pages/CheckEmail'));
const Welcome = lazy(() => import('./pages/Welcome'));
const Home = lazy(() => import('./pages/Home'));
const Discover = lazy(() => import('./pages/Discover'));
const Community = lazy(() => import('./pages/Community'));
const Room = lazy(() => import('./pages/Room'));
const Meet = lazy(() => import('./pages/Meet'));
const Notifications = lazy(() => import('./pages/Notifications'));
const ManageCommunities = lazy(() => import('./pages/ManageCommunities'));
const Profile = lazy(() => import('./pages/Profile'));
const Settings = lazy(() => import('./pages/Settings'));
const Landing = lazy(() => import('./pages/Landing'));

function ProtectedRoute({ children }) {
  const { session } = useAuthStore();
  const { loading } = useAuth();

  if (loading) {
    return (
      <div className="h-[100dvh] w-full flex items-center justify-center bg-void">
        <Spinner size="lg" />
      </div>
    );
  }

  return session ? children : <Navigate to="/login" replace />;
}

function PageController() {
  const location = useLocation();
  
  useEffect(() => {
    const titles = {
      '/': 'LANDING',
      '/home': 'HOME',
      '/discover': 'DISCOVER',
      '/notifications': 'ALERTS',
      '/meet': 'MEET',
      '/login': 'LOGIN',
      '/signup': 'SIGNUP',
      '/welcome': 'WELCOME',
      '/check-email': 'VERIFY'
    };
    const base = titles[location.pathname] || 'SYSTEM';
    document.title = `MS · ${base}`;
  }, [location.pathname]);

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/check-email" element={<CheckEmail />} />
      
      <Route path="/welcome" element={<ProtectedRoute><Welcome /></ProtectedRoute>} />

      <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
        <Route path="/home" element={<Home />} />
        <Route path="/discover" element={<Discover />} />
        <Route path="/notifications" element={<Notifications />} />
        <Route path="/meet" element={<Meet />} />
        <Route path="/community/:id" element={<Community />} />
        <Route path="/room/:id" element={<Room />} />
        <Route path="/manage-communities" element={<ManageCommunities />} />
        <Route path="/profile/:username" element={<Profile />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      cacheTime: 1000 * 60 * 30, // 30 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <ErrorBoundary>
            <Suspense fallback={<div className="h-[100dvh] w-full flex items-center justify-center bg-void"><Spinner size="lg" /></div>}>
              <PageController />
            </Suspense>
          </ErrorBoundary>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
