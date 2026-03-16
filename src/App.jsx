import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuthStore } from './store/store'

// Placeholder Pages
const Landing = () => <div className="p-8"><h1 className="text-3xl font-syne text-primary mb-4">MeetingStrangers</h1><p>Welcome to MeetingStrangers</p></div>
const Signup = () => <div className="p-8">Signup Page</div>
const Login = () => <div className="p-8">Login Page</div>
const Dashboard = () => <div className="p-8">Dashboard</div>
const Discover = () => <div className="p-8">Discover</div>
const Community = () => <div className="p-8">Community</div>
const Room = () => <div className="p-8">Room</div>
const Meet = () => <div className="p-8">Meet a Stranger</div>
const Profile = () => <div className="p-8">Profile</div>
const Settings = () => <div className="p-8">Settings</div>

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const session = useAuthStore((state) => state.session)
  
  // Placeholder logic for auth
  // In a real app, you'd verify session and handle loading states
  const isAuthenticated = session !== null // Assuming generic authenticated logic here
  // temporarily bypass protected route for placeholder viewing
  const bypassAuth = true

  if (!isAuthenticated && !bypassAuth) {
    return <Navigate to="/login" replace />
  }

  return children
}

const queryClient = new QueryClient()

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <div className="min-h-screen bg-background text-text-primary">
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/login" element={<Login />} />
            
            <Route path="/home" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/discover" element={<ProtectedRoute><Discover /></ProtectedRoute>} />
            <Route path="/community/:id" element={<ProtectedRoute><Community /></ProtectedRoute>} />
            <Route path="/room/:id" element={<ProtectedRoute><Room /></ProtectedRoute>} />
            <Route path="/meet" element={<ProtectedRoute><Meet /></ProtectedRoute>} />
            <Route path="/profile/:username" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
          </Routes>
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

export default App
