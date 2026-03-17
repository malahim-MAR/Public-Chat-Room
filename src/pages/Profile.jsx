import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore } from '../store/store';
import { 
  Settings, MessageSquare, UserPlus, ShieldCheck, 
  MapPin, Calendar, Hash, Zap, ChevronRight, Users
} from 'lucide-react';
import { Button, Avatar, Spinner, PageTransition, Skeleton, EmptyState, Badge } from '../components/ui';
import { motion } from 'framer-motion';

export default function Profile() {
  const { username } = useParams();
  const { user: currentUser } = useAuthStore();
  const navigate = useNavigate();

  const { data: profile, isLoading, error } = useQuery({
    queryKey: ['profile', username],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('users')
        .select(`
          *,
          community_members(
            id,
            communities(id, name, icon, color, description)
          )
        `)
        .eq('username', username)
        .single();
      
      if (error) throw error;
      return data;
    }
  });

  const isOwnProfile = currentUser?.user_metadata?.username === username || currentUser?.email?.split('@')[0] === username;

  if (isLoading) {
    return (
      <PageTransition>
        <div className="w-full max-w-2xl mx-auto space-y-10 py-12 px-6">
           <div className="flex flex-col items-center space-y-4">
              <Skeleton variant="avatar" className="w-20 h-20" />
              <Skeleton variant="text" className="w-40 h-6" />
           </div>
           <div className="space-y-4">
              <Skeleton variant="card" className="h-[200px]" />
           </div>
        </div>
      </PageTransition>
    );
  }

  if (error || !profile) return <EmptyState icon={<Zap size={48} />} title="User not found" description="The person you are looking for has disconnected." />;

  const communities = profile.community_members?.map(cm => cm.communities).filter(Boolean) || [];

  return (
    <PageTransition>
      <div className="w-full max-w-2xl mx-auto py-10 px-6 space-y-12">
        
        {/* Profile Header */}
        <section className="flex flex-col items-center text-center space-y-6">
           <div className="relative">
              <Avatar 
                username={profile.username} 
                src={profile.avatar_url} 
                className="w-20 h-20 border border-border shadow-sm" 
              />
              {profile.role === 'admin' && (
                <div className="absolute -bottom-1 -right-1 bg-accent text-white p-1 rounded-full border-2 border-background" title="Admin">
                  <ShieldCheck size={14} />
                </div>
              )}
           </div>

           <div className="space-y-1">
              <h1 className="text-[22px] font-bold text-text-primary">
                 {profile.display_name || profile.username}
              </h1>
              <p className="text-[14px] text-text-secondary">
                 @{profile.username}
              </p>
           </div>

           {profile.bio && (
             <p className="text-[14px] text-text-secondary leading-relaxed max-w-md">
                {profile.bio}
             </p>
           )}

           <div className="flex items-center gap-6 text-text-muted text-[12px] font-medium uppercase tracking-wider">
              <div className="flex items-center gap-1.5 line-clamp-1">
                 <Calendar size={14} /> Joined {new Date(profile.created_at).toLocaleDateString([], { month: 'long', year: 'numeric' })}
              </div>
              {profile.location && (
                <div className="flex items-center gap-1.5">
                   <MapPin size={14} /> {profile.location}
                </div>
              )}
           </div>

           <div className="flex gap-3 pt-2">
              {isOwnProfile ? (
                 <Button onClick={() => navigate('/settings')} variant="outline" className="h-9 px-6 font-semibold">
                   Edit Profile
                 </Button>
              ) : (
                 <>
                   <Button className="h-9 px-6 font-semibold">Message</Button>
                   <Button variant="outline" className="h-9 px-6 font-semibold">Add Friend</Button>
                 </>
              )}
           </div>
        </section>

        {/* Profile Stats */}
        <section className="border-y border-border py-6 flex items-center justify-around text-center">
           <div className="space-y-1">
              <span className="block text-[18px] font-bold text-text-primary">{communities.length}</span>
              <span className="block text-[11px] text-text-muted font-semibold uppercase tracking-wider">Communities</span>
           </div>
           <div className="w-[1px] h-8 bg-border"></div>
           <div className="space-y-1">
              <span className="block text-[18px] font-bold text-text-primary">1.2k</span>
              <span className="block text-[11px] text-text-muted font-semibold uppercase tracking-wider">Messages</span>
           </div>
           <div className="w-[1px] h-8 bg-border"></div>
           <div className="space-y-1">
              <span className="block text-[18px] font-bold text-text-primary">42</span>
              <span className="block text-[11px] text-text-muted font-semibold uppercase tracking-wider">Strangers</span>
           </div>
        </section>

        {/* Communities Section */}
        <section className="space-y-6">
           <div className="flex items-center gap-2 px-1">
             <Users size={16} className="text-text-muted" />
             <h2 className="text-[14px] font-semibold text-text-secondary uppercase tracking-wider">Communities</h2>
           </div>
           
           <div className="bg-surface border border-border rounded-[12px] overflow-hidden divide-y divide-border">
              {communities.length > 0 ? communities.map((c) => (
                <div 
                  key={c.id} 
                  onClick={() => navigate(`/community/${c.id}`)}
                  className="flex items-center gap-4 p-4 hover:bg-surface-elevated cursor-pointer transition-colors group"
                >
                  <div 
                    className="w-10 h-10 rounded-full flex items-center justify-center text-[18px] shrink-0"
                    style={{ backgroundColor: `${c.color}15`, color: c.color }}
                  >
                    {c.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-[14px] font-semibold text-text-primary truncate block">{c.name}</span>
                    <p className="text-[13px] text-text-secondary truncate">{c.description}</p>
                  </div>
                  <ChevronRight size={16} className="text-text-muted group-hover:text-text-secondary transition-colors" />
                </div>
              )) : (
                <div className="p-10 text-center text-text-muted text-[13px]">
                   User hasn't joined any communities.
                </div>
              )}
           </div>
        </section>

      </div>
    </PageTransition>
  );
}
