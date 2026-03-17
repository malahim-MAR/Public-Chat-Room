import React from 'react';
import { useAuthStore, useCommunitiesStore } from '../store/store';
import { useNavigate } from 'react-router-dom';
import { MessageSquare, Zap, Users, Clock, ChevronRight } from 'lucide-react';
import { PageTransition, Avatar, Button } from '../components/ui';

export default function Home() {
  const { profile, user } = useAuthStore();
  const { communities } = useCommunitiesStore();
  const navigate = useNavigate();

  const username = profile?.username || user?.user_metadata?.username || 'stranger';
  const displayName = profile?.display_name || username;

  const stats = [
    { label: 'Communities joined', value: communities.length, icon: <Users size={16} /> },
    { label: 'Messages sent', value: 124, icon: <MessageSquare size={16} /> },
    { label: 'Strangers met', value: 8, icon: <Zap size={16} /> },
  ];

  const recentRooms = [
    { id: '1', name: 'general', community: 'Tech Enthusiasts', icon: '💻', time: '2m ago' },
    { id: '2', name: 'lobby', community: 'Music Lounge', icon: '🎵', time: '1h ago' },
    { id: '3', name: 'gaming', community: 'Pro Gamers', icon: '🎮', time: 'Yesterday' },
  ];

  return (
    <PageTransition>
      <div className="h-full w-full bg-background flex flex-col items-center justify-center p-6 md:p-12 overflow-y-auto">
        <div className="max-w-2xl w-full space-y-12">
          
          {/* Welcome Card */}
          <section className="flex flex-col items-center text-center space-y-4">
            <Avatar 
              src={profile?.avatar_url} 
              username={username} 
              size="xl" 
              className="w-20 h-20 shadow-sm" 
            />
            <div className="space-y-1">
              <h1 className="text-[20px] font-semibold text-text-primary">
                Good afternoon, {displayName}
              </h1>
              <p className="text-[14px] text-text-secondary">
                You have joined {communities.length} communities.
              </p>
            </div>
          </section>

          {/* Stats Row */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {stats.map((stat, i) => (
              <div key={i} className="bg-surface border border-border rounded-[10px] p-4 flex flex-col items-center justify-center text-center space-y-1">
                <span className="text-text-muted mb-1">{stat.icon}</span>
                <span className="text-[20px] font-bold text-text-primary">{stat.value}</span>
                <span className="text-[12px] text-text-muted font-medium uppercase tracking-wider">{stat.label}</span>
              </div>
            ))}
          </section>

          {/* Recently Active */}
          <section className="space-y-4">
            <div className="flex items-center gap-2 px-1">
              <Clock size={14} className="text-text-muted" />
              <h2 className="text-[14px] font-semibold text-text-secondary uppercase tracking-wider">Recently Active</h2>
            </div>
            
            <div className="bg-surface border border-border rounded-[10px] overflow-hidden divide-y divide-border">
              {recentRooms.map((room) => (
                <div 
                  key={room.id}
                  onClick={() => navigate(`/community/${room.id}`)} // Placeholder navigation
                  className="flex items-center gap-4 p-4 hover:bg-surface-elevated cursor-pointer transition-colors group"
                >
                  <div className="w-10 h-10 rounded-full bg-background flex items-center justify-center text-xl shrink-0">
                    {room.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-[14px] font-semibold text-text-primary">#{room.name}</span>
                      <span className="text-[12px] text-text-muted">{room.time}</span>
                    </div>
                    <p className="text-[13px] text-text-secondary truncate">{room.community}</p>
                  </div>
                  <ChevronRight size={16} className="text-text-muted group-hover:text-text-secondary transition-colors" />
                </div>
              ))}
            </div>
          </section>

        </div>
      </div>
    </PageTransition>
  );
}
