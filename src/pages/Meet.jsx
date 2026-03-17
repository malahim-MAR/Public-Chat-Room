import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore, useCommunitiesStore } from '../store/store';
import { 
  Zap, Compass, MessageSquare, ChevronRight, X, Clock, Mic, Video, Send, Smile, PhoneOff
} from 'lucide-react';
import { Button, Avatar, Spinner, Toast, PageTransition, Badge } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';

const ICEBREAKERS = [
  "If you could live anywhere in the world, where would it be?",
  "What's the last thing that genuinely made you laugh?",
  "What's one skill you wish you had?",
  "What's your comfort show or movie you always go back to?",
  "If you could have dinner with anyone (alive or dead), who would it be?",
  "What's something you're really proud of?"
];

const formatTime = (s) => {
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export default function Meet() {
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();
  const { communities } = useCommunitiesStore();
  
  const [step, setStep] = useState('matchmaking'); // matchmaking, searching, matched, chat
  const [selectedComms, setSelectedComms] = useState([]);
  const [searching, setSearching] = useState(false);
  const [matchData, setMatchData] = useState(null);
  const [session, setSession] = useState(null);
  const [timeLeft, setTimeLeft] = useState(600);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [toast, setToast] = useState(null);
  const [showCallOverlay, setShowCallOverlay] = useState(false);
  
  const scrollRef = useRef(null);
  const timerRef = useRef(null);

  // Initialize selected communities
  useEffect(() => {
    if (communities.length > 0 && selectedComms.length === 0) {
      setSelectedComms(communities.map(c => c.id));
    }
  }, [communities]);

  const handleFindSomeone = async () => {
    if (selectedComms.length === 0) {
      setToast({ type: 'error', message: 'Pick at least one community' });
      return;
    }
    
    setSearching(true);
    setStep('searching');

    try {
      const { data: members, error: memberErr } = await supabase
        .from('community_members')
        .select('user_id, communities (id, name, icon, color)')
        .in('community_id', selectedComms)
        .neq('user_id', user.id)
        .limit(100);

      if (memberErr) throw memberErr;
      if (!members || members.length === 0) throw new Error('No candidate found');

      const randomMember = members[Math.floor(Math.random() * members.length)];
      
      const { data: matchedProfile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', randomMember.user_id)
        .single();
      
      if (profileError) throw profileError;

      setTimeout(() => {
        setMatchData({
          ...matchedProfile,
          community: randomMember.communities
        });
        setSearching(false);
        setStep('matched');
      }, 1500); 
    } catch (err) {
      setTimeout(() => {
        setSearching(false);
        setStep('matchmaking');
        setToast({ type: 'info', message: err.message === 'No candidate found' ? 'No users found in selected communities. Try broader criteria.' : 'Search failed.' });
      }, 1500);
    }
  };

  const startChat = async () => {
    try {
      const icebreaker = ICEBREAKERS[Math.floor(Math.random() * ICEBREAKERS.length)];
      
      const { data, error } = await supabase
        .from('meet_sessions')
        .insert({
          user1_id: user.id,
          user2_id: matchData.id,
          icebreaker,
          status: 'active'
        })
        .select()
        .single();

      if (error) throw error;
      
      setSession(data);
      setStep('chat');
      setTimeLeft(600);

      await supabase.from('notifications').insert({
        user_id: matchData.id,
        type: 'match',
        data: {
          session_id: data.id,
          matched_username: profile?.username || user?.user_metadata?.username,
          matched_avatar: profile?.avatar_url
        }
      });
    } catch (err) {
      setToast({ type: 'error', message: 'Connection failed.' });
    }
  };

  useEffect(() => {
    if (step === 'chat' && timeLeft > 0) {
      timerRef.current = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    }
    if (timeLeft === 0 && session?.status === 'active') endSession();
    return () => clearInterval(timerRef.current);
  }, [step, timeLeft, session]);

  const endSession = async () => {
    await supabase.from('meet_sessions').update({ status: 'ended', ended_at: new Date().toISOString() }).eq('id', session.id);
    setToast({ type: 'info', message: 'Session ended.' });
  };

  if (step === 'matchmaking' || step === 'searching') {
    return (
      <PageTransition>
        <div className="h-full flex items-center justify-center p-6 bg-background">
          <AnimatePresence mode="wait">
            {!searching ? (
              <motion.div 
                key="prepare"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="max-w-[340px] w-full space-y-8 text-center"
              >
                <div className="space-y-3">
                  <div className="w-16 h-16 bg-accent/10 text-accent rounded-full flex items-center justify-center mx-auto mb-4">
                    <Zap size={32} />
                  </div>
                  <h1 className="text-[20px] font-bold text-text-primary">Meet Someone</h1>
                  <p className="text-[14px] text-text-secondary pr-2">Match with a random person from your communities for a 10-minute chat.</p>
                </div>

                <div className="space-y-4 text-left">
                  <span className="text-[12px] font-semibold text-text-muted uppercase tracking-wider px-1">Match from:</span>
                  <div className="bg-surface border border-border rounded-[12px] overflow-hidden max-h-[200px] overflow-y-auto">
                    {communities.map(c => {
                      const sel = selectedComms.includes(c.id);
                      return (
                        <div 
                          key={c.id}
                          onClick={() => setSelectedComms(prev => sel ? prev.filter(id => id !== c.id) : [...prev, c.id])}
                          className="flex items-center gap-3 p-3 hover:bg-surface-elevated cursor-pointer transition-colors border-b border-border/50 last:border-0"
                        >
                          <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${sel ? 'bg-accent border-accent' : 'border-border'}`}>
                             {sel && <Check size={12} className="text-white" />}
                          </div>
                          <span className="text-[14px] font-medium text-text-primary flex-1">{c.name}</span>
                          <span className="text-lg">{c.icon}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <Button onClick={handleFindSomeone} className="w-full h-11 font-semibold text-[14px]">Find Someone</Button>
              </motion.div>
            ) : (
              <motion.div 
                key="searching"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center space-y-6"
              >
                <Spinner size="lg" />
                <div className="space-y-1">
                   <h2 className="text-[16px] font-semibold text-text-primary">Scanning the Grid...</h2>
                   <p className="text-[13px] text-text-secondary">Looking for compatible strangers</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {toast && <Toast message={toast.message} type={toast.type} />}
        </div>
      </PageTransition>
    );
  }

  if (step === 'matched') {
    return (
      <PageTransition>
        <div className="h-full flex items-center justify-center p-6 bg-background">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-[340px] bg-surface border border-border rounded-[14px] p-6 shadow-sm flex flex-col items-center space-y-6 text-center"
          >
            <div className="space-y-4 w-full">
              <Avatar src={matchData?.avatar_url} username={matchData?.username} size="xl" className="w-20 h-20 shadow-sm" />
              <div>
                <h2 className="text-[18px] font-bold text-text-primary">{matchData?.display_name || matchData?.username}</h2>
                <p className="text-[13px] text-text-secondary">@{matchData?.username}</p>
              </div>
            </div>

            <div className="bg-surface-elevated px-3 py-1.5 rounded-full flex items-center gap-2">
              <span className="text-lg">{matchData?.community?.icon}</span>
              <span className="text-[12px] font-medium text-text-secondary">Shared via {matchData?.community?.name}</span>
            </div>

            <div className="w-full text-left bg-surface-elevated border-l-2 border-accent p-4 rounded-r-lg">
               <span className="text-[10px] font-semibold text-accent uppercase tracking-wider mb-2 block">Icebreaker</span>
               <p className="text-[15px] text-text-primary italic leading-relaxed">
                 "{matchData?.icebreaker || ICEBREAKERS[0]}"
               </p>
            </div>

            <div className="w-full space-y-3 pt-2">
              <Button onClick={startChat} className="w-full h-11">Start Chat</Button>
              <button 
                onClick={() => setStep('matchmaking')} 
                className="text-[13px] text-text-muted hover:text-text-primary font-medium transition-colors"
              >
                Find another
              </button>
            </div>
          </motion.div>
        </div>
      </PageTransition>
    );
  }

  if (step === 'chat') {
    const isEnded = session?.status === 'ended' || timeLeft <= 0;
    return (
      <PageTransition>
        <div className="flex flex-col h-full bg-background relative overflow-hidden">
          <header className="h-[56px] border-b border-border bg-background flex items-center justify-between px-4 shrink-0 z-20">
             <div className="flex items-center gap-3">
               <Avatar src={matchData?.avatar_url} username={matchData?.username} size="sm" />
               <div className="flex flex-col min-w-0">
                  <span className="font-bold text-[14px] text-text-primary truncate">{matchData?.display_name || matchData?.username}</span>
                  <div className="flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-online"></span>
                    <span className="text-[12px] text-text-secondary">Stranger Chat</span>
                  </div>
               </div>
             </div>
             
             <div className="flex items-center gap-3">
                <div className={cn("text-[14px] font-bold px-3 py-1 rounded-full bg-surface border border-border", timeLeft < 60 ? "text-danger animate-pulse" : "text-text-primary")}>
                  {formatTime(timeLeft)}
                </div>
                <Button variant="ghost" size="sm" className="h-8 px-2" onClick={() => navigate('/home')} title="Leave">
                   <ChevronRight />
                </Button>
             </div>
          </header>

          <div className="flex-1 overflow-y-auto px-4 py-8 bg-background flex flex-col justify-end">
             <p className="text-center text-text-muted text-[13px] mb-10 italic">Your 10-minute encounter has started. Make it count.</p>
             {/* Simple list of messages logic mirrored from Room */}
             <div className="space-y-4">
                {messages.map((msg, i) => (
                  <div key={i} className={cn("flex w-full group", msg.user_id === user.id ? "justify-end" : "justify-start")}>
                    <div className={cn(
                      "px-3 py-2 max-w-[70%]",
                      msg.user_id === user.id ? "chat-bubble-out" : "chat-bubble-in"
                    )}>
                      {msg.content}
                    </div>
                  </div>
                ))}
             </div>
          </div>

          <div className="p-3 bg-background border-t border-border z-20">
             <form onSubmit={(e) => { e.preventDefault(); if (inputText.trim()) { setMessages([...messages, { content: inputText, user_id: user.id }]); setInputText(''); } }} className="max-w-4xl mx-auto flex items-end gap-2">
                <div className="flex-1 bg-surface border border-transparent focus-within:border-accent rounded-[24px] flex items-center px-4 min-h-[44px]">
                   <textarea
                     rows={1}
                     value={inputText}
                     onChange={(e) => setInputText(e.target.value)}
                     placeholder={isEnded ? "Session ended" : "Message stranger..."}
                     disabled={isEnded}
                     className="flex-1 bg-transparent border-none outline-none py-3 text-[14px] text-text-primary placeholder:text-text-muted resize-none max-h-[120px] scrollbar-none"
                   />
                </div>
                <button type="submit" disabled={!inputText.trim() || isEnded} className={cn("w-11 h-11 rounded-full flex items-center justify-center text-white", inputText.trim() ? "bg-accent" : "bg-surface-elevated text-text-muted")}>
                  <Send size={20} />
                </button>
             </form>
          </div>

          <AnimatePresence>
            {isEnded && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 z-50 bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-6 text-center">
                 <div className="bg-surface-elevated border border-border rounded-[14px] p-8 max-w-[320px] w-full space-y-6 shadow-xl">
                   <h2 className="text-xl font-bold">Time's Up</h2>
                   <p className="text-[14px] text-text-secondary">Your session has ended. Would you like to add them as a friend?</p>
                   <div className="space-y-2">
                     <Button className="w-full">Add as Friend</Button>
                     <Button variant="ghost" className="w-full" onClick={() => navigate('/home')}>Return Home</Button>
                   </div>
                 </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </PageTransition>
    );
  }

  return null;
}

// Helper icons
function Check({ size, className }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  );
}

function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
