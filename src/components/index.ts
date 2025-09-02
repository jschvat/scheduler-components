/**
 * =============================================================================
 * SCHEDULER COMPONENTS LIBRARY - MAIN EXPORTS
 * =============================================================================
 * 
 * Central export file for the scheduler components library.
 * Provides clean imports for all scheduling components and their types.
 * 
 * Usage:
 * import { Calendar, Timeline, TimelineView } from './components';
 * import type { CalendarProps, TimelineProps } from './components';
 * 
 * @author Generated with Claude Code
 * @version 2.0.0
 */

// Main component exports
export { default as Calendar } from './Calendar';
export { default as Timeline } from './Timeline';
export { default as TimelineView } from './TimelineView';

// Calendar component types
export type { 
  CalendarEvent, 
  CalendarProps, 
  CalendarView,
  Person as CalendarPerson 
} from './Calendar';

// Timeline component types
export type { 
  TimelineEvent, 
  TimelineProps,
  Person as TimelinePerson 
} from './Timeline';

// TimelineView component types
export type {
  TimelineEvent as TimelineViewEvent,
  TimelineViewProps,
  TimelineViewType,
  Person as TimelineViewPerson
} from './TimelineView';