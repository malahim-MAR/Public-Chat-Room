import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore, useCommunitiesStore } from '../store/store';
import { 
  Users, Search, X, Heart, MessageCircle, Clock, 
  UserPlus, Hash, Send, Smile, ArrowRight 
} from 'lucide-react';
import { Button, Badge, Avatar, Spinner, Toast, PageTransition } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles } from 'lucide-react';

const ICEBREAKERS = [
  "If you could live anywhere in the world, where would it be?",
  "What's the last thing that genuinely made you laugh?",
  "What's one skill you wish you had?",
  "What's your comfort show or movie you always go back to?",
  "If you had a free week with no responsibilities, what would you do?",
  "What's something most people don't know about you?",
  "What's the best meal you've ever had?",
  "What's your most unpopular opinion?",
  "If you could have dinner with anyone (alive or dead), who would it be?",
  "What's something you're really proud of?"
];

export default function Meet() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, profile } = useAuthStore();
  const { communities } = useCommunitiesStore();
  
  const [step, setStep] = useState('matchmaking'); // matchmaking, searching, matched, chat
  const [selectedComms, setSelectedComms] = useState([]);
  const [searching, setSearching] = useState(false);
  const [matchData, setMatchData] = useState(null);
  const [session, setSession] = useState(null);
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [toast, setToast] = useState(null);
  
  const scrollRef = useRef(null);
  const timerRef = useRef(null);

  // Initialize selected communities
  useEffect(() => {
    if (communities.length > 0 && selectedComms.length === 0) {
      setSelectedComms(communities.map(c => c.id));
    }
  }, [communities]);

  // --- Step 1: Matchmaking ---
  const handleFindSomeone = async () => {
    if (selectedComms.length === 0) {
      setToast({ type: 'error', message: 'Pick at least one community' });
      return;
    }
    
    setSearching(true);
    setStep('searching');

    try {
      // Logic: Find users in selected communities who aren't me 
      // and aren't in an active session with me.
      const { data: eligibleUsers, error: userError } = await supabase
        .from('community_members')
        .select('user_id, communities(name)')
        .in('community_id', selectedComms)
        .neq('user_id', user.id);

      if (userError) throw userError;

      // Filter out duplicates and check for active sessions (simplified for demo)
      const uniqueUsers = Array.from(new Set(eligibleUsers.map(u => u.user_id)))
        .map(id => ({
          id,
          communityName: eligibleUsers.find(eu => eu.user_id === id).communities.name
        }));

      if (uniqueUsers.length === 0) {
        setSearching(false);
        setStep('matchmaking');
        setToast({ type: 'info', message: 'No one available right now. Try again!' });
        return;
      }

      // Randomly pick one
      const picked = uniqueUsers[Math.floor(Math.random() * uniqueUsers.length)];
      
      // Fetch user profile
      const { data: matchedProfile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', picked.id)
        .single();
      
      if (profileError) throw profileError;

      setMatchData({
        ...matchedProfile,
        communityName: picked.communityName
      });
      
      setSearching(false);
      setStep('matched');
    } catch (err) {
      console.error(err);
      setSearching(false);
      setStep('matchmaking');
      setToast({ type: 'error', message: 'Matchmaking failed' });
    }
  };

  // --- Step 2: Start Session ---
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

      // Trigger "match" notification for the OTHER user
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
      console.error(err);
      setToast({ type: 'error', message: 'Failed to start session' });
    }
  };

  // --- Step 3: Temporary Chat ---
  // Timer effect
  useEffect(() => {
    if (step === 'chat' && timeLeft > 0) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    }
    
    if (timeLeft === 0 && session?.status === 'active') {
      endSession();
    }

    return () => clearInterval(timerRef.current);
  }, [step, timeLeft]);

  // Realtime subscription for messages and session status
  useEffect(() => {
    if (!session?.id) return;

    // Messages
    const msgSub = supabase
      .channel(`meet:${session.id}`)
      .on('postgres_changes', { 
        event: 'INSERT', 
        schema: 'public', 
        table: 'messages',
        filter: `meet_session_id=eq.${session.id}`
      }, (payload) => {
        setMessages(prev => [...prev, payload.new]);
      })
      .subscribe();

    // Session Status (ended by other user)
    const sessionSub = supabase
      .channel(`session:${session.id}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'meet_sessions',
        filter: `id=eq.${session.id}`
      }, (payload) => {
        setSession(payload.new);
      })
      .subscribe();

    return () => {
      msgSub.unsubscribe();
      sessionSub.unsubscribe();
    };
  }, [session?.id]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || timeLeft <= 0) return;

    const content = inputText.trim();
    setInputText('');

    const { error } = await supabase
      .from('messages')
      .insert({
        user_id: user.id,
        content,
        meet_session_id: session.id
      });

    if (error) setToast({ type: 'error', message: 'Failed to send' });
  };

  const endSession = async () => {
    if (session?.status === 'ended') return;
    
    await supabase
      .from('meet_sessions')
      .update({ status: 'ended', ended_at: new Date().toISOString() })
      .eq('id', session.id);
    
    clearInterval(timerRef.current);
  };

  const addAsFriend = async () => {
    try {
      const otherUserId = session.user1_id === user.id ? session.user2_id : session.user1_id;
      const { error } = await supabase
        .from('friends')
        .insert({ user1_id: user.id, user2_id: otherUserId });
      
      if (error) throw error;
      
      // Trigger "friend_req" notification
      await supabase.from('notifications').insert({
        user_id: otherUserId,
        type: 'friend_req',
        data: {
          from_user_id: user.id,
          from_username: profile?.username || user?.user_metadata?.username,
          session_id: session.id
        }
      });

      setToast({ type: 'success', message: 'Added as friend!' });
      setTimeout(() => navigate('/home'), 1500);
    } catch (err) {
      setToast({ type: 'error', message: 'Failed to add friend' });
    }
  };

  const formatTime = (s) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // --- Renderers ---

  if (step === 'matchmaking' || step === 'searching') {
    return (
      <PageTransition>
        <div className="flex flex-col items-center justify-center min-h-[80vh] text-center p-6">
          <AnimatePresence mode="wait">
            {!searching ? (
              <motion.div 
                key="prepare"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="max-w-xl w-full space-y-8"
              >
                <div className="space-y-4">
                  <div className="w-24 h-24 bg-primary/15 text-primary rounded-[2.5rem] flex items-center justify-center mx-auto text-4xl mb-6 shadow-xl shadow-primary/5 animate-in zoom-in duration-500">
                    🤝
                  </div>
                  <h1 className="font-syne text-4xl md:text-5xl font-bold text-text-primary">Ready to meet someone new?</h1>
                  <p className="text-text-secondary text-lg max-w-md mx-auto">We'll match you with someone from your communities for a 10-minute temporary chat.</p>
                </div>

                <div className="bg-surface p-8 rounded-[2rem] border border-border shadow-2xl space-y-6 text-left relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
                    <Users size={120} />
                  </div>
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.2em] text-text-muted">Select Communities</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 relative z-10">
                    {communities.map(c => (
                      <button
                        key={c.id}
                        onClick={() => setSelectedComms(prev => 
                          prev.includes(c.id) ? prev.filter(id => id !== c.id) : [...prev, c.id]
                        )}
                        className={`flex items-center gap-3 p-3.5 rounded-2xl border-2 transition-all ${
                          selectedComms.includes(c.id) 
                            ? 'bg-primary/10 border-primary text-text-primary ring-4 ring-primary/5' 
                            : 'bg-surface-elevated border-border text-text-muted hover:border-text-muted hover:bg-surface'
                        }`}
                      >
                        <span className="text-2xl">{c.icon}</span>
                        <span className="font-bold text-sm truncate">{c.name}</span>
                      </button>
                    ))}
                  </div>

                  <Button 
                    size="lg" 
                    className="w-full h-16 text-lg font-bold shadow-2xl shadow-primary/30 btn-glow mt-4"
                    onClick={handleFindSomeone}
                  >
                    Find Someone
                  </Button>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="searching"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center gap-10"
              >
                <div className="relative">
                  <motion.div 
                    animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="w-40 h-40 rounded-full bg-surface-elevated border-4 border-primary/20 flex items-center justify-center text-5xl shadow-2xl relative z-10"
                  >
                    🔍
                  </motion.div>
                  <div className="absolute inset-0 rounded-full border-4 border-primary animate-ping opacity-20" />
                  <div className="absolute inset-0 rounded-full border-8 border-primary/10 animate-pulse scale-150" />
                </div>
                <div className="space-y-3">
                  <h2 className="text-3xl font-bold text-text-primary font-syne">Looking for a stranger...</h2>
                  <p className="text-text-secondary font-medium tracking-wide">Scouring through {selectedComms.length} communities</p>
                </div>
                <Button variant="ghost" onClick={() => setSearching(false)} className="hover:bg-danger/10 hover:text-danger">Cancel Search</Button>
              </motion.div>
            )}
          </AnimatePresence>
          {toast && <Toast message={toast.message} type={toast.type} className="animate-badge-bounce" />}
        </div>
      </PageTransition>
    );
  }

  if (step === 'matched') {
    return (
      <PageTransition>
        <div className="flex flex-col items-center justify-center min-h-[80vh] p-6">
          <motion.div 
            initial={{ opacity: 0, y: 30, rotateX: 15 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            className="max-w-md w-full bg-surface border-2 border-border rounded-[2.5rem] p-10 shadow-2xl text-center space-y-10 relative overflow-hidden"
          >
            <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50" />
            
            <div className="relative mx-auto w-40 h-40">
              <Avatar username={matchData.username} src={matchData.avatar_url} size="lg" className="h-40 w-40 border-8 border-background shadow-[0_20px_50px_rgba(0,0,0,0.3)]" />
              <motion.div 
                animate={{ scale: [1, 1.2, 1] }} 
                transition={{ repeat: Infinity, duration: 1.5 }}
                className="absolute -bottom-2 -right-2 w-12 h-12 bg-success border-4 border-background rounded-2xl flex items-center justify-center text-white text-xl shadow-xl"
              >
                ✨
              </motion.div>
            </div>

            <div className="space-y-2">
              <h2 className="text-4xl font-bold text-text-primary font-syne">{matchData.display_name || matchData.username}</h2>
              <div className="flex items-center justify-center gap-2">
                <p className="text-text-secondary font-bold text-sm tracking-widest uppercase">@{matchData.username}</p>
                <Badge text={`In ${matchData.communityName}`} color="primary" className="opacity-80" />
              </div>
            </div>

            <div className="bg-primary/5 border border-primary/20 rounded-[2rem] p-8 text-left relative overflow-hidden group">
              <div className="absolute -right-6 -bottom-6 text-primary/5 rotate-12 transition-transform group-hover:rotate-0 duration-500">
                <Sparkles size={120} />
              </div>
              <h4 className="text-[10px] font-bold uppercase tracking-[0.3em] text-primary mb-4 opacity-70">Conversation Starter</h4>
              <p className="text-text-primary text-xl font-medium leading-relaxed italic relative z-10">
                "{matchData.icebreaker || ICEBREAKERS[0]}"
              </p>
            </div>

            <div className="space-y-4 pt-4">
              <Button size="lg" className="w-full text-xl h-16 shadow-2xl shadow-primary/30 btn-glow" onClick={startChat}>
                Start Chat <ArrowRight className="ml-3" />
              </Button>
              <button onClick={() => setStep('matchmaking')} className="text-text-muted hover:text-text-primary font-bold text-sm transition-colors decoration-dotted underline underline-offset-8">
                Skip & find someone else
              </button>
            </div>
          </motion.div>
        </div>
      </PageTransition>
    );
  }

  if (step === 'chat') {
    const isEnded = session?.status === 'ended';
    const timerColor = timeLeft < 120 ? 'text-danger' : 'text-white';

    return (
      <PageTransition>
        <div className="flex flex-col h-full bg-background overflow-hidden -m-6 relative">
          {/* Icebreaker Header */}
          <motion.div 
            initial={{ y: -50 }}
            animate={{ y: 0 }}
            className="bg-primary px-8 py-4 flex items-center justify-between text-white shadow-2xl z-20"
          >
            <div className="flex items-center gap-4 overflow-hidden">
              <div className="bg-white/20 p-2 rounded-xl shrink-0 backdrop-blur-md">
                <Sparkles size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] uppercase font-bold tracking-[0.2em] opacity-60">Today's Topic</p>
                <p className="text-sm font-bold truncate tracking-tight">{session.icebreaker}</p>
              </div>
            </div>
            <div className={`flex items-center gap-3 font-mono font-black bg-black/30 px-5 py-2.5 rounded-2xl shadow-inner shrink-0 ${timerColor} transition-colors duration-500`}>
              <Clock size={18} className={timeLeft < 60 ? 'animate-pulse' : ''} />
              <span className="text-lg">{formatTime(timeLeft)}</span>
            </div>
          </motion.div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-8 space-y-6 scroll-smooth bg-gradient-to-b from-surface/20 to-transparent">
            {messages.map((msg, i) => {
              const isMe = msg.user_id === user.id;
              return (
                <motion.div 
                  key={msg.id} 
                  initial={{ opacity: 0, x: isMe ? 20 : -20, scale: 0.95 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`max-w-[75%] p-4 rounded-[2rem] text-sm font-medium shadow-sm transition-transform active:scale-[0.98] ${
                    isMe 
                      ? 'bg-primary text-white rounded-tr-none shadow-primary/20' 
                      : 'bg-surface-elevated text-text-primary rounded-tl-none border border-border shadow-black/5'
                  }`}>
                    {msg.content}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Input area */}
          <div className="p-6 bg-surface border-t border-border/50">
            <form onSubmit={sendMessage} className="flex gap-4 max-w-5xl mx-auto">
              <input
                type="text"
                autoFocus
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={isEnded ? "This conversation has ended" : "Type a message..."}
                disabled={isEnded}
                className="flex-1 bg-surface-elevated border-2 border-border rounded-[1.5rem] px-6 py-4 text-text-primary focus:border-primary outline-none disabled:opacity-50 transition-all font-medium placeholder:text-text-muted"
              />
              <button disabled={!inputText.trim() || isEnded} className="p-4 rounded-2xl bg-primary text-white shadow-xl shadow-primary/20 hover:scale-105 active:scale-95 disabled:opacity-30 transition-all">
                <Send size={24} />
              </button>
            </form>
          </div>

          <AnimatePresence>
            {isEnded && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="absolute inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-8 text-center"
              >
                <motion.div 
                  initial={{ scale: 0.8, y: 40 }}
                  animate={{ scale: 1, y: 0 }}
                  transition={{ type: 'spring', damping: 20 }}
                  className="max-w-md w-full bg-surface border-2 border-border rounded-[3rem] p-12 shadow-[0_50px_100px_rgba(0,0,0,0.5)] space-y-10"
                >
                  <div className="space-y-4">
                    <div className="text-7xl mb-6 grayscale hover:grayscale-0 transition-all duration-700 animate-bounce">🤝</div>
                    <h2 className="text-4xl font-bold text-text-primary font-syne">Time's up!</h2>
                    <p className="text-text-secondary text-lg leading-relaxed">That was 10 minutes! Want to keep in touch with <b>@{matchData?.username}</b>?</p>
                  </div>

                  <div className="flex flex-col gap-4 pt-4">
                    <Button size="lg" className="w-full h-16 text-xl font-bold shadow-2xl shadow-primary/30 btn-glow" onClick={addAsFriend}>
                      <UserPlus className="mr-3" /> Add as Friend
                    </Button>
                    <button onClick={() => navigate('/home')} className="text-text-muted hover:text-text-primary font-bold transition-colors">
                      End Session
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {toast && <Toast message={toast.message} type={toast.type} className="animate-badge-bounce" />}
        </div>
      </PageTransition>
    );
  }

  return null;
}
