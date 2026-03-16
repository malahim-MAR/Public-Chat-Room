import React from 'react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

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

export const Avatar = ({ src, username, size = 'md', className }) => {
  const sizes = {
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-14 h-14 text-lg",
  };
  
  const initials = username?.substring(0, 2).toUpperCase() || '?';

  return (
    <div className={cn("relative flex shrink-0 overflow-hidden rounded-full bg-surface-elevated items-center justify-center border border-border", sizes[size], className)}>
      {src ? (
        <img src={src} alt={username} className="aspect-square h-full w-full object-cover" />
      ) : (
        <span className="font-medium text-text-secondary">{initials}</span>
      )}
    </div>
  );
};

export const Badge = ({ text, color = 'primary', className }) => {
  const colors = {
    primary: "bg-primary/20 text-primary border-primary/30",
    success: "bg-success/20 text-success border-success/30",
    warning: "bg-warning/20 text-warning border-warning/30",
    danger: "bg-danger/20 text-danger border-danger/30",
    default: "bg-surface-elevated text-text-secondary border-border"
  };

  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2", colors[color], className)}>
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
