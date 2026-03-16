import React, { useState, useEffect, useRef, useMemo, memo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore } from '../store/store';
import { 
  Hash, Users, Send, Smile, Info, Flag, Trash2, 
  ChevronRight, Reply, MoreVertical, ArrowDown, Sparkles
} from 'lucide-react';
import { Button, Badge, Avatar, Spinner, Modal, Toast, Skeleton, EmptyState, PageTransition } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';

const formatTimeAgo = (date) => {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  return new Date(date).toLocaleDateString();
};

const MessageItem = memo(({ msg, isConsecutive, isOwn, onReport, onDelete }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.15 }}
      className={`group relative flex gap-4 px-2 py-1 hover:bg-surface-elevated/50 rounded-lg transition-colors ${isConsecutive ? '-mt-1' : 'mt-3'}`}
    >
      {!isConsecutive ? (
        <div className="shrink-0 mt-1">
          <Avatar size="sm" username={msg.users?.username} src={msg.users?.avatar_url} />
        </div>
      ) : (
        <div className="w-8 shrink-0 flex justify-end pr-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <span className="text-[9px] text-text-muted mt-1.5 font-medium">
            {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
          </span>
        </div>
      )}

      <div className="flex-1 min-w-0">
        {!isConsecutive && (
          <div className="flex items-center gap-2 mb-0.5">
            <span className="font-bold text-text-primary hover:underline cursor-pointer">
              {msg.users?.display_name || msg.users?.username}
            </span>
            <span className="text-[10px] text-text-muted font-medium">
              {formatTimeAgo(msg.created_at)} ago
            </span>
          </div>
        )}
        <p className="text-sm text-text-secondary leading-relaxed break-words whitespace-pre-wrap">
          {msg.content}
        </p>
      </div>

      <div className="absolute right-2 top-1 opacity-0 group-hover:opacity-100 transition-opacity flex items-center bg-surface border border-border rounded-lg shadow-sm overflow-hidden z-10 scale-90 origin-right group-hover:scale-100 duration-200">
        <button className="p-1.5 hover:bg-surface-elevated text-text-muted hover:text-primary transition-colors">
          <Reply size={14} />
        </button>
        <button 
          onClick={() => onReport(msg)}
          className="p-1.5 hover:bg-surface-elevated text-text-muted hover:text-danger" 
        >
          <Flag size={14} />
        </button>
        {isOwn && (
          <button 
            onClick={() => onDelete(msg.id)}
            className="p-1.5 hover:bg-surface-elevated text-text-muted hover:text-danger border-l border-border" 
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </motion.div>
  );
});

export default function Room() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, profile } = useAuthStore();
  
  const [message, setMessage] = useState('');
  const [showMembers, setShowMembers] = useState(true);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [presenceUsers, setPresenceUsers] = useState({});
  const [reportMessage, setReportMessage] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [toast, setToast] = useState(null);

  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const { data: roomInfo, isLoading: loadingRoom } = useQuery({
    queryKey: ['room', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('rooms').select('*, communities(name, color)').eq('id', id).single();
      if (error) throw error;
      return data;
    }
  });

  const { data: messages, isLoading: loadingMessages } = useQuery({
    queryKey: ['messages', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('messages')
        .select('*, users(username, display_name, avatar_url)')
        .eq('room_id', id)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return data.reverse();
    }
  });

  useEffect(() => {
    if (!id) return;
    const messageSub = supabase.channel(`room:${id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `room_id=eq.${id}` }, async (payload) => {
        const { data: userData } = await supabase.from('users').select('username, display_name, avatar_url').eq('id', payload.new.user_id).single();
        const newMessage = { ...payload.new, users: userData };
        queryClient.setQueryData(['messages', id], (old) => [...(old || []), newMessage]);
        if (scrollRef.current) {
          const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
          if (scrollHeight - scrollTop - clientHeight < 150) scrollToBottom();
          else setShowScrollBottom(true);
        }
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages', filter: `room_id=eq.${id}` }, (payload) => {
        queryClient.setQueryData(['messages', id], (old) => (old || []).filter(m => m.id !== payload.old.id));
      }).subscribe();

    const presenceChannel = supabase.channel(`presence:${id}`);
    presenceChannel.on('presence', { event: 'sync' }, () => {
      const state = presenceChannel.presenceState();
      const users = {};
      const typers = [];
      Object.values(state).forEach((presenceArray) => {
        presenceArray.forEach((p) => {
          users[p.user_id] = p;
          if (p.typing && p.user_id !== user?.id) typers.push(p.username);
        });
      });
      setPresenceUsers(users);
      setTypingUsers([...new Set(typers)]);
    }).subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await presenceChannel.track({
          user_id: user?.id,
          username: profile?.username || user?.user_metadata?.username,
          avatar_url: profile?.avatar_url,
          typing: false,
          online_at: new Date().toISOString(),
        });
      }
    });

    return () => {
      messageSub.unsubscribe();
      presenceChannel.unsubscribe();
    };
  }, [id, user, profile, queryClient]);

  const scrollToBottom = () => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    setShowScrollBottom(false);
  };

  const sendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!message.trim() || message.length > 500) return;
    const content = message.trim();
    setMessage('');
    const { error } = await supabase.from('messages').insert({ room_id: id, user_id: user.id, content });
    if (error) setToast({ type: 'error', message: 'Failed to send message' });
    supabase.channel(`presence:${id}`).track({ user_id: user?.id, username: profile?.username || user?.user_metadata?.username, avatar_url: profile?.avatar_url, typing: false, online_at: new Date().toISOString() });
  };

  const handleTyping = () => {
    supabase.channel(`presence:${id}`).track({ user_id: user?.id, username: profile?.username || user?.user_metadata?.username, avatar_url: profile?.avatar_url, typing: true, online_at: new Date().toISOString() });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      supabase.channel(`presence:${id}`).track({ user_id: user?.id, username: profile?.username || user?.user_metadata?.username, avatar_url: profile?.avatar_url, typing: false, online_at: new Date().toISOString() });
    }, 3000);
  };

  if (loadingRoom) return <div className="h-full flex items-center justify-center bg-background"><Spinner /></div>;

  return (
    <PageTransition>
      <div className="flex flex-col h-full -m-6 overflow-hidden">
        <div className="flex h-full">
          <div className="flex-1 flex flex-col min-w-0 bg-background border-r border-border">
            <header className="h-14 flex items-center justify-between px-6 border-b border-border bg-background/80 backdrop-blur-md sticky top-0 z-20">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10 text-primary"><Hash size={20} /></div>
                <div>
                  <h2 className="font-syne font-bold text-text-primary leading-tight flex items-center gap-2">
                    {roomInfo?.name}
                    <Badge text={roomInfo?.communities?.name} className="text-[10px]" style={{ color: roomInfo?.communities?.color, borderColor: `${roomInfo?.communities?.color}40`, backgroundColor: `${roomInfo?.communities?.color}10` }} />
                  </h2>
                  <p className="text-xs text-text-muted flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-success ring-4 ring-success/15" />
                    {Object.keys(presenceUsers).length} online
                  </p>
                </div>
              </div>
              <button onClick={() => setShowMembers(!showMembers)} className={`p-2 rounded-lg transition-colors ${showMembers ? 'bg-surface-elevated text-primary' : 'text-text-muted hover:text-text-primary hover:bg-surface-elevated'}`}><Users size={20} /></button>
            </header>

            <div ref={scrollRef} onScroll={() => setShowScrollBottom(scrollRef.current?.scrollHeight - scrollRef.current?.scrollTop - scrollRef.current?.clientHeight > 200)} className="flex-1 overflow-y-auto p-6 space-y-1 relative scroll-smooth flex flex-col">
              {loadingMessages ? (
                <div className="space-y-4">
                  {Array(6).fill(0).map((_, i) => (
                    <div key={i} className="flex gap-4">
                      <Skeleton variant="avatar" />
                      <div className="flex-1 space-y-2"><Skeleton variant="text" className="w-1/4" /><Skeleton variant="text" className="w-3/4" /></div>
                    </div>
                  ))}
                </div>
              ) : messages?.length > 0 ? (
                <div className="flex flex-col justify-end min-h-full">
                  <div className="text-center py-10 px-6 border-b border-border/50 mb-6">
                    <div className="w-16 h-16 rounded-3xl bg-primary/20 flex items-center justify-center text-primary text-3xl mx-auto mb-4 scale-in"><Hash size={32} /></div>
                    <h3 className="font-syne text-2xl font-bold text-text-primary">Welcome to #{roomInfo?.name}!</h3>
                    <p className="text-text-secondary text-sm mt-2 max-w-sm mx-auto">This is the start of the #{roomInfo?.name} room. Be the first to say something! 👋</p>
                  </div>
                  {messages.map((msg, index) => {
                    const prevMsg = messages[index - 1];
                    const isConsecutive = prevMsg && prevMsg.user_id === msg.user_id && (new Date(msg.created_at) - new Date(prevMsg.created_at) < 5 * 60 * 1000);
                    return <MessageItem key={msg.id} msg={msg} isConsecutive={isConsecutive} isOwn={msg.user_id === user?.id} onReport={setReportMessage} onDelete={(mid) => supabase.from('messages').delete().eq('id', mid)} />;
                  })}
                </div>
              ) : (
                <div className="h-full flex items-center justify-center"><EmptyState icon="👋" title="Be the first to say something!" description="Break the ice and start a conversation. Your neighbors are listening." /></div>
              )}
              {typingUsers.length > 0 && <div className="px-10 py-2 flex items-center gap-2 text-xs text-text-muted italic h-6"><div className="flex gap-1"><span className="w-1 h-1 bg-text-muted rounded-full animate-bounce" /><span className="w-1 h-1 bg-text-muted rounded-full animate-bounce [animation-delay:0.2s]" /><span className="w-1 h-1 bg-text-muted rounded-full animate-bounce [animation-delay:0.4s]" /></div>{typingUsers.join(', ')} typing...</div>}
              <AnimatePresence>{showScrollBottom && <motion.button initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} onClick={scrollToBottom} className="fixed bottom-24 right-8 lg:right-[260px] bg-primary text-white flex items-center gap-2 px-4 py-2 rounded-full shadow-2xl hover:bg-primary-hover transition-all z-30 font-bold text-xs"><ArrowDown size={14} /> New messages</motion.button>}</AnimatePresence>
            </div>

            <div className="bg-surface-elevated p-4 border-t border-border mt-auto">
              <form onSubmit={sendMessage} className="max-w-4xl mx-auto">
                <div className="relative flex items-end gap-3 bg-surface border-2 border-border rounded-2xl px-3 py-2.5 focus-within:border-primary transition-all shadow-sm">
                  <button type="button" onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="p-1.5 text-text-muted hover:text-primary"><Smile size={20} /></button>
                  <textarea ref={inputRef} rows={1} value={message} onChange={(e) => { setMessage(e.target.value); handleTyping(); }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }} placeholder={`Message #${roomInfo?.name}`} className="flex-1 bg-transparent border-none outline-none text-sm text-text-primary resize-none max-h-32 py-1.5" maxLength={500} />
                  <button type="submit" disabled={!message.trim()} className="p-2 rounded-lg bg-primary text-white shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 disabled:opacity-30 transition-all"><Send size={18} /></button>
                </div>
              </form>
            </div>
          </div>

          {showMembers && (
            <aside className="hidden lg:flex flex-col w-[220px] shrink-0 bg-surface h-full animate-in slide-in-from-right duration-300 border-l border-border">
              <header className="px-5 h-14 flex items-center border-b border-border shrink-0"><h3 className="text-[10px] font-bold text-text-muted uppercase tracking-widest">Online — {Object.keys(presenceUsers).length}</h3></header>
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {Object.values(presenceUsers).map((u) => (
                  <div key={u.user_id} className="flex items-center gap-3 relative"><div className="relative"><Avatar size="sm" username={u.username} src={u.avatar_url} /><span className="absolute bottom-0 right-0 w-2 h-2 bg-success border-2 border-surface rounded-full" /></div><div className="flex-1 min-w-0"><p className="text-xs font-bold text-text-primary truncate">{u.username}</p>{u.typing && <p className="text-[9px] text-primary italic animate-pulse">typing...</p>}</div></div>
                ))}
              </div>
            </aside>
          )}
        </div>

        <Modal isOpen={!!reportMessage} onClose={() => setReportMessage(null)} title="Report Message">
          <div className="space-y-4">
            <p className="text-sm text-text-secondary">Why are you reporting this message from <span className="font-bold">@{reportMessage?.users?.username}</span>?</p>
            <div className="grid gap-2">{['Spam', 'Harassment', 'Hate Speech', 'Other'].map(r => <button key={r} onClick={() => setReportReason(r)} className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all ${reportReason === r ? 'bg-primary/10 border-primary text-primary font-bold' : 'bg-surface-elevated border-border hover:border-primary/50'}`}>{r}</button>)}</div>
            <div className="flex gap-3 pt-2"><Button variant="ghost" className="flex-1" onClick={() => setReportMessage(null)}>Cancel</Button><Button className="flex-1" disabled={!reportReason} onClick={() => { supabase.from('reports').insert({ message_id: reportMessage.id, reported_by: user.id, reason: reportReason }); setReportMessage(null); setToast({ type: 'success', message: 'Report submitted. Thank you.' }); }}>Submit</Button></div>
          </div>
        </Modal>
        {toast && <Toast message={toast.message} type={toast.type} className="animate-badge-bounce" />}
      </div>
    </PageTransition>
  );
}
