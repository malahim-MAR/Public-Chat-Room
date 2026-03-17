import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { MessageSquare, Users, Zap, ArrowRight, Shield } from 'lucide-react';
import { PageTransition, Button } from '../components/ui';

export default function Landing() {
  const navigate = useNavigate();

  return (
    <PageTransition>
      <div className="bg-background min-h-[100dvh] w-full flex flex-col font-inter">
        
        {/* Nav */}
        <header className="h-[72px] flex items-center justify-between px-6 md:px-12 z-50">
           <div className="font-jakarta font-bold text-[22px] text-text-primary tracking-tight">
             MeetingStrangers
           </div>
           <div className="flex items-center gap-4">
             <button onClick={() => navigate('/login')} className="text-[14px] font-medium text-text-secondary hover:text-text-primary transition-colors">Log In</button>
             <Button variant="primary" size="sm" onClick={() => navigate('/signup')} className="rounded-full px-5 h-9">Sign Up</Button>
           </div>
        </header>

        {/* Hero */}
        <main className="flex-1 flex flex-col items-center justify-center text-center px-6 py-20 space-y-12">
           <motion.div 
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ duration: 0.6 }}
             className="space-y-6 max-w-3xl"
           >
              <h1 className="text-[40px] md:text-[72px] font-bold text-text-primary leading-[1.1] tracking-tight">
                Connect with the grid. <br />
                <span className="text-accent">Meet anyone, anywhere.</span>
              </h1>
              <p className="text-[16px] md:text-[20px] text-text-secondary max-w-xl mx-auto leading-relaxed">
                A minimal ecosystem for public communities and ephemeral encounters. No noise, just conversations.
              </p>
           </motion.div>

           <motion.div 
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             transition={{ delay: 0.4 }}
             className="flex flex-col sm:flex-row items-center gap-4 w-full justify-center"
           >
              <Button 
                onClick={() => navigate('/signup')} 
                className="w-80 sm:w-auto h-14 px-10 text-[15px] font-bold rounded-full group"
              >
                Get Started <ArrowRight size={18} className="ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button 
                variant="ghost" 
                onClick={() => navigate('/discover')}
                className="w-full sm:w-auto h-14 px-10 text-[15px] font-semibold text-text-secondary"
              >
                Browse Communities
              </Button>
           </motion.div>

           {/* Preview Card */}
           <motion.div 
             initial={{ opacity: 0, y: 40 }}
             animate={{ opacity: 1, y: 0 }}
             transition={{ delay: 0.6, duration: 0.8 }}
             className="w-full max-w-5xl mt-12 px-2"
           >
             <div className="bg-surface border border-border rounded-[24px] aspect-[16/9] overflow-hidden shadow-2xl relative">
                <div className="absolute top-0 left-0 right-0 h-10 bg-background/50 border-b border-border flex items-center px-4 gap-1.5">
                   <div className="w-3 h-3 rounded-full bg-border" />
                   <div className="w-3 h-3 rounded-full bg-border" />
                   <div className="w-3 h-3 rounded-full bg-border" />
                </div>
                <div className="w-full h-full flex pt-10">
                   {/* Mock Sidebar */}
                   <div className="w-16 border-r border-border flex flex-col items-center py-6 gap-6">
                      <div className="w-8 h-8 rounded-lg bg-accent/20 flex items-center justify-center text-accent"><MessageSquare size={18} /></div>
                      <div className="w-8 h-8 rounded-lg bg-surface-elevated flex items-center justify-center text-text-muted"><Users size={18} /></div>
                      <div className="w-8 h-8 rounded-lg bg-surface-elevated flex items-center justify-center text-text-muted"><Zap size={18} /></div>
                   </div>
                   {/* Mock Chat */}
                   <div className="flex-1 flex flex-col p-8 gap-6">
                      <div className="flex justify-start"><div className="bg-surface-elevated rounded-[20px] rounded-tl-none h-12 w-64" /></div>
                      <div className="flex justify-start"><div className="bg-surface-elevated rounded-[20px] rounded-tl-none h-12 w-80" /></div>
                      <div className="flex justify-end"><div className="bg-accent rounded-[20px] rounded-br-none h-12 w-48" /></div>
                   </div>
                </div>
             </div>
           </motion.div>
        </main>

        {/* Features */}
        <section className="py-32 px-6 md:px-12 bg-background border-t border-border">
           <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-16">
              <div className="space-y-4">
                 <div className="text-accent"><Users size={32} /></div>
                 <h3 className="text-[20px] font-bold text-text-primary">Global Communities</h3>
                 <p className="text-text-secondary leading-relaxed text-[15px]">Joined shared spaces centered around interests, from gaming to deep tech.</p>
              </div>
              <div className="space-y-4">
                 <div className="text-accent"><Zap size={32} /></div>
                 <h3 className="text-[20px] font-bold text-text-primary">Instant Encounters</h3>
                 <p className="text-text-secondary leading-relaxed text-[15px]">Engage in random 1 to 1 matches with strangers in the network.</p>
              </div>
              <div className="space-y-4">
                 <div className="text-accent"><Shield size={32} /></div>
                 <h3 className="text-[20px] font-bold text-text-primary">Private by Design</h3>
                 <p className="text-text-secondary leading-relaxed text-[15px]">Minimal tracking. Focused on the moment. Ephemeral chats that get out of the way.</p>
              </div>
           </div>
        </section>

        {/* Footer */}
        <footer className="py-12 px-6 md:px-12 border-t border-border flex flex-col md:flex-row items-center justify-between gap-6">
           <div className="font-jakarta font-bold text-[16px] text-text-muted">MeetingStrangers © 2026</div>
           <div className="flex gap-8 text-[14px] text-text-muted font-medium">
             <a href="#" className="hover:text-text-primary transition-colors">Privacy</a>
             <a href="#" className="hover:text-text-primary transition-colors">Terms</a>
             <a href="#" className="hover:text-text-primary transition-colors">Status</a>
           </div>
        </footer>

      </div>
    </PageTransition>
  );
}
