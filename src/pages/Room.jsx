import React, { useState, useEffect, useRef, memo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore } from '../store/store';
import { 
  Smile, Send, MoreVertical, Flag, Trash2, 
  Reply, ArrowDown, Hash, Users, Info, Search, MessageSquare
} from 'lucide-react';
import { Button, Avatar, Spinner, Modal, Toast, Skeleton, EmptyState, PageTransition } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';
import { useRoomMessages, sendMessage as apiSendMessage } from '../hooks/useRoomMessages';

const USER_COLORS = [
  '#3d9be9', // Blue
  '#4dca72', // Green
  '#f5a623', // Orange
  '#e05252', // Red
  '#bf5fff', // Purple
  '#00c9b1', // Teal
];

const getUserColor = (id) => {
  if (!id) return USER_COLORS[0];
  const hash = id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return USER_COLORS[hash % USER_COLORS.length];
};

const MessageItem = memo(({ msg, prevMsg, isOwn, onReport, onDelete }) => {
  const isConsecutive = prevMsg && prevMsg.user_id === msg.user_id && (new Date(msg.created_at) - new Date(prevMsg.created_at) < 5 * 60 * 1000);
  const userColor = getUserColor(msg.user_id);

  return (
    <div className={cn("flex w-full group relative mb-1", isOwn ? "justify-end" : "justify-start mt-2")}>
      {!isOwn && (
        <div className="w-10 shrink-0">
          {!isConsecutive && (
            <Avatar size="sm" username={msg.user?.username} src={msg.user?.avatar_url} />
          )}
        </div>
      )}

      <div className={cn("flex flex-col max-w-[70%]", isOwn ? "items-end" : "items-start")}>
        {!isOwn && !isConsecutive && (
          <span className="text-[13px] font-semibold mb-1 ml-1" style={{ color: userColor }}>
            {msg.user?.display_name || msg.user?.username}
          </span>
        )}

        <div className={cn(
          "px-3 py-2 flex flex-col relative min-w-[60px]",
          isOwn ? "chat-bubble-out" : "chat-bubble-in"
        )}>
           <p className="text-[14px] leading-relaxed whitespace-pre-wrap break-words">
             {msg.content}
           </p>
           <div className="flex items-center justify-end gap-1 mt-1">
             <span className="text-[10px] text-text-muted opacity-60">
               {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
             </span>
             {isOwn && <Check size={12} className="text-text-muted opacity-60" />}
           </div>
           
           {/* Action Hover */}
           <div className={cn(
              "absolute top-0 opacity-0 group-hover:opacity-100 transition-all z-10 p-1 flex bg-surface-elevated border border-border shadow-sm rounded-lg",
              isOwn ? "-left-12" : "-right-12"
           )}>
             <button className="p-1 hover:text-accent transition-colors"><Reply size={14} /></button>
             <button onClick={() => onReport(msg)} className="p-1 hover:text-danger ml-1"><Flag size={14} /></button>
           </div>
        </div>
      </div>
    </div>
  );
});

export default function Room() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();
  
  const [message, setMessage] = useState('');
  const [showScrollBottom, setShowScrollBottom] = useState(false);
  const [typingUsers, setTypingUsers] = useState([]);
  const [presenceUsers, setPresenceUsers] = useState({});
  const [reportMessage, setReportMessage] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [toast, setToast] = useState(null);

  const scrollRef = useRef(null);
  const textareaRef = useRef(null);
  const typingTimeoutRef = useRef(null);

  const { data: roomInfo, isLoading: loadingRoom } = useQuery({
    queryKey: ['room', id],
    queryFn: async () => {
      const { data, error } = await supabase.from('rooms').select('*, communities(name, color, icon)').eq('id', id).single();
      if (error) throw error;
      return data;
    }
  });

  const { data: messages, isLoading: loadingMessages } = useRoomMessages(id);

  useEffect(() => {
    if (!id) return;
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
        });
      }
    });
    return () => { presenceChannel.unsubscribe(); };
  }, [id, user, profile]);

  const scrollToBottom = () => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    setShowScrollBottom(false);
  };

  useEffect(() => {
    if (messages && scrollRef.current) {
       if (scrollRef.current.scrollHeight - scrollRef.current.scrollTop - scrollRef.current.clientHeight < 200) {
          scrollToBottom();
       }
    }
  }, [messages]);

  const handleSendMessage = async (e) => {
    if (e) e.preventDefault();
    if (!message.trim()) return;
    const content = message.trim();
    setMessage('');
    try {
      await apiSendMessage(id, content, user.id);
      supabase.channel(`presence:${id}`).track({ user_id: user?.id, username: profile?.username || user?.user_metadata?.username, typing: false });
    } catch (error) {
       setToast({ type: 'error', message: 'Failed to send signal.' });
    }
  };

  const handleTyping = () => {
    supabase.channel(`presence:${id}`).track({ user_id: user?.id, username: profile?.username || user?.user_metadata?.username, typing: true });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      supabase.channel(`presence:${id}`).track({ user_id: user?.id, username: profile?.username || user?.user_metadata?.username, typing: false });
    }, 3000);
  };

  if (loadingRoom) return <div className="h-full flex items-center justify-center"><Spinner /></div>;

  return (
    <PageTransition>
      <div className="flex flex-col h-full bg-background relative overflow-hidden">
        
        {/* ROOM HEADER */}
        <header className="h-[56px] border-b border-border bg-background flex items-center justify-between px-4 shrink-0 z-20">
           <div className="flex items-center gap-3 w-1/2">
              <div className="w-10 h-10 rounded-full bg-surface flex items-center justify-center text-xl shrink-0">
                {roomInfo?.communities?.icon}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-[15px] text-text-primary truncate">#{roomInfo?.name}</span>
                <span className="text-[12px] text-text-secondary truncate">
                  {roomInfo?.communities?.name} · {Object.keys(presenceUsers).length} online
                </span>
              </div>
           </div>
           
           <div className="flex items-center gap-4">
             <button className="p-2 text-text-muted hover:text-accent transition-colors"><Search size={20} /></button>
             <button className="p-2 text-text-muted hover:text-accent transition-colors"><Users size={20} /></button>
           </div>
        </header>

        {/* MESSAGES */}
        <div 
          ref={scrollRef} 
          onScroll={() => setShowScrollBottom(scrollRef.current?.scrollHeight - scrollRef.current?.scrollTop - scrollRef.current?.clientHeight > 300)}
          className="flex-1 overflow-y-auto px-4 py-4 space-y-1 relative scroll-smooth bg-background"
        >
           {loadingMessages ? (
              <div className="space-y-4">
                 {Array(10).fill(0).map((_, i) => <Skeleton key={i} variant="card" className="h-[60px] max-w-[300px]" />)}
              </div>
           ) : messages?.length > 0 ? (
              <div className="flex flex-col justify-end min-h-full">
                 <div className="text-center py-10 pb-12 border-b border-border/10 mb-8 max-w-sm mx-auto">
                    <div className="text-5xl mb-4">{roomInfo?.communities?.icon}</div>
                    <h3 className="font-bold text-[18px] text-text-primary uppercase tracking-tight">#{roomInfo?.name}</h3>
                    <p className="text-[14px] text-text-secondary mt-1">This is the beginning of your history in this room.</p>
                 </div>
                 {messages.map((msg, index) => {
                    const prevMsg = messages[index - 1];
                    const isNewDate = !prevMsg || new Date(msg.created_at).toDateString() !== new Date(prevMsg.created_at).toDateString();
                    
                    return (
                      <React.Fragment key={msg.id}>
                        {isNewDate && (
                          <div className="flex justify-center my-6">
                            <span className="bg-surface-elevated text-text-muted text-[12px] px-3 py-1 rounded-full font-medium">
                              {new Date(msg.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                          </div>
                        )}
                        <MessageItem 
                          msg={msg} 
                          prevMsg={prevMsg} 
                          isOwn={msg.user_id === user?.id} 
                          onReport={setReportMessage} 
                          onDelete={(mid) => supabase.from('messages').delete().eq('id', mid)} 
                        />
                      </React.Fragment>
                    );
                 })}
              </div>
           ) : (
              <EmptyState icon={<MessageSquare />} title="No messages yet" description="Be the first to say something!" />
           )}
           
           {typingUsers.length > 0 && (
             <div className="flex items-start gap-3 mt-4">
                <div className="w-10 shrink-0" />
                <div className="bg-surface px-3 py-2 rounded-2xl flex items-center gap-2">
                   <div className="flex gap-1">
                      <span className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce" />
                      <span className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce [animation-delay:0.2s]" />
                      <span className="w-1.5 h-1.5 bg-text-muted rounded-full animate-bounce [animation-delay:0.4s]" />
                   </div>
                   <span className="text-[11px] text-text-muted font-medium italic">{typingUsers[0]} is typing...</span>
                </div>
             </div>
           )}
           
           <AnimatePresence>
             {showScrollBottom && (
                <motion.button 
                  initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                  onClick={scrollToBottom} 
                  className="fixed bottom-24 right-8 w-12 h-12 rounded-full bg-surface-elevated border border-border shadow-lg flex items-center justify-center text-accent hover:bg-surface transition-all z-30"
                >
                  <ArrowDown size={20} />
                </motion.button>
             )}
           </AnimatePresence>
        </div>

        {/* INPUT AREA */}
        <div className="p-3 bg-background border-t border-border z-20">
           <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto flex items-end gap-2">
              <div className="flex-1 bg-surface border border-transparent focus-within:border-accent rounded-[24px] flex items-center px-4 min-h-[44px]">
                 <button type="button" className="text-text-muted hover:text-text-secondary mr-2"><Smile size={22} /></button>
                 <textarea
                   rows={1}
                   value={message}
                   onChange={(e) => { setMessage(e.target.value); handleTyping(); }}
                   onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                   placeholder="Message"
                   className="flex-1 bg-transparent border-none outline-none py-3 text-[14px] text-text-primary placeholder:text-text-muted resize-none max-h-[120px] scrollbar-none"
                 />
              </div>
              <button 
                type="submit"
                disabled={!message.trim()}
                className={cn(
                  "w-11 h-11 rounded-full flex items-center justify-center text-white transition-all transform active:scale-95 shadow-sm shrink-0",
                  message.trim() ? "bg-accent" : "bg-surface-elevated text-text-muted"
                )}
              >
                <Send size={20} className={message.trim() ? "translate-x-0.5" : ""} />
              </button>
           </form>
        </div>

        {/* REPORT MODAL */}
        <Modal isOpen={!!reportMessage} onClose={() => setReportMessage(null)} title="Report Message">
           <div className="space-y-4">
             <p className="text-[14px] text-text-secondary">Report this message for violating community standards.</p>
             <div className="grid gap-2">
                {['Harassment', 'Spam', 'Inappropriate', 'Other'].map(r => (
                  <button key={r} onClick={() => setReportReason(r)} className={cn("w-full text-left px-4 py-3 rounded-lg border text-[14px]", reportReason === r ? "border-accent bg-accent/5 text-accent" : "border-border hover:bg-surface text-text-primary")}>
                    {r}
                  </button>
                ))}
             </div>
             <div className="flex gap-3 pt-4">
                <Button className="flex-1" variant="ghost" onClick={() => setReportMessage(null)}>Cancel</Button>
                <Button className="flex-1" disabled={!reportReason} onClick={() => { setReportMessage(null); setToast({ type: 'success', message: 'Report submitted.' }); }}>Submit</Button>
             </div>
           </div>
        </Modal>

        {toast && <Toast message={toast.message} type={toast.type} />}
      </div>
    </PageTransition>
  );
}

// Check icon
function Check({ size, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  );
}

function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
