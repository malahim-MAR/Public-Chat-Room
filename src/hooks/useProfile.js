import { useQuery } from '@tanstack/react-query'
import { supabase } from '../supabase'

export function useProfile(username) {
  return useQuery({
    queryKey: ['profile', username],
    queryFn: async () => {
      if (!username) return null;
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('username', username.toLowerCase())
        .maybeSingle()

      if (error) throw error
      return data
    },
    enabled: !!username
  })
}
