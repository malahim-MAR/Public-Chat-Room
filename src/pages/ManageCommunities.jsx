import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore } from '../store/store';
import { Trash2, ArrowRight, LayoutGrid, Hash, LogOut } from 'lucide-react';
import { Button, Spinner, EmptyState, PageTransition, Modal, Toast, Avatar } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';

export default function ManageCommunities() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [leaveConfirm, setLeaveConfirm] = useState(null);
  const [toast, setToast] = useState(null);

  const { data: joinedCommunities, isLoading } = useQuery({
    queryKey: ['manage_joined_communities', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('community_members')
        .select(`
          community_id,
          communities (
            id,
            name,
            description,
            icon,
            color,
            rooms (id)
          )
        `)
        .eq('user_id', user.id);
      
      if (error) throw error;
      return data.map(item => ({
        ...item.communities,
        roomCount: item.communities.rooms?.length || 0
      }));
    }
  });

  const leaveMutation = useMutation({
    mutationFn: async (communityId) => {
      const { error } = await supabase
        .from('community_members')
        .delete()
        .eq('user_id', user.id)
        .eq('community_id', communityId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['manage_joined_communities', user?.id]);
      queryClient.invalidateQueries(['joined_ids', user?.id]);
      queryClient.invalidateQueries(['sidebar-communities', user?.id]);
      setLeaveConfirm(null);
      setToast({ type: 'success', message: 'You have left the community.' });
    }
  });

  return (
    <PageTransition>
      <div className="h-full w-full bg-background flex flex-col overflow-y-auto">
        <div className="max-w-4xl mx-auto w-full px-6 py-10 space-y-10">
           
           <header className="flex items-center justify-between border-b border-border pb-6">
              <div className="space-y-1">
                 <h1 className="text-[20px] font-bold text-text-primary">Joined Communities</h1>
                 <p className="text-[14px] text-text-secondary">Manage the hubs you're currently part of.</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/discover')} className="text-accent underline font-semibold">
                Discover more
              </Button>
           </header>

           <div className="space-y-4">
              {isLoading ? (
                 Array(4).fill(0).map((_, i) => <Skeleton key={i} variant="card" className="h-24" />)
              ) : joinedCommunities?.length > 0 ? (
                 <div className="grid grid-cols-1 gap-4">
                    {joinedCommunities.map((c) => (
                      <div 
                        key={c.id}
                        className="bg-surface border border-border rounded-[16px] p-5 flex items-center gap-6 group hover:border-accent/40 transition-all"
                      >
                        <div 
                          className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl shrink-0 shadow-sm"
                          style={{ backgroundColor: `${c.color}15`, color: c.color }}
                        >
                          {c.icon}
                        </div>

                        <div className="flex-1 min-w-0">
                           <h3 className="text-[16px] font-bold text-text-primary truncate">{c.name}</h3>
                           <p className="text-[13px] text-text-secondary line-clamp-1">{c.description}</p>
                           <div className="flex items-center gap-2 mt-1.5">
                              <span className="text-[11px] font-semibold text-text-muted bg-background px-2 py-0.5 rounded-full border border-border">
                                {c.roomCount} Rooms
                              </span>
                           </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                           <Button 
                             variant="ghost" 
                             size="sm"
                             className="text-danger hover:bg-danger/10 hover:text-danger h-10 px-4 rounded-xl font-semibold"
                             onClick={() => setLeaveConfirm(c)}
                           >
                             <LogOut size={16} className="mr-2" /> Leave
                           </Button>
                           <Button 
                             size="sm"
                             className="h-10 px-4 rounded-xl font-bold"
                             onClick={() => navigate(`/community/${c.id}`)}
                           >
                             View <ChevronRight size={16} className="ml-1" />
                           </Button>
                        </div>
                      </div>
                    ))}
                 </div>
              ) : (
                 <EmptyState 
                   icon={<LayoutGrid size={48} />} 
                   title="No communities yet" 
                   description="Your hub roster is empty. Browse the grid to find your place."
                   action={
                     <Button className="rounded-full h-11 px-8 mt-4" onClick={() => navigate('/discover')}>
                        Explore Communities
                     </Button>
                   }
                 />
              )}
           </div>
        </div>

        {leaveConfirm && (
           <Modal isOpen={true} onClose={() => setLeaveConfirm(null)} title="Leave Community">
              <div className="space-y-6">
                 <p className="text-[14px] text-text-secondary leading-relaxed">
                   Are you sure you want to leave <span className="font-bold text-text-primary">{leaveConfirm.name}</span>? You won't be able to access its terminals until you join again.
                 </p>
                 <div className="flex gap-3">
                    <Button variant="ghost" className="flex-1 rounded-full" onClick={() => setLeaveConfirm(null)}>Cancel</Button>
                    <Button 
                      variant="danger" 
                      className="flex-1 rounded-full font-bold" 
                      loading={leaveMutation.isPending}
                      onClick={() => leaveMutation.mutate(leaveConfirm.id)}
                    >
                      Leave Community
                    </Button>
                 </div>
              </div>
           </Modal>
        )}

        {toast && <Toast message={toast.message} type={toast.type} />}
      </div>
    </PageTransition>
  );
}

function ChevronRight({ size, className }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m9 18 6-6-6-6"/></svg>;
}

function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
