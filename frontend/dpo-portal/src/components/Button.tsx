import React from 'react';
import { LucideIcon } from 'lucide-react';
import { WPT_ClickHandler, WPT_ClickEvent } from '../utils/wptHelpers';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'tertiary' | 'danger' | 'error' | 'ghost' | 'success' | 'warning' | 'outline' | 'text';
  size?: 'small' | 'medium' | 'large' | 'sm';
  icon?: LucideIcon | React.ReactElement;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  fullWidth?: boolean;
  capturePerformance?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({
  variant = 'primary',
  size = 'medium',
  icon: Icon,
  iconPosition = 'left',
  loading = false,
  fullWidth = false,
  disabled,
  children,
  className = '',
  onClick,
  capturePerformance = false,
  ...props
}, ref) => {
  const baseClasses = 'inline-flex items-center justify-center font-medium transition-all duration-normal focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed';
  
  const variantClasses = {
    primary: 'bg-primary-600 text-white hover:bg-primary-700 focus:ring-primary-500',
    secondary: 'border-2 border-primary-600 text-primary-600 hover:bg-primary-50 focus:ring-primary-500',
    tertiary: 'text-primary-600 hover:text-primary-700 hover:bg-primary-50 focus:ring-primary-500',
    danger: 'bg-error text-white hover:bg-error-600 focus:ring-error-500',
    error: 'bg-error text-white hover:bg-error-600 focus:ring-error-500', // Alias for danger
    ghost: 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-100 dark:hover:bg-gray-700 focus:ring-gray-300',
    success: 'bg-green-600 text-white hover:bg-green-700 focus:ring-green-500',
    warning: 'bg-yellow-600 text-white hover:bg-yellow-700 focus:ring-yellow-500',
    outline: 'border-2 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-200 hover:border-gray-400 hover:bg-gray-50 dark:hover:bg-gray-700 focus:ring-gray-400',
    text: 'text-gray-700 dark:text-gray-200 hover:text-gray-900 dark:hover:text-gray-100 hover:bg-gray-50 dark:hover:bg-gray-700 focus:ring-gray-300',
  };

  const sizeClasses = {
    small: 'px-3 py-1.5 text-sm rounded-md',
    sm: 'px-3 py-1.5 text-sm rounded-md',
    medium: 'px-4 py-2 text-body rounded-md',
    large: 'px-6 py-3 text-lg rounded-lg',
  };

  const iconSizeClasses = {
    small: 'h-4 w-4',
    sm: 'h-4 w-4',
    medium: 'h-5 w-5',
    large: 'h-6 w-6',
  };

  const iconSpacingClasses = {
    left: {
      small: 'mr-1.5',
      sm: 'mr-1.5',
      medium: 'mr-2',
      large: 'mr-3',
    },
    right: {
      small: 'ml-1.5',
      sm: 'ml-1.5',
      medium: 'ml-2',
      large: 'ml-3',
    },
  };

  const widthClass = fullWidth ? 'w-full' : '';

  const finalClassName = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${widthClass} ${className}`;

  // Use the type-safe click handler to prevent TypeErrors
  const handleClick = onClick 
    ? WPT_ClickHandler(onClick as (event: WPT_ClickEvent) => void, {
        capturePerformanceMetrics: capturePerformance
      })
    : undefined;

  return (
    <button
      ref={ref}
      className={finalClassName}
      disabled={disabled || loading}
      onClick={handleClick}
      {...props}
    >
      {loading ? (
        <svg
          className={`animate-spin ${iconSizeClasses[size]} ${children ? iconSpacingClasses.left[size] : ''}`}
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          role="progressbar"
          aria-live="polite"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          ></circle>
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          ></path>
        </svg>
      ) : (
        Icon && iconPosition === 'left' && (
          React.isValidElement(Icon) ? 
            React.cloneElement(Icon as React.ReactElement<any>, { 
              className: `${iconSizeClasses[size]} ${children ? iconSpacingClasses.left[size] : ''}` 
            }) : 
            <Icon className={`${iconSizeClasses[size]} ${children ? iconSpacingClasses.left[size] : ''}`} />
        )
      )}
      {children}
      {!loading && Icon && iconPosition === 'right' && (
        React.isValidElement(Icon) ? 
          React.cloneElement(Icon as React.ReactElement<any>, { 
            className: `${iconSizeClasses[size]} ${children ? iconSpacingClasses.right[size] : ''}` 
          }) : 
          <Icon className={`${iconSizeClasses[size]} ${children ? iconSpacingClasses.right[size] : ''}`} />
      )}
    </button>
  );
});

Button.displayName = 'Button';

export default Button;