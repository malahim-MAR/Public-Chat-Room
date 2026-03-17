import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { Eye, EyeOff, Check, X, UserPlus } from 'lucide-react';
import { Button, Input } from '../components/ui';

function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => { setDebouncedValue(value); }, delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export default function Signup() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState(null);
  const debouncedUsername = useDebounce(username, 500);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    async function checkUsername() {
      if (debouncedUsername.length < 3) { setUsernameStatus(null); return; }
      setUsernameStatus('checking');
      const { data, error } = await supabase.from('users').select('username').eq('username', debouncedUsername.toLowerCase()).limit(1);
      if (error) setUsernameStatus('available');
      else if (data && data.length > 0) setUsernameStatus('taken');
      else setUsernameStatus('available');
    }
    checkUsername();
  }, [debouncedUsername]);

  const handleSignup = async (e) => {
    e.preventDefault();
    if (password !== confirmPassword) { setError("Passwords do not match"); return; }
    if (usernameStatus !== 'available') { setError("Username is unavailable"); return; }
    setIsLoading(true);
    setError(null);

    const { data: authData, error: authError } = await supabase.auth.signUp({
      email, password, options: { data: { username } }
    });

    if (authError) { setError(authError.message); setIsLoading(false); return; }

    const { error: profileError } = await supabase.from('users').insert({
      id: authData.user.id, username: username.toLowerCase(), display_name: username, role: 'user'
    });

    if (authData?.session) navigate('/welcome', { state: { username } });
    else navigate('/check-email', { state: { email } });
    setIsLoading(false);
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center p-6 bg-background">
      <div className="w-full max-w-[400px] space-y-10">
        
        <div className="text-center space-y-2">
          <div className="font-jakarta font-bold text-[24px] text-text-primary">
            MeetingStrangers
          </div>
          <p className="text-text-secondary text-[15px]">Create your network identity.</p>
        </div>

        <form onSubmit={handleSignup} className="space-y-6">
          <div className="space-y-4">
             <div className="relative">
                <Input 
                  label="Username" 
                  value={username} 
                  onChange={(e) => setUsername(e.target.value.toLowerCase())} 
                  placeholder="stranger123"
                  required 
                />
                <div className="absolute right-3 top-[38px]">
                   {usernameStatus === 'checking' && <span className="animate-pulse w-2 h-2 rounded-full bg-accent inline-block" />}
                   {usernameStatus === 'available' && <Check size={16} className="text-success" />}
                   {usernameStatus === 'taken' && <X size={16} className="text-danger" />}
                </div>
             </div>
             <Input 
               label="Email" 
               type="email" 
               value={email} 
               onChange={(e) => setEmail(e.target.value)} 
               placeholder="name@example.com"
               required 
             />
             <div className="relative">
                <Input 
                  label="Password" 
                  type={showPassword ? 'text' : 'password'} 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  placeholder="••••••••"
                  required 
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-[38px] text-text-muted hover:text-text-primary">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
             </div>
             <Input 
               label="Confirm Password" 
               type="password" 
               value={confirmPassword} 
               onChange={(e) => setConfirmPassword(e.target.value)} 
               placeholder="••••••••"
               required 
             />
          </div>

          {error && <div className="text-danger text-[13px] font-medium text-center bg-danger/10 p-3 rounded-lg border border-danger/20">{error}</div>}

          <Button type="submit" disabled={isLoading} className="w-full h-11 font-semibold rounded-full">
            {isLoading ? 'Creating Account...' : 'Sign Up'}
          </Button>
        </form>

        <p className="text-center text-[14px] text-text-secondary">
          Already have an account?{' '}
          <Link to="/login" className="text-accent font-semibold hover:underline">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
