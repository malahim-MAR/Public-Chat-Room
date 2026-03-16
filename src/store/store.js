import { create } from 'zustand'

export const useAuthStore = create((set) => ({
  user: null,
  session: null,
  profile: null,
  setUser: (user) => set({ user }),
  setSession: (session) => set({ session }),
  setProfile: (profile) => set({ profile }),
  logout: () => set({ user: null, session: null, profile: null }),
}))

export const useNotificationStore = create((set) => ({
  count: 0,
  notifications: [],
  setCount: (count) => set({ count }),
  setNotifications: (notifications) => set({ notifications, count: notifications.filter(n => !n.read).length }),
}))

export const useCommunitiesStore = create((set) => ({
  communities: [],       // [{id, name, icon, color, rooms: [{id, name}]}]
  setCommunities: (communities) => set({ communities }),
  activeCommunityId: null,
  setActiveCommunityId: (id) => set({ activeCommunityId: id }),
}))
