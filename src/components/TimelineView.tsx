/**
 * TimelineView Component
 * 
 * A comprehensive horizontal timeline component for scheduling and resource management.
 * Features advanced drag & drop functionality, threshold-based movement, fractional positioning,
 * holiday integration, and multi-person scheduling capabilities.
 * 
 * Key Features:
 * - Horizontal timeline layout with time slots
 * - Drag & drop events with threshold locking behavior
 * - Fractional positioning within time slots for precise timing
 * - Positive stops with configurable intervals (5, 10, 15, 20, 30 min)
 * - Holiday integration with visual indicators
 * - Multi-person/employee scheduling support
 * - Responsive design with Bootstrap components
 * - Real-time event manipulation and validation
 * 
 * @author Generated with Claude Code
 * @version 2.0.0
 */

import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import { Card, Row, Col, Button, ButtonGroup } from 'react-bootstrap';
import { Holiday, isUSHoliday } from '../utils/holidays';

/**
 * =============================================================================
 * INTERFACE DEFINITIONS
 * =============================================================================
 */

/**
 * Employee interface - represents a person who can be scheduled
 * Supports both new employee-focused data and legacy person data
 */
export interface Employee {
  id: string;
  name: string;
  email?: string;
  department?: string;
  position?: string;
  color?: string; // Display color for events and avatar
  avatar?: string;
  hourlyRate?: number;
  maxHoursPerWeek?: number;
  workingDays?: number[]; // 0-6 (Sunday-Saturday) - which days employee works
  role?: string; // Legacy support for backward compatibility
}

/**
 * Shift types for categorizing different kinds of scheduled time
 */
export type ShiftType = 'work' | 'vacation' | 'sick_leave' | 'personal_day' | 'training' | 'meeting' | 'break';

/**
 * Shift interface - represents a scheduled time period for an employee
 * Modern replacement for TimelineEvent with better typing and employee focus
 */
export interface Shift {
  id: string;
  employeeId: string;
  type: ShiftType;
  title: string;
  description?: string;
  startTime: Date; // Exact start time with fractional positioning support
  endTime: Date; // Exact end time with fractional positioning support
  allDay?: boolean; // Whether this is an all-day event
  approved?: boolean; // Approval status for scheduling workflows
  hourlyRate?: number; // Override rate for this specific shift
  breakTime?: number; // Break time in minutes
  location?: string; // Physical or virtual location
  notes?: string; // Additional notes or comments
}

/**
 * Legacy interfaces for backward compatibility with existing codebases
 * These interfaces maintain API compatibility while supporting new features
 */
export interface Person extends Employee {}

export interface TimelineEvent extends Omit<Shift, 'employeeId' | 'type'> {
  personId?: string; // Legacy support - maps to employeeId
  employeeId?: string; // Optional for backward compatibility
  type?: ShiftType; // Optional for backward compatibility
  color?: string; // Legacy support - use employee.color instead
  category?: string; // Legacy support - maps to type
}

/**
 * Timeline view types - determines the time range and granularity displayed
 */
export type TimelineViewType = 'day' | 'week' | 'workWeek' | 'month';

/**
 * Main component props interface
 * Supports both controlled and uncontrolled usage patterns
 * Extensive customization options for appearance and behavior
 */
export interface TimelineViewProps {
  // Data props (controlled vs uncontrolled) - New employee-focused
  shifts?: Shift[]; // External shifts (controlled mode)
  initialShifts?: Shift[]; // Initial shifts (uncontrolled mode)  
  employees?: Employee[]; // External employees
  initialEmployees?: Employee[]; // Initial employees (uncontrolled mode)
  
  // Legacy support
  events?: TimelineEvent[]; // External events (controlled mode)
  initialEvents?: TimelineEvent[]; // Initial events (uncontrolled mode)
  people?: Person[]; // External people
  initialPeople?: Person[]; // Initial people (uncontrolled mode)
  
  // Event callbacks
  onEventClick?: (event: TimelineEvent) => void;
  onTimeSlotClick?: (date: Date, personId: string) => void;
  onEventResize?: (event: TimelineEvent, newStartTime: Date, newEndTime: Date) => void;
  onEventMove?: (event: TimelineEvent, newStartTime: Date, newEndTime: Date) => void;
  onEventAdd?: (event: TimelineEvent) => void;
  onEventsChange?: (events: TimelineEvent[]) => void; // Notify of internal changes
  
  // UI customization
  className?: string;
  viewType?: TimelineViewType; // Controlled view type
  initialViewType?: TimelineViewType; // Initial view type (uncontrolled mode)
  onViewTypeChange?: (viewType: TimelineViewType) => void;
  currentDate?: Date; // Controlled date
  initialDate?: Date; // Initial date (uncontrolled mode)
  onDateChange?: (date: Date) => void;
  
  // Timeline configuration
  timeSlotDuration?: number; // minutes - display time slots
  fineAdjustmentStep?: number; // minutes - keyboard arrow step
  showTimeHeader?: boolean;
  showAllDay?: boolean;
  workingHours?: { start: number; end: number };
  timeFormat?: '12h' | '24h';
  rowHeight?: number;
  enableEventDrag?: boolean;
  enableEventResize?: boolean;
  defaultStartHour?: number; // Hour to scroll to initially (0-23)
  
  // Snapping configuration
  enableSnapping?: boolean; // Enable/disable snapping (default: true)
  snapInterval?: number; // Custom snap interval in minutes (overrides automatic calculation)
  snapToTimeSlots?: boolean; // Snap to time slot boundaries (default: true)
  positiveStops?: boolean; // Enable positive stops - snap to predefined intervals (default: false)
  positiveStopInterval?: number; // Positive stop interval in minutes (default: auto-calculated)
  
  // Built-in control visibility
  showViewTypeControl?: boolean; // Show view type buttons (default: true)
  showTimeSlotControl?: boolean; // Show time slot duration dropdown (default: true)
  
  // Built-in control callbacks
  onTimeSlotDurationChange?: (duration: number) => void;
  
  // Holiday support
  showHolidays?: boolean; // Show holiday indicators (default: true)
  holidayCategories?: Holiday['category'][]; // Which categories to show (default: ['federal'])
  onHolidayClick?: (holiday: Holiday) => void;
  
  // Store hours limitations
  storeHours?: {
    openTime: string; // Format: "HH:mm" (24-hour)
    closeTime: string; // Format: "HH:mm" (24-hour)
    daysOfWeek?: number[]; // 0-6 (Sunday-Saturday), defaults to [1,2,3,4,5,6] (Mon-Sat)
    closedDays?: Date[]; // Specific dates when store is closed
    holidays?: Date[]; // Holiday dates when store is closed
  };
  enforceStoreHours?: boolean; // Whether to prevent scheduling outside store hours
  
  // Duration badge configuration
  showDurationBadge?: boolean; // Whether to show duration badges on events
  durationBadgeColor?: 'dark' | 'light' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info'; // Badge color theme
}

/**
 * =============================================================================
 * INTERNAL STATE INTERFACES
 * =============================================================================
 */

/**
 * Drag state interface - manages all aspects of drag and drop operations
 * Supports both smooth movement and threshold-based locking behavior
 */
interface DragState {
  isDragging: boolean; // Whether a drag operation is currently active
  eventId: string; // ID of the event being dragged
  dragType: 'move' | 'resize-start' | 'resize-end'; // Type of drag operation
  
  // Initial drag coordinates
  startX: number; // Initial mouse X position when drag started
  startY: number; // Initial mouse Y position when drag started
  
  // Original event state (before drag)
  originalStartTime: Date; // Original start time before any changes
  originalEndTime: Date; // Original end time before any changes
  originalPersonId: string; // Original person/employee ID
  
  // Current positions during drag
  currentStartTime: Date; // Raw unsnapped position for smooth movement
  currentEndTime: Date; // Raw unsnapped position for smooth movement
  snappedStartTime: Date; // Snapped position for time display and final positioning
  snappedEndTime: Date; // Snapped position for time display and final positioning
  
  // Drag context
  currentPersonId: string; // Current person/employee (can change during vertical drag)
  isVerticalDrag: boolean; // Whether this is primarily a vertical drag (person switching)
  
  // Threshold-based movement tracking (for positive stops)
  thresholdSteps: number; // Number of threshold steps moved from original position
  lastThresholdX: number; // Last X position where mouse was tracked
  accumulatedMovement: number; // Accumulated pixel movement since last threshold crossing
}

/**
 * Keyboard interaction state - manages keyboard-based event manipulation
 */
interface KeyboardState {
  selectedEventId: string | null; // Currently selected event for keyboard manipulation
  adjustmentMode: 'move' | 'resize-start' | 'resize-end'; // What aspect to adjust with arrow keys
}

/**
 * =============================================================================
 * MAIN TIMELINE VIEW COMPONENT
 * =============================================================================
 */

/**
 * TimelineView - Main functional component
 * 
 * A comprehensive timeline scheduling component with advanced features:
 * - Horizontal timeline layout with configurable time slots
 * - Drag & drop with threshold-based locking for precise positioning
 * - Fractional positioning within time slots for accurate time representation
 * - Multi-person scheduling with person switching via vertical drag
 * - Holiday integration with visual indicators
 * - Responsive design with Bootstrap components
 * - Both controlled and uncontrolled usage patterns
 * 
 * @param props - TimelineViewProps configuration object
 * @returns JSX.Element - Rendered timeline component
 */
const TimelineView: React.FC<TimelineViewProps> = ({
  // New employee-focused data props
  shifts: externalShifts,
  initialShifts = [],
  employees: externalEmployees,
  initialEmployees = [],
  
  // Legacy data props
  events: externalEvents,
  initialEvents = [],
  people: externalPeople,
  initialPeople = [],
  
  // Event callbacks
  onEventClick,
  onTimeSlotClick,
  onEventResize,
  onEventMove,
  onEventAdd,
  onEventsChange,
  
  // UI customization
  className = '',
  viewType: controlledViewType,
  initialViewType = 'day',
  onViewTypeChange,
  currentDate: controlledCurrentDate,
  initialDate = new Date(),
  onDateChange,
  
  // Timeline configuration
  timeSlotDuration = 30,
  fineAdjustmentStep = 1,
  showTimeHeader = true,
  showAllDay = false,
  workingHours = { start: 0, end: 24 },
  timeFormat = '12h',
  rowHeight = 50,
  enableEventDrag = true,
  enableEventResize = true,
  defaultStartHour = 8,
  
  // Built-in control visibility
  showViewTypeControl = true,
  showTimeSlotControl = true,
  
  // Built-in control callbacks
  onTimeSlotDurationChange,
  
  // Holiday support
  showHolidays = true,
  holidayCategories = ['federal'],
  onHolidayClick,
  
  // Store hours limitations
  storeHours,
  enforceStoreHours = false,
  
  // Duration badge configuration
  showDurationBadge = true,
  durationBadgeColor = 'dark',
  
  // Snapping configuration
  enableSnapping = true,
  snapInterval,
  snapToTimeSlots = true,
  positiveStops = false,
  positiveStopInterval
}) => {
  
  /**
   * =============================================================================
   * DEFAULT DATA FOR STANDALONE USAGE
   * =============================================================================
   */
  
  /**
   * Default employee data for standalone demo and testing
   * Provides realistic sample employees with different departments and roles
   */
  const defaultEmployees: Employee[] = [
    { 
      id: 'emp1', 
      name: 'Alice Johnson', 
      color: '#0d6efd', 
      role: 'Senior Developer',
      department: 'Engineering',
      position: 'Senior Software Developer',
      hourlyRate: 85,
      workingDays: [1, 2, 3, 4, 5]
    },
    { 
      id: 'emp2', 
      name: 'Bob Smith', 
      color: '#198754', 
      role: 'Project Manager',
      department: 'Management',
      position: 'Senior Project Manager',
      hourlyRate: 90,
      workingDays: [1, 2, 3, 4, 5]
    },
    { 
      id: 'emp3', 
      name: 'Carol Davis', 
      color: '#dc3545', 
      role: 'UX Designer',
      department: 'Design',
      position: 'Lead UX Designer',
      hourlyRate: 70,
      workingDays: [1, 2, 3, 4, 5]
    },
    { 
      id: 'emp4', 
      name: 'David Wilson', 
      color: '#fd7e14', 
      role: 'QA Engineer',
      department: 'Quality Assurance',
      position: 'Senior QA Engineer',
      hourlyRate: 65,
      workingDays: [1, 2, 3, 4, 5]
    }
  ];
  
  /**
   * Default shift data for standalone demo and testing
   * Demonstrates fractional positioning with events at non-standard times
   * Shows various shift types and realistic scheduling scenarios
   */
  const defaultShifts: Shift[] = [
    {
      id: 'shift1',
      employeeId: 'emp1',
      type: 'work',
      title: 'Feature Development',
      description: 'Work on authentication module - fractional positioning demo',
      startTime: new Date(new Date().setHours(9, 15, 0, 0)), // 9:15 AM - middle of 9:00-9:30 slot
      endTime: new Date(new Date().setHours(11, 45, 0, 0)), // 11:45 AM - 3/4 into 11:30-12:00 slot  
      approved: true,
      hourlyRate: 85,
      location: 'Office - Desk A15'
    },
    {
      id: 'shift2',
      employeeId: 'emp2',
      type: 'meeting',
      title: 'Sprint Planning',
      description: 'Plan next sprint deliverables - fractional demo',
      startTime: new Date(new Date().setHours(10, 45, 0, 0)), // 10:45 AM - 3/4 into 10:30-11:00 slot
      endTime: new Date(new Date().setHours(12, 15, 0, 0)), // 12:15 PM - 1/2 into 12:00-12:30 slot
      approved: true,
      location: 'Conference Room A'
    },
    {
      id: 'shift3',
      employeeId: 'emp3',
      type: 'work',
      title: 'UI/UX Design Review',
      description: 'Review and refine interface designs',
      startTime: new Date(new Date().setHours(13, 0, 0, 0)),
      endTime: new Date(new Date().setHours(16, 0, 0, 0)),
      approved: true,
      hourlyRate: 70,
      breakTime: 30,
      location: 'Design Studio'
    },
    {
      id: 'shift4',
      employeeId: 'emp4',
      type: 'work',
      title: 'Testing Session',
      description: 'End-to-end testing of new features',
      startTime: new Date(new Date().setHours(14, 30, 0, 0)),
      endTime: new Date(new Date().setHours(17, 0, 0, 0)),
      approved: true,
      hourlyRate: 65,
      location: 'QA Lab'
    }
  ];

  /**
   * Legacy default data for backward compatibility
   * Provides fallback data when using Person/TimelineEvent interfaces
   */
  const defaultPeople: Person[] = defaultEmployees;
  const defaultEvents: TimelineEvent[] = defaultShifts.map(shift => ({
    ...shift,
    personId: shift.employeeId,
    category: shift.type
  }));
  
  /**
   * =============================================================================
   * UTILITY FUNCTIONS
   * =============================================================================
   */
  
  /**
   * Parse time string in "HH:mm" format to hours and minutes
   * @param timeStr - Time string in "HH:mm" format (e.g., "09:30")
   * @returns Object with hours and minutes as numbers
   */
  const parseTime = (timeStr: string): { hours: number; minutes: number } => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return { hours, minutes };
  };
  
  /**
   * Check if a date/time falls within configured store hours
   * Validates day of week, closed days, holidays, and time ranges
   * @param date - Date to check
   * @param startTime - Optional start time for range validation
   * @param endTime - Optional end time for range validation
   * @returns Boolean indicating if time is within store hours
   */
  const isWithinStoreHours = (date: Date, startTime?: Date, endTime?: Date): boolean => {
    if (!enforceStoreHours || !storeHours) return true;
    
    const dayOfWeek = date.getDay();
    const allowedDays = storeHours.daysOfWeek || [1, 2, 3, 4, 5, 6]; // Default Mon-Sat
    
    // Check if day of week is allowed
    if (!allowedDays.includes(dayOfWeek)) return false;
    
    // Check if date is in closed days or holidays
    const dateStr = date.toDateString();
    const isClosedDay = storeHours.closedDays?.some(closedDay => closedDay.toDateString() === dateStr);
    const isHoliday = storeHours.holidays?.some(holiday => holiday.toDateString() === dateStr);
    
    if (isClosedDay || isHoliday) return false;
    
    // If no specific times provided, just check if day is allowed
    if (!startTime && !endTime) return true;
    
    // Check time ranges
    const storeOpen = parseTime(storeHours.openTime);
    const storeClose = parseTime(storeHours.closeTime);
    
    if (startTime) {
      const startHours = startTime.getHours();
      const startMinutes = startTime.getMinutes();
      const startTotalMinutes = startHours * 60 + startMinutes;
      const openTotalMinutes = storeOpen.hours * 60 + storeOpen.minutes;
      
      if (startTotalMinutes < openTotalMinutes) return false;
    }
    
    if (endTime) {
      const endHours = endTime.getHours();
      const endMinutes = endTime.getMinutes();
      const endTotalMinutes = endHours * 60 + endMinutes;
      const closeTotalMinutes = storeClose.hours * 60 + storeClose.minutes;
      
      if (endTotalMinutes > closeTotalMinutes) return false;
    }
    
    return true;
  };
  
  /**
   * Adjust a time to fall within store hours constraints
   * Clamps the time to store opening/closing times if enforcement is enabled
   * @param date - Date for context (used for day-of-week checking)
   * @param time - Time to adjust
   * @returns Adjusted time within store hours, or original time if no constraints
   */
  const adjustTimeToStoreHours = (date: Date, time: Date): Date => {
    if (!enforceStoreHours || !storeHours) return time;
    
    const adjustedTime = new Date(time);
    const storeOpen = parseTime(storeHours.openTime);
    const storeClose = parseTime(storeHours.closeTime);
    
    const currentHours = adjustedTime.getHours();
    const currentMinutes = adjustedTime.getMinutes();
    const currentTotalMinutes = currentHours * 60 + currentMinutes;
    const openTotalMinutes = storeOpen.hours * 60 + storeOpen.minutes;
    const closeTotalMinutes = storeClose.hours * 60 + storeClose.minutes;
    
    if (currentTotalMinutes < openTotalMinutes) {
      adjustedTime.setHours(storeOpen.hours, storeOpen.minutes, 0, 0);
    } else if (currentTotalMinutes > closeTotalMinutes) {
      adjustedTime.setHours(storeClose.hours, storeClose.minutes, 0, 0);
    }
    
    return adjustedTime;
  };

  // Internal state management - Handle both new employee-focused data and legacy data
  const [internalViewType, setInternalViewType] = useState<TimelineViewType>(initialViewType);
  const [internalCurrentDate, setInternalCurrentDate] = useState(initialDate);
  const [internalShifts, setInternalShifts] = useState<Shift[]>(
    initialShifts.length > 0 ? initialShifts : 
    initialEvents.length > 0 ? initialEvents.map(event => ({ 
      ...event, 
      employeeId: event.personId || event.employeeId || 'emp1',
      type: event.type || 'work' as ShiftType
    })) :
    defaultShifts
  );
  const [internalEmployees, setInternalEmployees] = useState<Employee[]>(
    initialEmployees.length > 0 ? initialEmployees :
    initialPeople.length > 0 ? initialPeople.map(person => ({ ...person, workingDays: [1,2,3,4,5] })) :
    defaultEmployees
  );
  
  // Legacy state for backward compatibility
  const [internalEvents, setInternalEvents] = useState<TimelineEvent[]>(initialEvents.length > 0 ? initialEvents : defaultEvents);
  const [internalPeople, setInternalPeople] = useState<Person[]>(initialPeople.length > 0 ? initialPeople : defaultPeople);
  
  // Context menu state
  const [contextMenu, setContextMenu] = useState<{
    eventId: string;
    x: number;
    y: number;
  } | null>(null);
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    startTime: '',
    endTime: '',
    personId: '',
    employeeId: '',
    type: 'work' as ShiftType
  });
  
  // Determine controlled vs uncontrolled mode
  const isControlledShifts = externalShifts !== undefined;
  const isControlledEmployees = externalEmployees !== undefined;
  const isControlledEvents = externalEvents !== undefined;
  const isControlledPeople = externalPeople !== undefined;
  const isControlledViewType = controlledViewType !== undefined;
  const isControlledDate = controlledCurrentDate !== undefined;
  
  // Use controlled or internal state - Prioritize new employee-focused data
  const viewType = isControlledViewType ? controlledViewType : internalViewType;
  const selectedDate = isControlledDate ? controlledCurrentDate : internalCurrentDate;
  const shifts = isControlledShifts ? externalShifts : internalShifts;
  const employees = isControlledEmployees ? externalEmployees : internalEmployees;
  
  // Legacy support - use shifts/employees data if available, otherwise fall back to events/people
  const events: TimelineEvent[] = isControlledEvents ? externalEvents : 
                 shifts ? shifts.map(shift => ({ 
                   ...shift, 
                   personId: shift.employeeId,
                   category: shift.type 
                 })) :
                 internalEvents;
  const people: Person[] = isControlledPeople ? externalPeople : 
                 employees ? employees :
                 internalPeople;
  
  /**
   * Update events with support for both controlled and uncontrolled patterns
   * Handles state updates for internal events and notifies parent components
   * @param updater - Function that takes current events and returns updated events
   */
  const updateEvents = useCallback((updater: (events: TimelineEvent[]) => TimelineEvent[]) => {
    if (isControlledShifts) {
      // In controlled shifts mode, notify parent of changes
      // const newEvents = updater(events);
      // onShiftsChange?.(newEvents.map(event => ({ ...event, employeeId: event.personId! })));
    } else if (isControlledEvents) {
      // In controlled events mode, notify parent of changes
      const newEvents = updater(events);
      onEventsChange?.(newEvents);
    } else {
      // In uncontrolled mode, update both shifts and events internal state
      const newEvents = updater(events);
      
      // Update internal events
      setInternalEvents(newEvents);
      
      // Also update internal shifts if we're using shift data
      if (shifts && shifts === internalShifts) {
        const newShifts = newEvents.map(event => ({
          ...event,
          employeeId: event.personId || event.employeeId || 'emp1',
          type: event.type || 'work' as ShiftType
        }));
        setInternalShifts(newShifts);
      }
      
      // Still notify parent of changes
      onEventsChange?.(newEvents);
    }
  }, [isControlledShifts, isControlledEvents, events, shifts, internalShifts, onEventsChange, setInternalEvents, setInternalShifts]);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [keyboardState, setKeyboardState] = useState<KeyboardState>({ selectedEventId: null, adjustmentMode: 'move' });
  const [createEventState, setCreateEventState] = useState<{
    isCreating: boolean;
    startTime: Date | null;
    endTime: Date | null;
    personId: string | null;
    startX: number;
    currentX: number;
  } | null>(null);
  const [resourceColumnWidth, setResourceColumnWidth] = useState(200); // Default width in pixels
  const [isResizingColumn, setIsResizingColumn] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const timelineContainerRef = useRef<HTMLDivElement>(null);

  /**
   * Generate time slots for the timeline based on view type and date range
   * Creates an array of Date objects representing each time slot to display
   * Handles different view types: day, week, workWeek, and month
   * @returns Array of Date objects representing time slots
   */
  const timeSlots = useMemo(() => {
    const slots = [];
    const slotsPerHour = 60 / timeSlotDuration;
    const totalSlots = (workingHours.end - workingHours.start) * slotsPerHour;

    if (viewType === 'day') {
      for (let i = 0; i < totalSlots; i++) {
        const hour = workingHours.start + Math.floor(i / slotsPerHour);
        const minute = (i % slotsPerHour) * timeSlotDuration;
        const date = new Date(selectedDate);
        date.setHours(hour, minute, 0, 0);
        slots.push(date);
      }
    } else if (viewType === 'week' || viewType === 'workWeek') {
      const daysToShow = viewType === 'workWeek' ? 5 : 7;
      const startOfWeek = new Date(selectedDate);
      startOfWeek.setDate(selectedDate.getDate() - selectedDate.getDay());
      
      for (let day = 0; day < daysToShow; day++) {
        for (let i = 0; i < totalSlots; i++) {
          const hour = workingHours.start + Math.floor(i / slotsPerHour);
          const minute = (i % slotsPerHour) * timeSlotDuration;
          const date = new Date(startOfWeek);
          date.setDate(startOfWeek.getDate() + day);
          date.setHours(hour, minute, 0, 0);
          slots.push(date);
        }
      }
    } else if (viewType === 'month') {
      const endOfMonth = new Date(selectedDate.getFullYear(), selectedDate.getMonth() + 1, 0);
      
      for (let day = 1; day <= endOfMonth.getDate(); day++) {
        const date = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), day, 12, 0, 0);
        slots.push(date);
      }
    }
    
    return slots;
  }, [selectedDate, viewType, workingHours, timeSlotDuration]);

  /**
   * Format time for display based on configured time format
   * @param date - Date object to format
   * @returns Formatted time string (12h or 24h format)
   */
  const formatTime = (date: Date): string => {
    if (timeFormat === '12h') {
      return date.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: timeSlotDuration === 60 ? undefined : '2-digit',
        hour12: true 
      });
    }
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: timeSlotDuration === 60 ? undefined : '2-digit',
      hour12: false 
    });
  };

  /**
   * Calculate total scheduled hours across all events
   * Used for displaying summary statistics and reporting
   * @returns Total hours as a decimal number
   */
  const totalScheduledHours = useMemo(() => {
    const totalMs = events.reduce((total, event) => {
      const duration = event.endTime.getTime() - event.startTime.getTime();
      return total + duration;
    }, 0);
    return totalMs / (1000 * 60 * 60); // Convert to hours
  }, [events]);

  /**
   * Get CSS styles for duration badges based on color theme
   * Returns complete style object with background, color, and border
   * @returns CSS style object for duration badges
   */
  const getDurationBadgeStyles = useCallback(() => {
    const baseStyles = {
      fontSize: '0.6rem',
      lineHeight: '1.2',
      minWidth: '22px',
      textAlign: 'center' as const,
      backdropFilter: 'blur(2px)',
      zIndex: 10,
      fontWeight: '600'
    };

    switch (durationBadgeColor) {
      case 'light':
        return {
          ...baseStyles,
          backgroundColor: 'rgba(248, 249, 250, 0.9)',
          color: '#212529',
          border: '1px solid rgba(0, 0, 0, 0.2)'
        };
      case 'primary':
        return {
          ...baseStyles,
          backgroundColor: 'rgba(13, 110, 253, 0.8)',
          color: 'white',
          border: '1px solid rgba(255, 255, 255, 0.3)'
        };
      case 'secondary':
        return {
          ...baseStyles,
          backgroundColor: 'rgba(108, 117, 125, 0.8)',
          color: 'white',
          border: '1px solid rgba(255, 255, 255, 0.3)'
        };
      case 'success':
        return {
          ...baseStyles,
          backgroundColor: 'rgba(25, 135, 84, 0.8)',
          color: 'white',
          border: '1px solid rgba(255, 255, 255, 0.3)'
        };
      case 'warning':
        return {
          ...baseStyles,
          backgroundColor: 'rgba(255, 193, 7, 0.8)',
          color: '#212529',
          border: '1px solid rgba(0, 0, 0, 0.2)'
        };
      case 'danger':
        return {
          ...baseStyles,
          backgroundColor: 'rgba(220, 53, 69, 0.8)',
          color: 'white',
          border: '1px solid rgba(255, 255, 255, 0.3)'
        };
      case 'info':
        return {
          ...baseStyles,
          backgroundColor: 'rgba(13, 202, 240, 0.8)',
          color: '#212529',
          border: '1px solid rgba(0, 0, 0, 0.2)'
        };
      case 'dark':
      default:
        return {
          ...baseStyles,
          backgroundColor: 'rgba(0, 0, 0, 0.7)',
          color: 'white',
          border: '1px solid rgba(255, 255, 255, 0.3)'
        };
    }
  }, [durationBadgeColor]);

  /**
   * Format date headers for different view types
   * @param date - Date to format
   * @returns Formatted string appropriate for the current view type
   */
  const formatDateHeader = (date: Date): string => {
    if (viewType === 'day') {
      return date.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric'
      });
    } else if (viewType === 'week' || viewType === 'workWeek') {
      return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'numeric',
        day: 'numeric'
      });
    } else {
      return date.getDate().toString();
    }
  };

  /**
   * Calculate time slot width in pixels based on view type
   * Different view types have different optimal slot widths for readability
   * @returns Width in pixels for each time slot
   */
  const getSlotWidth = useCallback((): number => {
    if (viewType === 'day') return 60;      // Wider slots for detailed day view
    if (viewType === 'week') return 50;     // Medium slots for week overview
    if (viewType === 'workWeek') return 55; // Slightly wider for 5-day view
    return 35; // Compact slots for month view
  }, [viewType]);

  /**
   * Calculate precise event position with fractional positioning within time slots
   * 
   * This function implements fractional positioning, meaning events can be positioned
   * anywhere within a time slot based on their exact start time. For example:
   * - Event at 1:30 AM positions at left edge of 1:30-2:00 slot (0%)
   * - Event at 1:45 AM positions at middle of 1:30-2:00 slot (50%)
   * - Event at 1:52:30 positions at 3/4 point of 1:30-2:00 slot (75%)
   * 
   * @param event - Timeline event to calculate position for
   * @returns Object with left position (pixels from start) and width (pixels)
   */
  const getEventPosition = useCallback((event: TimelineEvent): { left: number; width: number } => {
    const slotWidth = getSlotWidth();
    const slotDuration = timeSlotDuration * 60000; // Convert to milliseconds
    
    // Find the time slot that contains the event start time
    const startSlotIndex = timeSlots.findIndex(slot => 
      slot.getTime() <= event.startTime.getTime() && 
      event.startTime.getTime() < slot.getTime() + slotDuration
    );
    
    if (startSlotIndex === -1) return { left: 0, width: 0 };
    
    const startSlot = timeSlots[startSlotIndex];
    
    // Calculate fractional position within the start time slot
    const timeOffsetInSlot = event.startTime.getTime() - startSlot.getTime();
    const fractionInSlot = timeOffsetInSlot / slotDuration;
    const fractionalOffset = fractionInSlot * slotWidth;
    
    // Calculate total duration and width
    const duration = event.endTime.getTime() - event.startTime.getTime();
    const widthInPixels = (duration / slotDuration) * slotWidth;
    
    return {
      left: (startSlotIndex * slotWidth) + fractionalOffset,
      width: Math.max(widthInPixels, slotWidth * 0.1) // Minimum 10% slot width
    };
  }, [timeSlots, timeSlotDuration, getSlotWidth]);

  /**
   * Get all events for a specific person/employee
   * Filters the events array and memoizes results for performance
   * @param personId - ID of the person/employee to get events for
   * @returns Array of events belonging to the specified person
   */
  const getEventsForPerson = useCallback((personId: string): TimelineEvent[] => {
    return events.filter(event => event.personId === personId);
  }, [events]);

  /**
   * Check if two events have overlapping time ranges
   * Used for conflict detection and visual overlap handling
   * @param event1 - First event to compare
   * @param event2 - Second event to compare
   * @returns True if events overlap in time, false otherwise
   */
  const eventsOverlap = useCallback((event1: TimelineEvent, event2: TimelineEvent): boolean => {
    if (event1.personId !== event2.personId || event1.id === event2.id) return false;
    
    const start1 = event1.startTime.getTime();
    const end1 = event1.endTime.getTime();
    const start2 = event2.startTime.getTime();
    const end2 = event2.endTime.getTime();
    
    return start1 < end2 && start2 < end1;
  }, []);

  /**
   * Get all events that overlap with a specific target event
   * Used for visual stacking and conflict resolution
   * @param targetEvent - Event to find overlaps for
   * @returns Array of events that overlap with the target event
   */
  const getOverlappingEvents = useCallback((targetEvent: TimelineEvent): TimelineEvent[] => {
    return events.filter(event => eventsOverlap(targetEvent, event));
  }, [events, eventsOverlap]);



  /**
   * Adjust time by a specific number of minutes for keyboard controls
   * Provides precise time adjustment without snapping constraints
   * @param time - Original time to adjust
   * @param minutes - Number of minutes to add (can be negative)
   * @returns New Date object with adjusted time
   */
  const adjustTimeByMinutes = useCallback((time: Date, minutes: number): Date => {
    return new Date(time.getTime() + minutes * 60000);
  }, []);

  /**
   * Smart snap-to-grid function with hierarchical snapping modes
   * 
   * Priority order:
   * 1. Positive Stops - 5-minute multiples limited by timeSlotDuration
   * 2. Custom Snap Interval - User-defined fixed intervals
   * 3. Snap to Time Slots - Full time slot boundaries
   * 4. Default - 5-minute intervals
   * 
   * @param time - The time to snap to the grid
   * @returns Date - The snapped time
   */
  const snapTimeToGrid = useCallback((time: Date): Date => {
    if (!enableSnapping) {
      return time; // No snapping - fractional movement enabled
    }
    
    let effectiveSnapInterval: number;
    
    if (positiveStops) {
      // Use provided interval or auto-calculate
      if (positiveStopInterval) {
        effectiveSnapInterval = positiveStopInterval;
      } else {
        // Auto-calculate: find largest 5-minute multiple that divides evenly into timeSlotDuration
        const maxSnapInterval = Math.min(timeSlotDuration, 60);
        effectiveSnapInterval = 5;
        
        for (let interval = 5; interval <= maxSnapInterval; interval += 5) {
          if (timeSlotDuration % interval === 0) {
            effectiveSnapInterval = interval;
          }
        }
      }
    } else if (snapInterval) {
      // Use custom snap interval if provided (overrides other settings)
      effectiveSnapInterval = snapInterval;
    } else if (snapToTimeSlots) {
      // Snap to full time slot boundaries
      effectiveSnapInterval = timeSlotDuration;
    } else {
      // Default fallback to 5-minute snapping
      effectiveSnapInterval = 5;
    }
    
    const snapDurationMs = effectiveSnapInterval * 60000;
    const roundedTime = new Date(Math.round(time.getTime() / snapDurationMs) * snapDurationMs);
    return roundedTime;
  }, [timeSlotDuration, enableSnapping, snapInterval, snapToTimeSlots, positiveStops, positiveStopInterval]);

  /**
   * Navigate to previous or next date based on current view type
   * Updates the timeline to show different time periods
   * @param direction - Direction to navigate: 'prev' for previous, 'next' for next
   */
  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(selectedDate);
    if (viewType === 'day') {
      newDate.setDate(selectedDate.getDate() + (direction === 'next' ? 1 : -1));
    } else if (viewType === 'week' || viewType === 'workWeek') {
      newDate.setDate(selectedDate.getDate() + (direction === 'next' ? 7 : -7));
    } else if (viewType === 'month') {
      newDate.setMonth(selectedDate.getMonth() + (direction === 'next' ? 1 : -1));
    }
    
    if (isControlledDate) {
      onDateChange?.(newDate);
    } else {
      setInternalCurrentDate(newDate);
    }
  };

  /**
   * Handle click events on time slots to create new events or trigger callbacks
   * @param date - Date/time of the clicked slot
   * @param personId - ID of the person/employee for the clicked row
   */
  const handleTimeSlotClick = (date: Date, personId: string) => {
    if (onTimeSlotClick) {
      onTimeSlotClick(date, personId);
    }
  };

  // Create event handlers
  /**
   * Handle mouse down events on time slots for creating new events via drag
   * Initiates event creation mode when user starts dragging on empty slots
   * @param e - Mouse event with coordinates
   * @param date - Date/time of the slot where mouse down occurred
   * @param personId - ID of the person/employee for the row
   */
  const handleTimeSlotMouseDown = useCallback((e: React.MouseEvent, date: Date, personId: string) => {
    // Don't start creating if we're already dragging an event
    if (dragState?.isDragging || !containerRef.current) return;
    
    e.preventDefault();
    e.stopPropagation();
    
    const rect = containerRef.current.getBoundingClientRect();
    const startX = e.clientX - rect.left;
    
    setCreateEventState({
      isCreating: true,
      startTime: new Date(date),
      endTime: new Date(date.getTime() + 30 * 60000), // Default 30 minutes
      personId,
      startX,
      currentX: startX
    });
  }, [dragState]);

  /**
   * Handle mouse movement during event creation (when dragging to create new events)
   * Updates the preview of the new event being created
   * @param e - Mouse move event with current cursor position
   */
  const handleCreateMouseMove = useCallback((e: MouseEvent) => {
    if (!createEventState?.isCreating || !containerRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const deltaX = currentX - createEventState.startX;
    
    // Calculate new end time based on mouse position
    const slotWidth = getSlotWidth();
    const minutesPerPixel = timeSlotDuration / slotWidth;
    const deltaMinutes = deltaX * minutesPerPixel;
    
    // Calculate end time and snap to grid
    const rawEndTime = new Date(createEventState.startTime!.getTime() + deltaMinutes * 60000);
    const snappedEndTime = snapTimeToGrid(rawEndTime);
    
    // Ensure minimum duration of 15 minutes
    const minDuration = 15 * 60000; // 15 minutes in milliseconds
    const actualDuration = snappedEndTime.getTime() - createEventState.startTime!.getTime();
    const newEndTime = actualDuration < minDuration 
      ? new Date(createEventState.startTime!.getTime() + minDuration)
      : snappedEndTime;
    
    setCreateEventState(prev => prev ? {
      ...prev,
      endTime: newEndTime,
      currentX
    } : null);
  }, [createEventState, timeSlotDuration, snapTimeToGrid, getSlotWidth]);

  /**
   * Handle mouse up events during event creation
   * Finalizes the new event creation and adds it to the timeline
   */
  const handleCreateMouseUp = useCallback(() => {
    if (!createEventState?.isCreating || !createEventState.startTime || !createEventState.endTime) {
      setCreateEventState(null);
      return;
    }

    // Check if the new event time is within store hours
    const eventDate = new Date(createEventState.startTime);
    if (!isWithinStoreHours(eventDate, createEventState.startTime, createEventState.endTime)) {
      console.warn('Cannot create event: Time is outside store hours');
      setCreateEventState(null);
      return;
    }

    // Adjust times to store hours if needed
    let adjustedStartTime = adjustTimeToStoreHours(eventDate, createEventState.startTime);
    let adjustedEndTime = adjustTimeToStoreHours(eventDate, createEventState.endTime);

    // Final validation after adjustment
    if (!isWithinStoreHours(eventDate, adjustedStartTime, adjustedEndTime)) {
      console.warn('Cannot create event: Adjusted time is still outside store hours');
      setCreateEventState(null);
      return;
    }

    // Create new shift/event
    const newShift: Shift = {
      id: `shift-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      employeeId: createEventState.personId!,
      type: 'work',
      title: 'New Shift',
      description: '',
      startTime: adjustedStartTime,
      endTime: adjustedEndTime,
      approved: false
    };

    const newEvent: TimelineEvent = {
      ...newShift,
      personId: createEventState.personId!,
      category: newShift.type
    };

    // Add to events
    updateEvents(prevEvents => [...prevEvents, newEvent]);

    setCreateEventState(null);
  }, [createEventState, updateEvents, isWithinStoreHours, adjustTimeToStoreHours]);

  /**
   * Handle click events on timeline events
   * Triggers event selection and callback notifications
   * @param event - The clicked event
   */
  const handleEventClick = (event: TimelineEvent) => {
    if (!dragState) {
      // Select event for keyboard controls and focus the timeline
      setKeyboardState(prev => ({
        selectedEventId: prev.selectedEventId === event.id ? null : event.id,
        adjustmentMode: 'move'
      }));
      
      // Focus the timeline card so keyboard events work
      const timelineCard = document.querySelector('.timeline-view-component') as HTMLElement;
      if (timelineCard) {
        timelineCard.focus();
      }
      
      if (onEventClick) {
        onEventClick(event);
      }
    }
  };

  /**
   * =============================================================================
   * DRAG & DROP EVENT HANDLERS
   * =============================================================================
   */
  
  /**
   * Initialize drag operation when mouse is pressed on an event
   * Sets up initial drag state with mouse coordinates and original event times
   * @param e - Mouse event from the drag handle
   * @param event - Timeline event being dragged
   * @param dragType - Type of drag: move entire event, resize start, or resize end
   */
  const handleMouseDown = useCallback((e: React.MouseEvent, event: TimelineEvent, dragType: 'move' | 'resize-start' | 'resize-end') => {
    if (!enableEventDrag && dragType === 'move') return;
    if (!enableEventResize && (dragType === 'resize-start' || dragType === 'resize-end')) return;

    e.preventDefault();
    e.stopPropagation();

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;

    const startX = e.clientX - rect.left;
    const startY = e.clientY - rect.top;

    setDragState({
      isDragging: true,
      eventId: event.id,
      dragType,
      startX,
      startY,
      originalStartTime: new Date(event.startTime),
      originalEndTime: new Date(event.endTime),
      originalPersonId: event.personId!,
      currentStartTime: new Date(event.startTime),
      currentEndTime: new Date(event.endTime),
      snappedStartTime: new Date(event.startTime),
      snappedEndTime: new Date(event.endTime),
      currentPersonId: event.personId!,
      isVerticalDrag: false,
      thresholdSteps: 0,
      lastThresholdX: startX,
      accumulatedMovement: 0
    });
  }, [enableEventDrag, enableEventResize]);

  /**
   * Calculate pixel threshold for incremental movement in positive stops mode
   * 
   * This function implements the core logic for threshold-based movement:
   * Formula: width of row / (timeslots/positive stop)
   * 
   * Example with 30-minute time slots and 15-minute positive stops:
   * - Time slot width: 60px
   * - Positive stops per slot: 30min ÷ 15min = 2 stops
   * - Threshold: 60px ÷ 2 = 30px per positive stop
   * 
   * This means the user must drag 30px to move the event to the next 15-minute position.
   * 
   * @returns Pixel threshold for triggering movement to next position (0 if disabled)
   */
  const calculateMovementThreshold = useCallback((): number => {
    if (!positiveStops) {
      return 0; // No threshold-based movement when positive stops disabled
    }
    
    const slotWidth = getSlotWidth();
    
    // Use provided interval or calculate automatically
    let effectiveInterval: number;
    
    if (positiveStopInterval) {
      // Use the provided interval from dropdown
      effectiveInterval = positiveStopInterval;
    } else {
      // Auto-calculate: find largest 5-minute multiple that divides evenly into timeSlotDuration
      const maxSnapInterval = Math.min(timeSlotDuration, 60);
      effectiveInterval = 5;
      
      for (let interval = 5; interval <= maxSnapInterval; interval += 5) {
        if (timeSlotDuration % interval === 0) {
          effectiveInterval = interval;
        }
      }
    }
    
    // Calculate how many positive stops fit in one time slot
    const positiveStopsPerSlot = timeSlotDuration / effectiveInterval;
    
    // Calculate threshold: width of row (slot) / (timeslots/positive stop)
    const threshold = slotWidth / positiveStopsPerSlot;
    
    return threshold;
  }, [positiveStops, positiveStopInterval, getSlotWidth, timeSlotDuration]);

  /**
   * Handle mouse movement during drag operations
   * 
   * This is the core drag handler that supports multiple movement modes:
   * 
   * 1. **Positive Stops Mode**: Uses threshold-based locking behavior
   *    - Events lock in position until threshold is crossed
   *    - Prevents continuous following of mouse cursor
   *    - Provides discrete, stepped movement
   * 
   * 2. **Other Modes**: Uses smooth movement with snapping
   *    - Events follow mouse smoothly during drag
   *    - Snapping applied only at end of drag operation
   * 
   * 3. **Vertical Drag**: Supports switching events between people/employees
   *    - Detects when drag is primarily vertical
   *    - Calculates which person row the mouse is over
   * 
   * @param e - Mouse move event with current cursor coordinates
   */
  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!dragState || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;
    const deltaX = currentX - dragState.startX;
    const deltaY = currentY - dragState.startY;
    
    // Determine if this is primarily a vertical drag (for person switching)
    const isVerticalDrag = dragState.dragType === 'move' && Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 20;
    
    let newPersonId = dragState.originalPersonId;
    
    // If vertical dragging, determine target person
    if (isVerticalDrag) {
      // We need to find which person row we're over by looking at the global timeline coordinates
      const timelineContainer = timelineContainerRef.current;
      if (timelineContainer) {
        const timelineRect = timelineContainer.getBoundingClientRect();
        const globalY = e.clientY - timelineRect.top;
        
        // Account for time header if it exists
        const headerHeight = showTimeHeader ? 40 : 0; // Approximate header height
        const adjustedY = globalY - headerHeight;
        
        const personIndex = Math.floor(adjustedY / rowHeight);
        
        if (personIndex >= 0 && personIndex < people.length) {
          newPersonId = people[personIndex].id;
        }
      }
    }
    
    const slotWidth = getSlotWidth();
    let pixelsMoved = isVerticalDrag ? 0 : deltaX;
    
    // For fast movements (large deltas), recalculate position directly to improve performance
    const isLargeDelta = Math.abs(deltaX) > slotWidth * 2; // If movement is more than 2 time slots
    
    // For positive stops mode, use threshold-based incremental movement with locking
    if (positiveStops && !isVerticalDrag && !isLargeDelta) {
      const threshold = calculateMovementThreshold();
      
      if (threshold > 0) {
        // Calculate movement since last mouse move
        const deltaMovement = currentX - dragState.lastThresholdX;
        const newAccumulatedMovement = dragState.accumulatedMovement + deltaMovement;
        
        // Check if we've accumulated enough movement to trigger the next step
        const absAccumulated = Math.abs(newAccumulatedMovement);
        
        if (absAccumulated >= threshold) {
          // Lock in the new position - move one full threshold step
          const direction = Math.sign(newAccumulatedMovement);
          const newThresholdSteps = dragState.thresholdSteps + direction;
          
          // Reset accumulated movement after locking
          const resetAccumulation = 0;
          
          pixelsMoved = newThresholdSteps * threshold;
          
          // Update state for next iteration
          setDragState(prev => prev ? {
            ...prev,
            thresholdSteps: newThresholdSteps,
            lastThresholdX: currentX,
            accumulatedMovement: resetAccumulation
          } : null);
        } else {
          // Haven't reached threshold yet - keep current locked position
          pixelsMoved = dragState.thresholdSteps * threshold;
          
          // Update accumulated movement for next iteration
          setDragState(prev => prev ? {
            ...prev,
            lastThresholdX: currentX,
            accumulatedMovement: newAccumulatedMovement
          } : null);
        }
      }
    } else if (positiveStops && !isVerticalDrag && isLargeDelta) {
      // Fast movement in positive stops mode - recalculate position directly
      const threshold = calculateMovementThreshold();
      
      if (threshold > 0) {
        // Calculate how many threshold steps we should be at based on total movement
        const totalThresholdSteps = Math.round(deltaX / threshold);
        pixelsMoved = totalThresholdSteps * threshold;
        
        // Reset drag state for fast movement to prevent accumulation lag
        setDragState(prev => prev ? {
          ...prev,
          thresholdSteps: totalThresholdSteps,
          lastThresholdX: dragState.startX + pixelsMoved,
          accumulatedMovement: 0
        } : null);
      }
    } else if (!positiveStops && !isVerticalDrag && isLargeDelta) {
      // Fast movement in fractional positioning mode - just use direct delta
      pixelsMoved = deltaX;
    }
    
    const timePerPixel = (timeSlotDuration * 60000) / slotWidth;
    const timeOffset = pixelsMoved * timePerPixel;

    // Calculate raw and snapped positions
    let rawStartTime = new Date(dragState.originalStartTime);
    let rawEndTime = new Date(dragState.originalEndTime);
    let snappedStartTime = new Date(dragState.originalStartTime);
    let snappedEndTime = new Date(dragState.originalEndTime);

    // Only adjust times for horizontal movement or resize operations
    if (!isVerticalDrag || dragState.dragType !== 'move') {
      if (dragState.dragType === 'move') {
        // Move entire event
        rawStartTime = new Date(dragState.originalStartTime.getTime() + timeOffset);
        const duration = dragState.originalEndTime.getTime() - dragState.originalStartTime.getTime();
        rawEndTime = new Date(rawStartTime.getTime() + duration);
        
        // For positive stops, positions are already aligned to thresholds
        // For other modes, apply snapping
        if (positiveStops) {
          snappedStartTime = rawStartTime;
          snappedEndTime = rawEndTime;
        } else {
          snappedStartTime = snapTimeToGrid(rawStartTime);
          snappedEndTime = new Date(snappedStartTime.getTime() + duration);
        }
      } else if (dragState.dragType === 'resize-start') {
        // Resize from start - left handle
        rawStartTime = new Date(dragState.originalStartTime.getTime() + timeOffset);
        rawEndTime = new Date(dragState.originalEndTime);
        
        if (positiveStops) {
          snappedStartTime = rawStartTime;
          snappedEndTime = rawEndTime;
        } else {
          snappedStartTime = snapTimeToGrid(rawStartTime);
          snappedEndTime = new Date(dragState.originalEndTime);
        }
        
        // Ensure minimum duration of 15 minutes
        if (snappedStartTime.getTime() >= snappedEndTime.getTime()) {
          snappedStartTime = new Date(snappedEndTime.getTime() - 15 * 60000);
        }
      } else if (dragState.dragType === 'resize-end') {
        // Resize from end - right handle
        rawStartTime = new Date(dragState.originalStartTime);
        rawEndTime = new Date(dragState.originalEndTime.getTime() + timeOffset);
        
        if (positiveStops) {
          snappedStartTime = rawStartTime;
          snappedEndTime = rawEndTime;
        } else {
          snappedStartTime = new Date(dragState.originalStartTime);
          snappedEndTime = snapTimeToGrid(rawEndTime);
        }
        
        // Ensure minimum duration of 15 minutes
        if (snappedEndTime.getTime() <= snappedStartTime.getTime()) {
          snappedEndTime = new Date(snappedStartTime.getTime() + 15 * 60000);
        }
      }
    }

    // Update drag state only if we're not in positive stops mode (since it handles its own updates)
    if (!positiveStops || isVerticalDrag) {
      setDragState(prev => prev ? {
        ...prev,
        currentStartTime: rawStartTime,
        currentEndTime: rawEndTime,
        snappedStartTime: snappedStartTime,
        snappedEndTime: snappedEndTime,
        currentPersonId: newPersonId,
        isVerticalDrag,
        thresholdSteps: dragState.thresholdSteps,
        lastThresholdX: currentX,
        accumulatedMovement: dragState.accumulatedMovement
      } : null);
    } else {
      // For positive stops mode, we still need to update the time calculations
      // The threshold logic above already updated the position-related state
      setDragState(prev => prev ? {
        ...prev,
        currentStartTime: rawStartTime,
        currentEndTime: rawEndTime,
        snappedStartTime: snappedStartTime,
        snappedEndTime: snappedEndTime,
        currentPersonId: newPersonId,
        isVerticalDrag
        // Don't override thresholdSteps, lastThresholdX, and accumulatedMovement as they were set above
      } : null);
    }
  }, [dragState, getSlotWidth, timeSlotDuration, snapTimeToGrid, rowHeight, people, showTimeHeader, positiveStops, calculateMovementThreshold]);

  /**
   * Handle mouse up events to complete drag operations
   * Applies final positioning, triggers callbacks, and cleans up drag state
   */
  const handleMouseUp = useCallback(() => {
    if (!dragState) return;

    const originalEvent = events.find(e => e.id === dragState.eventId);
    if (!originalEvent) {
      setDragState(null);
      return;
    }

    // Handle vertical dragging (copying event to different person)
    if (dragState.isVerticalDrag && dragState.currentPersonId !== dragState.originalPersonId) {
      // Create a copy of the event for the new person using snapped times
      const newEvent: TimelineEvent = {
        ...originalEvent,
        id: `${originalEvent.id}_copy_${Date.now()}`, // Generate unique ID
        personId: dragState.currentPersonId,
        employeeId: dragState.currentPersonId, // Also update employeeId if present
        startTime: dragState.snappedStartTime,
        endTime: dragState.snappedEndTime
      };

      // Add the new event to the timeline
      updateEvents(prevEvents => [...prevEvents, newEvent]);

      // Call onEventAdd if provided
      if (onEventAdd) {
        onEventAdd(newEvent);
      }
    } else {
      // Handle normal horizontal dragging/resizing using snapped times
      const startTimeChanged = dragState.snappedStartTime.getTime() !== dragState.originalStartTime.getTime();
      const endTimeChanged = dragState.snappedEndTime.getTime() !== dragState.originalEndTime.getTime();

      if (startTimeChanged || endTimeChanged) {
        // Update the internal events state with snapped times
        updateEvents(prevEvents => 
          prevEvents.map(e => 
            e.id === originalEvent.id 
              ? { ...e, startTime: dragState.snappedStartTime, endTime: dragState.snappedEndTime }
              : e
          )
        );

        // Call external callbacks if provided with snapped times
        if (dragState.dragType === 'move' && onEventMove) {
          onEventMove(originalEvent, dragState.snappedStartTime, dragState.snappedEndTime);
        } else if ((dragState.dragType === 'resize-start' || dragState.dragType === 'resize-end') && onEventResize) {
          onEventResize(originalEvent, dragState.snappedStartTime, dragState.snappedEndTime);
        }
      }
    }

    setDragState(null);
  }, [dragState, events, onEventMove, onEventResize, onEventAdd, updateEvents]);

  /**
   * Handle keyboard events for fine adjustment of selected events
   * Supports arrow keys for precise movement and resizing
   * @param e - Keyboard event with key information
   */
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!keyboardState.selectedEventId) return;

    const selectedEvent = events.find(event => event.id === keyboardState.selectedEventId);
    if (!selectedEvent) return;

    let newStartTime = new Date(selectedEvent.startTime);
    let newEndTime = new Date(selectedEvent.endTime);
    let handled = false;

    switch (e.key) {
      case 'ArrowLeft':
        e.preventDefault();
        handled = true;
        if (keyboardState.adjustmentMode === 'move') {
          // Move event left by fine adjustment step
          newStartTime = adjustTimeByMinutes(selectedEvent.startTime, -fineAdjustmentStep);
          newEndTime = adjustTimeByMinutes(selectedEvent.endTime, -fineAdjustmentStep);
          
          // Update internal state
          updateEvents(prevEvents => 
            prevEvents.map(e => 
              e.id === selectedEvent.id 
                ? { ...e, startTime: newStartTime, endTime: newEndTime }
                : e
            )
          );
          
          // Call external callback
          if (onEventMove) {
            onEventMove(selectedEvent, newStartTime, newEndTime);
          }
        } else if (keyboardState.adjustmentMode === 'resize-start') {
          // Extend start time (make event longer)
          newStartTime = adjustTimeByMinutes(selectedEvent.startTime, -fineAdjustmentStep);
          if (newStartTime.getTime() < selectedEvent.endTime.getTime()) {
            // Update internal state
            updateEvents(prevEvents => 
              prevEvents.map(e => 
                e.id === selectedEvent.id 
                  ? { ...e, startTime: newStartTime }
                  : e
              )
            );
            
            // Call external callback
            if (onEventResize) {
              onEventResize(selectedEvent, newStartTime, selectedEvent.endTime);
            }
          }
        } else if (keyboardState.adjustmentMode === 'resize-end') {
          // Shrink end time (make event shorter)
          newEndTime = adjustTimeByMinutes(selectedEvent.endTime, -fineAdjustmentStep);
          if (newEndTime.getTime() > selectedEvent.startTime.getTime()) {
            // Update internal state
            updateEvents(prevEvents => 
              prevEvents.map(e => 
                e.id === selectedEvent.id 
                  ? { ...e, endTime: newEndTime }
                  : e
              )
            );
            
            // Call external callback
            if (onEventResize) {
              onEventResize(selectedEvent, selectedEvent.startTime, newEndTime);
            }
          }
        }
        break;

      case 'ArrowRight':
        e.preventDefault();
        handled = true;
        if (keyboardState.adjustmentMode === 'move') {
          // Move event right by fine adjustment step
          newStartTime = adjustTimeByMinutes(selectedEvent.startTime, fineAdjustmentStep);
          newEndTime = adjustTimeByMinutes(selectedEvent.endTime, fineAdjustmentStep);
          
          // Update internal state
          updateEvents(prevEvents => 
            prevEvents.map(e => 
              e.id === selectedEvent.id 
                ? { ...e, startTime: newStartTime, endTime: newEndTime }
                : e
            )
          );
          
          // Call external callback
          if (onEventMove) {
            onEventMove(selectedEvent, newStartTime, newEndTime);
          }
        } else if (keyboardState.adjustmentMode === 'resize-start') {
          // Shrink start time (make event shorter)
          newStartTime = adjustTimeByMinutes(selectedEvent.startTime, fineAdjustmentStep);
          if (newStartTime.getTime() < selectedEvent.endTime.getTime()) {
            // Update internal state
            updateEvents(prevEvents => 
              prevEvents.map(e => 
                e.id === selectedEvent.id 
                  ? { ...e, startTime: newStartTime }
                  : e
              )
            );
            
            // Call external callback
            if (onEventResize) {
              onEventResize(selectedEvent, newStartTime, selectedEvent.endTime);
            }
          }
        } else if (keyboardState.adjustmentMode === 'resize-end') {
          // Extend end time (make event longer)
          newEndTime = adjustTimeByMinutes(selectedEvent.endTime, fineAdjustmentStep);
          
          // Update internal state
          updateEvents(prevEvents => 
            prevEvents.map(e => 
              e.id === selectedEvent.id 
                ? { ...e, endTime: newEndTime }
                : e
            )
          );
          
          // Call external callback
          if (onEventResize) {
            onEventResize(selectedEvent, selectedEvent.startTime, newEndTime);
          }
        }
        break;

      case 'Escape':
        e.preventDefault();
        handled = true;
        // Deselect event
        setKeyboardState({ selectedEventId: null, adjustmentMode: 'move' });
        break;

      case 'Tab':
        e.preventDefault();
        handled = true;
        // Cycle through adjustment modes
        setKeyboardState(prev => ({
          ...prev,
          adjustmentMode: prev.adjustmentMode === 'move' ? 'resize-start' : 
                         prev.adjustmentMode === 'resize-start' ? 'resize-end' : 'move'
        }));
        break;
    }

    if (handled) {
      e.stopPropagation();
    }
  }, [keyboardState, events, onEventMove, onEventResize, adjustTimeByMinutes, fineAdjustmentStep, updateEvents]);

  /**
   * Effect: Add global mouse and keyboard event listeners during drag operations
   * 
   * Sets up document-level event listeners when drag state is active:
   * - Mouse move events for continuous drag tracking
   * - Mouse up events for drag completion
   * - Updates cursor style and disables text selection during drag
   * 
   * Cleanup automatically removes listeners when drag ends
   */
  React.useEffect(() => {
    if (dragState?.isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = dragState.dragType === 'move' ? 'grabbing' : 'col-resize';
      document.body.style.userSelect = 'none';

      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }
  }, [dragState, handleMouseMove, handleMouseUp]);

  /**
   * =============================================================================
   * CONTEXT MENU FUNCTIONS
   * =============================================================================
   */

  /**
   * Show context menu for event actions
   */
  const handleEventContextMenu = useCallback((e: React.MouseEvent, eventId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      eventId,
      x: e.clientX,
      y: e.clientY
    });
  }, []);

  /**
   * Hide context menu when clicking elsewhere
   */
  const handleCloseContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  /**
   * Initialize form for editing an event
   */
  const handleEditEvent = useCallback((eventId: string) => {
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    setEditingEvent(event);
    setEventForm({
      title: event.title,
      description: event.description || '',
      startTime: event.startTime ? event.startTime.toISOString().slice(0, 16) : '',
      endTime: event.endTime ? event.endTime.toISOString().slice(0, 16) : '',
      personId: event.personId || '',
      employeeId: event.employeeId || '',
      type: event.type || 'work'
    });
    setShowEventModal(true);
    setContextMenu(null);
  }, [events]);

  /**
   * Save event changes
   */
  const handleSaveEvent = useCallback(() => {
    if (!editingEvent || !eventForm.title.trim()) return;

    const updatedEvent: TimelineEvent = {
      ...editingEvent,
      title: eventForm.title.trim(),
      description: eventForm.description.trim() || undefined,
      startTime: eventForm.startTime ? new Date(eventForm.startTime) : editingEvent.startTime,
      endTime: eventForm.endTime ? new Date(eventForm.endTime) : editingEvent.endTime,
      personId: eventForm.personId,
      employeeId: eventForm.employeeId,
      type: eventForm.type
    };

    updateEvents(prev => prev.map(e => e.id === editingEvent.id ? updatedEvent : e));
    setShowEventModal(false);
    setEditingEvent(null);
  }, [editingEvent, eventForm, updateEvents]);

  /**
   * Delete an event
   */
  const handleDeleteEvent = useCallback((eventId: string) => {
    if (window.confirm('Are you sure you want to delete this event?')) {
      updateEvents(prev => prev.filter(e => e.id !== eventId));
    }
    setContextMenu(null);
  }, [updateEvents]);

  /**
   * Copy an event
   */
  const handleCopyEvent = useCallback((eventId: string) => {
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    // Create a copy with new ID and offset time by 1 hour
    const startTime = event.startTime ? new Date(event.startTime.getTime() + 60 * 60 * 1000) : new Date();
    const endTime = event.endTime ? new Date(event.endTime.getTime() + 60 * 60 * 1000) : new Date(startTime.getTime() + 60 * 60 * 1000);

    const copiedEvent: TimelineEvent = {
      ...event,
      id: `${event.id}-copy-${Date.now()}`,
      title: `${event.title} (Copy)`,
      startTime,
      endTime
    };

    updateEvents(prev => [...prev, copiedEvent]);
    setContextMenu(null);
  }, [events, updateEvents]);

  /**
   * Effect: Close context menu when clicking elsewhere
   */
  useEffect(() => {
    if (contextMenu) {
      const handleClickOutside = () => {
        handleCloseContextMenu();
      };
      
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [contextMenu]);

  /**
   * Effect: Auto-scroll to default start hour on component mount and view changes
   * 
   * Automatically scrolls the timeline to show the configured default start hour
   * when the component mounts or when view type/date changes. Uses setTimeout
   * to ensure DOM rendering is complete before scrolling.
   * 
   * Only applies to day/week views (month view shows full timeline)
   */
  React.useEffect(() => {
    if (timelineContainerRef.current && viewType !== 'month') {
      const slotWidth = getSlotWidth();
      const slotsPerHour = 60 / timeSlotDuration;
      const targetSlotIndex = defaultStartHour * slotsPerHour;
      const scrollPosition = targetSlotIndex * slotWidth;
      
      // Delay the scroll to ensure the DOM has rendered
      const timer = setTimeout(() => {
        if (timelineContainerRef.current) {
          timelineContainerRef.current.scrollLeft = scrollPosition;
        }
      }, 100);
      
      return () => clearTimeout(timer);
    }
  }, [viewType, selectedDate, defaultStartHour, timeSlotDuration, getSlotWidth]);

  /**
   * Effect: Add keyboard event listeners for event manipulation
   * 
   * Adds document-level keyboard event listeners when an event is selected.
   * Filters events to only handle keyboard input when the timeline component
   * or its children have focus, preventing interference with other UI elements.
   * 
   * Supports arrow keys for event adjustment and Tab for mode switching
   */
  React.useEffect(() => {
    if (keyboardState.selectedEventId) {
      const handleKeyDownWrapper = (e: KeyboardEvent) => {
        // Only handle if the timeline component or its children have focus
        const activeElement = document.activeElement;
        const timelineCard = document.querySelector('.timeline-view-component');
        if (timelineCard && (timelineCard === activeElement || timelineCard.contains(activeElement))) {
          handleKeyDown(e);
        }
      };
      
      document.addEventListener('keydown', handleKeyDownWrapper);
      return () => {
        document.removeEventListener('keydown', handleKeyDownWrapper);
      };
    }
  }, [keyboardState.selectedEventId, handleKeyDown]);

  // Handle column resizing
  /**
   * Handle mouse movement during column resizing
   * Updates the resource column width based on mouse position
   * @param e - Mouse move event with current cursor position
   */
  const handleColumnResize = useCallback((e: MouseEvent) => {
    if (!isResizingColumn) return;
    
    const newWidth = Math.max(120, Math.min(400, e.clientX - 20)); // Min 120px, max 400px
    setResourceColumnWidth(newWidth);
  }, [isResizingColumn]);

  /**
   * Handle end of column resizing operation
   * Cleans up resize state and event listeners
   */
  const handleColumnResizeEnd = useCallback(() => {
    setIsResizingColumn(false);
    document.body.style.cursor = '';
    document.body.style.userSelect = '';
  }, []);

  /**
   * Handle start of column resizing operation
   * Sets up resize state and cursor styling
   * @param e - Mouse event from the resize handle
   */
  const handleColumnResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsResizingColumn(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
  }, []);

  /**
   * Effect: Add document-level event listeners during column resize operations
   * 
   * Sets up mouse move and mouse up listeners when column resizing is active.
   * These document-level listeners ensure resize continues to work even when
   * the cursor moves outside the resize handle or component boundaries.
   */
  React.useEffect(() => {
    if (isResizingColumn) {
      document.addEventListener('mousemove', handleColumnResize);
      document.addEventListener('mouseup', handleColumnResizeEnd);
      
      return () => {
        document.removeEventListener('mousemove', handleColumnResize);
        document.removeEventListener('mouseup', handleColumnResizeEnd);
      };
    }
  }, [isResizingColumn, handleColumnResize, handleColumnResizeEnd]);

  /**
   * Effect: Add document-level mouse listeners during event creation
   * 
   * Sets up global mouse tracking when creating new events via drag:
   * - Mouse move events to update the preview of the new event
   * - Mouse up events to finalize event creation
   * - Updates cursor and disables text selection during creation
   * 
   * Cleanup removes listeners and restores normal cursor/selection
   */
  useEffect(() => {
    if (createEventState?.isCreating) {
      document.addEventListener('mousemove', handleCreateMouseMove);
      document.addEventListener('mouseup', handleCreateMouseUp);
      document.body.style.cursor = 'crosshair';
      document.body.style.userSelect = 'none';

      return () => {
        document.removeEventListener('mousemove', handleCreateMouseMove);
        document.removeEventListener('mouseup', handleCreateMouseUp);
        document.body.style.cursor = '';
        document.body.style.userSelect = '';
      };
    }
  }, [createEventState, handleCreateMouseMove, handleCreateMouseUp]);

  /**
   * Get the display title for the current view and date range
   * Formats the title based on view type (day/week/month)
   * @returns Formatted title string for the current view
   */
  const getViewTitle = (): string => {
    if (viewType === 'day') {
      return selectedDate.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } else if (viewType === 'week' || viewType === 'workWeek') {
      const startOfWeek = new Date(selectedDate);
      startOfWeek.setDate(selectedDate.getDate() - selectedDate.getDay());
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      
      return `${startOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${endOfWeek.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    } else {
      return selectedDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long'
      });
    }
  };

  /**
   * Generate unique dates for the timeline header based on view type
   * Creates array of dates to display in the time header row
   * @returns Array of unique Date objects for header display
   */
  const uniqueDates = useMemo(() => {
    const dates = new Set<string>();
    timeSlots.forEach(slot => {
      dates.add(slot.toDateString());
    });
    return Array.from(dates).map(dateStr => new Date(dateStr));
  }, [timeSlots]);

  const slotWidth = getSlotWidth();
  const totalWidth = timeSlots.length * slotWidth;

  return (
    <>
      <Card 
      className={`timeline-view-component ${className}`}
      tabIndex={0}
      style={{ outline: 'none' }}
    >
      <Card.Header>
        <Row className="align-items-center">
          <Col>
            <h4 className="mb-0 d-flex align-items-center">
              {getViewTitle()}
              {/* Holiday indicator for day view - displays colored badges for US holidays */}
              {viewType === 'day' && showHolidays && (() => {
                // Inline function: Render holiday badge with category-specific styling
                const holiday = isUSHoliday(selectedDate);
                if (holiday && holidayCategories.includes(holiday.category)) {
                  return (
                    <span 
                      className="ms-2 badge rounded-pill"
                      style={{ 
                        backgroundColor: holiday.category === 'federal' ? '#dc3545' : 
                                        holiday.category === 'religious' ? '#6f42c1' :
                                        holiday.category === 'cultural' ? '#fd7e14' : '#198754',
                        cursor: onHolidayClick ? 'pointer' : 'default',
                        fontSize: '0.5em'
                      }}
                      title={`${holiday.name} - ${holiday.description}`}
                      onClick={() => onHolidayClick?.(holiday)}
                    >
                      🎉 {holiday.name}
                    </span>
                  );
                }
                return null;
              })()}
            </h4>
            <small className="text-muted">
              {viewType === 'workWeek' ? 'Work Week' : viewType.charAt(0).toUpperCase() + viewType.slice(1)} View
              {keyboardState.selectedEventId && (
                <span className="ms-2 text-info">
                  • Use ← → arrows to adjust • Tab to change mode
                </span>
              )}
            </small>
          </Col>
          <Col xs="auto">
            <Button 
              variant="outline-secondary" 
              size="sm" 
              onClick={() => navigateDate('prev')}
              className="me-2"
            >
              ‹
            </Button>
            <Button 
              variant="outline-primary" 
              size="sm" 
              onClick={() => {
                const today = new Date();
                if (isControlledDate) {
                  onDateChange?.(today);
                } else {
                  setInternalCurrentDate(today);
                }
              }}
              className="me-2"
            >
              Today
            </Button>
            <Button 
              variant="outline-secondary" 
              size="sm" 
              onClick={() => navigateDate('next')}
            >
              ›
            </Button>
          </Col>
        </Row>
      </Card.Header>
      
      {/* Built-in Controls */}
      {(showViewTypeControl || showTimeSlotControl) && (
        <div className="p-3 border-bottom bg-light">
          <div className="d-flex align-items-center gap-4 flex-wrap">
            {showViewTypeControl && (
              <div className="d-flex align-items-center gap-3">
                <span className="fw-bold">View Type:</span>
                <ButtonGroup size="sm">
                  <Button 
                    variant={viewType === 'day' ? 'primary' : 'outline-primary'}
                    onClick={() => {
                      if (isControlledViewType) {
                        onViewTypeChange?.('day');
                      } else {
                        setInternalViewType('day');
                      }
                    }}
                  >
                    Day
                  </Button>
                  <Button 
                    variant={viewType === 'workWeek' ? 'primary' : 'outline-primary'}
                    onClick={() => {
                      if (isControlledViewType) {
                        onViewTypeChange?.('workWeek');
                      } else {
                        setInternalViewType('workWeek');
                      }
                    }}
                  >
                    Work Week
                  </Button>
                  <Button 
                    variant={viewType === 'week' ? 'primary' : 'outline-primary'}
                    onClick={() => {
                      if (isControlledViewType) {
                        onViewTypeChange?.('week');
                      } else {
                        setInternalViewType('week');
                      }
                    }}
                  >
                    Week
                  </Button>
                </ButtonGroup>
              </div>
            )}
            
            {showTimeSlotControl && (
              <div className="d-flex align-items-center gap-2">
                <span className="fw-bold">Time Slots:</span>
                <select 
                  className="form-select form-select-sm"
                  style={{ width: 'auto' }}
                  value={timeSlotDuration}
                  onChange={(e) => {
                    onTimeSlotDurationChange?.(Number(e.target.value));
                  }}
                >
                  <option value={15}>15 min</option>
                  <option value={30}>30 min</option>
                  <option value={60}>60 min</option>
                </select>
              </div>
            )}
            
          </div>
        </div>
      )}
      
      <Card.Body className="p-0 position-relative">
        <div 
          ref={timelineContainerRef}
          className="timeline-view-container" 
          style={{ 
            overflowX: 'scroll', 
            width: '100%', 
            maxHeight: '70vh',
            scrollbarWidth: 'auto',
            msOverflowStyle: 'scrollbar'
          }}
        >
          <style>
            {`
              .timeline-view-container::-webkit-scrollbar {
                height: 16px;
              }
              .timeline-view-container::-webkit-scrollbar-track {
                background: #f1f1f1;
                border-radius: 8px;
              }
              .timeline-view-container::-webkit-scrollbar-thumb {
                background: #888;
                border-radius: 8px;
              }
              .timeline-view-container::-webkit-scrollbar-thumb:hover {
                background: #555;
              }
              .resource-column-resizer {
                position: absolute;
                right: -3px;
                top: 0;
                bottom: 0;
                width: 6px;
                cursor: col-resize;
                background: transparent;
                z-index: 10;
              }
              .resource-column-resizer:hover {
                background: #007bff;
                opacity: 0.5;
              }
              .vertical-drag-target {
                transition: all 0.2s ease;
              }
              @keyframes pulse {
                0% { opacity: 0.7; }
                50% { opacity: 1; }
                100% { opacity: 0.7; }
              }
              .vertical-dragging {
                transform: scale(1.05);
                border: 2px dashed rgba(255, 255, 255, 0.8) !important;
                box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3) !important;
                animation: bounce 0.6s ease-in-out infinite alternate;
              }
              @keyframes bounce {
                0% { transform: scale(1.05) translateY(0px); }
                100% { transform: scale(1.05) translateY(-3px); }
              }
              .overlapping-event {
                background: repeating-linear-gradient(
                  45deg,
                  transparent,
                  transparent 3px,
                  rgba(255, 255, 255, 0.1) 3px,
                  rgba(255, 255, 255, 0.1) 6px
                ) !important;
                border: 2px solid rgba(220, 53, 69, 0.8) !important;
                animation: conflict-pulse 2s ease-in-out infinite;
              }
              @keyframes conflict-pulse {
                0% { box-shadow: 0 0 0 0 rgba(220, 53, 69, 0.4); }
                50% { box-shadow: 0 0 0 4px rgba(220, 53, 69, 0.1); }
                100% { box-shadow: 0 0 0 0 rgba(220, 53, 69, 0.4); }
              }
            `}
          </style>
          {/* Time Header */}
          {showTimeHeader && (
            <div className="time-header sticky-top bg-white border-bottom" style={{ zIndex: 10 }}>
              <div className="d-flex" style={{ width: '100%' }}>
                <div className="person-header-cell px-2 py-0 bg-light border-end fw-bold small position-relative" style={{ width: resourceColumnWidth, minWidth: resourceColumnWidth }}>
                  Resource
                  <div 
                    className="resource-column-resizer"
                    onMouseDown={handleColumnResizeStart}
                  />
                </div>
                <div className="overflow-hidden flex-grow-1">
                  <div style={{ width: totalWidth, minWidth: '100%' }}>
                    {viewType === 'month' ? (
                      <div className="d-flex">
                        {/* Render date headers for single-row layout */}
                        {uniqueDates.map(date => (
                          <div
                            key={date.toISOString()}
                            className="text-center p-2 border-end bg-light fw-bold"
                            style={{ width: slotWidth, minWidth: slotWidth }}
                          >
                            <div>{formatDateHeader(date)}</div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <>
                        {/* Date headers row (only show if multiple days) */}
                        {uniqueDates.length > 1 && (
                          <div className="d-flex">
                            {/* Render date headers with calculated widths for multi-day views */}
                            {uniqueDates.map(date => {
                              const slotsForDate = timeSlots.filter(slot => 
                                slot.toDateString() === date.toDateString()
                              ).length;
                              const dateWidth = slotsForDate * slotWidth;
                              
                              return (
                                <div
                                  key={date.toISOString()}
                                  className="text-center px-1 py-0 border-end bg-secondary text-white fw-bold d-flex align-items-center justify-content-center small"
                                  style={{ width: dateWidth, minWidth: dateWidth, height: '24px' }}
                                >
                                  {formatDateHeader(date)}
                                </div>
                              );
                            })}
                          </div>
                        )}
                        {/* Time slot headers row */}
                        <div className="d-flex" style={{ borderTop: uniqueDates.length > 1 ? '1px solid #dee2e6' : 'none' }}>
                          {/* Render time slot headers with formatted times */}
                          {timeSlots.map((slot, index) => (
                            <div
                              key={index}
                              className="text-center px-1 py-0 border-end bg-light small fw-bold"
                              style={{ 
                                width: slotWidth, 
                                minWidth: slotWidth,
                                height: '20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '0.7rem'
                              }}
                            >
                              {formatTime(slot)}
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Person Rows */}
          <div className="person-rows">
            {/* Render person/employee rows with their events and time slots */}
            {people.map((person, personIndex) => {
              const personEvents = getEventsForPerson(person.id);
              const isDropTarget = dragState?.isVerticalDrag && dragState.currentPersonId === person.id && dragState.currentPersonId !== dragState.originalPersonId;
              
              // Get the original event being dragged for preview
              const draggedEvent = dragState && isDropTarget ? events.find(e => e.id === dragState.eventId) : null;
              
              return (
                <div 
                  key={person.id} 
                  className={`person-row border-bottom ${isDropTarget ? 'vertical-drag-target' : ''}`} 
                  style={{ 
                    height: rowHeight,
                    backgroundColor: isDropTarget ? 'rgba(0, 123, 255, 0.05)' : undefined,
                    border: isDropTarget ? '2px dashed #007bff' : undefined,
                    boxSizing: 'border-box'
                  }}
                >
                  <div className="d-flex h-100">
                    {/* Person Info Column */}
                    <div className="person-info border-end px-2 py-0 d-flex align-items-center bg-light position-relative" style={{ width: resourceColumnWidth, minWidth: resourceColumnWidth }}>
                      <div 
                        className="rounded-circle me-1 d-flex align-items-center justify-content-center text-white fw-bold"
                        style={{ 
                          width: '20px', 
                          height: '20px', 
                          backgroundColor: person.color || '#6c757d',
                          fontSize: '0.6rem'
                        }}
                      >
                        {person.name.charAt(0)}
                      </div>
                      <div className="text-truncate">
                        <div className="fw-bold text-truncate" style={{ fontSize: '0.7rem' }}>{person.name}</div>
                        {person.role && (
                          <small className="text-muted text-truncate" style={{ fontSize: '0.5rem' }}>{person.role}</small>
                        )}
                      </div>
                      <div 
                        className="resource-column-resizer"
                        onMouseDown={handleColumnResizeStart}
                      />
                    </div>

                    {/* Time Slots Column */}
                    <div className="timeline-slots position-relative flex-grow-1">
                      {/* Time slot grid */}
                      <div className="d-flex h-100" style={{ width: totalWidth, minWidth: '100%' }}>
                        {/* Render clickable time slots for each person row */}
                        {timeSlots.map((slot, slotIndex) => (
                          <div
                            key={slotIndex}
                            className="time-slot border-end d-flex align-items-center justify-content-center"
                            style={{ 
                              width: slotWidth, 
                              minWidth: slotWidth,
                              height: '100%',
                              cursor: 'pointer'
                            }}
                            onClick={() => handleTimeSlotClick(slot, person.id)}
                            onMouseDown={(e) => handleTimeSlotMouseDown(e, slot, person.id)}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = '#f8f9fa';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = '';
                            }}
                          />
                        ))}
                      </div>

                      {/* Events overlay */}
                      <div ref={containerRef} className="events-overlay position-absolute w-100 h-100" style={{ top: 0, left: 0, pointerEvents: 'none' }}>
                        {/* Preview event for vertical drag drop target */}
                        {isDropTarget && draggedEvent && (
                          (() => {
                            // Create preview event with current drag times
                            const previewEvent = {
                              ...draggedEvent,
                              id: 'preview-event',
                              personId: person.id,
                              startTime: dragState!.currentStartTime,
                              endTime: dragState!.currentEndTime
                            };
                            
                            const previewPosition = getEventPosition(previewEvent);
                            if (previewPosition.width === 0) return null;
                            
                            const originalPersonColor = people.find(p => p.id === draggedEvent.personId)?.color || draggedEvent.color || '#0d6efd';
                            
                            return (
                              <div
                                key="preview-event"
                                className="timeline-event position-absolute rounded text-white small d-flex align-items-center"
                                style={{
                                  left: previewPosition.left,
                                  width: previewPosition.width,
                                  height: `${rowHeight - 6}px`,
                                  top: '3px',
                                  backgroundColor: `${originalPersonColor}aa`, // More transparent
                                  border: '2px dashed rgba(255, 255, 255, 0.9)',
                                  zIndex: 25,
                                  pointerEvents: 'none',
                                  opacity: 0.7,
                                  animation: 'pulse 1s infinite'
                                }}
                              >
                                <div className="px-2 py-1 w-100 d-flex align-items-center justify-content-between position-relative" style={{ minHeight: 0 }}>
                                  <div className="fw-bold text-truncate d-flex align-items-center" style={{ fontSize: '0.8rem' }}>
                                    {draggedEvent.title}
                                    <span className="ms-1 badge bg-success text-white" style={{ fontSize: '0.6rem' }}>
                                      📋 COPY
                                    </span>
                                  </div>
                                  
                                  {/* Duration badge in upper right corner */}
                                  {showDurationBadge && (
                                    <div 
                                      className="position-absolute rounded px-1"
                                      style={{
                                        top: '2px',
                                        right: '2px',
                                        ...getDurationBadgeStyles()
                                      }}
                                    >
                                      {((draggedEvent.endTime.getTime() - draggedEvent.startTime.getTime()) / (1000 * 60 * 60)).toFixed(1)}h
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })()
                        )}
                        {/* Render timeline events for this person with drag/drop support */}
                        {personEvents.map(event => {
                          const isDragging = dragState?.eventId === event.id;
                          const isVerticalDragging = isDragging && dragState?.isVerticalDrag;
                          const isSelected = keyboardState.selectedEventId === event.id;
                          const overlappingEvents = getOverlappingEvents(event);
                          const hasOverlaps = overlappingEvents.length > 0;
                          let position = getEventPosition(event);
                          
                          // Use drag state position if currently dragging this event
                          let displayEvent = event;
                          let visualEvent = event; // For time display - keep original times during drag
                          if (isDragging && dragState) {
                            // For positive stops, show snapped positions for consistent visual feedback
                            // For other modes, show raw positions for smooth fractional movement
                            if (positiveStops) {
                              // Use snapped positions for positive stops to ensure consistent left/right behavior
                              displayEvent = { ...event, startTime: dragState.snappedStartTime, endTime: dragState.snappedEndTime };
                            } else {
                              // Use raw times for smooth visual positioning for other snap modes
                              displayEvent = { ...event, startTime: dragState.currentStartTime, endTime: dragState.currentEndTime };
                            }
                            position = getEventPosition(displayEvent);
                            
                            // Keep original event times for display during drag
                            visualEvent = event;
                          }
                          
                          if (position.width === 0) return null;
                          
                          const eventColor = person.color || event.color || '#0d6efd';
                          
                          return (
                            <div
                              key={event.id}
                              className={`timeline-event position-absolute rounded text-white small d-flex align-items-center ${
                                isDragging ? 'shadow-lg' : ''
                              } ${isVerticalDragging ? 'vertical-dragging' : ''} ${isSelected ? 'selected-event' : ''} ${hasOverlaps ? 'overlapping-event' : ''}`}
                              style={{
                                left: position.left,
                                width: position.width,
                                height: `${rowHeight - 6}px`,
                                top: '3px',
                                backgroundColor: isVerticalDragging ? `rgba(0, 123, 255, 0.8)` : isDragging ? `${eventColor}dd` : eventColor,
                                pointerEvents: 'auto',
                                zIndex: isDragging ? 20 : isSelected ? 15 : 5,
                                overflow: 'visible',
                                border: isDragging ? '2px solid rgba(255,255,255,0.8)' : 
                                        isSelected ? `3px solid ${eventColor}` : 'none',
                                transform: isDragging ? 'scale(1.02)' : isSelected ? 'scale(1.01)' : 'none',
                                transition: isDragging ? 'none' : 'all 0.2s ease',
                                boxShadow: isSelected ? '0 0 10px rgba(0,0,0,0.3)' : 'none'
                              }}
                              onMouseDown={(e) => enableEventDrag ? handleMouseDown(e, event, 'move') : undefined}
                              onClick={() => handleEventClick(event)}
                              title={`${event.title}\n${event.startTime.toLocaleTimeString()} - ${event.endTime.toLocaleTimeString()}\n${event.description || ''}`}
                            >
                              {/* Resize handle - start */}
                              {enableEventResize && (
                                <div
                                  className="resize-handle resize-start position-absolute"
                                  style={{
                                    left: '-3px',
                                    top: 0,
                                    bottom: 0,
                                    width: '6px',
                                    cursor: 'ew-resize',
                                    backgroundColor: 'rgba(255,255,255,0.3)',
                                    opacity: 0,
                                    transition: 'opacity 0.2s'
                                  }}
                                  onMouseDown={(e) => handleMouseDown(e, event, 'resize-start')}
                                  onMouseEnter={(e) => { e.currentTarget.style.opacity = '1'; }}
                                  onMouseLeave={(e) => { e.currentTarget.style.opacity = '0'; }}
                                />
                              )}

                              {/* Event content */}
                              <div 
                                className="flex-grow-1 px-2 py-1 text-truncate d-flex flex-column justify-content-center position-relative"
                                style={{
                                  cursor: enableEventDrag ? 'grab' : 'pointer',
                                  minHeight: 0
                                }}
                              >
                                <div className="fw-bold text-truncate d-flex align-items-center" style={{ fontSize: '0.8rem' }}>
                                  {hasOverlaps && (
                                    <span 
                                      className="text-warning me-1" 
                                      style={{ fontSize: '0.7rem' }}
                                      title={`Overlaps with ${overlappingEvents.length} other event${overlappingEvents.length > 1 ? 's' : ''}: ${overlappingEvents.map(e => e.title).join(', ')}`}
                                    >
                                      ⚠️
                                    </span>
                                  )}
                                  {event.title}
                                  {isVerticalDragging && (
                                    <span className="ms-1 badge bg-success text-white" style={{ fontSize: '0.6rem', animation: 'pulse 1s infinite' }}>
                                      📋 COPY
                                    </span>
                                  )}
                                  {isSelected && !isVerticalDragging && (
                                    <span className="ms-1 badge bg-light text-dark" style={{ fontSize: '0.6rem' }}>
                                      {keyboardState.adjustmentMode === 'move' ? 'MOVE' :
                                       keyboardState.adjustmentMode === 'resize-start' ? 'START' : 'END'}
                                    </span>
                                  )}
                                </div>
                                {position.width > 100 && (
                                  <div style={{ fontSize: '0.7rem', opacity: 0.9 }}>
                                    {formatTime(visualEvent.startTime)} - {formatTime(visualEvent.endTime)}
                                  </div>
                                )}
                                {isSelected && position.width > 150 && (
                                  <div style={{ fontSize: '0.6rem', opacity: 0.8, marginTop: '2px' }}>
                                    ← → arrows, Tab to cycle
                                  </div>
                                )}
                                
                                {/* Duration badge in upper right corner */}
                                {showDurationBadge && (
                                  <div 
                                    className="position-absolute rounded px-1"
                                    style={{
                                      top: '2px',
                                      right: '2px',
                                      ...getDurationBadgeStyles()
                                    }}
                                  >
                                    {((displayEvent.endTime.getTime() - displayEvent.startTime.getTime()) / (1000 * 60 * 60)).toFixed(1)}h
                                  </div>
                                )}

                                {/* Context menu button */}
                                <div
                                  className="event-context-menu-btn"
                                  style={{
                                    position: 'absolute',
                                    right: '6px',
                                    bottom: '4px',
                                    width: '16px',
                                    height: '16px',
                                    backgroundColor: 'rgba(0, 0, 0, 0.6)',
                                    borderRadius: '3px',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '12px',
                                    color: 'white',
                                    opacity: 0.9,
                                    transition: 'opacity 0.2s, background-color 0.2s',
                                    zIndex: 25,
                                    border: '1px solid rgba(255, 255, 255, 0.2)'
                                  }}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleEventContextMenu(e, event.id);
                                  }}
                                  onMouseEnter={(e) => {
                                    e.currentTarget.style.opacity = '1';
                                    e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.8)';
                                  }}
                                  onMouseLeave={(e) => {
                                    e.currentTarget.style.opacity = '0.9';
                                    e.currentTarget.style.backgroundColor = 'rgba(0, 0, 0, 0.6)';
                                  }}
                                  title="Event options"
                                >
                                  ⋮
                                </div>
                              </div>

                              {/* Resize handle - end */}
                              {enableEventResize && (
                                <div
                                  className="resize-handle resize-end position-absolute"
                                  style={{
                                    right: '-3px',
                                    top: 0,
                                    bottom: 0,
                                    width: '6px',
                                    cursor: 'ew-resize',
                                    backgroundColor: 'rgba(255,255,255,0.3)',
                                    opacity: 0,
                                    transition: 'opacity 0.2s'
                                  }}
                                  onMouseDown={(e) => handleMouseDown(e, event, 'resize-end')}
                                  onMouseEnter={(e) => { e.currentTarget.style.opacity = '1'; }}
                                  onMouseLeave={(e) => { e.currentTarget.style.opacity = '0'; }}
                                />
                              )}
                            </div>
                          );
                        })}
                        
                        {/* Creating event preview */}
                        {createEventState?.isCreating && createEventState.personId === person.id && createEventState.startTime && createEventState.endTime && (
                          <div
                            className="timeline-event position-absolute rounded text-white small d-flex align-items-center creating-event"
                            style={{
                              ...getEventPosition({ 
                                startTime: createEventState.startTime, 
                                endTime: createEventState.endTime,
                                id: 'temp'
                              } as TimelineEvent),
                              height: `${rowHeight - 6}px`,
                              top: '3px',
                              backgroundColor: person.color ? `${person.color}66` : '#0d6efd66',
                              border: `2px dashed ${person.color || '#0d6efd'}`,
                              pointerEvents: 'none',
                              zIndex: 25
                            }}
                          >
                            <div className="px-2 fw-bold text-truncate" style={{ fontSize: '0.75rem' }}>
                              New Event
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Total Hours Badge */}
        <div 
          className="position-absolute bg-primary text-white px-3 py-2 rounded-pill shadow-sm d-flex align-items-center gap-2"
          style={{
            bottom: '15px',
            right: '15px',
            zIndex: 100,
            fontSize: '0.9rem',
            fontWeight: '600'
          }}
        >
          <span>⏰</span>
          <span>Total: {totalScheduledHours.toFixed(1)}h</span>
        </div>
      </Card.Body>
    </Card>
    
    {/* Context Menu */}
    {contextMenu && (
      <div
        style={{
          position: 'fixed',
          left: contextMenu.x,
          top: contextMenu.y,
          backgroundColor: 'white',
          border: '1px solid #ccc',
          borderRadius: '4px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
          zIndex: 1000,
          minWidth: '120px'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            padding: '8px 12px',
            cursor: 'pointer',
            borderBottom: '1px solid #eee'
          }}
          onClick={() => handleEditEvent(contextMenu.eventId)}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#f5f5f5';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
        >
          ✏️ Edit Event
        </div>
        <div
          style={{
            padding: '8px 12px',
            cursor: 'pointer',
            borderBottom: '1px solid #eee'
          }}
          onClick={() => handleCopyEvent(contextMenu.eventId)}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#f5f5f5';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
        >
          📋 Copy Event
        </div>
        <div
          style={{
            padding: '8px 12px',
            cursor: 'pointer',
            color: '#dc3545'
          }}
          onClick={() => handleDeleteEvent(contextMenu.eventId)}
          onMouseEnter={(e) => {
            e.currentTarget.style.backgroundColor = '#f5f5f5';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.backgroundColor = 'transparent';
          }}
        >
          🗑️ Delete Event
        </div>
      </div>
    )}

    {/* Event Edit Modal */}
    {showEventModal && (
      <div 
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1050
        }}
        onClick={() => setShowEventModal(false)}
      >
        <div 
          style={{
            backgroundColor: 'white',
            borderRadius: '8px',
            padding: '24px',
            minWidth: '500px',
            maxWidth: '90vw'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <h5>{editingEvent ? 'Edit Event' : 'New Event'}</h5>
          
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Title *</label>
            <input
              type="text"
              value={eventForm.title}
              onChange={(e) => setEventForm(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Enter event title"
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #ccc',
                borderRadius: '4px'
              }}
            />
          </div>
          
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Description</label>
            <textarea
              rows={2}
              value={eventForm.description}
              onChange={(e) => setEventForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter event description"
              style={{
                width: '100%',
                padding: '8px 12px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                resize: 'vertical'
              }}
            />
          </div>
          
          <div style={{ display: 'flex', gap: '16px', marginBottom: '16px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Start Time</label>
              <input
                type="datetime-local"
                value={eventForm.startTime}
                onChange={(e) => setEventForm(prev => ({ ...prev, startTime: e.target.value }))}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #ccc',
                  borderRadius: '4px'
                }}
              />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>End Time</label>
              <input
                type="datetime-local"
                value={eventForm.endTime}
                onChange={(e) => setEventForm(prev => ({ ...prev, endTime: e.target.value }))}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #ccc',
                  borderRadius: '4px'
                }}
              />
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: '16px', marginBottom: '24px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Person</label>
              <select
                value={eventForm.personId}
                onChange={(e) => setEventForm(prev => ({ ...prev, personId: e.target.value }))}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #ccc',
                  borderRadius: '4px'
                }}
              >
                <option value="">Select person...</option>
                {people.map(person => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Type</label>
              <select
                value={eventForm.type}
                onChange={(e) => setEventForm(prev => ({ ...prev, type: e.target.value as ShiftType }))}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  border: '1px solid #ccc',
                  borderRadius: '4px'
                }}
              >
                <option value="work">Work</option>
                <option value="meeting">Meeting</option>
                <option value="vacation">Vacation</option>
                <option value="sick_leave">Sick Leave</option>
                <option value="personal_day">Personal Day</option>
                <option value="training">Training</option>
                <option value="break">Break</option>
              </select>
            </div>
          </div>
          
          <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
            <button
              onClick={() => setShowEventModal(false)}
              style={{
                padding: '8px 16px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                backgroundColor: 'white',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
            <button
              onClick={handleSaveEvent}
              disabled={!eventForm.title.trim()}
              style={{
                padding: '8px 16px',
                border: 'none',
                borderRadius: '4px',
                backgroundColor: !eventForm.title.trim() ? '#ccc' : '#0d6efd',
                color: 'white',
                cursor: !eventForm.title.trim() ? 'not-allowed' : 'pointer'
              }}
            >
              {editingEvent ? 'Update Event' : 'Create Event'}
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  );
};

/**
 * =============================================================================
 * COMPONENT EXPORT
 * =============================================================================
 */

export default TimelineView;

/**
 * COMPONENT SUMMARY
 * =================
 * 
 * TimelineView is a comprehensive scheduling component that provides:
 * 
 * 🎯 **Core Features:**
 * - Horizontal timeline layout with configurable time slots
 * - Drag & drop with advanced threshold-based locking
 * - Fractional positioning within time slots for precise timing
 * - Multi-person scheduling with vertical drag switching
 * - Holiday integration with visual indicators
 * - Responsive Bootstrap-based UI
 * 
 * ⚡ **Advanced Drag Behavior:**
 * - **Positive Stops**: Threshold-based locking with configurable intervals
 * - **Smooth Movement**: Traditional drag with snapping at end
 * - **Fractional Positioning**: Events position at exact time within slots
 * - **Person Switching**: Drag events between people via vertical movement
 * 
 * 🛠️ **Configuration Options:**
 * - Time slot durations (15, 30, 45, 60 minutes)
 * - Positive stop intervals (5, 10, 15, 20, 30 minutes)
 * - Working hours and store hours enforcement
 * - Holiday categories and custom handling
 * - Controlled vs uncontrolled data patterns
 * 
 * 📊 **Data Support:**
 * - Modern: Employee/Shift interfaces
 * - Legacy: Person/TimelineEvent interfaces
 * - Both controlled and uncontrolled usage patterns
 * - Real-time event manipulation callbacks
 * 
 * 🎨 **UI Customization:**
 * - Multiple view types (day, week, workWeek, month)
 * - Configurable colors and themes
 * - Duration badges and visual indicators
 * - Responsive column widths and layouts
 */