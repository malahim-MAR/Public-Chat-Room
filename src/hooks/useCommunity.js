import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../supabase'
import { useAuthStore } from '../store/store'

export function useJoinCommunity() {
  const queryClient = useQueryClient()
  const { user } = useAuthStore()

  return useMutation({
    mutationFn: async (communityId) => {
      if (!user) throw new Error('Not authenticated')

      const { error } = await supabase
        .from('community_members')
        .insert({ user_id: user.id, community_id: communityId })

      if (error && error.code !== '23505') throw error // 23505 is unique violation (already joined)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['joined_ids', user?.id] })
      queryClient.invalidateQueries({ queryKey: ['communities'] })
      queryClient.invalidateQueries({ queryKey: ['sidebar-communities'] })
      queryClient.invalidateQueries({ queryKey: ['is_member'] })
    },
    onError: (error) => {
      console.error('Join failed:', error.message)
    }
  })
}

export function useLeaveCommunity() {
  const queryClient = useQueryClient()
  const { user } = useAuthStore()

  return useMutation({
    mutationFn: async (communityId) => {
      if (!user) throw new Error('Not authenticated')

      const { error } = await supabase
        .from('community_members')
        .delete()
        .eq('user_id', user.id)
        .eq('community_id', communityId)

      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['joined_ids', user?.id] })
      queryClient.invalidateQueries({ queryKey: ['communities'] })
      queryClient.invalidateQueries({ queryKey: ['sidebar-communities'] })
      queryClient.invalidateQueries({ queryKey: ['is_member'] })
    },
    onError: (error) => {
      console.error('Leave failed:', error.message)
    }
  })
}
