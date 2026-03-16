import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { supabase } from '../supabase';
import { Eye, EyeOff, Check, X } from 'lucide-react';

function useDebounce(value, delay) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);
    return () => {
      clearTimeout(handler);
    };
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
  
  const [usernameStatus, setUsernameStatus] = useState(null); // 'checking', 'available', 'taken', 'error'
  const debouncedUsername = useDebounce(username, 500);

  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Measure password strength
  const getPasswordStrength = () => {
    if (password.length === 0) return 0;
    if (password.length < 6) return 1;
    let strength = 1;
    if (/[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^A-Za-z0-9]/.test(password)) strength++;
    return Math.min(strength, 4);
  };
  const strength = getPasswordStrength();
  const strengthColors = ['bg-surface-elevated', 'bg-danger', 'bg-warning', 'bg-success', 'bg-primary'];

  // Check username availability
  useEffect(() => {
    async function checkUsername() {
      if (debouncedUsername.length < 3) {
        setUsernameStatus(null);
        return;
      }
      setUsernameStatus('checking');
      const { data, error } = await supabase
        .from('users')
        .select('username')
        .eq('username', debouncedUsername)
        .single();
      
      if (error && error.code === 'PGRST116') {
        // No row found meaning it's available
        setUsernameStatus('available');
      } else if (data) {
        setUsernameStatus('taken');
      } else {
        setUsernameStatus('error');
      }
    }
    checkUsername();
  }, [debouncedUsername]);

  const handleSignup = async (e) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords don't match");
      return;
    }
    if (usernameStatus !== 'available') {
      setError('Please choose an available username');
      return;
    }

    setIsLoading(true);

    // Sign up with Supabase Auth.
    // The DB trigger `on_auth_user_created` will auto-insert into public.users.
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username,          // stored in auth.users.raw_user_meta_data
          display_name: username,
        },
      },
    });

    setIsLoading(false);

    if (authError) {
      setError(authError.message);
      return;
    }

    // If session exists the user is immediately logged in (email confirm disabled).
    // If session is null Supabase sent a confirmation email — let the user know.
    if (authData?.session) {
      navigate('/welcome', { state: { username } });
    } else {
      // Email confirmation required — show a friendly message
      setError(null);
      navigate('/check-email', { state: { email } });
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-[420px] rounded-2xl bg-surface p-8 shadow-xl border border-border">
        <div className="mb-8 text-center">
          <h1 className="font-syne text-3xl font-bold text-primary mb-2">MeetingStrangers</h1>
          <p className="text-text-secondary">Create your account</p>
        </div>

        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-text-muted">Username</label>
            <div className="relative">
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase())}
                className="w-full rounded-lg bg-surface-elevated px-4 py-3 text-text-primary border border-border focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors pr-10"
                placeholder="stranger123"
                required
                minLength={3}
                maxLength={20}
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                {usernameStatus === 'checking' && <span className="animate-pulse w-4 h-4 rounded-full bg-text-muted inline-block" />}
                {usernameStatus === 'available' && <Check size={18} className="text-success" />}
                {usernameStatus === 'taken' && <X size={18} className="text-danger" />}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-text-muted">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg bg-surface-elevated px-4 py-3 text-text-primary border border-border focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors"
              placeholder="you@example.com"
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-text-muted">Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg bg-surface-elevated px-4 py-3 text-text-primary border border-border focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors pr-10"
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {/* Strength Indicator */}
            <div className="mt-2 flex gap-1 h-1.5 w-full rounded-full overflow-hidden bg-surface-elevated">
              {[1, 2, 3, 4].map((s) => (
                <div
                  key={s}
                  className={`flex-1 transition-colors duration-300 ${
                    s <= strength ? strengthColors[strength] : 'bg-transparent'
                  }`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-text-muted">Confirm Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className={`w-full rounded-lg bg-surface-elevated px-4 py-3 text-text-primary border ${
                confirmPassword && confirmPassword !== password ? 'border-danger' : 'border-border'
              } focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary transition-colors`}
              placeholder="••••••••"
              required
            />
          </div>

          {error && <div className="text-danger text-sm text-center">{error}</div>}

          <button
            type="submit"
            disabled={isLoading || usernameStatus !== 'available'}
            className="w-full rounded-lg bg-primary mt-2 py-3 font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            {isLoading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-text-secondary">
          Already have an account?{' '}
          <Link to="/login" className="text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
