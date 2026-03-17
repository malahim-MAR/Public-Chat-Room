import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate, useLocation, NavLink, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore, useNotificationStore } from '../store/store';
import {
  MessageSquare, Compass, Zap, Bell, Settings, Search, Check, MoreVertical, Hash, User
} from 'lucide-react';
import { Avatar, Toast, PageTransition, Button, Spinner, EmptyState, Badge } from './ui';
import { motion, AnimatePresence } from 'framer-motion';

const cn = (...classes) => classes.filter(Boolean).join(' ');

function NavIcon({ to, icon, badge, active, onClick }) {
  const isMobile = window.innerWidth < 768;
  return (
    <Link 
      to={to} 
      className={cn(
        "relative flex items-center justify-center transition-all duration-200",
        isMobile ? "flex-1 h-full" : "w-[44px] h-[44px] rounded-[10px]",
        active 
          ? (isMobile ? "text-accent" : "bg-accent-light text-accent") 
          : "text-text-muted hover:bg-surface-elevated hover:text-text-secondary"
      )}
      onClick={onClick}
    >
      {React.cloneElement(icon, { size: isMobile ? 24 : 22 })}
      {badge > 0 && (
        <span className="absolute top-[6px] right-[6px] min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-white text-[10px] font-bold flex items-center justify-center border-2 border-background">
          {badge > 9 ? '9+' : badge}
        </span>
      )}
    </Link>
  );
}

function CommunityRow({ community, active, onClick }) {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "flex items-center gap-3 h-[56px] px-3 mx-2 rounded-[8px] cursor-pointer transition-colors",
        active ? "bg-surface-elevated" : "hover:bg-surface"
      )}
    >
      <div 
        className="w-10 h-10 rounded-full flex items-center justify-center text-xl shrink-0"
        style={{ backgroundColor: `${community.color}15`, color: community.color }}
      >
        {community.icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <span className="text-[14px] font-medium text-text-primary truncate">{community.name}</span>
          <span className="text-[11px] text-text-muted">12:45</span>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-[13px] text-text-secondary truncate pr-4">Welcome to our community!</p>
          {community.unread > 0 && (
            <span className="w-5 h-5 rounded-full bg-accent text-white text-[10px] font-bold flex items-center justify-center">
              {community.unread}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function MiddlePanelContent({ type, user, notifCount }) {
  const navigate = useNavigate();
  const location = useLocation();

  // Fetch joined communities for 'chats' type
  const { data: joinedCommunities } = useQuery({
    queryKey: ['joined_communities', user?.id],
    enabled: type === 'chats' && !!user?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('community_members')
        .select('community_id, communities (*)')
        .eq('user_id', user.id);
      if (error) throw error;
      return data.map(item => item.communities);
    }
  });

  if (type === 'chats') {
    return (
      <div className="flex flex-col h-full">
        <div className="p-4 pt-5">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-accent" size={16} />
            <input 
              type="text" 
              placeholder="Search" 
              className="w-full h-9 pl-10 pr-4 bg-surface rounded-[10px] text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:bg-surface-elevated transition-all"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto pt-2 space-y-1">
          <div className="px-5 mb-2 flex items-center justify-between">
            <span className="text-[12px] font-semibold text-text-muted uppercase tracking-wider">Communities</span>
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => navigate('/discover')}>
              <Compass size={14} />
            </Button>
          </div>
          {joinedCommunities?.map((c) => (
            <CommunityRow 
              key={c.id} 
              community={c} 
              active={location.pathname.includes(`/community/${c.id}`)}
              onClick={() => navigate(`/community/${c.id}`)}
            />
          ))}
        </div>
      </div>
    );
  }

  if (type === 'discover') {
    return (
      <div className="flex flex-col h-full">
        <div className="p-4 pt-5">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-accent" size={16} />
            <input 
              type="text" 
              placeholder="Search" 
              className="w-full h-9 pl-10 pr-4 bg-surface rounded-[10px] text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none focus:bg-surface-elevated transition-all"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-2 space-y-4">
           <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
              <Badge text="All" color="primary" className="cursor-pointer" />
              <Badge text="Popular" color="default" className="cursor-pointer" />
              <Badge text="New" color="default" className="cursor-pointer" />
              <Badge text="🔞 Adult" color="default" className="cursor-pointer" />
           </div>
           <div className="space-y-3">
              <span className="text-[12px] font-semibold text-text-muted uppercase tracking-wider">Top Communities</span>
              {/* This is just a placeholder, Discover page logic will still handle the full logic */}
              <p className="text-[13px] text-text-secondary">Scan the grid for new entities.</p>
           </div>
        </div>
      </div>
    );
  }

  if (type === 'notifications') {
    return (
      <div className="flex flex-col h-full">
        <div className="p-4 py-5 border-b border-border flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-text-primary">Notifications</h2>
          <button className="text-[13px] font-medium text-accent hover:underline">Mark all read</button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
           <p className="text-center py-10 text-text-muted text-[13px]">No notifications yet.</p>
        </div>
      </div>
    );
  }

  if (type === 'meet') {
    return (
      <div className="flex flex-col h-full p-6 space-y-8 text-center">
        <div className="space-y-2">
          <h2 className="text-[16px] font-semibold text-text-primary">Meet Someone</h2>
          <p className="text-[13px] text-text-secondary px-2">Match with a random person from your communities.</p>
        </div>
        
        <div className="text-left space-y-3">
           <span className="text-[12px] font-semibold text-text-muted uppercase tracking-wider">Match from:</span>
           <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2">
              {/* Joined communities list with simple toggles would go here */}
           </div>
        </div>

        <Button className="w-full h-11 font-semibold">Find Someone</Button>
      </div>
    );
  }

  if (type === 'settings') {
    const categories = [
      { id: 'profile', label: 'Profile' },
      { id: 'account', label: 'Account' },
      { id: 'notifications', label: 'Notifications' },
      { id: 'privacy', label: 'Privacy' },
      { id: 'content', label: 'Content' },
      { id: 'danger', label: 'Danger Zone', danger: true },
    ];

    return (
      <div className="flex flex-col h-full">
        <div className="p-4 py-5 border-b border-border">
          <h2 className="text-[15px] font-semibold text-text-primary">Settings</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {categories.map((cat) => (
            <div 
              key={cat.id}
              onClick={() => navigate(`/settings#${cat.id}`)}
              className={cn(
                "flex items-center gap-3 px-3 h-[44px] rounded-[8px] cursor-pointer transition-colors",
                location.hash === `#${cat.id}` || (!location.hash && cat.id === 'profile') ? "bg-accent-light text-accent" : "hover:bg-surface-elevated text-text-secondary hover:text-text-primary"
              )}
            >
              <span className={cn("text-[14px] font-medium", cat.danger && "text-danger")}>{cat.label}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}

export default function AppLayout() {
  const queryClient = useQueryClient();
  const { user, profile, setProfile } = useAuthStore();
  const { count: notifCount, setCount } = useNotificationStore();
  const [liveToast, setLiveToast] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  const isMobile = window.innerWidth < 768;

  // Determine active tab for middle panel
  const getActiveTab = () => {
    if (location.pathname.startsWith('/home') || location.pathname.startsWith('/community') || location.pathname.startsWith('/room')) return 'chats';
    if (location.pathname.startsWith('/discover')) return 'discover';
    if (location.pathname.startsWith('/notifications')) return 'notifications';
    if (location.pathname.startsWith('/meet')) return 'meet';
    if (location.pathname.startsWith('/settings')) return 'settings';
    return 'chats';
  };

  const activeTab = getActiveTab();

  useQuery({
    queryKey: ['unread-count', user?.id],
    enabled: !!user?.id,
    queryFn: async () => {
      const { count } = await supabase.from('notifications').select('id', { count: 'exact' }).eq('user_id', user.id).eq('read', false);
      setCount(count || 0);
      return count;
    }
  });

  useEffect(() => {
    if (!user?.id || profile) return;
    supabase.from('users').select('*').eq('id', user.id)
      .then(({ data }) => { if (data?.[0]) setProfile(data[0]); });
  }, [user, profile, setProfile]);

  const usernameToDisplay = profile?.username || user?.user_metadata?.username || user?.id;

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background font-inter">
      
      {/* COLUMN 1: ICON SIDEBAR (Desktop) */}
      {!isMobile && (
        <aside className="w-[72px] flex flex-col items-center py-4 bg-[#1e1e21] border-r border-border shrink-0 z-50">
          <button 
            onClick={() => navigate(`/profile/${usernameToDisplay}`)}
            className="mb-8 hover:scale-105 transition-transform"
          >
            <Avatar 
              src={profile?.avatar_url} 
              username={usernameToDisplay} 
              size="sm" 
              className="w-9 h-9 border-0 cursor-pointer" 
            />
          </button>

          <div className="flex-1 flex flex-col items-center gap-2">
            <NavIcon 
              to="/home" 
              icon={<MessageSquare />} 
              active={activeTab === 'chats'} 
            />
            <NavIcon 
              to="/discover" 
              icon={<Compass />} 
              active={activeTab === 'discover'} 
            />
            <NavIcon 
              to="/meet" 
              icon={<Zap />} 
              active={activeTab === 'meet'} 
            />
            <NavIcon 
              to="/notifications" 
              icon={<Bell />} 
              badge={notifCount}
              active={activeTab === 'notifications'} 
            />
          </div>

          <NavIcon 
            to="/settings" 
            icon={<Settings />} 
            active={activeTab === 'settings'} 
          />
        </aside>
      )}

      {/* COLUMN 2: MIDDLE PANEL (Desktop) */}
      {!isMobile && (
        <aside className="w-[300px] flex flex-col bg-surface border-r border-border shrink-0 z-40 overflow-hidden">
          <MiddlePanelContent 
            type={activeTab} 
            user={user} 
            notifCount={notifCount} 
          />
        </aside>
      )}

      {/* COLUMN 3: MAIN CONTENT */}
      <main className="flex-1 flex flex-col min-w-0 bg-background relative overflow-hidden">
        {/* Main top bar only shown on mobile or when in a specific view */}
        {isMobile && (
          <header className="h-[56px] border-bottom border-border px-4 flex items-center justify-between bg-surface shrink-0">
             <div className="font-jakarta font-bold text-[18px] text-accent tracking-tight">MeetingStrangers</div>
             <Avatar src={profile?.avatar_url} username={usernameToDisplay} size="xs" />
          </header>
        )}

        <div className="flex-1 overflow-hidden relative">
          <AnimatePresence mode="wait">
            <PageTransition key={location.pathname}>
              <Outlet />
            </PageTransition>
          </AnimatePresence>
        </div>

        {/* Empty state when at root of a category (Desktop) */}
        {!isMobile && location.pathname === '/home' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background z-10">
            <EmptyState 
              icon={<MessageSquare className="text-text-muted" />} 
              title="Select a community to start chatting" 
              description="Your conversations across the grid appear here."
            />
          </div>
        )}

        {/* Mobile Bottom Nav */}
        {isMobile && (
          <nav className="h-[56px] bg-surface-elevated border-t border-border flex items-center shrink-0">
             <NavIcon to="/home" icon={<MessageSquare />} active={activeTab === 'chats'} />
             <NavIcon to="/discover" icon={<Compass />} active={activeTab === 'discover'} />
             <NavIcon to="/meet" icon={<Zap />} active={activeTab === 'meet'} />
             <NavIcon to="/notifications" icon={<Bell />} badge={notifCount} active={activeTab === 'notifications'} />
             <NavIcon to="/settings" icon={<Settings />} active={activeTab === 'settings'} />
          </nav>
        )}
      </main>

      <AnimatePresence>
        {liveToast && (
          <Toast message={liveToast.message} type={liveToast.type} />
        )}
      </AnimatePresence>
    </div>
  );
}

