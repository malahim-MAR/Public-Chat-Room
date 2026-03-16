import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore } from '../store/store';
import { 
  User, Bell, Shield, Palette, Save, 
  Trash2, LogOut, Camera, Globe, Lock
} from 'lucide-react';
import { Button, Avatar, Spinner, Toast, PageTransition } from '../components/ui';
import { motion } from 'framer-motion';

export default function Settings() {
  const { user, profile, logout } = useAuthStore();
  const queryClient = useQueryClient();
  const [toast, setToast] = useState(null);
  const [formData, setFormData] = useState({
    display_name: profile?.display_name || '',
    bio: profile?.bio || '',
    avatar_url: profile?.avatar_url || ''
  });

  const updateProfile = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from('users')
        .update(formData)
        .eq('id', user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['profile', profile?.username]);
      setToast({ type: 'success', message: 'Profile updated successfully!' });
      setTimeout(() => setToast(null), 3000);
    },
    onError: () => {
      setToast({ type: 'error', message: 'Failed to update profile.' });
    }
  });

  const [activeTab, setActiveTab] = useState('profile');

  const tabs = [
    { id: 'profile', label: 'Profile', icon: <User size={18} /> },
    { id: 'account', label: 'Account', icon: <Lock size={18} /> },
    { id: 'appearance', label: 'Appearance', icon: <Palette size={18} /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell size={18} /> },
  ];

  return (
    <PageTransition>
      <div className="max-w-5xl mx-auto space-y-8 py-4">
        <header className="space-y-1">
          <h1 className="text-4xl font-black font-syne text-text-primary">Settings</h1>
          <p className="text-text-secondary">Manage your account and preferences.</p>
        </header>

        <div className="flex flex-col md:flex-row gap-8">
          {/* Navigation */}
          <aside className="w-full md:w-64 space-y-2">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-6 py-4 rounded-2xl font-bold transition-all ${
                  activeTab === tab.id 
                    ? 'bg-primary text-white shadow-xl shadow-primary/20' 
                    : 'bg-surface border border-border/50 text-text-muted hover:border-text-primary hover:text-text-primary'
                }`}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
            <div className="pt-8">
              <button 
                onClick={logout}
                className="w-full flex items-center gap-3 px-6 py-4 rounded-2xl font-bold text-danger hover:bg-danger/10 transition-all border border-transparent hover:border-danger/20"
              >
                <LogOut size={18} /> Logout
              </button>
            </div>
          </aside>

          {/* Content */}
          <main className="flex-1 bg-surface border-2 border-border/50 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative overflow-hidden">
             <div className="absolute -right-24 -top-24 w-64 h-64 bg-primary/5 rounded-full blur-[100px]" />
             
             {activeTab === 'profile' && (
               <div className="space-y-10 relative z-10">
                 <div className="flex items-center gap-8 flex-col sm:flex-row">
                    <div className="relative group">
                       <Avatar username={profile?.username} src={formData.avatar_url} size="lg" className="w-32 h-32 ring-4 ring-primary/20" />
                       <button className="absolute bottom-0 right-0 p-2.5 bg-primary text-white rounded-xl shadow-lg hover:scale-110 active:scale-90 transition-all">
                          <Camera size={18} />
                       </button>
                    </div>
                    <div className="space-y-1 text-center sm:text-left">
                       <h3 className="text-2xl font-black font-syne text-text-primary">Personal Information</h3>
                       <p className="text-text-muted font-medium">Update your display name and bio.</p>
                    </div>
                 </div>

                 <div className="space-y-6">
                    <div className="space-y-2">
                       <label className="text-sm font-black uppercase tracking-widest text-text-muted ml-1">Display Name</label>
                       <input 
                         type="text" 
                         value={formData.display_name}
                         onChange={e => setFormData({...formData, display_name: e.target.value})}
                         className="w-full h-14 bg-surface-elevated border-2 border-border/50 rounded-2xl px-6 font-bold text-text-primary focus:border-primary outline-none transition-all"
                         placeholder="e.g. John Doe"
                       />
                    </div>

                    <div className="space-y-2">
                       <label className="text-sm font-black uppercase tracking-widest text-text-muted ml-1">Bio</label>
                       <textarea 
                         value={formData.bio}
                         onChange={e => setFormData({...formData, bio: e.target.value})}
                         rows={4}
                         className="w-full bg-surface-elevated border-2 border-border/50 rounded-2xl px-6 py-4 font-bold text-text-primary focus:border-primary outline-none transition-all resize-none"
                         placeholder="Tell the community about yourself..."
                       />
                    </div>
                 </div>

                 <div className="pt-6 flex justify-end">
                    <Button 
                      size="lg" 
                      onClick={() => updateProfile.mutate()}
                      disabled={updateProfile.isLoading}
                      className="px-12 h-16 text-lg font-bold shadow-2xl shadow-primary/30 btn-glow"
                    >
                      <Save size={20} className="mr-3" /> Save Changes
                    </Button>
                 </div>
               </div>
             )}

             {activeTab === 'account' && (
               <div className="space-y-8 relative z-10 py-10">
                  <div className="text-center space-y-4">
                     <div className="w-20 h-20 bg-danger/10 text-danger rounded-[2rem] flex items-center justify-center mx-auto mb-6">
                        <Shield size={40} />
                     </div>
                     <h3 className="text-3xl font-black font-syne text-text-primary">Account Security</h3>
                     <p className="text-text-secondary max-w-sm mx-auto font-medium leading-relaxed">Account settings like password changes and email updates are managed via Supabase.</p>
                  </div>
                  <div className="pt-10 flex flex-col gap-4 max-w-sm mx-auto">
                     <Button variant="outline" className="h-14 rounded-2xl border-2 font-bold">Request Password Reset</Button>
                     <Button variant="outline" className="h-14 rounded-2xl border-2 font-bold text-danger hover:bg-danger/10 border-danger/20 hover:border-danger/30">
                        <Trash2 size={18} className="mr-2" /> Delete Account
                     </Button>
                  </div>
               </div>
             )}

             {activeTab === 'appearance' && (
                <div className="space-y-10 relative z-10">
                   <div className="space-y-1">
                      <h3 className="text-2xl font-black font-syne text-text-primary">Interface Preferences</h3>
                      <p className="text-text-muted font-medium">Customize how MeetingStrangers looks for you.</p>
                   </div>
                   
                   <div className="grid grid-cols-2 gap-4">
                      <div className="bg-surface-elevated border-2 border-primary p-6 rounded-3xl space-y-4 cursor-pointer">
                         <div className="h-20 bg-background rounded-xl border border-border" />
                         <p className="font-bold text-text-primary text-center">Dark Mode (Default)</p>
                      </div>
                      <div className="bg-surface-elevated border-2 border-border/50 p-6 rounded-3xl space-y-4 opacity-50 cursor-not-allowed">
                         <div className="h-20 bg-white rounded-xl border border-gray-200" />
                         <p className="font-bold text-text-muted text-center">Light Mode (Coming Soon)</p>
                      </div>
                   </div>
                </div>
             )}
          </main>
        </div>
        
        {toast && <Toast message={toast.message} type={toast.type} className="animate-badge-bounce" />}
      </div>
    </PageTransition>
  );
}
