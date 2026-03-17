import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore, useCommunitiesStore } from '../store/store';
import { Hash, Users, Check, Plus, MessageSquare, ChevronRight, Info } from 'lucide-react';
import { Button, Badge, Avatar, PageTransition, Skeleton, EmptyState } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';
import { useJoinCommunity, useLeaveCommunity } from '../hooks/useCommunity';

export default function Community() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();

  const joinMutation = useJoinCommunity();
  const leaveMutation = useLeaveCommunity();

  const { data: community, isLoading: loadingComm } = useQuery({
    queryKey: ['community', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('communities').select('*, community_members(count), rooms(count)').eq('id', id).single();
      if (error) throw error;
      return { 
        ...data, 
        memberCount: data.community_members[0].count, 
        roomCount: data.rooms[0].count 
      };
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

  const handleToggleJoin = () => {
    if (isMember) leaveMutation.mutate(id);
    else joinMutation.mutate(id);
  };

  if (loadingComm) {
    return (
      <div className="w-full max-w-5xl mx-auto space-y-10 py-10 px-6">
        <div className="flex flex-col items-center text-center space-y-4">
           <Skeleton variant="avatar" className="w-20 h-20" />
           <Skeleton variant="text" className="w-48 h-8" />
           <Skeleton variant="text" className="w-full max-w-md h-4" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
           <div className="md:col-span-2 space-y-4">
              {Array(3).fill(0).map((_, i) => <Skeleton key={i} variant="card" className="h-[72px]" />)}
           </div>
           <div className="space-y-4">
              <Skeleton variant="card" className="h-[300px]" />
           </div>
        </div>
      </div>
    );
  }

  if (!community) return <EmptyState title="Community not found" description="This hub has been disconnected from the grid." />;

  return (
    <PageTransition>
      <div className="h-full w-full bg-background overflow-y-auto">
        <div className="max-w-5xl mx-auto py-12 px-6 space-y-12">
           
           {/* Community Header */}
           <section className="flex flex-col items-center text-center space-y-6">
              <div 
                className="w-24 h-24 rounded-full flex items-center justify-center text-5xl shrink-0 shadow-sm"
                style={{ backgroundColor: `${community.color}15`, color: community.color }}
              >
                {community.icon}
              </div>

              <div className="space-y-2">
                 <div className="flex items-center justify-center gap-3">
                    <h1 className="text-[28px] md:text-[36px] font-bold text-text-primary tracking-tight">
                       {community.name}
                    </h1>
                 </div>
                 <p className="text-[15px] text-text-secondary max-w-xl mx-auto leading-relaxed">
                   {community.description}
                 </p>
              </div>

              <div className="flex items-center justify-center gap-6">
                 <div className="flex items-center gap-1.5 text-text-secondary text-[13px] font-medium">
                    <Users size={16} className="text-text-muted" />
                    {community.memberCount} Members
                 </div>
                 <div className="flex items-center gap-1.5 text-text-secondary text-[13px] font-medium">
                    <Hash size={16} className="text-text-muted" />
                    {community.roomCount} Rooms
                 </div>
              </div>

              <Button
                variant={isMember ? 'outline' : 'primary'}
                loading={joinMutation.isPending || leaveMutation.isPending}
                onClick={handleToggleJoin}
                className="h-11 px-10 font-bold text-[14px] rounded-full min-w-[160px]"
              >
                {isMember ? 'Leave Community' : 'Join Community'}
              </Button>
           </section>

           {/* Layout: Terminals and Members */}
           <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
              
              {/* Terminals (Rooms) */}
              <div className="md:col-span-2 space-y-6">
                 <h2 className="text-[14px] font-semibold text-text-secondary uppercase tracking-wider px-1">Terminals</h2>
                 
                 <div className="bg-surface border border-border rounded-[12px] divide-y divide-border overflow-hidden">
                    {rooms?.length > 0 ? rooms.map((room) => (
                      <div 
                        key={room.id}
                        onClick={() => navigate(`/room/${room.id}`)}
                        className="flex items-center gap-4 p-4 hover:bg-surface-elevated cursor-pointer transition-colors group"
                      >
                        <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-text-muted group-hover:text-accent group-hover:bg-accent-light transition-all shrink-0">
                           <Hash size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                           <h4 className="text-[15px] font-semibold text-text-primary group-hover:text-accent transition-colors truncate">{room.name}</h4>
                           {room.topic && <p className="text-[13px] text-text-secondary truncate">{room.topic}</p>}
                        </div>
                        <ChevronRight size={16} className="text-text-muted group-hover:text-text-secondary transition-colors" />
                      </div>
                    )) : (
                      <div className="p-10 text-center text-text-muted text-[13px]">No public terminals available.</div>
                    )}
                 </div>
              </div>

              {/* Members Sidebar */}
              <div className="space-y-6">
                 <h2 className="text-[14px] font-semibold text-text-secondary uppercase tracking-wider px-1">Recent Activity</h2>
                 <div className="bg-surface border border-border rounded-[12px] p-4 space-y-4">
                    {members?.map((m) => (
                      <div 
                        key={m.users.id} 
                        className="flex items-center gap-3 group cursor-pointer" 
                        onClick={() => navigate(`/profile/${m.users.username}`)}
                      >
                         <Avatar username={m.users.username} src={m.users.avatar_url} size="sm" />
                         <div className="min-w-0">
                            <p className="text-[14px] font-medium text-text-primary group-hover:text-accent transition-colors truncate">
                               {m.users.display_name || m.users.username}
                            </p>
                            <span className="text-[12px] text-text-muted">@{m.users.username}</span>
                         </div>
                      </div>
                    ))}
                    {!members?.length && <p className="text-[13px] text-text-muted text-center py-6">No active users.</p>}
                 </div>
              </div>
           </div>

        </div>
      </div>
    </PageTransition>
  );
}

function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
