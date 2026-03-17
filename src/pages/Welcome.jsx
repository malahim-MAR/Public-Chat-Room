import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/store';
import { Check, Plus } from 'lucide-react';
import { Button, PageTransition, Spinner } from '../components/ui';

export default function Welcome() {
  const location = useLocation();
  const navigate = useNavigate();
  const [communities, setCommunities] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  
  const username = location.state?.username || user?.user_metadata?.username || 'Stranger';

  useEffect(() => {
    async function fetchCommunities() {
      const { data, error } = await supabase.from('communities').select('*').limit(12);
      if (error) console.error(error);
      if (data) setCommunities(data);
      setLoading(false);
    }
    fetchCommunities();
  }, []);

  const toggleCommunity = (id) => {
    const newSelected = new Set(selected);
    if (newSelected.has(id)) newSelected.delete(id);
    else newSelected.add(id);
    setSelected(newSelected);
  };

  const handleLetsGo = async () => {
    if (selected.size === 0) return;
    setSaving(true);
    const inserts = Array.from(selected).map(id => ({ user_id: user.id, community_id: id }));
    await supabase.from('community_members').insert(inserts);
    queryClient.invalidateQueries(['joined_ids', user.id]);
    setSaving(false);
    navigate('/home');
  };

  return (
    <PageTransition>
      <div className="fixed inset-0 z-50 bg-background overflow-y-auto pb-32">
        <div className="max-w-4xl mx-auto py-20 px-6 space-y-12">
           
           <div className="text-center space-y-4">
              <h1 className="text-[32px] md:text-[40px] font-bold text-text-primary tracking-tight">
                Welcome, {username}!
              </h1>
              <p className="text-[16px] text-text-secondary max-w-lg mx-auto leading-relaxed">
                Join some communities to start populated your grid. You can always join more later.
              </p>
           </div>

           {loading ? (
             <div className="flex justify-center py-20"><Spinner size="lg" /></div>
           ) : (
             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
               {communities.map((c) => {
                 const isSel = selected.has(c.id);
                 return (
                   <div 
                     key={c.id}
                     onClick={() => toggleCommunity(c.id)}
                     className={cn(
                       "p-5 rounded-[16px] border cursor-pointer transition-all flex items-start gap-4 h-28 group",
                       isSel ? "border-accent bg-accent-light" : "border-border bg-surface hover:bg-surface-elevated"
                     )}
                   >
                     <div 
                        className="w-10 h-10 rounded-full flex items-center justify-center text-xl shrink-0"
                        style={{ backgroundColor: `${c.color}15`, color: c.color }}
                     >
                       {c.icon}
                     </div>
                     <div className="flex-1 min-w-0 pr-4">
                        <span className={cn("text-[15px] font-semibold block truncate", isSel ? "text-accent" : "text-text-primary")}>
                          {c.name}
                        </span>
                        <p className="text-[12px] text-text-secondary line-clamp-2 mt-0.5">{c.description}</p>
                     </div>
                     <div className={cn(
                        "w-5 h-5 rounded-full border flex items-center justify-center shrink-0 transition-colors",
                        isSel ? "bg-accent border-accent text-white" : "border-border text-transparent"
                     )}>
                       <Check size={12} strokeWidth={3} />
                     </div>
                   </div>
                 );
               })}
             </div>
           )}
        </div>

        <div className="fixed bottom-0 left-0 right-0 p-6 bg-background/80 backdrop-blur-md border-t border-border flex justify-center z-[60]">
           <div className="max-w-4xl w-full flex items-center justify-between">
              <span className="text-[14px] text-text-secondary font-medium">
                {selected.size} selected
              </span>
              <Button 
                onClick={handleLetsGo} 
                disabled={selected.size === 0 || saving}
                className="rounded-full h-12 px-10 font-bold"
              >
                {saving ? 'Setting up...' : 'Get Started'}
              </Button>
           </div>
        </div>
      </div>
    </PageTransition>
  );
}

function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
