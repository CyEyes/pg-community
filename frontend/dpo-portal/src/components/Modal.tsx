import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { Button } from './Button';
import { createFocusTrap, announceToScreenReader } from '../utils/accessibilityUI';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  size?: 'small' | 'medium' | 'large' | 'xl' | '2xl' | 'fullscreen' | 'full' | 'lg' | 'sm';
  children: React.ReactNode;
  footer?: React.ReactNode;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  role?: 'dialog' | 'alertdialog';
  ariaLabel?: string;
  ariaDescribedBy?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  size = 'medium',
  children,
  footer,
  closeOnBackdrop = true,
  closeOnEscape = true,
  role = 'dialog',
  ariaLabel,
  ariaDescribedBy,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const modalId = useRef(`modal-${Math.random().toString(36).substr(2, 9)}`).current;
  const titleId = `${modalId}-title`;
  const descId = `${modalId}-description`;

  // Track previous isOpen state to detect actual close
  const wasOpenRef = useRef(false);

  // Store onClose in ref to avoid re-running effect when it changes
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (isOpen) {
      // Store the currently focused element
      previousActiveElement.current = document.activeElement as HTMLElement;

      // Announce modal opening to screen readers (only on first open)
      if (!wasOpenRef.current) {
        announceToScreenReader(`${title || 'Dialog'} opened`);
      }
      wasOpenRef.current = true;

      // Set up focus trap
      let removeFocusTrap: (() => void) | undefined;

      setTimeout(() => {
        if (modalRef.current) {
          removeFocusTrap = createFocusTrap(modalRef.current);
        }
      }, 100);

      // Handle escape key
      const handleEscape = (event: KeyboardEvent) => {
        if (closeOnEscape && event.key === 'Escape') {
          onCloseRef.current();
        }
      };

      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';

      return () => {
        document.removeEventListener('keydown', handleEscape);
        document.body.style.overflow = '';
        removeFocusTrap?.();

        // Restore focus to previous element
        if (previousActiveElement.current) {
          previousActiveElement.current.focus();
        }
      };
    } else if (wasOpenRef.current) {
      // Modal just closed (was open, now closed)
      wasOpenRef.current = false;
      announceToScreenReader(`${title || 'Dialog'} closed`);
    }
  }, [isOpen, closeOnEscape, title]);

  if (!isOpen) return null;

  const sizeClasses = {
    small: 'w-full max-w-[calc(100vw-2rem)] sm:max-w-sm',
    sm: 'w-full max-w-[calc(100vw-2rem)] sm:max-w-sm',
    medium: 'w-full max-w-[calc(100vw-2rem)] sm:max-w-lg',
    large: 'w-full max-w-[calc(100vw-2rem)] sm:max-w-2xl md:max-w-4xl lg:max-w-6xl',
    lg: 'w-full max-w-[calc(100vw-2rem)] sm:max-w-2xl md:max-w-4xl lg:max-w-6xl',
    xl: 'w-full max-w-[calc(100vw-2rem)] sm:max-w-2xl md:max-w-3xl lg:max-w-5xl',
    '2xl': 'w-full max-w-[calc(100vw-2rem)] sm:max-w-3xl md:max-w-5xl lg:max-w-7xl',
    fullscreen: 'w-full max-w-full h-full',
    full: 'w-full max-w-full h-full',
  };

  const handleBackdropClick = (event: React.MouseEvent<HTMLDivElement>) => {
    event.preventDefault(); // Prevent any form submissions
    if (closeOnBackdrop && event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto"
      aria-labelledby={title ? titleId : ariaLabel}
      aria-describedby={ariaDescribedBy || descId}
      role={role}
      aria-modal="true"
    >
      <div className="flex min-h-screen items-end justify-center px-3 pt-3 pb-16 text-center sm:items-center sm:p-4">
        {/* Backdrop */}
        <div
          className="fixed inset-0 bg-neutral-900 bg-opacity-75 transition-opacity animate-fade-in"
          aria-hidden="true"
          onClick={handleBackdropClick}
        />

        {/* Modal panel */}
        <div
          ref={modalRef}
          className={`relative inline-block transform overflow-hidden rounded-lg bg-white dark:bg-gray-800 text-left shadow-xl transition-all animate-slide-up max-h-[90vh] overflow-y-auto ${sizeClasses[size]}`}
        >
          {/* Header */}
          {title && (
            <div className="flex items-center justify-between border-b border-neutral-200 dark:border-gray-700 px-4 py-3 sm:px-6 sm:py-4 sticky top-0 bg-white dark:bg-gray-800 z-10">
              <h3 className="text-base sm:text-lg font-semibold text-neutral-900 dark:text-gray-100 pr-4 break-words" id={titleId}>
                {title}
              </h3>
              <button
                onClick={onClose}
                className="flex-shrink-0 rounded-lg p-1 text-neutral-400 dark:text-gray-400 hover:bg-neutral-100 dark:hover:bg-gray-700 hover:text-neutral-600 dark:hover:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 dark:focus:ring-offset-gray-800"
                aria-label="Close dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          )}

          {/* Content */}
          <div className="px-4 py-3 sm:px-6 sm:py-4" id={descId}>
            {children}
          </div>

          {/* Footer */}
          {footer && (
            <div className="border-t border-neutral-200 dark:border-gray-700 px-4 py-3 sm:px-6 sm:py-4 sticky bottom-0 bg-white dark:bg-gray-800 z-10">
              {footer}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const ModalHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => {
  return (
    <div className={`mb-4 ${className}`} {...props}>
      {children}
    </div>
  );
};

export const ModalBody: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => {
  return (
    <div className={`mb-4 ${className}`} {...props}>
      {children}
    </div>
  );
};

export const ModalFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  children,
  className = '',
  ...props
}) => {
  return (
    <div className={`flex justify-end space-x-3 ${className}`} {...props}>
      {children}
    </div>
  );
};

export default Modal;