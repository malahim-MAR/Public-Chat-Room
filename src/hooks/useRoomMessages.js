import { useEffect } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../supabase'

export function useRoomMessages(roomId) {
  const queryClient = useQueryClient()

  // Fetch initial messages
  const query = useQuery({
    queryKey: ['messages', roomId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          user:users(id, username, display_name, avatar_url)
        `)
        .eq('room_id', roomId)
        .order('created_at', { ascending: true })
        .limit(50)

      if (error) throw error
      return data
    },
    enabled: !!roomId
  })

  // Subscribe to new messages
  useEffect(() => {
    if (!roomId) return

    const channel = supabase
      .channel(`room-${roomId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${roomId}`
        },
        async (payload) => {
          // Fetch the user data for new message
          const { data: userData, error: userError } = await supabase
            .from('users')
            .select('id, username, display_name, avatar_url')
            .eq('id', payload.new.user_id)
            .single()

          if (userError) {
             console.error('Error fetching user for realtime message:', userError);
          }

          const newMessage = { ...payload.new, user: userData }

          queryClient.setQueryData(['messages', roomId], (old) => {
            if (!old) return [newMessage]
            // Prevent duplicates
            if (old.find(m => m.id === newMessage.id)) return old
            return [...old, newMessage]
          })
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [roomId, queryClient])

  return query
}

export async function sendMessage(roomId, content, userId) {
  const { data, error } = await supabase
    .from('messages')
    .insert({
      room_id: roomId,
      user_id: userId,
      content: content.trim()
    })
    .select(`
      *,
      user:users(id, username, display_name, avatar_url)
    `)
    .single()

  if (error) {
    console.error('Send message error:', error)
    throw error
  }
  return data
}
