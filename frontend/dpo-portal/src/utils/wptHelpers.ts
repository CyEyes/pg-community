import React from 'react';

// Type-safe click handler for Web Performance Testing (WPT)
// This helps prevent TypeErrors by properly typing event handlers
export type WPT_ClickEvent = 
  | React.MouseEvent<HTMLElement, MouseEvent> 
  | React.KeyboardEvent<HTMLElement>
  | null;

export interface WPT_ClickHandlerOptions {
  preventDefaultOnEnter?: boolean;
  stopPropagation?: boolean;
  capturePerformanceMetrics?: boolean;
}

/**
 * Helper function to create type-safe click handlers for web performance testing
 * This addresses TypeError issues by properly handling both mouse and keyboard events
 */
export const WPT_ClickHandler = (
  handler: (event: WPT_ClickEvent) => void,
  options: WPT_ClickHandlerOptions = {}
) => {
  const { 
    preventDefaultOnEnter = true,
    stopPropagation = false,
    capturePerformanceMetrics = false
  } = options;

  // Handle performance metrics if enabled
  const captureMetrics = () => {
    if (capturePerformanceMetrics && typeof window !== 'undefined' && window.performance) {
      // Check if performance timing exists
      const now = performance.now ? performance.now() : 0;
      let timeOrigin = 0;
      
      // Handle different browser implementations safely
      if (performance.timeOrigin) {
        timeOrigin = performance.timeOrigin;
      } else if (performance.timing && performance.timing.navigationStart) {
        timeOrigin = performance.timing.navigationStart;
      }
      
      // Log time from navigation start (safely)
      console.debug('WPT click metrics:', {
        timeFromNavigationStart: now,
        timeFromPageLoad: now - timeOrigin
      });
      
      // Safely capture current performance marks
      if (performance.getEntriesByType) {
        try {
          const marks = performance.getEntriesByType('mark');
          if (marks && marks.length > 0) {
            console.debug('Performance marks at click time:', marks);
          }
        } catch (e) {
          // Ignore errors with performance API
        }
      }
    }
  };

  // Return a wrapped handler that handles both mouse and keyboard events safely
  return (event: WPT_ClickEvent) => {
    // Prevent TypeError by type-checking the event
    if (!event) {
      console.warn('WPT_ClickHandler received undefined event');
      return;
    }

    // Handle keyboard events (Enter key press acts as click)
    if (event && 'key' in event && event.key === 'Enter' && preventDefaultOnEnter) {
      event.preventDefault();
    }

    // Stop propagation if configured
    if (event && stopPropagation) {
      event.stopPropagation();
    }

    // Capture performance metrics (safely)
    if (capturePerformanceMetrics) {
      try {
        captureMetrics();
      } catch (e) {
        console.debug('Error capturing metrics:', e);
      }
    }

    // Execute the original handler — supports both sync and async handlers.
    // The previous version did not `await` async handlers, so Promise
    // rejections bypassed the catch entirely. It also silently swallowed
    // TypeErrors, which made the Submit button appear to "do nothing"
    // when handleSubmit threw before its first await.
    try {
      const result: unknown = handler(event);
      // If handler returns a Promise (async onClick), propagate rejections
      // so React's error boundary or the console can report them.
      if (result && typeof (result as any).catch === 'function') {
        (result as any).catch((err: unknown) => {
          console.error('Async error in WPT_ClickHandler:', err);
        });
      }
    } catch (error) {
      console.error('Error in WPT_ClickHandler:', error);
      throw error; // always re-throw — never swallow
    }
  };
};

/**
 * Helper function to add web performance marks around click handlers
 * This helps measure click handler performance
 */
export const withPerformanceTracking = (
  name: string,
  handler: (event: WPT_ClickEvent) => void
) => {
  return (event: WPT_ClickEvent) => {
    if (typeof window !== 'undefined' && window.performance && performance.mark) {
      try {
        performance.mark(`${name}_start`);
      } catch (e) {
        // Ignore performance API errors
      }
    }
    
    try {
      handler(event);
    } finally {
      if (typeof window !== 'undefined' && window.performance && performance.mark) {
        try {
          performance.mark(`${name}_end`);
          
          if (performance.measure) {
            performance.measure(
              `${name}_duration`, 
              `${name}_start`, 
              `${name}_end`
            );
          }
        } catch (e) {
          console.debug('Performance measurement error:', e);
        }
      }
    }
  };
};