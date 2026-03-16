import React from 'react';
import { useAuthStore, useCommunitiesStore } from '../store/store';
import { NavLink, useNavigate } from 'react-router-dom';
import { Hash, Users, Sparkles, Compass, MessageCircle, Heart } from 'lucide-react';
import { PageTransition, Button, Badge } from '../components/ui';
import { motion } from 'framer-motion';

export default function Home() {
  const { profile } = useAuthStore();
  const { communities } = useCommunitiesStore();
  const navigate = useNavigate();

  return (
    <PageTransition>
      <div className="max-w-4xl mx-auto space-y-12 py-4">
        {/* Hero Section */}
        <section className="relative rounded-[3rem] overflow-hidden bg-surface border-2 border-border/50 p-10 md:p-14 shadow-2xl group">
          <div className="absolute -right-20 -top-20 w-80 h-80 bg-primary/10 rounded-full blur-[100px] group-hover:scale-110 transition-transform duration-1000" />
          <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-secondary/5 rounded-full blur-[100px]" />
          
          <div className="relative z-10 space-y-6">
            <div className="inline-flex items-center gap-2 bg-primary/10 px-4 py-2 rounded-xl text-primary font-bold text-xs uppercase tracking-[0.2em]">
              <Sparkles size={14} /> Welcome Back
            </div>
            <h1 className="font-syne text-4xl md:text-6xl font-black text-text-primary tracking-tight leading-[1.1]">
              Hey, {profile?.display_name || profile?.username || 'Stranger'}!
            </h1>
            <p className="text-text-secondary text-lg md:text-xl max-w-xl leading-relaxed font-medium">
              Your community is buzzing. Join a conversation, explore new rooms, or meet someone completely new today.
            </p>
            <div className="flex flex-wrap gap-4 pt-4">
              <Button size="lg" className="rounded-2xl px-8 h-16 font-bold shadow-2xl shadow-primary/30 btn-glow" onClick={() => navigate('/meet')}>
                Meet Someone 🤝
              </Button>
              <Button size="lg" variant="ghost" className="rounded-2xl px-8 h-16 font-bold border-2 border-border/50 hover:border-primary/50" onClick={() => navigate('/discover')}>
                Explore Communities <Compass size={20} className="ml-2" />
              </Button>
            </div>
          </div>
        </section>

        {/* Your Communities */}
        <section className="space-y-8">
          <div className="flex items-center justify-between px-2">
            <h3 className="font-syne font-black text-2xl text-text-primary flex items-center gap-3">
              <Users size={24} className="text-primary" /> Your Communities
            </h3>
            <NavLink to="/discover" className="text-sm font-bold text-primary hover:underline">See All</NavLink>
          </div>

          {communities.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {communities.map(c => (
                <motion.div
                  key={c.id}
                  whileHover={{ y: -5, scale: 1.01 }}
                  onClick={() => navigate(`/community/${c.id}`)}
                  className="group relative flex items-center gap-5 p-6 rounded-[2.5rem] bg-surface border-2 border-border/50 hover:border-primary/50 hover:bg-surface-elevated transition-all cursor-pointer shadow-xl shadow-black/5"
                >
                  <div
                    className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shrink-0 group-hover:scale-110 transition-transform relative"
                    style={{ backgroundColor: `${c.color}15` }}
                  >
                    {c.icon}
                    <div className="absolute inset-0 rounded-2xl opacity-20 blur-lg" style={{ backgroundColor: c.color }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-syne font-black text-lg text-text-primary group-hover:text-primary transition-colors truncate">{c.name}</p>
                    {c.rooms?.length > 0 && (
                      <div className="flex items-center gap-2 mt-1">
                        <Badge text={`${c.rooms.length} Rooms`} className="rounded-lg text-[10px]" color="primary" />
                        <span className="text-xs text-text-muted font-bold truncate opacity-60">#{c.rooms[0].name}</span>
                      </div>
                    )}
                  </div>
                  <div className="w-2.5 h-2.5 rounded-full shrink-0 ring-4 ring-offset-4 ring-offset-surface group-hover:ring-primary/20 transition-all" style={{ backgroundColor: c.color }} />
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-surface-elevated/40 rounded-[3rem] border-2 border-dashed border-border/50">
              <div className="w-20 h-20 bg-background rounded-full flex items-center justify-center text-4xl mx-auto mb-6 grayscale opacity-50">🌍</div>
              <h4 className="font-syne font-bold text-xl text-text-primary mb-2">No communities yet</h4>
              <p className="text-text-muted mb-8 max-w-xs mx-auto">Discover amazing groups, join the fun, and start your journey!</p>
              <Button size="lg" className="rounded-2xl px-10 h-14 font-bold" onClick={() => navigate('/discover')}>Discover Communities</Button>
            </div>
          )}
        </section>

        {/* Quick Links / Activity */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
           <div className="bg-gradient-to-br from-secondary/10 to-surface border border-secondary/20 p-8 rounded-[2.5rem] space-y-4 group cursor-pointer hover:border-secondary transition-all">
              <div className="w-12 h-12 bg-secondary/20 text-secondary rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform"><MessageCircle size={24} /></div>
              <h4 className="font-syne font-bold text-lg text-text-primary">Chat Activity</h4>
              <p className="text-sm text-text-muted font-medium">You have 5 active conversations in different rooms.</p>
           </div>
           <div className="bg-gradient-to-br from-warning/10 to-surface border border-warning/20 p-8 rounded-[2.5rem] space-y-4 group cursor-pointer hover:border-warning transition-all">
              <div className="w-12 h-12 bg-warning/20 text-warning rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform"><Sparkles size={24} /></div>
              <h4 className="font-syne font-bold text-lg text-text-primary">New Matches</h4>
              <p className="text-sm text-text-muted font-medium">Ready to meet a stranger? 100+ users are online now.</p>
           </div>
           <div className="bg-gradient-to-br from-success/10 to-surface border border-success/20 p-8 rounded-[2.5rem] space-y-4 group cursor-pointer hover:border-success transition-all">
              <div className="w-12 h-12 bg-success/20 text-success rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform"><Heart size={24} /></div>
              <h4 className="font-syne font-bold text-lg text-text-primary">Friends</h4>
              <p className="text-sm text-text-muted font-medium">You've made 3 new friends this week. Say hi!</p>
           </div>
        </section>
      </div>
    </PageTransition>
  );
}
