import React, { useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore } from '../store/store';
import { 
  Bell, MessageSquare, UserPlus, Zap, 
  Trash2, CheckCircle, ExternalLink, Sparkles
} from 'lucide-react';
import { Button, Avatar, Badge, Spinner, EmptyState, PageTransition } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

export default function Notifications() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const { data: notifications, isLoading } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications', user?.id]);
    }
  });

  const deleteNotification = useMutation({
    mutationFn: async (id) => {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications', user?.id]);
    }
  });

  const formatContent = (notif) => {
    switch (notif.type) {
      case 'reply':
        return {
          icon: <MessageSquare size={18} className="text-secondary" />,
          title: 'New Reply',
          body: <span><b>@{notif.data.from_username}</b> replied to you in <b>#{notif.data.room_name}</b></span>,
          link: `/room/${notif.data.room_id}`
        };
      case 'match':
        return {
          icon: <Zap size={18} className="text-warning" />,
          title: 'New Match!',
          body: <span>You matched with <b>@{notif.data.matched_username}</b>! Start chatting now.</span>,
          link: '/meet'
        };
      case 'new_room':
        return {
          icon: <Sparkles size={18} className="text-primary" />,
          title: 'New Room Created',
          body: <span>A new room <b>#{notif.data.room_name}</b> was created in <b>{notif.data.community_name}</b></span>,
          link: `/room/${notif.data.room_id}`
        };
      case 'friend_req':
        return {
          icon: <UserPlus size={18} className="text-success" />,
          title: 'Friend Request',
          body: <span><b>@{notif.data.from_username}</b> want to be your friend after that meet session!</span>,
          link: `/profile/${notif.data.from_username}`
        };
      default:
        return {
          icon: <Bell size={18} />,
          title: 'Notification',
          body: 'You have a new update',
          link: '#'
        };
    }
  };

  const unreadCount = notifications?.filter(n => !n.read).length || 0;

  return (
    <PageTransition>
      <div className="max-w-3xl mx-auto space-y-8 py-4">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-4xl font-bold font-syne text-text-primary flex items-center gap-4">
              Notifications
              {unreadCount > 0 && (
                <span className="text-base bg-primary text-white px-3 py-1 rounded-full animate-badge-bounce">
                  {unreadCount} New
                </span>
              )}
            </h1>
            <p className="text-text-secondary">Stay updated with your community activity.</p>
          </div>
          {unreadCount > 0 && (
            <Button 
              variant="outline" 
              onClick={() => markAllRead.mutate()}
              disabled={markAllRead.isLoading}
              className="md:self-end h-11 px-6 rounded-xl border-2 hover:bg-primary/5 hover:border-primary/50 transition-all font-bold"
            >
              <CheckCircle size={18} className="mr-2" /> Mark all as read
            </Button>
          )}
        </header>

        <div className="bg-surface border-2 border-border/50 rounded-[2.5rem] overflow-hidden shadow-2xl">
          {isLoading ? (
            <div className="p-20 flex justify-center"><Spinner size="lg" /></div>
          ) : notifications?.length > 0 ? (
            <div className="divide-y divide-border/50">
              <AnimatePresence initial={false}>
                {notifications.map((notif) => {
                  const content = formatContent(notif);
                  return (
                    <motion.div
                      key={notif.id}
                      initial={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -50 }}
                      className={`group flex items-start gap-4 p-6 transition-all hover:bg-surface-elevated/40 relative overflow-hidden ${!notif.read ? 'bg-primary/[0.03]' : ''}`}
                    >
                      {!notif.read && (
                        <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary" />
                      )}
                      
                      <div className={`p-3 rounded-2xl shrink-0 ${!notif.read ? 'bg-primary/20 text-primary' : 'bg-surface-elevated text-text-muted'}`}>
                        {content.icon}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1 py-1">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-text-primary text-lg font-syne tracking-tight">{content.title}</h4>
                          <span className="text-[10px] font-bold text-text-muted uppercase tracking-widest">{new Date(notif.created_at).toLocaleDateString()}</span>
                        </div>
                        <p className="text-text-secondary leading-relaxed">{content.body}</p>
                        <div className="flex items-center gap-4 pt-3">
                          <button 
                            onClick={() => navigate(content.link)}
                            className="text-xs font-bold text-primary flex items-center gap-1.5 hover:underline"
                          >
                            View Details <ExternalLink size={12} />
                          </button>
                          <button 
                            onClick={() => deleteNotification.mutate(notif.id)}
                            className="text-xs font-bold text-text-muted hover:text-danger flex items-center gap-1.5 transition-colors"
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        </div>
                      </div>

                      {!notif.read && (
                        <div className="w-2.5 h-2.5 bg-primary rounded-full mt-2 ring-4 ring-primary/20" />
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          ) : (
            <div className="py-24">
              <EmptyState 
                icon="🔔" 
                title="No notifications yet" 
                description="When something happens, we'll let you know here." 
              />
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  );
}
