import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const Button = ({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  children,
  ...props
}) => {
  const baseStyles = "inline-flex items-center justify-center rounded-[8px] font-medium transition-all focus:outline-none disabled:opacity-50 disabled:pointer-events-none cursor-pointer";
  
  const variants = {
    primary: "bg-accent text-white hover:bg-accent-hover active:scale-[0.98]",
    secondary: "bg-surface-elevated text-text-primary hover:bg-opacity-80 active:scale-[0.98]",
    ghost: "bg-transparent text-text-secondary hover:bg-surface-elevated hover:text-text-primary",
    danger: "bg-transparent text-danger border border-danger hover:bg-danger/10",
    outline: "bg-transparent border border-border text-text-primary hover:bg-surface active:scale-[0.98]",
  };
  
  const sizes = {
    sm: "h-8 px-3 text-[12px]",
    md: "h-10 px-4 text-[13px]",
    lg: "h-12 px-6 text-[14px]",
  };

  return (
    <button
      className={cn(baseStyles, variants[variant] || variants.primary, sizes[size], className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Spinner size="sm" className="mr-2 border-white/30 border-r-white" />}
      {children}
    </button>
  );
};

export const Input = React.forwardRef(({ label, error, className, ...props }, ref) => {
  return (
    <div className="w-full flex flex-col gap-1.5">
      {label && <label className="text-[12px] font-medium text-text-secondary uppercase tracking-wider">{label}</label>}
      <input
        ref={ref}
        className={cn(
          "flex h-10 w-full rounded-[10px] border border-transparent bg-surface px-4 py-2 text-[14px] text-text-primary",
          "placeholder:text-text-muted focus:outline-none focus:border-accent transition-all",
          "disabled:cursor-not-allowed disabled:opacity-50",
          error && "border-danger focus:border-danger",
          className
        )}
        {...props}
      />
      {error && <span className="text-[12px] text-danger">{error}</span>}
    </div>
  );
});
Input.displayName = 'Input';

export const Avatar = ({ src, username, size = 'md', isOnline = false, className, ...props }) => {
  const sizes = {
    xs: "h-6 w-6 text-[9px]",
    sm: "h-8 w-8 text-[11px]",
    md: "h-10 w-10 text-[13px]",
    lg: "h-16 w-16 text-[18px]",
    xl: "h-24 w-24 text-[24px]"
  };
  
  const initials = username?.slice(0, 2).toUpperCase() || '??';

  return (
    <div className="relative inline-block shrink-0">
      <div className={cn("relative flex overflow-hidden rounded-full bg-surface-elevated items-center justify-center font-semibold text-text-secondary", sizes[size], className)} {...props}>
        {src ? (
          <img src={src} alt={username} className="aspect-square h-full w-full object-cover" />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      {isOnline && (
        <span className="absolute bottom-0 right-0 w-[10px] h-[10px] bg-online rounded-full border-2 border-background z-10" />
      )}
    </div>
  );
};

export const Badge = ({ text, color = 'primary', className, ...props }) => {
  const colors = {
    primary: "bg-accent text-white",
    success: "bg-success text-white",
    warning: "bg-warning text-white",
    danger: "bg-danger text-white",
    default: "bg-surface-elevated text-text-secondary"
  };

  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold", colors[color] || colors.default, className)} {...props}>
      {text}
    </span>
  );
};

export const Spinner = ({ size = 'md', className }) => {
  const sizes = {
    sm: "w-4 h-4 border-[2px]",
    md: "w-6 h-6 border-[2px]",
    lg: "w-10 h-10 border-[3px]",
  };

  return (
    <div
      className={cn("animate-spin rounded-full border-solid border-accent border-r-transparent", sizes[size], className)}
      role="status"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
};

export const Toast = ({ message, type = 'info', className }) => {
  const types = {
    info: { icon: <Info size={16} className="text-accent" /> },
    success: { icon: <CheckCircle size={16} className="text-success" /> },
    error: { icon: <AlertCircle size={16} className="text-danger" /> },
  };

  const t = types[type] || types.info;

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 20 }}
      className={cn(
        "fixed bottom-6 right-6 z-[200] rounded-[10px] bg-surface-elevated border border-border px-4 py-3 flex items-center gap-3 shadow-[0_4px_16px_rgba(0,0,0,0.4)]", 
        className
      )}
    >
      {t.icon}
      <span className="text-[13px] text-text-primary">{message}</span>
    </motion.div>
  );
};

export function Modal({ isOpen, onClose, title, children }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]">
      <div className="absolute inset-0" onClick={onClose} />
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="relative bg-surface-elevated border border-border rounded-[14px] shadow-[0_8px_32px_rgba(0,0,0,0.5)] w-full max-w-[420px] overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h3 className="font-semibold text-text-primary text-[16px]">{title}</h3>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary transition-colors cursor-pointer">
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </motion.div>
    </div>
  );
}

export function Skeleton({ variant = 'text', className = '' }) {
  const base = "animate-shimmer rounded-[4px] bg-surface";
  const styles = {
    text: "h-4 w-full",
    avatar: "w-10 h-10 rounded-full",
    card: "h-40 w-full rounded-[10px]",
    button: "h-10 w-24 rounded-[8px]"
  };
  return <div className={twMerge(base, styles[variant], className)} />;
}

export function PageTransition({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="h-full w-full"
    >
      {children}
    </motion.div>
  );
}

export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
      <div className="text-text-muted mb-4 [&>svg]:w-12 [&>svg]:h-12">
        {icon}
      </div>
      <h3 className="text-[15px] font-medium text-text-secondary mb-2">{title}</h3>
      <p className="text-[14px] text-text-muted max-w-xs mb-8">{description}</p>
      {action}
    </div>
  );
}

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[400px] text-center p-6">
          <div className="text-2xl mb-4 font-bold text-danger">SYSTEM_FAULT</div>
          <p className="text-text-secondary mb-8 text-sm">An unexpected anomaly detected.</p>
          <Button onClick={() => window.location.reload()}>REBOOT SYSTEM</Button>
        </div>
      );
    }
    return this.props.children;
  }
}
