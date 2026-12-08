import React from 'react';

export interface LoadingSpinnerProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: 'small' | 'medium' | 'large' | 'sm' | 'lg';
  color?: 'primary' | 'secondary' | 'white';
  fullscreen?: boolean;
  text?: string;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  size = 'medium',
  color = 'primary',
  fullscreen = false,
  text,
  className = '',
  ...props
}) => {
  const sizeClasses = {
    small: 'h-4 w-4',
    sm: 'h-4 w-4',
    medium: 'h-8 w-8',
    large: 'h-12 w-12',
    lg: 'h-12 w-12',
  };

  const colorClasses = {
    primary: 'text-primary-600',
    secondary: 'text-secondary-600',
    white: 'text-white',
  };

  const spinner = (
    <div className="flex flex-col items-center">
      <svg
        className={`animate-spin ${sizeClasses[size]} ${colorClasses[color]}`}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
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
      {text && (
        <p className={`mt-3 text-sm ${colorClasses[color]}`}>{text}</p>
      )}
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-white dark:bg-gray-800 bg-opacity-90">
        {spinner}
      </div>
    );
  }

  return (
    <div className={`flex items-center justify-center ${className}`} {...props}>
      {spinner}
    </div>
  );
};

export default LoadingSpinner;