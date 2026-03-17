import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from '../supabase'
import { useAuthStore } from '../store/store'

export const AuthContext = createContext({})

export function AuthProvider({ children }) {
  const { setUser, setSession, logout } = useAuthStore()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const checkProfile = async (sessionUser) => {
      if (!sessionUser) return;
      
      // Check if profile exists
      const { data, error } = await supabase
        .from('users')
        .select('id')
        .eq('id', sessionUser.id)
        .single();
        
      if (error && error.code === 'PGRST116') { // Row not found
        // Create profile
        const username = sessionUser.user_metadata?.username || 
                        sessionUser.email?.split('@')[0] || 
                        `user_${sessionUser.id.substring(0, 5)}`;
                        
        await supabase.from('users').insert({
          id: sessionUser.id,
          username: username.toLowerCase(),
          display_name: username,
          role: 'user'
        });
      }
    };

    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      setUser(session?.user ?? null)
      if (session?.user) checkProfile(session.user);
      setLoading(false)
    })

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        setSession(session)
        setUser(session?.user ?? null)
        if (session?.user) checkProfile(session.user);

        if (event === 'SIGNED_OUT') {
          logout()
        }
      }
    )

    return () => subscription.unsubscribe()
  }, [setUser, setSession, logout])

  return (
    <AuthContext.Provider value={{ loading }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
