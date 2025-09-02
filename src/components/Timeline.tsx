/**
 * =============================================================================
 * TIMELINE COMPONENT
 * =============================================================================
 * 
 * Timeline component for employee scheduling with vertical timeline layout.
 * Displays events/shifts chronologically with employee rows and time slots.
 * 
 * Key Features:
 * - Vertical timeline layout with employee rows
 * - Time-based event positioning and display
 * - Holiday integration with US holiday support
 * - Store hours enforcement for business constraints
 * - Both controlled and uncontrolled usage patterns
 * - Backward compatibility with legacy Person/Event interfaces
 * - Responsive design with configurable time ranges
 * 
 * Architecture:
 * - Employee-focused scheduling with shift management
 * - Event-driven callbacks for parent integration
 * - Configurable time display (12h/24h formats)
 * - Holiday display with customizable categories
 * 
 * @author Generated with Claude Code
 * @version 2.0.0
 */

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { Card, Row, Col, Button } from 'react-bootstrap';
import { Holiday, isUSHoliday } from '../utils/holidays';

/**
 * =============================================================================
 * INTERFACE DEFINITIONS
 * =============================================================================
 */

/**
 * Employee interface - represents a person who can be scheduled
 * Contains employee information and work constraints
 */
export interface Employee {
  /** Unique identifier for the employee */
  id: string;
  /** Employee's full name */
  name: string;
  /** Email address (optional) */
  email?: string;
  /** Department or team */
  department?: string;
  /** Job title or position */
  position?: string;
  /** Color for event display (hex format) */
  color?: string;
  /** Avatar image URL or data URI */
  avatar?: string;
  /** Default hourly pay rate */
  hourlyRate?: number;
  /** Maximum hours per week constraint */
  maxHoursPerWeek?: number;
  /** Working days (0=Sunday, 1=Monday, etc.) */
  workingDays?: number[];
}

/**
 * Types of shifts/events for employee scheduling
 */
export type ShiftType = 'work' | 'vacation' | 'sick_leave' | 'personal_day' | 'training' | 'meeting' | 'break';

/**
 * Shift interface - represents a scheduled work period or time-off
 */
export interface Shift {
  /** Unique shift identifier */
  id: string;
  /** Employee assigned to this shift */
  employeeId: string;
  /** Type of shift */
  type: ShiftType;
  /** Display title */
  title: string;
  /** Additional description */
  description?: string;
  /** Shift start time */
  startTime: Date;
  /** Shift end time (optional for all-day events) */
  endTime?: Date;
  /** Whether this is an all-day event */
  allDay?: boolean;
  /** Management approval status */
  approved?: boolean;
  /** Override hourly rate for this shift */
  hourlyRate?: number;
  /** Unpaid break time in minutes */
  breakTime?: number;
  /** Work location */
  location?: string;
  /** Additional notes */
  notes?: string;
}

/**
 * Legacy interface for backward compatibility
 * @deprecated Use Employee interface instead
 */
export interface Person extends Employee {}

/**
 * Timeline event interface for backward compatibility
 * @deprecated Use Shift interface instead
 */
export interface TimelineEvent extends Omit<Shift, 'employeeId' | 'type'> {
  /** Legacy person ID mapping */
  personId?: string;
  /** Optional employee ID for compatibility */
  employeeId?: string;
  /** Optional shift type for compatibility */
  type?: ShiftType;
  /** Legacy color override */
  color?: string;
  /** Legacy category classification */
  category?: string;
}

/**
 * Timeline component props interface
 * 
 * Supports both controlled and uncontrolled usage patterns:
 * - Controlled: External data management via props
 * - Uncontrolled: Internal state management with initial data
 * 
 * Key prop categories:
 * - Data props: Employee/shift data (controlled vs uncontrolled)
 * - Event callbacks: User interaction handlers
 * - UI customization: Visual appearance and layout options
 * - Date control: Current date management
 * - Holiday support: US holiday integration
 * - Store hours: Business constraints and validation
 */
export interface TimelineProps {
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
  onTimeSlotClick?: (date: Date, hour: number, personId?: string) => void;
  onEventsChange?: (events: TimelineEvent[]) => void; // Notify of internal changes
  
  // UI customization
  className?: string;
  startHour?: number;
  endHour?: number;
  hourHeight?: number;
  showAllDay?: boolean;
  timeFormat?: '12h' | '24h';
  
  // Date control
  date?: Date; // Controlled date
  initialDate?: Date; // Initial date (uncontrolled mode)
  onDateChange?: (date: Date) => void;
  
  // Holiday support
  showHolidays?: boolean; // Show holiday indicators (default: true)
  holidayCategories?: Holiday['category'][]; // Which categories to show (default: ['federal'])
  onHolidayClick?: (holiday: Holiday) => void;
  
  // Time slot and snapping controls
  timeSlotDuration?: number; // Minutes per time slot (default: 30)
  onTimeSlotDurationChange?: (duration: number) => void; // Callback for time slot changes
  
  // Advanced snapping controls
  enableSnapping?: boolean; // Enable/disable snapping (default: true)
  snapInterval?: number; // Custom snap interval in minutes (overrides automatic calculation)
  snapToTimeSlots?: boolean; // Snap to time slot boundaries (default: true)
  positiveStops?: boolean; // Enable positive stops - snap to predefined intervals (default: false)
  positiveStopInterval?: number; // Positive stop interval in minutes (default: auto-calculated)
  
  // Drag & drop controls
  enableEventDrag?: boolean; // Enable event dragging (default: true)
  enableEventResize?: boolean; // Enable event resizing (default: true)
  
  // Store hours limitations
  storeHours?: {
    openTime: string; // Format: "HH:mm" (24-hour)
    closeTime: string; // Format: "HH:mm" (24-hour)
    daysOfWeek?: number[]; // 0-6 (Sunday-Saturday), defaults to [1,2,3,4,5,6] (Mon-Sat)
    closedDays?: Date[]; // Specific dates when store is closed
    holidays?: Date[]; // Holiday dates when store is closed
  };
  enforceStoreHours?: boolean; // Whether to prevent scheduling outside store hours
}

/**
 * Timeline - Main functional component for employee scheduling timeline
 * 
 * Vertical timeline component that displays employee schedules with time slots.
 * Supports employee-focused scheduling, holiday integration, and business hours enforcement.
 * 
 * Key Features:
 * - Vertical timeline layout with employee rows
 * - Configurable time range display
 * - US holiday integration with visual indicators
 * - Store hours validation and constraints
 * - Both controlled and uncontrolled modes
 * - Legacy compatibility with Person/Event interfaces
 * 
 * @param props - TimelineProps configuration object
 * @returns JSX.Element - Rendered timeline component
 */
const Timeline: React.FC<TimelineProps> = ({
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
  onEventsChange,
  
  // UI customization
  className = '',
  startHour = 0,
  endHour = 24,
  hourHeight = 60,
  showAllDay = true,
  timeFormat = '12h',
  
  // Date control
  date: externalDate,
  initialDate = new Date(),
  onDateChange,
  
  // Holiday support
  showHolidays = true,
  holidayCategories = ['federal'],
  onHolidayClick,
  
  // Time slot and snapping controls
  timeSlotDuration = 30,
  onTimeSlotDurationChange,
  enableSnapping = true,
  snapInterval,
  snapToTimeSlots = true,
  positiveStops = false,
  positiveStopInterval,
  
  // Drag & drop controls
  enableEventDrag = true,
  enableEventResize = true,
  
  // Store hours limitations
  storeHours,
  enforceStoreHours = false
}) => {
  // Default employee data for standalone usage
  const defaultEmployees: Employee[] = [
    { 
      id: 'emp1', 
      name: 'Alice Johnson', 
      color: '#0d6efd',
      department: 'Engineering',
      position: 'Senior Developer',
      hourlyRate: 75,
      workingDays: [1, 2, 3, 4, 5] // Mon-Fri
    },
    { 
      id: 'emp2', 
      name: 'Bob Smith', 
      color: '#198754',
      department: 'Management',
      position: 'Project Manager',
      hourlyRate: 85,
      workingDays: [1, 2, 3, 4, 5]
    },
    { 
      id: 'emp3', 
      name: 'Carol Davis', 
      color: '#dc3545',
      department: 'Design',
      position: 'UX Designer',
      hourlyRate: 65,
      workingDays: [1, 2, 3, 4, 5]
    }
  ];
  
  // Default shift data for standalone usage
  const defaultShifts: Shift[] = [
    {
      id: 'shift1',
      employeeId: 'emp1',
      type: 'work',
      title: 'Morning Development',
      description: 'Feature development and code review',
      startTime: new Date(new Date().setHours(9, 0)),
      endTime: new Date(new Date().setHours(12, 0)),
      approved: true,
      hourlyRate: 75,
      location: 'Office - Desk A12'
    },
    {
      id: 'shift2',
      employeeId: 'emp2',
      type: 'meeting',
      title: 'Team Standup',
      description: 'Daily team synchronization',
      startTime: new Date(new Date().setHours(9, 0)),
      endTime: new Date(new Date().setHours(9, 30)),
      approved: true,
      location: 'Conference Room B'
    },
    {
      id: 'shift3',
      employeeId: 'emp3',
      type: 'work',
      title: 'UI Design Session',
      description: 'Working on user interface mockups',
      startTime: new Date(new Date().setHours(10, 0)),
      endTime: new Date(new Date().setHours(14, 0)),
      approved: true,
      hourlyRate: 65,
      breakTime: 30,
      location: 'Office - Design Studio'
    },
    {
      id: 'shift4',
      employeeId: 'emp1',
      type: 'training',
      title: 'React Workshop',
      description: 'Advanced React patterns training',
      startTime: new Date(new Date().setHours(14, 0)),
      endTime: new Date(new Date().setHours(16, 0)),
      approved: true,
      location: 'Training Room 1'
    }
  ];

  // Legacy default data for backward compatibility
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
   * Parse time string in HH:mm format to hours and minutes
   * @param timeStr - Time string in "HH:mm" format (e.g., "09:30")
   * @returns Object with hours and minutes as numbers
   */
  const parseTime = (timeStr: string): { hours: number; minutes: number } => {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return { hours, minutes };
  };
  
  /**
   * Check if a date/time falls within store operating hours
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
   * Adjust a time to fit within store hours constraints
   * Clamps times to store open/close boundaries when needed
   * @param date - Date context (not modified)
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
  const [internalDate, setInternalDate] = useState(initialDate);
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
  
  // Event editing state
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | null>(null);
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    startTime: '',
    endTime: '',
    personId: '',
    type: 'work' as ShiftType
  });
  
  // Determine controlled vs uncontrolled mode
  const isControlledShifts = externalShifts !== undefined;
  const isControlledEmployees = externalEmployees !== undefined;
  const isControlledEvents = externalEvents !== undefined;
  const isControlledPeople = externalPeople !== undefined;
  const isControlledDate = externalDate !== undefined;
  
  // Use controlled or internal state - Prioritize new employee-focused data
  const selectedDate = isControlledDate ? externalDate : internalDate;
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
   * =============================================================================
   * MEMOIZED CALCULATIONS
   * =============================================================================
   */
  
  /**
   * Generate array of hour numbers for the timeline display
   * Based on configured start and end hours
   * @returns Array of hour numbers for the timeline
   */
  const hours = useMemo(() => {
    const hoursList = [];
    for (let i = startHour; i < endHour; i++) {
      hoursList.push(i);
    }
    return hoursList;
  }, [startHour, endHour]);

  /**
   * =============================================================================
   * FORMATTING FUNCTIONS
   * =============================================================================
   */
  
  /**
   * Format hour number for display based on time format preference
   * @param hour - Hour in 24-hour format (0-23)
   * @returns Formatted time string
   */
  const formatTime = (hour: number): string => {
    if (timeFormat === '12h') {
      if (hour === 0) return '12 AM';
      if (hour === 12) return '12 PM';
      if (hour < 12) return `${hour} AM`;
      return `${hour - 12} PM`;
    }
    return `${hour.toString().padStart(2, '0')}:00`;
  };

  /**
   * Format event time for display with minutes
   * @param date - Date object containing the time to format
   * @returns Formatted time string with hours and minutes
   */
  const formatEventTime = (date: Date): string => {
    if (timeFormat === '12h') {
      return date.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit', 
        hour12: true 
      });
    }
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit', 
      hour12: false 
    });
  };

  // Context menu event handlers
  const handleEventContextMenu = useCallback((e: React.MouseEvent, eventId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      eventId,
      x: e.clientX,
      y: e.clientY
    });
  }, []);

  const handleCloseContextMenu = useCallback(() => {
    setContextMenu(null);
  }, []);

  const handleEditEvent = useCallback((eventId: string) => {
    const event = events.find(e => e.id === eventId);
    if (event) {
      setEditingEvent(event);
      const startTime = new Date(event.startTime);
      const endTime = new Date(event.endTime || event.startTime);
      setEventForm({
        title: event.title,
        description: event.description || '',
        startTime: `${startTime.getFullYear()}-${String(startTime.getMonth() + 1).padStart(2, '0')}-${String(startTime.getDate()).padStart(2, '0')}T${String(startTime.getHours()).padStart(2, '0')}:${String(startTime.getMinutes()).padStart(2, '0')}`,
        endTime: `${endTime.getFullYear()}-${String(endTime.getMonth() + 1).padStart(2, '0')}-${String(endTime.getDate()).padStart(2, '0')}T${String(endTime.getHours()).padStart(2, '0')}:${String(endTime.getMinutes()).padStart(2, '0')}`,
        personId: event.personId || '',
        type: event.type || 'work'
      });
      setShowEventModal(true);
    }
    setContextMenu(null);
  }, [events]);

  const handleDeleteEvent = useCallback((eventId: string) => {
    const updatedEvents = events.filter(e => e.id !== eventId);
    if (onEventsChange) {
      onEventsChange(updatedEvents);
    }
    setContextMenu(null);
  }, [events, onEventsChange]);

  const handleCopyEvent = useCallback((eventId: string) => {
    const event = events.find(e => e.id === eventId);
    if (event) {
      const newEvent: TimelineEvent = {
        ...event,
        id: `copied-${Date.now()}`,
        title: `${event.title} (Copy)`,
        startTime: new Date(event.startTime),
        endTime: new Date(event.endTime || event.startTime)
      };
      const updatedEvents = [...events, newEvent];
      if (onEventsChange) {
        onEventsChange(updatedEvents);
      }
    }
    setContextMenu(null);
  }, [events, onEventsChange]);

  const handleSaveEvent = useCallback(() => {
    if (!eventForm.title.trim()) return;
    
    const startTime = new Date(eventForm.startTime);
    const endTime = new Date(eventForm.endTime);
    
    if (editingEvent) {
      const updatedEvents = events.map(e =>
        e.id === editingEvent.id
          ? { ...e, title: eventForm.title, description: eventForm.description, startTime, endTime, personId: eventForm.personId, type: eventForm.type }
          : e
      );
      if (onEventsChange) {
        onEventsChange(updatedEvents);
      }
    }
    
    setShowEventModal(false);
    setEditingEvent(null);
    setEventForm({
      title: '',
      description: '',
      startTime: '',
      endTime: '',
      personId: '',
      type: 'work'
    });
  }, [eventForm, editingEvent, events, onEventsChange]);

  // Click outside to close context menu
  useEffect(() => {
    const handleClickOutside = () => {
      if (contextMenu) {
        setContextMenu(null);
      }
    };

    if (contextMenu) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [contextMenu]);

  /**
   * Smart snap-to-grid function with hierarchical snapping modes
   * 
   * Priority order:
   * 1. Positive Stops - predefined intervals with threshold-based movement
   * 2. Custom Snap Interval - User-defined fixed intervals
   * 3. Snap to Time Slots - Full time slot boundaries
   * 4. Default - 15-minute intervals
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
        // Auto-calculate: find largest interval that divides evenly into timeSlotDuration
        const maxSnapInterval = Math.min(timeSlotDuration, 60);
        effectiveSnapInterval = 15;
        
        for (let interval = 15; interval <= maxSnapInterval; interval += 15) {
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
      // Default fallback to 15-minute snapping
      effectiveSnapInterval = 15;
    }
    
    const snapDurationMs = effectiveSnapInterval * 60000;
    const roundedTime = new Date(Math.round(time.getTime() / snapDurationMs) * snapDurationMs);
    return roundedTime;
  }, [timeSlotDuration, enableSnapping, snapInterval, snapToTimeSlots, positiveStops, positiveStopInterval]);

  /**
   * Filter events to only show those for the selected date
   * Compares event date with selected date using date string comparison
   * @returns Array of events occurring on the selected date
   */
  const getEventsForDate = useMemo(() => {
    return events.filter(event => 
      event.startTime.toDateString() === selectedDate.toDateString()
    );
  }, [events, selectedDate]);

  /**
   * Filter events to show only all-day events
   * All-day events are those without end times or lasting 24+ hours
   * @returns Array of all-day events for the selected date
   */
  const getAllDayEvents = useMemo(() => {
    return getEventsForDate.filter(event => 
      !event.endTime || 
      (event.endTime.getTime() - event.startTime.getTime()) >= 24 * 60 * 60 * 1000
    );
  }, [getEventsForDate]);

  /**
   * Filter events to show only timed events (non all-day)
   * Timed events have specific start/end times lasting less than 24 hours
   * @returns Array of timed events for the selected date
   */
  const getTimedEvents = useMemo(() => {
    return getEventsForDate.filter(event => 
      event.endTime && 
      (event.endTime.getTime() - event.startTime.getTime()) < 24 * 60 * 60 * 1000
    );
  }, [getEventsForDate]);

  /**
   * Calculate pixel position for event display in timeline
   * Converts time-based positioning to pixel coordinates
   * @param event - Timeline event to position
   * @returns Object with top position and height in pixels
   */
  const getEventPosition = (event: TimelineEvent) => {
    const startHour = event.startTime.getHours();
    const startMinute = event.startTime.getMinutes();
    const top = (startHour - startHour) * hourHeight + (startMinute / 60) * hourHeight;
    
    let height = hourHeight / 2;
    if (event.endTime) {
      const endHour = event.endTime.getHours();
      const endMinute = event.endTime.getMinutes();
      const duration = (endHour * 60 + endMinute) - (startHour * 60 + startMinute);
      height = (duration / 60) * hourHeight;
    }
    
    return { top: `${top}px`, height: `${Math.max(height, 20)}px` };
  };

  const handleTimeSlotClick = (hour: number, personId?: string) => {
    // Create new event when clicking on empty time slot
    if (personId) {
      createNewEvent(hour, personId);
    }
    
    if (onTimeSlotClick) {
      const clickedTime = new Date(selectedDate);
      clickedTime.setHours(hour, 0, 0, 0);
      onTimeSlotClick(clickedTime, hour, personId);
    }
  };

  // Helper to create new shifts/events
  const createNewEvent = (hour: number, personId: string) => {
    // Check if date/time is within store hours
    if (!isWithinStoreHours(selectedDate)) {
      console.warn('Cannot create shift: Date is outside store hours');
      return;
    }
    
    let startTime = new Date(selectedDate);
    startTime.setHours(hour, 0, 0, 0);
    
    let endTime = new Date(startTime);
    endTime.setHours(hour + 1, 0, 0, 0); // Default 1 hour duration
    
    // Adjust times to store hours if needed
    startTime = adjustTimeToStoreHours(selectedDate, startTime);
    endTime = adjustTimeToStoreHours(selectedDate, endTime);
    
    // Final validation after adjustment
    if (!isWithinStoreHours(selectedDate, startTime, endTime)) {
      console.warn('Cannot create shift: Time is outside store hours');
      return;
    }
    
    // Create both new shift and event for compatibility
    const newShift: Shift = {
      id: `shift-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      employeeId: personId,
      type: 'work',
      title: 'New Shift',
      description: 'Click to edit',
      startTime,
      endTime,
      approved: false
    };
    
    const newEvent: TimelineEvent = {
      ...newShift,
      personId,
      category: newShift.type
    };

    // Add to shifts/events using controlled/uncontrolled pattern
    if (isControlledShifts) {
      // If using new employee-focused API, add to shifts
      // onShiftsChange?.([...shifts, newShift]);
    } else if (isControlledEvents) {
      // Legacy event handling
      onEventsChange?.([...events, newEvent]);
    } else {
      // Internal state management - prioritize shifts over events
      setInternalShifts(prev => [...prev, newShift]);
      setInternalEvents(prev => [...prev, newEvent]);
      onEventsChange?.([...events, newEvent]);
    }
  };

  const handleEventClick = (event: TimelineEvent) => {
    if (onEventClick) {
      onEventClick(event);
    }
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(selectedDate);
    if (direction === 'prev') {
      newDate.setDate(selectedDate.getDate() - 1);
    } else {
      newDate.setDate(selectedDate.getDate() + 1);
    }
    
    if (isControlledDate) {
      onDateChange?.(newDate);
    } else {
      setInternalDate(newDate);
    }
  };

  return (
    <>
      <Card className={`timeline-component ${className}`}>
      <Card.Header>
        <Row className="align-items-center">
          <Col>
            <h4 className="mb-0 d-flex align-items-center">
              {selectedDate.toLocaleDateString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
              {/* Holiday indicator */}
              {showHolidays && (() => {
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
                        fontSize: '0.6em'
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
                  setInternalDate(today);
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
      <Card.Body className="p-0">
        {showAllDay && getAllDayEvents.length > 0 && (
          <div className="all-day-events border-bottom p-2 bg-light">
            <small className="text-muted fw-bold">All Day</small>
            {getAllDayEvents.map(event => (
              <div
                key={event.id}
                className="d-flex align-items-center mt-1 p-1 rounded text-white small position-relative"
                style={{ 
                  backgroundColor: people.find(p => p.id === event.personId)?.color || event.color || '#198754',
                  cursor: onEventClick ? 'pointer' : 'default'
                }}
                onClick={() => handleEventClick(event)}
              >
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
                  title="Event options"
                >
                  ⋮
                </div>
                <strong className="me-2">{event.title}</strong>
                {event.description && (
                  <span className="text-truncate">{event.description}</span>
                )}
              </div>
            ))}
          </div>
        )}
        
        <div className="timeline-grid">
          {people.length > 0 ? (
            people.map(person => (
              <div key={person.id} className="person-timeline border-bottom">
                <div className="person-header p-2 fw-bold bg-light border-bottom d-flex align-items-center">
                  <div 
                    className="rounded-circle me-2 d-flex align-items-center justify-content-center text-white fw-bold"
                    style={{ 
                      width: '24px', 
                      height: '24px', 
                      backgroundColor: person.color || '#6c757d',
                      fontSize: '0.8rem'
                    }}
                  >
                    {person.name.charAt(0)}
                  </div>
                  {person.name}
                </div>
                <div className="person-hours">
                  {hours.map(hour => {
                    const hourEvents = getTimedEvents.filter(event => 
                      event.personId === person.id &&
                      event.startTime.getHours() === hour
                    );

                    return (
                      <div
                        key={`${person.id}-${hour}`}
                        className="timeline-hour border-bottom position-relative"
                        style={{ height: `${hourHeight}px` }}
                        onClick={() => handleTimeSlotClick(hour, person.id)}
                      >
                        <Row className="h-100 g-0">
                          <Col xs={2} className="border-end p-2 bg-light">
                            <small className="text-muted">{formatTime(hour)}</small>
                          </Col>
                          <Col xs={10} className="position-relative">
                            <div 
                              className="h-100 w-100"
                              style={{ cursor: onTimeSlotClick ? 'pointer' : 'default' }}
                            />
                            {hourEvents.map(event => {
                              const position = getEventPosition(event);
                              return (
                                <div
                                  key={event.id}
                                  className="position-absolute rounded text-white p-1 small overflow-hidden"
                                  style={{
                                    ...position,
                                    left: '2%',
                                    right: '2%',
                                    backgroundColor: person.color || event.color || '#0d6efd',
                                    cursor: onEventClick ? 'pointer' : 'default',
                                    zIndex: 10
                                  }}
                                  onClick={() => handleEventClick(event)}
                                >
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
                                    title="Event options"
                                  >
                                    ⋮
                                  </div>
                                  <div className="fw-bold text-truncate">{event.title}</div>
                                  <div className="text-truncate" style={{ fontSize: '0.75rem' }}>
                                    {formatEventTime(event.startTime)}
                                    {event.endTime && ` - ${formatEventTime(event.endTime)}`}
                                  </div>
                                  {event.description && (
                                    <div className="text-truncate mt-1" style={{ fontSize: '0.7rem', opacity: 0.9 }}>
                                      {event.description}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </Col>
                        </Row>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          ) : (
            <div className="single-timeline">
              {hours.map(hour => (
                <div
                  key={hour}
                  className="timeline-hour border-bottom position-relative"
                  style={{ height: `${hourHeight}px` }}
                  onClick={() => handleTimeSlotClick(hour)}
                >
                  <Row className="h-100 g-0">
                    <Col xs={2} className="border-end p-2 bg-light">
                      <small className="text-muted">{formatTime(hour)}</small>
                    </Col>
                    <Col xs={10} className="position-relative">
                      <div 
                        className="h-100 w-100"
                        style={{ cursor: onTimeSlotClick ? 'pointer' : 'default' }}
                      />
                      {getTimedEvents.filter(event => event.startTime.getHours() === hour).map(event => {
                        const position = getEventPosition(event);
                        const eventHour = event.startTime.getHours();
                        const isInRange = eventHour >= startHour && eventHour < endHour;
                        
                        if (!isInRange) return null;
                        
                        return (
                          <div
                            key={event.id}
                            className="position-absolute rounded text-white p-1 small overflow-hidden"
                            style={{
                              ...position,
                              left: '2%',
                              right: '2%',
                              backgroundColor: people.find(p => p.id === event.personId)?.color || event.color || '#0d6efd',
                              cursor: onEventClick ? 'pointer' : 'default',
                              zIndex: 10
                            }}
                            onClick={() => handleEventClick(event)}
                          >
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
                              title="Event options"
                            >
                              ⋮
                            </div>
                            <div className="fw-bold text-truncate">{event.title}</div>
                            <div className="text-truncate" style={{ fontSize: '0.75rem' }}>
                              {formatEventTime(event.startTime)}
                              {event.endTime && ` - ${formatEventTime(event.endTime)}`}
                            </div>
                            {event.description && (
                              <div className="text-truncate mt-1" style={{ fontSize: '0.7rem', opacity: 0.9 }}>
                                {event.description}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </Col>
                  </Row>
                </div>
              ))}
            </div>
          )}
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
        >
          <div
            style={{
              padding: '8px 12px',
              cursor: 'pointer',
              borderBottom: '1px solid #eee'
            }}
            onClick={() => handleEditEvent(contextMenu.eventId)}
          >
            ✏️ Edit
          </div>
          <div
            style={{
              padding: '8px 12px',
              cursor: 'pointer',
              borderBottom: '1px solid #eee'
            }}
            onClick={() => handleCopyEvent(contextMenu.eventId)}
          >
            📋 Copy
          </div>
          <div
            style={{
              padding: '8px 12px',
              cursor: 'pointer',
              color: '#dc3545'
            }}
            onClick={() => handleDeleteEvent(contextMenu.eventId)}
          >
            🗑️ Delete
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
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1050
          }}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '8px',
              padding: '24px',
              width: '90%',
              maxWidth: '500px',
              boxShadow: '0 4px 20px rgba(0,0,0,0.15)'
            }}
          >
            <h5 style={{ marginBottom: '20px' }}>
              {editingEvent ? 'Edit Event' : 'Create Event'}
            </h5>
            
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', marginBottom: '4px', fontWeight: '500' }}>Title</label>
              <input
                type="text"
                value={eventForm.title}
                onChange={(e) => setEventForm(prev => ({ ...prev, title: e.target.value }))}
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
                value={eventForm.description}
                onChange={(e) => setEventForm(prev => ({ ...prev, description: e.target.value }))}
                rows={3}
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

export default Timeline;