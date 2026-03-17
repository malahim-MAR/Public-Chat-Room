import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore, useCommunitiesStore } from '../store/store';
import { Search, Compass, Users, Check, ChevronRight } from 'lucide-react';
import { Button, Badge, Skeleton, EmptyState, PageTransition } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';
import { useJoinCommunity, useLeaveCommunity } from '../hooks/useCommunity';

export default function Discover() {
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: communities, isLoading: loadingComms } = useQuery({
    queryKey: ['communities'],
    queryFn: async () => {
      const { data, error } = await supabase.from('communities').select('*');
      if (error) throw error;
      return data.map(c => ({...c, memberCount: Math.floor(Math.random()*100) + 10}));
    }
  });

  const { data: joinedIds } = useQuery({
    queryKey: ['joined_ids', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from('community_members').select('community_id').eq('user_id', user.id);
      if (error) throw error;
      return new Set(data.map(m => m.community_id));
    }
  });

  const joinMutation = useJoinCommunity();
  const leaveMutation = useLeaveCommunity();

  const handleToggleJoin = (e, communityId, isJoined) => {
    e.stopPropagation();
    if (isJoined) leaveMutation.mutate(communityId);
    else joinMutation.mutate(communityId);
  };

  const filteredCommunities = useMemo(() => {
    if (!communities) return [];
    let result = communities.filter(c => 
      c.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
      c.description.toLowerCase().includes(debouncedSearch.toLowerCase())
    );
    
    if (filter === 'nsfw') result = result.filter(c => c.is_nsfw);
    else {
      result = result.filter(c => !c.is_nsfw);
      if (filter === 'popular') result = [...result].sort((a, b) => b.memberCount - a.memberCount);
      else if (filter === 'new') result = [...result].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }
    return result;
  }, [communities, debouncedSearch, filter]);

  return (
    <PageTransition>
      <div className="h-full w-full flex flex-col bg-background">
        
        {/* Discover Header/Search in Main area for Tablet/Mobile or extra focus */}
        <div className="p-6 md:p-10 space-y-8 max-w-4xl mx-auto w-full">
           <div className="space-y-2">
             <h1 className="text-[24px] font-bold text-text-primary">Discover Communities</h1>
             <p className="text-[14px] text-text-secondary">Find your specialized hub in the network.</p>
           </div>

           <div className="relative group">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-accent" size={18} />
              <input 
                type="text" 
                placeholder="Search for communities" 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full h-12 pl-12 pr-4 bg-surface rounded-[12px] text-[15px] text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent border border-transparent transition-all"
              />
           </div>

           <div className="flex gap-2.5 overflow-x-auto pb-2 scrollbar-none">
              {[
                { id: 'all', label: 'All' },
                { id: 'popular', label: 'Popular' },
                { id: 'new', label: 'New' },
                ...(profile?.nsfw_enabled ? [{ id: 'nsfw', label: '🔞 Adult' }] : [])
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setFilter(t.id)}
                  className={`px-4 py-1.5 rounded-full text-[13px] font-medium transition-all
                    ${filter === t.id ? 'bg-accent text-white' : 'bg-surface-elevated text-text-secondary hover:text-text-primary'}
                  `}
                >
                  {t.label}
                </button>
              ))}
           </div>

           <div className="space-y-4">
              {loadingComms ? (
                Array(6).fill(0).map((_, i) => <Skeleton key={i} variant="card" className="h-[72px] rounded-[10px]" />)
              ) : filteredCommunities.length > 0 ? (
                <div className="bg-surface border border-border rounded-[10px] overflow-hidden divide-y divide-border">
                  {filteredCommunities.map((c) => {
                    const isJoined = joinedIds?.has(c.id);
                    return (
                      <div 
                        key={c.id} 
                        onClick={() => navigate(`/community/${c.id}`)}
                        className="flex items-center gap-4 h-[72px] px-4 hover:bg-surface-elevated cursor-pointer transition-colors group"
                      >
                        <div 
                          className="w-11 h-11 rounded-full flex items-center justify-center text-[22px] shrink-0"
                          style={{ backgroundColor: `${c.color}15`, color: c.color }}
                        >
                          {c.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[15px] font-semibold text-text-primary truncate">{c.name}</span>
                            {c.is_nsfw && <Badge text="18+" color="danger" className="text-[8px] h-4 px-1" />}
                          </div>
                          <p className="text-[13px] text-text-secondary truncate">{c.description}</p>
                          <div className="flex items-center gap-3 mt-0.5">
                             <span className="text-[11px] text-text-muted flex items-center gap-1">
                               <Users size={12} /> {c.memberCount} members
                             </span>
                          </div>
                        </div>
                        <div className="shrink-0">
                          {isJoined ? (
                            <div className="text-accent flex items-center gap-1 font-semibold text-[13px] mr-2">
                               <Check size={16} /> Joined
                            </div>
                          ) : (
                            <Button 
                              size="sm" 
                              variant="outline" 
                              className="rounded-full border-accent text-accent hover:bg-accent hover:text-white px-4 h-8"
                              onClick={(e) => handleToggleJoin(e, c.id, false)}
                              loading={joinMutation.isPending && joinMutation.variables === c.id}
                            >
                              Join
                            </Button>
                          )}
                        </div>
                        <ChevronRight size={16} className="text-text-muted group-hover:text-text-secondary transition-colors" />
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState icon={<Compass />} title="No results found" description="Try a different search term." />
              )}
           </div>
        </div>

      </div>
    </PageTransition>
  );
}
