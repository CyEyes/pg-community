import React from 'react';
import { X, LucideIcon } from 'lucide-react';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'error' | 'danger' | 'info' | 'subtle';
  size?: 'small' | 'medium';
  dot?: boolean;
  icon?: LucideIcon;
  removable?: boolean;
  onRemove?: () => void;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  size = 'medium',
  dot = false,
  icon: Icon,
  removable = false,
  onRemove,
  children,
  className = '',
  ...props
}) => {
  const baseClasses = 'inline-flex items-center font-medium rounded-full gap-1';

  const variantClasses = {
    default: 'bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-100',
    primary: 'bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-100',
    secondary: 'bg-secondary-100 text-secondary-800 dark:bg-secondary-900 dark:text-secondary-100',
    success: 'bg-success-100 text-success-800 dark:bg-success-900 dark:text-success-100',
    warning: 'bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-100',
    error: 'bg-error-100 text-error-800 dark:bg-error-900 dark:text-error-100',
    danger: 'bg-error-100 text-error-800 dark:bg-error-900 dark:text-error-100', // Alias for error
    info: 'bg-info-100 text-info-800 dark:bg-info-900 dark:text-info-100',
    subtle: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100',
  };

  const sizeClasses = {
    small: 'px-2 py-0.5 text-xs',
    medium: 'px-2.5 py-0.5 text-sm',
  };

  const dotSize = size === 'small' ? 'h-1.5 w-1.5' : 'h-2 w-2';
  const iconSize = size === 'small' ? 'h-3 w-3' : 'h-4 w-4';

  const finalClassName = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

  return (
    <span className={finalClassName} {...props}>
      {dot && (
        <span className={`${dotSize} rounded-full bg-current`} />
      )}
      {Icon && (
        <Icon className={iconSize} />
      )}
      {children}
      {removable && onRemove && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="ml-0.5 inline-flex items-center justify-center rounded-full hover:bg-black/10 dark:hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-current transition-colors"
          aria-label="Remove"
        >
          <X className={iconSize} />
        </button>
      )}
    </span>
  );
};

export default Badge;