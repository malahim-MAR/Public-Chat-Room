import React, { Suspense, lazy, useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from './store/store';
import { supabase } from './supabase';
import { Spinner, ErrorBoundary } from './components/ui';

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

function ProtectedRoute({ children }) {
  const { session, setSession, setUser } = useAuthStore();
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: initialSession } }) => {
      setSession(initialSession);
      setUser(initialSession?.user || null);
      setIsLoadingAuth(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
        setUser(newSession?.user || null);
        setIsLoadingAuth(false);
      }
    );

    return () => subscription.unsubscribe();
  }, [setSession, setUser]);

  if (isLoadingAuth) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-background">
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
      '/home': 'Home',
      '/discover': 'Discover',
      '/notifications': 'Notifications',
      '/meet': 'Meet',
      '/login': 'Login',
      '/signup': 'Signup',
      '/welcome': 'Welcome',
      '/check-email': 'Check Email'
    };
    const base = titles[location.pathname] || 'MeetingStrangers';
    document.title = `MeetingStrangers · ${base}`;
  }, [location.pathname]);

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/home" replace />} />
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
      <BrowserRouter>
        <ErrorBoundary>
          <Suspense fallback={<div className="h-screen w-screen flex items-center justify-center bg-background"><Spinner size="lg" /></div>}>
            <PageController />
          </Suspense>
        </ErrorBoundary>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
