import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../supabase';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { useAuthStore } from '../store/store';
import { Check, Plus } from 'lucide-react';

export default function Welcome() {
  const location = useLocation();
  const navigate = useNavigate();
  const [communities, setCommunities] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const user = useAuthStore((state) => state.user);
  
  const username = location.state?.username || user?.user_metadata?.username || 'Stranger';

  useEffect(() => {
    async function fetchCommunities() {
      const { data, error } = await supabase
        .from('communities')
        .select('*');
      if (error) console.error(error);
      if (data) {
        setCommunities(data);
      }
      setLoading(false);
    }
    fetchCommunities();
  }, []);

  const toggleCommunity = (id) => {
    const newSelected = new Set(selected);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelected(newSelected);
  };

  const handleLetsGo = async () => {
    if (selected.size === 0) return;
    
    setSaving(true);
    
    // Insert selections into community_members
    const inserts = Array.from(selected).map(community_id => ({
      user_id: user?.id,
      community_id
    }));

    const { error } = await supabase
      .from('community_members')
      .insert(inserts);
      
    setSaving(false);
    
    if (!error) {
      navigate('/home');
    } else {
      console.error(error);
      // fallback navigate anyway
      navigate('/home');
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 overflow-y-auto bg-background p-6"
    >
      <div className="mx-auto max-w-4xl pt-12 pb-24">
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2 }}
          className="text-center mb-12"
        >
          <h1 className="font-syne text-4xl md:text-5xl font-bold text-text-primary mb-4">
            Welcome to MeetingStrangers, <span className="text-primary">@{username}</span> 👋
          </h1>
          <p className="text-xl text-text-secondary max-w-2xl mx-auto">
            Pick some communities to get started. You can always join more later.
          </p>
        </motion.div>

        {loading ? (
          <div className="flex justify-center p-12">
            <div className="w-8 h-8 rounded-full animate-spin border-t-2 border-primary border-r-2 border-r-transparent"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {communities.map((community, index) => {
              const isSelected = selected.has(community.id);
              return (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 * index }}
                  key={community.id}
                  onClick={() => toggleCommunity(community.id)}
                  className={`cursor-pointer group flex items-start gap-4 p-5 rounded-2xl border transition-all duration-300 ${
                    isSelected 
                      ? 'bg-surface-elevated border-primary ring-1 ring-primary shadow-[0_0_20px_rgba(91,106,240,0.15)]' 
                      : 'bg-surface border-border hover:border-primary/50 hover:bg-surface-elevated'
                  }`}
                >
                  <div 
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-2xl"
                    style={{ backgroundColor: `${community.color}15` }} // 15% opacity background
                  >
                    {community.icon}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-text-primary text-lg flex items-center gap-2">
                      {community.name}
                      <span 
                        className="w-2 h-2 rounded-full" 
                        style={{ backgroundColor: community.color }}
                      />
                    </h3>
                    <p className="text-sm text-text-secondary mt-1">{community.description}</p>
                  </div>
                  <div className={`mt-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                    isSelected ? 'bg-primary text-white' : 'bg-surface-elevated text-text-muted group-hover:text-primary'
                  }`}>
                    {isSelected ? <Check size={16} /> : <Plus size={16} />}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="fixed bottom-0 left-0 right-0 p-6 bg-background/80 backdrop-blur-md border-t border-border flex justify-center"
        >
          <div className="max-w-4xl w-full flex justify-between items-center">
            <span className="text-text-muted text-sm">
              {selected.size} selected
            </span>
            <button
              onClick={handleLetsGo}
              disabled={selected.size === 0 || saving}
              className={`flex items-center gap-2 px-8 py-4 rounded-xl font-bold text-white transition-all transform active:scale-95 ${
                selected.size > 0 
                  ? 'bg-primary hover:bg-primary-hover shadow-lg shadow-primary/25' 
                  : 'bg-surface-elevated text-text-muted cursor-not-allowed hidden md:flex opacity-50'
              }`}
            >
              {saving ? 'Saving...' : "Let's Go"}
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </button>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
