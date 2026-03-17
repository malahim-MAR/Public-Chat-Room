import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../supabase'
import { useAuthStore } from '../store/store'

export function useNSFWSettings() {
  const queryClient = useQueryClient()
  const { user, profile, setProfile } = useAuthStore()

  const verifyAge = useMutation({
    mutationFn: async (dateOfBirth) => {
      const dob = new Date(dateOfBirth)
      const today = new Date()
      const age = today.getFullYear() - dob.getFullYear()
      const monthDiff = today.getMonth() - dob.getMonth()
      const actualAge = monthDiff < 0 ||
        (monthDiff === 0 && today.getDate() < dob.getDate())
        ? age - 1 : age

      if (actualAge < 18) {
        throw new Error('You must be 18 or older to access this feature.')
      }

      const { error } = await supabase
        .from('users')
        .update({
          date_of_birth: dateOfBirth,
          is_adult_verified: true
        })
        .eq('id', user.id)

      if (error) throw error
    },
    onSuccess: () => {
      const updatedProfile = { ...profile, is_adult_verified: true }
      setProfile(updatedProfile)
      queryClient.invalidateQueries(['profile', profile?.username])
    }
  })

  const toggleNSFW = useMutation({
    mutationFn: async (enabled) => {
      const { error } = await supabase
        .from('users')
        .update({ nsfw_enabled: enabled })
        .eq('id', user.id)
      if (error) throw error
    },
    onSuccess: (_, enabled) => {
      const updatedProfile = { ...profile, nsfw_enabled: enabled }
      setProfile(updatedProfile)
      queryClient.invalidateQueries(['profile', profile?.username])
    }
  })

  return { verifyAge, toggleNSFW }
}
