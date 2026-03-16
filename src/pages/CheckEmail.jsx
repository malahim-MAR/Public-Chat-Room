import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Mail } from 'lucide-react';

export default function CheckEmail() {
  const location = useLocation();
  const email = location.state?.email || 'your email';

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-[420px] rounded-2xl bg-surface p-8 shadow-xl border border-border text-center">
        <div className="mx-auto mb-6 w-16 h-16 rounded-2xl bg-primary/15 flex items-center justify-center text-primary">
          <Mail size={32} />
        </div>
        <h1 className="font-syne text-2xl font-bold text-text-primary mb-3">Check your email</h1>
        <p className="text-text-secondary mb-2">
          We sent a confirmation link to:
        </p>
        <p className="font-semibold text-primary mb-6">{email}</p>
        <p className="text-text-muted text-sm mb-8">
          Click the link in the email to confirm your account, then come back here to sign in.
        </p>
        <Link
          to="/login"
          className="inline-flex items-center justify-center w-full py-3 rounded-xl bg-primary text-white font-semibold hover:bg-primary-hover transition-colors"
        >
          Go to Sign In
        </Link>
      </div>
    </div>
  );
}
