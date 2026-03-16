import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore } from '../store/store';
import { Settings2, Trash2, ArrowRight, LayoutGrid, Users, Hash } from 'lucide-react';
import { Button, Badge, Spinner, EmptyState, PageTransition } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';

export default function ManageCommunities() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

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
      queryClient.invalidateQueries({ queryKey: ['manage_joined_communities', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['joined_ids', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['sidebar-communities'] });
      // Also invalidate the main communities list if it exists
      queryClient.invalidateQueries({ queryKey: ['communities'] });
    }
  });

  return (
    <PageTransition>
      <div className="max-w-4xl mx-auto space-y-8 py-4">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold font-syne text-text-primary flex items-center gap-3">
              <Settings2 className="text-primary" /> Manage Communities
            </h1>
            <p className="text-text-secondary font-medium">View and manage the communities you've joined.</p>
          </div>
          <Button variant="ghost" className="rounded-xl border-2 border-border/50 hover:border-primary/50 self-start md:self-center" onClick={() => navigate('/discover')}>
            <LayoutGrid size={18} className="mr-2" /> Discover More
          </Button>
        </header>

        {isLoading ? (
          <div className="py-20 flex justify-center"><Spinner size="lg" /></div>
        ) : joinedCommunities?.length > 0 ? (
          <div className="grid grid-cols-1 gap-4">
            <AnimatePresence mode="popLayout">
              {joinedCommunities.map((c) => (
                <motion.div
                  key={c.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="bg-surface border-2 border-border/50 rounded-[2.5rem] p-6 flex flex-col md:flex-row items-center gap-6 group hover:border-primary/50 transition-all shadow-xl shadow-black/5"
                >
                  <div 
                    className="w-20 h-20 rounded-[1.5rem] flex items-center justify-center text-4xl shrink-0 group-hover:scale-110 transition-transform relative"
                    style={{ backgroundColor: `${c.color}15` }}
                  >
                    {c.icon}
                    <div className="absolute inset-0 rounded-[1.5rem] opacity-20 blur-lg" style={{ backgroundColor: c.color }} />
                  </div>

                  <div className="flex-1 min-w-0 text-center md:text-left space-y-2">
                    <h3 className="text-2xl font-black text-text-primary font-syne group-hover:text-primary transition-colors">{c.name}</h3>
                    <p className="text-sm text-text-secondary font-medium line-clamp-1">{c.description}</p>
                    <div className="flex items-center justify-center md:justify-start gap-4 text-xs font-bold text-text-muted">
                      <span className="flex items-center gap-1.5"><Hash size={14} /> {c.roomCount} Rooms</span>
                      <span className="w-1 h-1 rounded-full bg-border" />
                      <button className="text-primary hover:underline" onClick={() => navigate(`/community/${c.id}`)}>Visit Community Pag</button>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <Button 
                      variant="ghost" 
                      className="text-danger hover:bg-danger/10 h-12 px-6 rounded-2xl font-bold border-2 border-transparent hover:border-danger/30"
                      onClick={() => {
                        if (confirm(`Are you sure you want to leave ${c.name}?`)) {
                          leaveMutation.mutate(c.id);
                        }
                      }}
                      loading={leaveMutation.isPending && leaveMutation.variables === c.id}
                    >
                      <Trash2 size={18} className="mr-2" /> Leave
                    </Button>
                    <Button 
                      className="h-12 px-6 rounded-2xl font-bold shadow-xl shadow-primary/25 btn-glow"
                      onClick={() => navigate(`/community/${c.id}`)}
                    >
                      Enter <ArrowRight size={18} className="ml-2" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="py-12 bg-surface-elevated/40 rounded-[3rem] border-2 border-dashed border-border/50">
            <EmptyState 
              icon="🏘️" 
              title="No communities yet" 
              description="You haven't joined any communities. Start exploring to find your people!"
              action={
                <Button size="lg" className="rounded-2xl px-10 h-16 font-bold shadow-2xl shadow-primary/30 btn-glow" onClick={() => navigate('/discover')}>
                  Discover Communities
                </Button>
              }
            />
          </div>
        )}
      </div>
    </PageTransition>
  );
}
