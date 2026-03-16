import React from 'react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

// eslint-disable-next-line react-refresh/only-export-components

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
  const baseStyles = "inline-flex items-center justify-center rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-background disabled:opacity-50 disabled:pointer-events-none";
  
  const variants = {
    primary: "bg-primary text-white hover:bg-primary-hover focus:ring-primary",
    ghost: "bg-transparent hover:bg-surface-elevated text-text-primary focus:ring-border",
    danger: "bg-danger text-white hover:bg-danger/90 focus:ring-danger",
  };
  
  const sizes = {
    sm: "h-8 px-3 text-xs",
    md: "h-10 px-4 py-2 text-sm",
    lg: "h-12 px-6 text-base",
  };

  return (
    <button
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Spinner size="sm" className="mr-2" />}
      {children}
    </button>
  );
};

export const Input = React.forwardRef(({ label, error, className, ...props }, ref) => {
  return (
    <div className="w-full flex flex-col gap-1.5 focus-within:z-10">
      {label && <label className="text-sm font-medium text-text-secondary">{label}</label>}
      <input
        ref={ref}
        className={cn(
          "flex h-10 w-full rounded-md border border-border bg-surface px-3 py-2 text-sm text-text-primary",
          "placeholder:text-text-muted focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all",
          "disabled:cursor-not-allowed disabled:opacity-50",
          error && "border-danger focus:ring-danger",
          className
        )}
        {...props}
      />
      {error && <span className="text-xs text-danger">{error}</span>}
    </div>
  );
});
Input.displayName = 'Input';

export const Avatar = ({ src, username, size = 'md', className, ...props }) => {
  const sizes = {
    sm: "h-8 w-8 text-[10px]",
    md: "h-10 w-10 text-xs",
    lg: "h-16 w-16 text-sm",
    xl: "h-32 w-32 text-xl"
  };
  
  const initials = username?.slice(0, 2).toUpperCase() || '??';

  return (
    <div className={cn("relative flex shrink-0 overflow-hidden rounded-full bg-surface-elevated border border-border items-center justify-center", sizes[size], className)} {...props}>
      {src ? (
        <img src={src} alt={username} className="aspect-square h-full w-full object-cover" />
      ) : (
        <span className="font-medium text-text-secondary">{initials}</span>
      )}
    </div>
  );
};

export const Badge = ({ text, color = 'primary', className, ...props }) => {
  const colors = {
    primary: "bg-primary/20 text-primary border-primary/30",
    success: "bg-success/20 text-success border-success/30",
    warning: "bg-warning/20 text-warning border-warning/30",
    danger: "bg-danger/20 text-danger border-danger/30",
    default: "bg-surface-elevated text-text-secondary border-border"
  };

  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2", colors[color] || colors.default, className)} {...props}>
      {text}
    </span>
  );
};

export const Spinner = ({ size = 'md', className }) => {
  const sizes = {
    sm: "w-4 h-4 border-2",
    md: "w-6 h-6 border-2",
  };

  return (
    <div
      className={cn("animate-spin rounded-full border-solid border-current border-r-transparent text-text-muted motion-reduce:animate-[spin_1.5s_linear_infinite]", sizes[size], className)}
      role="status"
    >
      <span className="sr-only">Loading...</span>
    </div>
  );
};

export const Toast = ({ message, type = 'info', className }) => {
  const types = {
    info: "bg-surface-elevated border-border text-text-primary",
    success: "bg-success/10 border-success/30 text-success",
    error: "bg-danger/10 border-danger/30 text-danger",
  };

  return (
    <div className={cn("fixed bottom-4 right-4 z-50 rounded-lg border px-4 py-3 shadow-lg flex items-center gap-3", types[type], className)}>
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
};

// ─── Modal ────────────────────────────────────────────────────────────────────
export function Modal({ isOpen, onClose, title, children }) {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="absolute inset-0" onClick={onClose} />
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative bg-surface border border-border rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h3 className="font-syne font-bold text-text-primary text-lg">{title}</h3>
          <button onClick={onClose} className="text-text-muted hover:text-text-primary transition-colors">
            <X size={20} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </motion.div>
    </div>
  );
}

// ─── Skeleton ───────────────────────────────────────────────────────────────
export function Skeleton({ variant = 'text', className = '' }) {
  const base = "animate-shimmer rounded bg-surface-elevated";
  const styles = {
    text: "h-3.5 w-full",
    avatar: "w-10 h-10 rounded-full",
    card: "h-40 w-full rounded-2xl",
    button: "h-10 w-24 rounded-lg"
  };
  return <div className={twMerge(base, styles[variant], className)} />;
}

// ─── PageTransition ──────────────────────────────────────────────────────────
export function PageTransition({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className="h-full w-full"
    >
      {children}
    </motion.div>
  );
}

// ─── EmptyState ──────────────────────────────────────────────────────────────
export function EmptyState({ icon, title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="w-20 h-20 bg-surface-elevated rounded-3xl flex items-center justify-center text-4xl mb-6 shadow-inner">
        {icon}
      </div>
      <h3 className="font-syne text-xl font-bold text-text-primary mb-2">{title}</h3>
      <p className="text-text-secondary text-sm max-w-xs mb-8">{description}</p>
      {action}
    </div>
  );
}

// ─── ErrorBoundary ──────────────────────────────────────────────────────────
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
          <div className="text-6xl mb-6">😕</div>
          <h2 className="text-2xl font-bold text-text-primary mb-2">Something went wrong</h2>
          <p className="text-text-secondary mb-8">An unexpected error occurred. Don't worry, it's not you.</p>
          <Button onClick={() => window.location.reload()}>Reload Page</Button>
        </div>
      );
    }
    return this.props.children;
  }
}

