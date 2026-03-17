import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Mail, Shield } from 'lucide-react';
import { Button, PageTransition } from '../components/ui';

export default function CheckEmail() {
  const location = useLocation();
  const email = location.state?.email || 'your email';

  return (
    <PageTransition>
      <div className="flex min-h-[100dvh] items-center justify-center p-6 bg-background font-inter">
        <div className="w-full max-w-[400px] text-center space-y-10">
          
          <div className="space-y-6">
            <div className="w-20 h-20 bg-accent-light text-accent rounded-full mx-auto flex items-center justify-center shadow-sm">
              <Mail size={36} />
            </div>
            
            <div className="space-y-2">
              <h1 className="text-[28px] font-bold text-text-primary tracking-tight">
                Verify your account
              </h1>
              <p className="text-[15px] text-text-secondary leading-relaxed">
                We've sent a verification link to your email address. Please click it to finalize your registration.
              </p>
            </div>

            <div className="bg-surface border border-border rounded-xl p-3 inline-block">
               <span className="text-[14px] font-semibold text-accent">{email}</span>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-border">
             <p className="text-[13px] text-text-muted">
               Can't find the email? Check your spam folder or try logging in to resend.
             </p>
             <Link to="/login" className="block">
                <Button className="w-full h-11 rounded-full font-bold">
                  Return to login
                </Button>
             </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
