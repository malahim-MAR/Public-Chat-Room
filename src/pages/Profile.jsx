import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore } from '../store/store';
import { 
  User, MapPin, Calendar, Link as LinkIcon, 
  MessageCircle, UserPlus, Settings, Hash, 
  ShieldCheck, Share2, Sparkles, Trophy
} from 'lucide-react';
import { Button, Avatar, Badge, Spinner, PageTransition, Skeleton, EmptyState } from '../components/ui';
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
            communities(id, name, icon, color)
          )
        `)
        .eq('username', username);
      
      if (error) throw error;
      if (!data?.[0]) return null;
      return data[0];
    }
  });

  const isOwnProfile = currentUser?.user_metadata?.username === username || currentUser?.email?.split('@')[0] === username;

  if (isLoading) {
    return (
      <PageTransition>
        <div className="max-w-4xl mx-auto space-y-8 py-6">
          <div className="bg-surface border-2 border-border/50 rounded-[3rem] overflow-hidden shadow-2xl">
            <div className="h-48 bg-surface-elevated animate-pulse relative">
               <div className="absolute -bottom-16 left-10"><Skeleton variant="avatar" className="w-32 h-32 border-8 border-surface" /></div>
            </div>
            <div className="pt-20 pb-10 px-10 space-y-4">
              <Skeleton variant="text" className="w-48 h-8" />
              <Skeleton variant="text" className="w-32 h-4" />
              <div className="flex gap-4 pt-4"><Skeleton variant="text" className="w-24 h-10 rounded-xl" /><Skeleton variant="text" className="w-24 h-10 rounded-xl" /></div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-8"><Skeleton variant="card" className="h-64" /></div>
            <div className="space-y-8"><Skeleton variant="card" className="h-64" /></div>
          </div>
        </div>
      </PageTransition>
    );
  }

  if (error || !profile) return <EmptyState icon="❓" title="User not found" description="We couldn't find the person you're looking for." />;

  const communities = profile.community_members?.map(cm => cm.communities?.map ? cm.communities[0] : cm.communities).filter(Boolean) || [];

  return (
    <PageTransition>
      <div className="max-w-4xl mx-auto space-y-8 py-6">
        {/* Profile Card */}
        <div className="bg-surface border-2 border-border/50 rounded-[3rem] overflow-hidden shadow-2xl relative">
          <div className="h-48 bg-gradient-to-r from-primary/20 via-secondary/20 to-warning/20 relative">
             <div className="absolute top-6 right-8 flex gap-3">
                <button className="p-3 bg-white/10 backdrop-blur-md rounded-2xl text-white hover:bg-white/20 transition-all border border-white/10"><Share2 size={20} /></button>
                {isOwnProfile && (
                  <button onClick={() => navigate('/settings')} className="p-3 bg-white/10 backdrop-blur-md rounded-2xl text-white hover:bg-white/20 transition-all border border-white/10"><Settings size={20} /></button>
                )}
             </div>
          </div>
          
          <div className="px-10 pb-10 relative">
            <div className="absolute -top-16 left-10">
              <div className="relative group">
                <Avatar 
                  username={profile.username} 
                  src={profile.avatar_url} 
                  size="lg" 
                  className="w-32 h-32 border-[8px] border-surface shadow-2xl transition-transform group-hover:scale-105 duration-300" 
                />
                {profile.role === 'admin' && (
                  <div className="absolute bottom-0 right-0 bg-secondary text-white p-1.5 rounded-xl border-4 border-surface shadow-lg" title="Admin">
                    <ShieldCheck size={18} />
                  </div>
                )}
              </div>
            </div>

            <div className="pt-20 flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-1">
                <h1 className="text-4xl font-black font-syne text-text-primary tracking-tight">{profile.display_name || profile.username}</h1>
                <p className="text-lg text-text-muted font-bold tracking-widest uppercase">@{profile.username}</p>
              </div>

              <div className="flex gap-3">
                {isOwnProfile ? (
                  <Button size="lg" className="rounded-2xl px-8 h-14 font-bold shadow-xl shadow-primary/20 btn-glow" onClick={() => navigate('/settings')}>Edit Profile</Button>
                ) : (
                  <>
                    <Button size="lg" variant="outline" className="rounded-2xl px-8 h-14 font-bold border-2"><UserPlus size={18} className="mr-2" /> Add Friend</Button>
                    <Button size="lg" className="rounded-2xl px-8 h-14 font-bold shadow-xl shadow-primary/20 btn-glow"><MessageCircle size={18} className="mr-2" /> Message</Button>
                  </>
                )}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-6 text-sm font-bold text-text-muted">
              <div className="flex items-center gap-2 bg-surface-elevated/50 px-4 py-2 rounded-xl"><MapPin size={16} className="text-primary" /> Earth</div>
              <div className="flex items-center gap-2 bg-surface-elevated/50 px-4 py-2 rounded-xl"><Calendar size={16} className="text-secondary" /> Joined {new Date(profile.created_at).toLocaleDateString()}</div>
              <div className="flex items-center gap-2 bg-surface-elevated/50 px-4 py-2 rounded-xl"><Trophy size={16} className="text-warning" /> 12 Matches</div>
            </div>

            <p className="mt-8 text-lg text-text-secondary leading-relaxed max-w-2xl whitespace-pre-wrap">
              {profile.bio || "No bio yet. This person is a bit of a mystery! ✨"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="md:col-span-2 space-y-8">
             <div className="bg-surface border-2 border-border/50 rounded-[2.5rem] p-10 shadow-xl space-y-8">
                <h3 className="text-2xl font-black font-syne text-text-primary flex items-center gap-3">
                   <Hash className="text-primary" /> Joined Communities
                </h3>
                {communities.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {communities.map(c => (
                      <motion.div 
                        key={c.id} 
                        whileHover={{ y: -5, scale: 1.02 }}
                        className="flex items-center gap-4 p-5 bg-surface-elevated border border-border/40 rounded-[2rem] cursor-pointer group transition-all"
                        onClick={() => navigate(`/community/${c.id}`)}
                      >
                        <div className="w-14 h-14 rounded-2xl bg-background border border-border/50 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform">
                          {c.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-text-primary truncate font-syne group-hover:text-primary transition-colors">{c.name}</p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <p className="text-text-muted italic">This user hasn't joined any communities yet.</p>
                )}
             </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-8">
            <div className="bg-gradient-to-br from-primary to-secondary rounded-[2.5rem] p-8 text-white shadow-xl relative overflow-hidden group">
               <div className="absolute -right-8 -bottom-8 opacity-20 rotate-12 group-hover:rotate-0 transition-transform duration-700">
                  <Sparkles size={160} />
               </div>
               <h4 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-70 mb-4">Achievement</h4>
               <h3 className="text-2xl font-black font-syne mb-2">Friendly Stranger</h3>
               <p className="font-medium opacity-90 leading-relaxed">This user has successfully completed 10+ timed matches without any reports!</p>
            </div>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
