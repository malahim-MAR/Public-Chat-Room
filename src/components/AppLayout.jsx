import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Outlet, useNavigate, useLocation, NavLink, Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { useAuthStore, useNotificationStore, useCommunitiesStore } from '../store/store';
import {
  Home, Compass, Bell, Settings, LogOut, Search, X,
  ChevronDown, ChevronRight, Menu, User, Hash,
  Handshake, MessageSquare, Clock, Sparkles, Settings2, LayoutGrid
} from 'lucide-react';
import { Button, Badge, Avatar, Spinner, Toast, PageTransition } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';

// ─── SearchBar ────────────────────────────────────────────────────────────────
function SearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ communities: [], rooms: [] });
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!query.trim()) { setResults({ communities: [], rooms: [] }); setOpen(false); return; }
    const timer = setTimeout(async () => {
      const [{ data: communities }, { data: rooms }] = await Promise.all([
        supabase.from('communities').select('id, name, icon').ilike('name', `%${query}%`).limit(4),
        supabase.from('rooms').select('id, name, community_id').ilike('name', `%${query}%`).limit(4),
      ]);
      setResults({ communities: communities || [], rooms: rooms || [] });
      setOpen(true);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div ref={ref} className="relative w-full max-w-sm">
      <div className="flex items-center gap-2 bg-surface rounded-lg px-3 py-2 border border-border focus-within:border-primary transition-colors">
        <Search size={15} className="text-text-muted shrink-0" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search rooms and communities..."
          className="bg-transparent text-sm text-text-primary placeholder:text-text-muted outline-none w-full"
        />
        {query && <button onClick={() => { setQuery(''); setOpen(false); }}><X size={14} className="text-text-muted hover:text-text-primary" /></button>}
      </div>

      {open && (results.communities.length > 0 || results.rooms.length > 0) && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-surface-elevated border border-border rounded-xl shadow-xl z-50 overflow-hidden">
          {results.communities.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted px-3 pt-3 pb-1">Communities</p>
              {results.communities.map(c => (
                <button key={c.id} onClick={() => { navigate(`/community/${c.id}`); setOpen(false); setQuery(''); }}
                  className="flex items-center gap-2.5 w-full px-3 py-2 hover:bg-surface text-sm text-text-primary transition-colors">
                  <span>{c.icon}</span> {c.name}
                </button>
              ))}
            </div>
          )}
          {results.rooms.length > 0 && (
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted px-3 pt-3 pb-1">Rooms</p>
              {results.rooms.map(r => (
                <button key={r.id} onClick={() => { navigate(`/room/${r.id}`); setOpen(false); setQuery(''); }}
                  className="flex items-center gap-2.5 w-full px-3 py-2 hover:bg-surface text-sm text-text-primary transition-colors">
                  <Hash size={13} className="text-text-muted" /> {r.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── NotificationPanel ────────────────────────────────────────────────────────
function NotificationPanel({ isOpen, onClose }) {
  const { user } = useAuthStore();
  const { notifications, setNotifications, setCount } = useNotificationStore();
  const navigate = useNavigate();
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (isOpen && !ref.current?.contains(e.target)) onClose(); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isOpen, onClose]);

  const fetchNotifs = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20);
    if (data) setNotifications(data);
  }, [user, setNotifications]);

  useEffect(() => { if (isOpen) fetchNotifs(); }, [isOpen, fetchNotifs]);

  const markAllRead = async () => {
    await supabase.from('notifications').update({ read: true }).eq('user_id', user.id);
    setNotifications(notifications.map(n => ({ ...n, read: true })));
    setCount(0);
  };

  const handleClick = async (n) => {
    if (!n.read) {
      await supabase.from('notifications').update({ read: true }).eq('id', n.id);
      setNotifications(notifications.map(notif => notif.id === n.id ? { ...notif, read: true } : notif));
    }
    onClose();
    if (n.type === 'reply' || n.type === 'new_room') navigate(`/room/${n.data.room_id}`);
    if (n.type === 'match') navigate('/meet');
    if (n.type === 'friend_req') navigate(`/profile/${n.data.from_username}`);
  };

  if (!isOpen) return null;

  return (
    <div ref={ref} className="absolute right-0 top-full mt-2 w-80 md:w-96 bg-surface-elevated border border-border rounded-xl shadow-2xl z-50 overflow-hidden flex flex-col max-h-[480px]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface/50">
        <h3 className="font-syne font-bold text-text-primary">Notifications</h3>
        <button onClick={markAllRead} className="text-[11px] font-bold text-primary hover:underline">Mark all as read</button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="py-12 text-center text-text-muted flex flex-col items-center gap-2">
            <Bell size={32} className="opacity-20" />
            <p className="text-sm font-medium">No notifications yet</p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {notifications.map(n => (
              <button
                key={n.id}
                onClick={() => handleClick(n)}
                className={`flex gap-3 w-full px-4 py-3.5 text-left transition-colors relative group
                  ${n.read ? 'bg-transparent hover:bg-surface' : 'bg-primary/5 hover:bg-primary/10'}`}
              >
                <div className={`p-2 rounded-lg shrink-0 ${
                  n.type === 'reply' ? 'bg-blue-500/10 text-blue-500' :
                  n.type === 'match' ? 'bg-primary/10 text-primary' :
                  n.type === 'new_room' ? 'bg-green-500/10 text-green-500' :
                  'bg-orange-500/10 text-orange-500'
                }`}>
                  {n.type === 'reply' && <MessageSquare size={16} />}
                  {n.type === 'match' && <Handshake size={16} />}
                  {n.type === 'new_room' && <Hash size={16} />}
                  {n.type === 'friend_req' && <User size={16} />}
                </div>

                <div className="flex-1 min-w-0 pr-2">
                  <p className={`text-xs leading-relaxed ${n.read ? 'text-text-secondary' : 'text-text-primary font-semibold'}`}>
                    {n.type === 'reply' && <span><span className="text-primary">@{n.data.from_username}</span> replied in #{n.data.room_name}</span>}
                    {n.type === 'match' && <span>You've been matched with <span className="text-primary">@{n.data.matched_username}</span>!</span>}
                    {n.type === 'new_room' && <span>New room <span className="text-primary">#{n.data.room_name}</span> in {n.data.community_name}</span>}
                    {n.type === 'friend_req' && <span><span className="text-primary">@{n.data.from_username}</span> sent you a friend request</span>}
                  </p>
                  {n.data.message_preview && (
                    <p className="text-[11px] text-text-muted mt-1 truncate italic">"{n.data.message_preview}"</p>
                  )}
                  <p className="text-[10px] text-text-muted mt-1.5 flex items-center gap-1">
                    <Clock size={10} /> 
                    {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                {!n.read && (
                  <div className="w-2 h-2 rounded-full bg-primary absolute right-4 top-1/2 -translate-y-1/2" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}


// ─── UserDropdown ──────────────────────────────────────────────────────────────
function UserDropdown({ profile, user }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  const { logout } = useAuthStore();

  useEffect(() => {
    const handler = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    logout();
    navigate('/login');
  };

  const usernameToDisplay = profile?.username || user?.user_metadata?.username || user?.id;

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)}
        className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-surface transition-colors cursor-pointer">
        <Avatar src={profile?.avatar_url} username={usernameToDisplay} size="sm" />
        <ChevronDown size={14} className={`text-text-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 top-full mt-2 w-52 bg-surface-elevated border border-border rounded-xl shadow-xl z-50 overflow-hidden py-1">
          <div className="px-3 py-2.5 border-b border-border mb-1">
            <p className="font-semibold text-text-primary text-sm">{profile?.display_name || usernameToDisplay}</p>
            <p className="text-xs text-text-muted">@{usernameToDisplay}</p>
          </div>
          <button onClick={() => { 
            if (usernameToDisplay) navigate(`/profile/${usernameToDisplay}`);
            else navigate('/settings');
            setOpen(false); 
          }}
            className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-text-primary hover:bg-surface transition-colors">
            <User size={15} /> View Profile
          </button>
          <button onClick={() => { navigate('/settings'); setOpen(false); }}
            className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-text-primary hover:bg-surface transition-colors">
            <Settings size={15} /> Settings
          </button>
          <div className="border-t border-border my-1" />
          <button onClick={handleLogout}
            className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-danger hover:bg-danger/10 transition-colors">
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      )}
    </div>
  );
}


// ─── CommunityItem (sidebar) ──────────────────────────────────────────────────
function CommunityItem({ community }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);

  const isActiveRoom = community.rooms?.some(r => location.pathname === `/room/${r.id}`);
  const isActiveCommunity = location.pathname === `/community/${community.id}`;

  useEffect(() => {
    if (isActiveRoom || isActiveCommunity) setExpanded(true);
  }, [isActiveRoom, isActiveCommunity]);

  return (
    <div>
      <button
        onClick={() => { setExpanded(!expanded); navigate(`/community/${community.id}`); }}
        className={`flex items-center gap-2.5 w-full px-3 py-2 rounded-lg text-sm transition-all group
          ${isActiveCommunity
            ? 'bg-primary/15 text-primary border-l-2 border-primary pl-[10px]'
            : 'text-text-secondary hover:bg-surface-elevated hover:text-text-primary border-l-2 border-transparent pl-[10px]'
          }`}
      >
        <span className="text-base leading-none">{community.icon}</span>
        <span className="flex-1 text-left font-medium truncate">{community.name}</span>
        {community.rooms?.length > 0 && (
          <span className="text-text-muted group-hover:text-text-secondary transition-colors">
            {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
          </span>
        )}
      </button>

      <AnimatePresence>
        {expanded && community.rooms?.length > 0 && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="ml-5 mt-0.5 mb-1 flex flex-col gap-0.5 border-l border-border pl-3 overflow-hidden"
          >
            {community.rooms.map(room => {
              const isActive = location.pathname === `/room/${room.id}`;
              return (
                <NavLink
                  key={room.id}
                  to={`/room/${room.id}`}
                  className={`flex items-center gap-1.5 px-2 py-1.5 rounded-md text-xs transition-colors
                    ${isActive
                      ? 'bg-primary/15 text-primary font-semibold'
                      : 'text-text-muted hover:text-text-primary hover:bg-surface-elevated'
                    }`}
                >
                  <Hash size={11} className="shrink-0" />
                  <span className="truncate">{room.name}</span>
                </NavLink>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── SidebarNav ───────────────────────────────────────────────────────────────
function SidebarContent({ profile, communities, notifCount, onClose, user }) {
  const navigate = useNavigate();
  const usernameToDisplay = profile?.username || user?.user_metadata?.username || user?.id;

  const navLinks = [
    { icon: <Home size={17} />, label: 'Home', to: '/home' },
    { icon: <Compass size={17} />, label: 'Discover', to: '/discover' },
    { icon: <LayoutGrid size={17} />, label: 'Manage Communities', to: '/manage-communities' },
    { icon: <Bell size={17} />, label: 'Notifications', to: '/notifications', badge: notifCount },
  ];

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 py-4 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary font-bold text-lg font-syne">M</div>
        <span className="font-syne font-bold text-lg text-text-primary tracking-tight">MeetingStrangers</span>
        {onClose && (
          <button onClick={onClose} className="ml-auto text-text-muted hover:text-text-primary p-1">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Meet Someone CTA */}
      <div className="px-3 mb-4 shrink-0">
        <button
          onClick={() => { navigate('/meet'); onClose?.(); }}
          className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary-hover transition-colors shadow-lg shadow-primary/20"
        >
          <Handshake size={17} />
          Meet Someone
        </button>
      </div>

      {/* Nav Links */}
      <nav className="flex flex-col gap-0.5 px-2 mb-4 shrink-0">
        {navLinks.map(link => (
          <NavLink
            key={link.to}
            to={link.to}
            onClick={() => onClose?.()}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all border-l-2
              ${isActive
                ? 'bg-primary/15 text-primary border-primary pl-[10px]'
                : 'text-text-secondary hover:bg-surface-elevated hover:text-text-primary border-transparent pl-[10px]'
              }`
            }
          >
            {link.icon}
            <span className="flex-1">{link.label}</span>
            {link.badge > 0 && (
              <span className="bg-primary text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 min-w-[18px] text-center leading-none">
                {link.badge > 99 ? '99+' : link.badge}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Communities */}
      <div className="flex-1 overflow-y-auto px-2 min-h-0">
        {communities.length > 0 && (
          <>
            <p className="text-[10px] font-bold uppercase tracking-widest text-text-muted px-3 mb-2">Your Communities</p>
            <div className="flex flex-col gap-0.5">
              {communities.map(c => (
                <CommunityItem key={c.id} community={c} />
              ))}
            </div>
          </>
        )}
      </div>

      {/* User Bottom */}
      <div className="shrink-0 px-3 py-3 border-t border-border mt-2 flex items-center gap-2.5">
        <Avatar src={profile?.avatar_url} username={usernameToDisplay} size="md" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-text-primary truncate">{profile?.display_name || usernameToDisplay || 'User'}</p>
          <p className="text-xs text-text-muted truncate">@{usernameToDisplay || 'stranger'}</p>
        </div>
        <NavLink to="/settings" onClick={() => onClose?.()} className="text-text-muted hover:text-text-primary transition-colors p-1 rounded-lg hover:bg-surface-elevated">
          <Settings size={16} />
        </NavLink>
      </div>
    </div>
  );
}

// ─── Mobile Bottom Tab Bar ────────────────────────────────────────────────────
function BottomTabBar({ notifCount, profile, user }) {
  const navigate = useNavigate();
  const usernameToDisplay = profile?.username || user?.user_metadata?.username || user?.id;

  const tabs = [
    { icon: <Home size={20} />, label: 'Home', to: '/home' },
    { icon: <Compass size={20} />, label: 'Discover', to: '/discover' },
    { icon: <Handshake size={20} />, label: 'Meet', to: '/meet', primary: true },
    { icon: <Bell size={20} />, label: 'Notifs', to: '/notifications', badge: notifCount },
    { icon: <User size={20} />, label: 'Profile', to: usernameToDisplay ? `/profile/${usernameToDisplay}` : '/settings' },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-surface border-t border-border flex md:hidden">
      {tabs.map(tab => (
        <NavLink
          key={tab.to}
          to={tab.to}
          className={({ isActive }) =>
            `flex-1 flex flex-col items-center justify-center py-2 gap-1 text-[10px] font-medium transition-colors relative
            ${tab.primary
              ? 'text-white'
              : isActive ? 'text-primary' : 'text-text-muted'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <span className={`relative ${tab.primary ? 'bg-primary p-2.5 rounded-xl -mt-4 shadow-lg shadow-primary/30' : ''} ${isActive && !tab.primary ? 'text-primary' : ''}`}>
                {tab.icon}
                {tab.badge > 0 && (
                  <span className="absolute -top-1 -right-1 bg-primary text-white text-[9px] rounded-full w-4 h-4 flex items-center justify-center font-bold">
                    {tab.badge > 9 ? '9+' : tab.badge}
                  </span>
                )}
              </span>
              <span className={tab.primary ? 'text-primary' : ''}>{tab.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

// ─── Page Title from route ────────────────────────────────────────────────────
function usePageTitle() {
  const location = useLocation();
  const titles = {
    '/home': 'Home',
    '/discover': 'Discover',
    '/notifications': 'Notifications',
    '/meet': 'Meet a Stranger',
    '/manage-communities': 'Manage Communities',
    '/settings': 'Settings',
  };
  if (location.pathname.startsWith('/community/')) return 'Community';
  if (location.pathname.startsWith('/room/')) return 'Room';
  if (location.pathname.startsWith('/profile/')) return 'Profile';
  return titles[location.pathname] || 'MeetingStrangers';
}

// ─── AppLayout (main export) ──────────────────────────────────────────────────
export default function AppLayout() {
  const { user, profile, setProfile } = useAuthStore();
  const { count: notifCount, setCount, setNotifications, notifications } = useNotificationStore();
  const { communities, setCommunities } = useCommunitiesStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [liveToast, setLiveToast] = useState(null);
  const pageTitle = usePageTitle();

  // Fetch initial unread count
  useEffect(() => {
    if (!user?.id) return;
    supabase.from('notifications').select('id', { count: 'exact' }).eq('user_id', user.id).eq('read', false)
      .then(({ count }) => setCount(count || 0));
  }, [user, setCount]);

  // Realtime Notifications
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`notifs:${user.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${user.id}`
      }, (payload) => {
        setCount(notifCount + 1);
        setNotifications([payload.new, ...notifications]);
        
        // Show toast
        const typeLabels = { reply: 'New reply!', match: 'New match!', new_room: 'New room!', friend_req: 'Friend request!' };
        setLiveToast({ message: typeLabels[payload.new.type] || 'New notification', type: 'info' });
        setTimeout(() => setLiveToast(null), 4000);
      })
      .subscribe();

    return () => channel.unsubscribe();
  }, [user, notifCount, setCount, setNotifications, notifications]);

  // Fetch profile
  useEffect(() => {
    if (!user?.id || profile) return;
    supabase.from('users').select('*').eq('id', user.id)
      .then(({ data }) => { if (data?.[0]) setProfile(data[0]); });
  }, [user, profile, setProfile]);

  // Fetch user's joined communities with their rooms
  const fetchCommunities = useCallback(async () => {
    if (!user?.id) return;
    const { data: members } = await supabase
      .from('community_members')
      .select('community_id')
      .eq('user_id', user.id);

    if (!members?.length) return;

    const ids = members.map(m => m.community_id);
    const { data: comms } = await supabase
      .from('communities')
      .select('id, name, icon, color')
      .in('id', ids);

    if (!comms?.length) return;

    // Fetch rooms for each community
    const { data: rooms } = await supabase
      .from('rooms')
      .select('id, name, community_id')
      .in('community_id', ids);

    const communitiesWithRooms = comms.map(c => ({
      ...c,
      rooms: (rooms || []).filter(r => r.community_id === c.id),
    }));

    setCommunities(communitiesWithRooms);
  }, [user, setCommunities]);

  useEffect(() => {
    fetchCommunities();
  }, [fetchCommunities]);

  // Close drawer when route changes
  const location = useLocation();
  useEffect(() => { setDrawerOpen(false); setNotifOpen(false); }, [location.pathname]);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ── Desktop Sidebar ── */}
      <aside className="hidden md:flex flex-col w-[260px] shrink-0 bg-surface border-r border-border h-full">
        <SidebarContent profile={profile} communities={communities} notifCount={notifCount} user={user} />
      </aside>

      {/* ── Mobile Drawer Overlay ── */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-[280px] max-w-[85vw] h-full bg-surface flex flex-col shadow-2xl animate-[slideInLeft_0.25s_ease]">
            <SidebarContent profile={profile} communities={communities} notifCount={notifCount} onClose={() => setDrawerOpen(false)} user={user} />
          </aside>
        </div>
      )}

      {/* ── Right side: Navbar + Content ── */}
      <div className="flex flex-col flex-1 overflow-hidden relative">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 flex items-center gap-3 px-4 h-14 bg-background border-b border-border shrink-0">
          {/* Hamburger (mobile only) */}
          <button
            onClick={() => setDrawerOpen(true)}
            className="md:hidden p-2 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface transition-colors"
          >
            <Menu size={20} />
          </button>

          {/* Page title */}
          <h1 className="font-syne font-bold text-text-primary text-lg hidden md:block shrink-0">{pageTitle}</h1>

          {/* Search (center) */}
          <div className="flex-1 flex justify-center px-2">
            <SearchBar />
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-1 shrink-0 relative">
            <button 
              onClick={() => setNotifOpen(!notifOpen)}
              className={`relative p-2 rounded-lg transition-colors ${notifOpen ? 'text-primary bg-primary/10' : 'text-text-muted hover:text-text-primary hover:bg-surface'}`}
            >
              <Bell size={19} />
              {notifCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary rounded-full ring-2 ring-background" />
              )}
            </button>
            
            <NotificationPanel isOpen={notifOpen} onClose={() => setNotifOpen(false)} />
            
            <UserDropdown profile={profile} user={user} />
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto p-6 pb-20 md:pb-6 relative scroll-smooth">
          <AnimatePresence mode="wait">
            <PageTransition key={location.pathname} variant="fade">
              <Outlet />
            </PageTransition>
          </AnimatePresence>
        </main>

        {/* Live Toast Alert */}
        <AnimatePresence>
          {liveToast && (
            <motion.div 
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              className="absolute bottom-20 md:bottom-6 right-6 z-[60]"
            >
              <Toast message={liveToast.message} type={liveToast.type} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <BottomTabBar notifCount={notifCount} profile={profile} user={user} />
    </div>
  );
}

