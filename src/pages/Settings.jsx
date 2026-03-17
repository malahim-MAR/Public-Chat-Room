import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../supabase';
import { useAuthStore } from '../store/store';
import { 
  User, Bell, Shield, Palette, Save, 
  Trash2, LogOut, Camera, Lock, ChevronRight, Check
} from 'lucide-react';
import { Button, Avatar, Spinner, Toast, PageTransition, Input } from '../components/ui';
import { motion, AnimatePresence } from 'framer-motion';
import { useNSFWSettings } from '../hooks/useNSFWSettings';

function SettingRow({ label, children, description, danger }) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-border group hover:bg-surface/30 transition-colors px-2 rounded-lg">
      <div className="flex flex-col gap-0.5">
        <span className={cn("text-[14px] font-medium", danger ? "text-danger" : "text-text-primary")}>{label}</span>
        {description && <span className="text-[12px] text-text-muted">{description}</span>}
      </div>
      <div className="flex items-center gap-3">
        {children}
      </div>
    </div>
  );
}

function Toggle({ checked, onChange, disabled }) {
  return (
    <label className="relative inline-flex items-center cursor-pointer">
      <input 
        type="checkbox" 
        className="sr-only peer" 
        checked={checked} 
        onChange={e => onChange(e.target.checked)} 
        disabled={disabled}
      />
      <div className="w-11 h-6 bg-surface-elevated peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-text-muted peer-checked:after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-accent shadow-inner"></div>
    </label>
  );
}

export default function Settings() {
  const { user, profile, logout, setProfile } = useAuthStore();
  const queryClient = useQueryClient();
  const location = useLocation();
  const navigate = useNavigate();
  const [toast, setToast] = useState(null);
  const [formData, setFormData] = useState({
    display_name: profile?.display_name || '',
    bio: profile?.bio || '',
    avatar_url: profile?.avatar_url || ''
  });

  const { verifyAge, toggleNSFW } = useNSFWSettings();
  const [dob, setDob] = useState({ year: '', month: '', day: '' });
  const [showNSFWConfirm, setShowNSFWConfirm] = useState(false);
  const [uploading, setUploading] = useState(false);

  const activeTab = location.hash.replace('#', '') || 'profile';

  const updateProfile = useMutation({
    mutationFn: async (data) => {
      const { error } = await supabase.from('users').update(data).eq('id', user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['profile', profile?.username]);
      setToast({ type: 'success', message: 'Settings saved.' });
    }
  });

  const handleAvatarUpload = async (event) => {
    try {
      setUploading(true);
      const file = event.target.files[0];
      if (!file) return;
      const fileExt = file.name.split('.').pop();
      const filePath = `${user.id}-${Math.random()}.${fileExt}`;
      const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file);
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
      setFormData(prev => ({ ...prev, avatar_url: publicUrl }));
      updateProfile.mutate({ avatar_url: publicUrl });
    } catch (error) {
      setToast({ type: 'error', message: error.message });
    } finally {
      setUploading(false);
    }
  };

  return (
    <PageTransition>
      <div className="h-full w-full bg-background flex flex-col overflow-y-auto pb-10">
        <div className="max-w-2xl mx-auto w-full px-6 py-10 space-y-10">
           
           {/* Section Header */}
           <div className="space-y-1 border-b border-border pb-6">
              <h1 className="text-[20px] font-bold text-text-primary capitalize">{activeTab} Settings</h1>
              <p className="text-[14px] text-text-secondary">Configure your experience on the grid.</p>
           </div>

           <AnimatePresence mode="wait">
             <motion.div 
               key={activeTab}
               initial={{ opacity: 0, x: 10 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: -10 }}
               transition={{ duration: 0.15 }}
               className="space-y-6"
             >
                {activeTab === 'profile' && (
                  <div className="space-y-8">
                     <div className="flex items-center gap-6">
                        <div className="relative group">
                           <Avatar src={formData.avatar_url} username={profile?.username} size="xl" className="w-20 h-20 border border-border" />
                           <label className="absolute -bottom-1 -right-1 p-1.5 bg-accent text-white rounded-full border-2 border-background cursor-pointer hover:bg-accent-hover transition-colors shadow-sm">
                              {uploading ? <Spinner size="sm" /> : <Camera size={14} />}
                              <input type="file" className="hidden" accept="image/*" onChange={handleAvatarUpload} disabled={uploading} />
                           </label>
                        </div>
                        <div className="space-y-1">
                           <h3 className="text-[16px] font-semibold text-text-primary">Profile Photo</h3>
                           <p className="text-[13px] text-text-muted">Personalize your avatar for the grid.</p>
                        </div>
                     </div>

                     <div className="space-y-4">
                        <Input 
                          label="Display Name" 
                          value={formData.display_name} 
                          onChange={e => setFormData({...formData, display_name: e.target.value})} 
                        />
                        <div className="space-y-1.5">
                           <label className="text-[12px] font-medium text-text-secondary uppercase tracking-wider">Bio</label>
                           <textarea 
                             rows={3}
                             value={formData.bio}
                             onChange={e => setFormData({...formData, bio: e.target.value})}
                             className="w-full bg-surface border border-transparent focus:border-accent rounded-[10px] p-3 text-[14px] text-text-primary placeholder:text-text-muted focus:outline-none transition-all resize-none"
                             placeholder="Tell us about yourself..."
                           />
                        </div>
                        <Button onClick={() => updateProfile.mutate(formData)} loading={updateProfile.isPending} className="w-full h-11">Save Profile</Button>
                     </div>
                  </div>
                )}

                {activeTab === 'account' && (
                  <div className="space-y-2">
                     <SettingRow label="Email Address" description={user?.email}>
                        <Check size={16} className="text-success" />
                     </SettingRow>
                     <SettingRow label="Change Password">
                        <Button variant="ghost" size="sm">Update</Button>
                     </SettingRow>
                     <SettingRow label="Two-Factor Authentication" description="Secure your identity module.">
                        <Toggle checked={false} onChange={() => {}} />
                     </SettingRow>
                     <div className="pt-8">
                        <Button variant="danger" className="w-full h-11" onClick={logout}>Sign Out</Button>
                     </div>
                  </div>
                )}

                {activeTab === 'notifications' && (
                   <div className="space-y-2">
                      <SettingRow label="Push Notifications" description="Receive alerts in the browser.">
                         <Toggle checked={true} onChange={() => {}} />
                      </SettingRow>
                      <SettingRow label="Direct Messages">
                         <Toggle checked={true} onChange={() => {}} />
                      </SettingRow>
                      <SettingRow label="Strangers Connected">
                         <Toggle checked={true} onChange={() => {}} />
                      </SettingRow>
                   </div>
                )}

                {activeTab === 'content' && (
                   <div className="space-y-6">
                      <div className="space-y-2">
                        <h3 className="text-[13px] font-semibold text-text-muted uppercase tracking-wider px-2">Restricted Zones</h3>
                        
                        {!profile?.is_adult_verified ? (
                           <div className="bg-surface border border-border rounded-[12px] p-6 space-y-6">
                              <div className="space-y-2">
                                <h4 className="font-semibold text-[15px]">Age Verification</h4>
                                <p className="text-[13px] text-text-secondary leading-relaxed">
                                  Access to 18+ communities requires identity verification. Enter your date of birth.
                                </p>
                              </div>
                              <div className="flex gap-4">
                                <input type="number" placeholder="YYYY" value={dob.year} onChange={e=>setDob({...dob, year:e.target.value})} className="w-20 h-10 bg-background border border-border rounded-lg text-center" />
                                <input type="number" placeholder="MM" value={dob.month} onChange={e=>setDob({...dob, month:e.target.value})} className="w-16 h-10 bg-background border border-border rounded-lg text-center" />
                                <input type="number" placeholder="DD" value={dob.day} onChange={e=>setDob({...dob, day:e.target.value})} className="w-16 h-10 bg-background border border-border rounded-lg text-center" />
                              </div>
                              <Button 
                                className="w-full h-10" 
                                loading={verifyAge.isPending}
                                onClick={() => {
                                  const d = new Date(`${dob.year}-${dob.month}-${dob.day}`);
                                  verifyAge.mutate(d, { onSuccess:() => setToast({type:'success', message:'Verified.'})});
                                }}
                              >
                                Verify Identity
                              </Button>
                           </div>
                        ) : (
                           <SettingRow label="NSFW Mode (18+)" description="Enables restricted content and rooms.">
                              <Toggle 
                                checked={profile?.nsfw_enabled} 
                                onChange={(val) => {
                                  if(val) setShowNSFWConfirm(true);
                                  else toggleNSFW.mutate(false);
                                }} 
                              />
                           </SettingRow>
                        )}
                      </div>
                   </div>
                )}

                {activeTab === 'danger' && (
                  <div className="space-y-2">
                     <p className="text-[13px] text-text-secondary px-2 mb-4">Critical actions that cannot be undone.</p>
                     <SettingRow label="Clear Search History" danger>
                        <Button variant="ghost" size="sm">Clear</Button>
                     </SettingRow>
                     <SettingRow label="Delete Account" description="Permanently wipe your data from the grid." danger>
                        <Button variant="danger" size="sm">Delete</Button>
                     </SettingRow>
                  </div>
                )}
             </motion.div>
           </AnimatePresence>

        </div>

        {showNSFWConfirm && (
           <Modal isOpen={true} onClose={() => setShowNSFWConfirm(false)} title="Confirm 18+ Mode">
              <div className="space-y-6">
                 <p className="text-[14px] text-text-secondary">
                   By enabling NSFW mode, you agree to access restricted 18+ content and communities.
                 </p>
                 <div className="flex gap-3">
                   <Button variant="ghost" className="flex-1" onClick={() => setShowNSFWConfirm(false)}>Cancel</Button>
                   <Button className="flex-1" onClick={() => { toggleNSFW.mutate(true); setShowNSFWConfirm(false); }}>Enable</Button>
                 </div>
              </div>
           </Modal>
        )}

        {toast && <Toast message={toast.message} type={toast.type} />}
      </div>
    </PageTransition>
  );
}

function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
