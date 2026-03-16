import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore, useCommunitiesStore } from '../store/store';
import { Search, Users, Hash, MessageSquare, Check, Plus, ArrowRight, MessageSquareDashed } from 'lucide-react';
import { Button, Badge, Skeleton, EmptyState, PageTransition } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';

export default function Discover() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { setCommunities: setStoreCommunities } = useCommunitiesStore();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all', 'members', 'active'

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch all communities
  const { data: communities, isLoading: loadingComms } = useQuery({
    queryKey: ['communities'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('communities')
        .select(`
          *,
          community_members(count),
          rooms(count)
        `);
      if (error) throw error;
      return data.map(c => ({
        ...c,
        memberCount: c.community_members?.[0]?.count || 0,
        roomCount: c.rooms?.[0]?.count || 0
      }));
    }
  });

  // Fetch joined status
  const { data: joinedIds } = useQuery({
    queryKey: ['joined_ids', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('community_members')
        .select('community_id')
        .eq('user_id', user.id);
      if (error) throw error;
      return new Set(data.map(m => m.community_id));
    }
  });

  // Fetch all rooms for global list
  const { data: allRooms, isLoading: loadingRooms } = useQuery({
    queryKey: ['all_rooms'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('rooms')
        .select(`
          *,
          communities(name, icon, color)
        `)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    }
  });

  const toggleJoin = useMutation({
    mutationFn: async ({ communityId, isJoined }) => {
      if (isJoined) {
        await supabase.from('community_members').delete().eq('user_id', user.id).eq('community_id', communityId);
      } else {
        await supabase.from('community_members').insert({ user_id: user.id, community_id: communityId });
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['joined_ids', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['communities'] });
      // Trigger update in sidebar
      queryClient.invalidateQueries({ queryKey: ['sidebar-communities'] });
    }
  });

  const filteredCommunities = useMemo(() => {
    if (!communities) return [];
    let result = communities.filter(c => 
      c.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      c.description.toLowerCase().includes(debouncedSearch.toLowerCase())
    );
    if (filter === 'members') result = [...result].sort((a, b) => b.memberCount - a.memberCount);
    else if (filter === 'active') result = [...result].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    return result;
  }, [communities, debouncedSearch, filter]);

  return (
    <PageTransition>
      <div className="space-y-10 pb-12">
        {/* Header */}
        <section>
          <h1 className="font-syne text-3xl font-bold text-text-primary mb-2">Discover Communities</h1>
          <p className="text-text-secondary">Find your people. Join the conversation.</p>
        </section>

        {/* Controls */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" size={18} />
            <input
              type="text"
              placeholder="Search communities..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface border border-border focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all placeholder:text-text-muted text-sm"
            />
          </div>
          <div className="flex bg-surface rounded-xl p-1 border border-border shrink-0 self-start md:self-center">
            {[
              { id: 'all', label: 'All' },
              { id: 'members', label: 'Most Members' },
              { id: 'active', label: 'Recently Active' }
            ].map(t => (
              <button
                key={t.id}
                onClick={() => setFilter(t.id)}
                className={`px-4 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider transition-all ${
                  filter === t.id ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-text-muted hover:text-text-primary'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Communities Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loadingComms ? (
            Array(6).fill(0).map((_, i) => (
              <div key={i} className="bg-surface border border-border rounded-2xl p-6 space-y-4">
                <Skeleton variant="avatar" className="w-16 h-16 mx-auto mb-2" />
                <Skeleton variant="text" className="w-1/2 mx-auto" />
                <Skeleton variant="text" className="w-3/4 mx-auto h-10" />
                <Skeleton variant="text" className="w-full h-12" />
              </div>
            ))
          ) : filteredCommunities.length > 0 ? (
            <AnimatePresence>
              {filteredCommunities.map((c) => (
                <motion.div
                  layout
                  key={c.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="group relative bg-surface border border-border rounded-2xl p-6 hover:border-primary hover:shadow-xl hover:shadow-primary/5 transition-all cursor-pointer flex flex-col h-full"
                  onClick={() => navigate(`/community/${c.id}`)}
                >
                  <div className="flex flex-col items-center text-center mb-6">
                    <span className="text-5xl mb-4 group-hover:scale-110 transition-transform duration-500">{c.icon}</span>
                    <h3 className="font-syne text-xl font-bold text-text-primary group-hover:text-primary transition-colors">{c.name}</h3>
                    <p className="text-sm text-text-secondary mt-2 line-clamp-2 min-h-[40px]">{c.description}</p>
                  </div>
                  
                  <div className="mt-auto">
                    <div className="flex items-center justify-center gap-3 text-xs text-text-muted mb-5 font-medium">
                      <span className="flex items-center gap-1.5"><Users size={14} /> {c.memberCount}</span>
                      <span className="w-1 h-1 rounded-full bg-border" />
                      <span className="flex items-center gap-1.5"><Hash size={14} /> {c.roomCount}</span>
                    </div>

                    <Button
                      variant={joinedIds?.has(c.id) ? 'ghost' : 'primary'}
                      className={`w-full group-hover:shadow-lg transition-all ${joinedIds?.has(c.id) ? 'bg-success/10 text-success border-success/20' : ''}`}
                      loading={toggleJoin.variables?.communityId === c.id && toggleJoin.status === 'pending'}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleJoin.mutate({ communityId: c.id, isJoined: joinedIds?.has(c.id) });
                      }}
                    >
                      {joinedIds?.has(c.id) ? <><Check size={16} className="mr-2" /> Joined</> : <><Plus size={16} className="mr-2" /> Join</>}
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          ) : (
            <div className="col-span-full">
              <EmptyState 
                icon="🔍" 
                title="No communities found" 
                description={`We couldn't find any communities matching "${debouncedSearch}". Try a different search term.`}
                action={<Button variant="ghost" onClick={() => setSearch('')}>Clear Search</Button>}
              />
            </div>
          )}
        </div>

        {/* Public Rooms List */}
        <div className="pt-6 border-t border-border">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-syne text-2xl font-bold text-text-primary flex items-center gap-2">
              <MessageSquare size={22} className="text-primary" /> All Public Rooms
            </h2>
          </div>

          <div className="bg-surface rounded-2xl border border-border overflow-hidden divide-y divide-border shadow-sm">
            {loadingRooms ? (
              Array(5).fill(0).map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4">
                  <Skeleton variant="avatar" />
                  <div className="flex-1 space-y-2">
                    <Skeleton variant="text" className="w-1/4" />
                    <Skeleton variant="text" className="w-1/3" />
                  </div>
                </div>
              ))
            ) : allRooms?.length > 0 ? (
              allRooms.map((room) => (
                <div 
                  key={room.id}
                  className="flex items-center gap-4 p-5 hover:bg-surface-elevated transition-all group cursor-pointer"
                  onClick={() => navigate(`/room/${room.id}`)}
                >
                  <div className="w-11 h-11 rounded-xl bg-surface-elevated flex items-center justify-center text-text-muted group-hover:text-primary group-hover:bg-primary/10 group-hover:rotate-6 transition-all duration-300">
                    <Hash size={22} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-bold text-text-primary group-hover:text-primary transition-all truncate">{room.name}</h4>
                      <Badge 
                        text={room.communities?.name} 
                        style={{ backgroundColor: `${room.communities?.color}15`, color: room.communities?.color, borderColor: `${room.communities?.color}30` }}
                        className="text-[10px] animate-in fade-in zoom-in duration-300"
                      />
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-text-muted font-medium">
                      <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" /> 0 online</span>
                      <span className="truncate opacity-75">Recent activity</span>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="hidden sm:flex gap-2 group-hover:bg-primary group-hover:text-white transition-all shadow-sm">
                    Enter <ArrowRight size={14} />
                  </Button>
                </div>
              ))
            ) : (
              <EmptyState icon="🚪" title="No public rooms" description="There are no public rooms available right now. Why not create one?" />
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
