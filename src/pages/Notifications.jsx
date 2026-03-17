import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore, useNotificationStore } from '../store/store';
import { 
  Bell, MessageSquare, UserPlus, Zap, Hash, ChevronRight
} from 'lucide-react';
import { Button, Spinner, EmptyState, PageTransition, Avatar } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

export default function Notifications() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { setCount } = useNotificationStore();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('notifications').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('notifications').update({ read: true }).eq('user_id', user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications', user?.id]);
      queryClient.invalidateQueries(['unread-count', user?.id]);
      setCount(0);
    }
  });

  const markReadAndNavigate = async (notif, url) => {
    if (!notif.read) {
      await supabase.from('notifications').update({ read: true }).eq('id', notif.id);
      queryClient.invalidateQueries(['unread-count', user?.id]);
      setCount(prev => Math.max(0, prev - 1));
    }
    navigate(url);
  };

  const getNotifDetails = (notif) => {
    switch (notif.type) {
      case 'reply':
        return { 
          icon: <MessageSquare size={16} />, 
          title: 'New Reply',
          description: `@${notif.data.from_username} sent a message in #${notif.data.room_name}`,
          url: `/room/${notif.data.room_id}`
        };
      case 'match':
        return { 
          icon: <Zap size={16} />, 
          title: 'Match Result',
          description: `You were matched with @${notif.data.matched_username}`,
          url: '/meet'
        };
      case 'new_room':
        return { 
          icon: <Hash size={16} />, 
          title: 'New Room',
          description: `#${notif.data.room_name} was created in ${notif.data.community_name}`,
          url: `/room/${notif.data.room_id}`
        };
      case 'friend_req':
        return { 
          icon: <UserPlus size={16} />, 
          title: 'Friend Request',
          description: `@${notif.data.from_username} wants to connect.`,
          url: `/profile/${notif.data.from_username}`
        };
      default:
        return { 
          icon: <Bell size={16} />, 
          title: 'System Notification',
          description: 'You have a new update.',
          url: '/home'
        };
    }
  };

  return (
    <PageTransition>
      <div className="h-full w-full bg-background flex flex-col overflow-y-auto">
        <div className="max-w-2xl mx-auto w-full px-6 py-10 space-y-8">
           <header className="flex items-center justify-between border-b border-border pb-6">
              <div className="space-y-1">
                 <h1 className="text-[20px] font-bold text-text-primary">Notifications</h1>
                 <p className="text-[14px] text-text-secondary">Your activity feed and alerts.</p>
              </div>
              <button 
                onClick={() => markAllRead.mutate()}
                className="text-[13px] font-medium text-accent hover:underline disabled:opacity-50"
                disabled={!notifications?.some(n => !n.read)}
              >
                Mark all read
              </button>
           </header>

           <div className="space-y-2">
              {isLoading ? (
                 Array(5).fill(0).map((_, i) => <Skeleton key={i} variant="card" className="h-[72px]" />)
              ) : notifications?.length > 0 ? (
                 <div className="bg-surface border border-border rounded-[12px] divide-y divide-border overflow-hidden">
                    {notifications.map((notif) => {
                      const details = getNotifDetails(notif);
                      return (
                        <div 
                          key={notif.id}
                          onClick={() => markReadAndNavigate(notif, details.url)}
                          className={cn(
                            "flex items-center gap-4 p-4 hover:bg-surface-elevated cursor-pointer transition-colors relative group",
                            !notif.read && "after:absolute after:left-0 after:top-0 after:bottom-0 after:w-1 after:bg-accent"
                          )}
                        >
                          <div className={cn(
                            "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                            !notif.read ? "bg-accent-light text-accent" : "bg-background text-text-muted"
                          )}>
                            {details.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                             <div className="flex items-center justify-between gap-2">
                                <span className={cn("text-[14px] truncate", !notif.read ? "font-bold text-text-primary" : "font-medium text-text-secondary")}>
                                   {details.title}
                                </span>
                                <span className="text-[11px] text-text-muted whitespace-nowrap">
                                   {new Date(notif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                             </div>
                             <p className="text-[13px] text-text-secondary truncate">{details.description}</p>
                          </div>
                          {!notif.read && <div className="w-2 h-2 rounded-full bg-accent ml-2 shrink-0" />}
                        </div>
                      );
                    })}
                 </div>
              ) : (
                 <EmptyState icon={<Bell size={40} />} title="All caught up" description="No new notifications at this time." />
              )}
           </div>
        </div>
      </div>
    </PageTransition>
  );
}

function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
