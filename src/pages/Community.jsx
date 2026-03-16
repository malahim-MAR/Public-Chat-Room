import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore, useCommunitiesStore } from '../store/store';
import { Hash, Users, Check, Plus, ArrowRight, MessageCircle, Sparkles } from 'lucide-react';
import { Button, Badge, Avatar, Spinner, PageTransition, Skeleton } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';

export default function Community() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const { setCommunities: setStoreCommunities } = useCommunitiesStore();

  const { data: community, isLoading: loadingComm } = useQuery({
    queryKey: ['community', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('communities').select('*, community_members(count), rooms(count)').eq('id', id).single();
      if (error) throw error;
      return { ...data, memberCount: data.community_members[0].count, roomCount: data.rooms[0].count };
    }
  });

  const { data: rooms, isLoading: loadingRooms } = useQuery({
    queryKey: ['community_rooms', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('rooms').select('*').eq('community_id', id).order('created_at', { ascending: true });
      if (error) throw error;
      return data;
    }
  });

  const { data: members, isLoading: loadingMembers } = useQuery({
    queryKey: ['community_members', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('community_members').select('joined_at, users (id, username, display_name, avatar_url)').eq('community_id', id).order('joined_at', { ascending: false }).limit(20);
      if (error) throw error;
      return data;
    }
  });

  const { data: isMember } = useQuery({
    queryKey: ['is_member', id, user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase.from('community_members').select('id').eq('community_id', id).eq('user_id', user.id).single();
      if (error && error.code !== 'PGRST116') throw error;
      return !!data;
    }
  });

  const toggleJoin = useMutation({
    mutationFn: async () => {
      if (isMember) await supabase.from('community_members').delete().eq('user_id', user.id).eq('community_id', id);
      else await supabase.from('community_members').insert({ user_id: user.id, community_id: id });
    },
    onSettled: async () => {
      queryClient.invalidateQueries({ queryKey: ['is_member', id, user?.id] });
      queryClient.invalidateQueries({ queryKey: ['community', id] });
      queryClient.invalidateQueries({ queryKey: ['community_members', id] });
      const { data: m } = await supabase.from('community_members').select('community_id').eq('user_id', user.id);
      if (!m?.length) { setStoreCommunities([]); return; }
      const cids = m.map(item => item.community_id);
      const { data: comms } = await supabase.from('communities').select('id, name, icon, color').in('id', cids);
      const { data: r } = await supabase.from('rooms').select('id, name, community_id').in('community_id', cids);
      setStoreCommunities(comms.map(c => ({ ...c, rooms: (r || []).filter(room => room.community_id === c.id) })));
    }
  });

  if (loadingComm) {
    return (
      <div className="max-w-6xl mx-auto space-y-8">
        <Skeleton variant="card" className="h-[260px] rounded-[3rem]" />
        <div className="flex flex-col lg:flex-row gap-8">
           <div className="flex-1 space-y-4">{Array(4).fill(0).map((_, i) => <Skeleton key={i} variant="card" className="h-24" />)}</div>
           <div className="lg:w-72 mt-8 lg:mt-0"><Skeleton variant="card" className="h-96" /></div>
        </div>
      </div>
    );
  }

  if (!community) return <div className="text-center py-20 text-text-muted">Community not found</div>;

  return (
    <PageTransition>
      <div className="max-w-6xl mx-auto space-y-10">
        <div className="relative rounded-[3rem] overflow-hidden bg-surface-elevated border-2 border-border/50 shadow-[0_40px_80px_rgba(0,0,0,0.3)] group">
          <div className="h-32 sm:h-56 w-full relative transition-all duration-1000 group-hover:scale-105" style={{ background: `linear-gradient(135deg, ${community.color}44 0%, ${community.color} 100%)` }} />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent opacity-60" />
          
          <div className="px-10 pb-10 -mt-20 sm:-mt-28 flex flex-col items-center sm:items-end sm:flex-row justify-between gap-8 relative z-10">
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-8 text-center sm:text-left">
              <motion.div initial={{ scale: 0.8 }} animate={{ scale: 1 }} className="w-32 h-32 sm:w-44 sm:h-44 rounded-[2.5rem] bg-surface border-[8px] border-background flex items-center justify-center text-6xl sm:text-7xl shadow-2xl relative">
                {community.icon}
                <div 
                  className="absolute -inset-1 rounded-[2.8rem] opacity-20 blur-xl -z-10" 
                  style={{ backgroundColor: community.color }}
                />
              </motion.div>
              <div className="pb-4 space-y-3">
                <h1 className="font-syne text-4xl sm:text-5xl font-black text-text-primary tracking-tight">{community.name}</h1>
                <p className="text-text-secondary max-w-xl text-lg font-medium leading-relaxed">{community.description}</p>
                <div className="flex items-center justify-center sm:justify-start gap-4">
                  <Badge text={`${community.memberCount} Members`} className="rounded-xl px-4 py-2" />
                  <Badge text={`${community.roomCount} Rooms`} className="rounded-xl px-4 py-2" color="primary" />
                </div>
              </div>
            </div>

            <Button
              variant={isMember ? 'ghost' : 'primary'}
              size="lg"
              className={`rounded-2xl px-10 h-16 text-lg font-bold shadow-2xl transition-all active:scale-95 ${isMember ? 'bg-success/10 text-success border-success/30 hover:bg-success/20' : 'shadow-primary/30 btn-glow'}`}
              loading={toggleJoin.isPending}
              onClick={() => toggleJoin.mutate()}
            >
              <AnimatePresence mode="wait">
                {isMember ? (
                  <motion.div key="joined" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center"><Check size={22} className="mr-3" /> Joined</motion.div>
                ) : (
                  <motion.div key="join" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} className="flex items-center"><Plus size={22} className="mr-3" /> Join Community</motion.div>
                )}
              </AnimatePresence>
            </Button>
          </div>
        </div>

        <div className="flex flex-col lg:flex-row gap-12">
          <div className="flex-1 space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="font-syne text-2xl font-black text-text-primary flex items-center gap-4"><MessageCircle size={28} className="text-primary" /> Active Rooms</h2>
              <div className="h-px flex-1 bg-border/50 mx-6 hidden sm:block" />
              <Button variant="outline" size="sm" className="rounded-xl opacity-30 cursor-not-allowed">Create Room</Button>
            </div>

            {loadingRooms ? (
              <div className="space-y-4">{Array(3).fill(0).map((_, i) => <Skeleton key={i} variant="card" className="h-24" />)}</div>
            ) : rooms?.length > 0 ? (
              <div className="grid gap-4">
                {rooms.map((room) => (
                  <motion.div
                    key={room.id}
                    whileHover={{ x: 10, backgroundColor: 'rgba(255,255,255,0.03)' }}
                    className="group flex items-center gap-6 p-6 rounded-[2rem] bg-surface border-2 border-border/50 hover:border-primary/50 transition-all cursor-pointer shadow-xl shadow-black/5"
                    onClick={() => navigate(`/room/${room.id}`)}
                  >
                    <div className="w-16 h-16 rounded-2xl bg-surface-elevated/50 border border-border flex items-center justify-center text-text-muted group-hover:text-primary transition-all relative">
                      <Hash size={32} />
                      <div className="absolute top-0 right-0 w-3 h-3 bg-success rounded-full ring-4 ring-surface" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <h4 className="font-syne font-bold text-text-primary text-xl group-hover:text-primary transition-colors">{room.name}</h4>
                        {room.topic && <Badge text={room.topic} className="text-[10px] rounded-lg" color="primary" />}
                      </div>
                      <div className="flex items-center gap-4 text-sm font-semibold text-text-muted">
                        <span className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-success ring-4 ring-success/10" /> 12 online</span>
                        <span className="italic opacity-60">"Jump in! We're talking about..."</span>
                      </div>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-surface-elevated flex items-center justify-center text-text-muted group-hover:bg-primary group-hover:text-white group-hover:shadow-[0_10px_20px_rgba(91,106,240,0.3)] transition-all">
                      <ArrowRight size={20} />
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <EmptyState icon="🏠" title="No rooms yet" description="A bit quiet here. Why not be the first to start a conversation?" />
            )}
          </div>

          <aside className="lg:w-80 shrink-0 space-y-8">
            <div className="bg-surface rounded-[2.5rem] border-2 border-border/50 p-8 shadow-2xl relative overflow-hidden">
              <div className="absolute -right-8 -top-8 w-32 h-32 bg-primary/5 rounded-full blur-2xl" />
              <h3 className="font-syne font-black text-text-primary text-xl mb-8 flex items-center justify-between">Recent Members <span className="text-xs bg-surface-elevated px-3 py-1 rounded-full border border-border">{community.memberCount}</span></h3>
              {loadingMembers ? (
                <div className="space-y-4">{Array(5).fill(0).map((_, i) => <div key={i} className="flex gap-4"><Skeleton variant="avatar" className="w-10 h-10" /><Skeleton variant="text" className="w-24 h-4" /></div>)}</div>
              ) : (
                <div className="space-y-5">
                  {members?.map((m) => (
                    <div key={m.users.id} className="flex items-center gap-4 group cursor-pointer" onClick={() => navigate(`/profile/${m.users.username}`)}>
                      <div className="relative"><Avatar username={m.users.username} src={m.users.avatar_url} size="sm" className="w-12 h-12 transition-transform group-hover:scale-110" /><span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-success border-[2.5px] border-surface rounded-full shadow-sm" /></div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-text-primary group-hover:text-primary transition-colors truncate">{m.users.display_name || m.users.username}</p>
                        <p className="text-[10px] text-text-muted font-black tracking-widest uppercase opacity-60">@{m.users.username}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              <Button variant="ghost" className="w-full mt-10 rounded-xl h-12 font-bold text-xs text-primary bg-primary/5 hover:bg-primary/10">View All Members</Button>
            </div>

            <div className="bg-gradient-to-br from-primary to-secondary rounded-[2.5rem] p-8 text-white shadow-xl relative overflow-hidden group hover:scale-[1.02] transition-all">
               <div className="absolute -right-6 -bottom-6 opacity-30 rotate-12 group-hover:rotate-0 transition-transform duration-700"><Sparkles size={120} /></div>
               <h4 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-70 mb-4">Pro Tip</h4>
               <p className="text-lg font-bold leading-relaxed">Join a room and say hi! Our community is known for being super welcoming. 👋</p>
            </div>
          </aside>
        </div>
      </div>
    </PageTransition>
  );
}
