/**
 * =============================================================================
 * CALENDAR COMPONENT
 * =============================================================================
 * 
 * Advanced React calendar component optimized for employee scheduling and shift management.
 * Supports drag & drop functionality, holiday display, store hours enforcement,
 * and both controlled/uncontrolled usage patterns.
 * 
 * Key Features:
 * - Multiple view types (day, week, month) with responsive layouts
 * - Advanced drag & drop for event creation, movement, and resizing
 * - Employee-focused scheduling with shift types and approval workflows  
 * - US holiday integration with customizable categories
 * - Store hours enforcement with time constraints
 * - Real-time event snapping and validation
 * - Keyboard navigation and accessibility support
 * - Backward compatibility with legacy Person/Event interfaces
 * 
 * Architecture:
 * - Supports both controlled and uncontrolled modes for flexibility
 * - Event-driven callbacks for parent component integration
 * - Optimized rendering with React hooks and memoization
 * - Responsive design with Bootstrap components
 * 
 * @author Generated with Claude Code
 * @version 2.0.0
 */

import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { Card, Button, Row, Col, ButtonGroup, Badge, Modal, Form, InputGroup, Dropdown, DropdownButton } from 'react-bootstrap';
import { Holiday, isUSHoliday } from '../utils/holidays';

/**
 * =============================================================================
 * INTERFACE DEFINITIONS
 * =============================================================================
 */

/**
 * Employee interface - represents a person who can be scheduled
 * Contains all employee-specific information including work constraints
 */
export interface Employee {
  /** Unique identifier for the employee */
  id: string;
  /** Full name of the employee */
  name: string;
  /** Email address (optional) */
  email?: string;
  /** Department or team the employee belongs to */
  department?: string;
  /** Job title or position */
  position?: string;
  /** Color used for displaying employee's events (hex format) */
  color?: string;
  /** Avatar image URL or data URI */
  avatar?: string;
  /** Default hourly pay rate in currency units */
  hourlyRate?: number;
  /** Maximum hours per week constraint */
  maxHoursPerWeek?: number;
  /** Days of week employee works (0=Sunday, 1=Monday, etc.) */
  workingDays?: number[];
}

/**
 * Types of shifts/events that can be scheduled
 * Supports various employment scenarios and time-off types
 */
export type ShiftType = 'work' | 'vacation' | 'sick_leave' | 'personal_day' | 'training' | 'meeting' | 'break';

/**
 * Shift interface - represents a scheduled work period or time-off request
 * Contains timing, approval, and compensation information
 */
export interface Shift {
  /** Unique identifier for the shift */
  id: string;
  /** ID of the employee assigned to this shift */
  employeeId: string;
  /** Type/category of the shift */
  type: ShiftType;
  /** Date of the shift */
  date: Date;
  /** Start time (optional for all-day events) */
  startTime?: Date;
  /** End time (optional for all-day events) */
  endTime?: Date;
  /** Display title/description */
  title: string;
  /** Detailed description (optional) */
  description?: string;
  /** Whether this is an all-day event */
  allDay?: boolean;
  /** Whether the shift has been approved by management */
  approved?: boolean;
  /** Override hourly rate for this specific shift */
  hourlyRate?: number;
  /** Minutes of unpaid break time to deduct */
  breakTime?: number;
  /** Work location (optional) */
  location?: string;
  /** Additional notes */
  notes?: string;
}

/**
 * Legacy interface compatibility - maps to Employee
 * @deprecated Use Employee interface instead
 */
export interface Person extends Employee {}

/**
 * Legacy event interface for backward compatibility
 * @deprecated Use Shift interface instead
 */
export interface CalendarEvent extends Omit<Shift, 'employeeId' | 'type'> {
  /** Legacy person ID mapping */
  personId?: string;
  /** Optional employee ID for backward compatibility */
  employeeId?: string;
  /** Optional shift type for backward compatibility */
  type?: ShiftType;
  /** Legacy color override */
  color?: string;
}

/**
 * Available calendar view types
 * Each provides different levels of detail and time ranges
 */
export type CalendarView = 'day' | 'week' | 'month';

/**
 * Calendar component props interface
 * 
 * Supports both controlled and uncontrolled usage patterns:
 * - Controlled: Pass data via props, handle changes via callbacks
 * - Uncontrolled: Pass initial data, component manages internal state
 * 
 * Key prop categories:
 * - Data props: shifts/events, employees/people (controlled vs uncontrolled)
 * - Callbacks: Event handlers for user interactions
 * - Feature toggles: Enable/disable drag & drop functionality
 * - UI customization: Views, navigation, styling options
 * - Date control: Current date management
 * - Holiday support: US holiday integration
 * - Store hours: Business hours enforcement
 */
export interface CalendarProps {
  // Data props (controlled vs uncontrolled)
  shifts?: Shift[]; // External shifts (controlled mode)
  initialShifts?: Shift[]; // Initial shifts (uncontrolled mode)  
  employees?: Employee[]; // External employees
  initialEmployees?: Employee[]; // Initial employees (uncontrolled mode)
  
  // Legacy support
  events?: CalendarEvent[]; // External events (controlled mode)
  initialEvents?: CalendarEvent[]; // Initial events (uncontrolled mode)
  people?: Person[]; // External people
  initialPeople?: Person[]; // Initial people (uncontrolled mode)
  
  // Employee scheduling callbacks
  onDateClick?: (date: Date) => void;
  onShiftClick?: (shift: Shift) => void;
  onShiftMove?: (shift: Shift, newDate: Date, newStartTime?: Date, newEndTime?: Date) => void;
  onShiftResize?: (shift: Shift, newStartTime: Date, newEndTime: Date) => void;
  onTimeSlotClick?: (date: Date, hour?: number, employeeId?: string) => void;
  onShiftsChange?: (shifts: Shift[]) => void; // Notify of internal changes
  onShiftApproval?: (shift: Shift, approved: boolean) => void;
  
  // Legacy callbacks
  onEventClick?: (event: CalendarEvent) => void;
  onEventMove?: (event: CalendarEvent, newDate: Date, newStartTime?: Date, newEndTime?: Date) => void;
  onEventResize?: (event: CalendarEvent, newStartTime: Date, newEndTime: Date) => void;
  onEventsChange?: (events: CalendarEvent[]) => void; // Notify of internal changes
  
  // Feature toggles
  enableEventDrag?: boolean;
  enableEventResize?: boolean;
  
  // UI customization
  className?: string;
  showNavigation?: boolean;
  highlightToday?: boolean;
  view?: CalendarView; // Controlled view
  initialView?: CalendarView; // Initial view (uncontrolled mode)
  onViewChange?: (view: CalendarView) => void;
  showViewSelector?: boolean;
  startHour?: number;
  endHour?: number;
  timeFormat?: '12h' | '24h';
  
  // Date control
  currentDate?: Date; // Controlled date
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
 * Calendar - Main functional component for employee scheduling
 * 
 * Advanced calendar component with comprehensive drag & drop functionality,
 * holiday integration, and business hours enforcement. Supports both controlled
 * and uncontrolled usage patterns for maximum flexibility.
 * 
 * Key Features:
 * - Multiple view types (day, week, month)
 * - Drag & drop event creation, movement, and resizing
 * - Employee-focused scheduling with shift management
 * - US holiday display with customizable categories
 * - Store hours enforcement and validation
 * - Real-time event snapping and collision detection
 * - Keyboard navigation and accessibility
 * - Backward compatibility with legacy interfaces
 * 
 * @param props - CalendarProps configuration object
 * @returns JSX.Element - Rendered calendar component
 */
const Calendar: React.FC<CalendarProps> = ({
  // New employee-focused props
  shifts: externalShifts,
  initialShifts = [],
  employees: externalEmployees,
  initialEmployees = [],
  onShiftClick,
  onShiftMove,
  onShiftResize,
  onShiftsChange,
  onShiftApproval,
  
  // Legacy props (for backward compatibility)
  events: externalEvents,
  initialEvents = [],
  people: externalPeople,
  initialPeople = [],
  onEventClick,
  onEventMove,
  onEventResize,
  onEventsChange,
  
  // Common callbacks
  onDateClick,
  onTimeSlotClick,
  
  // Feature toggles
  enableEventDrag = true,
  enableEventResize = true,
  
  // UI customization
  className = '',
  showNavigation = true,
  highlightToday = true,
  view: controlledView,
  initialView = 'month',
  onViewChange,
  showViewSelector = true,
  startHour = 8,
  endHour = 18,
  timeFormat = '12h',
  
  // Date control
  currentDate: externalCurrentDate,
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
  
  // Store hours limitations
  storeHours,
  enforceStoreHours = false
}) => {
  // Default sample data for standalone usage - Employee focused
  const defaultEmployees: Employee[] = [
    { 
      id: 'emp1', 
      name: 'Alice Johnson', 
      email: 'alice.johnson@company.com',
      department: 'Operations',
      position: 'Manager',
      color: '#0d6efd',
      hourlyRate: 25.00,
      maxHoursPerWeek: 40,
      workingDays: [1, 2, 3, 4, 5] // Monday to Friday
    },
    { 
      id: 'emp2', 
      name: 'Bob Smith', 
      email: 'bob.smith@company.com',
      department: 'Sales',
      position: 'Sales Associate',
      color: '#198754',
      hourlyRate: 18.00,
      maxHoursPerWeek: 35,
      workingDays: [1, 2, 3, 4, 5, 6] // Monday to Saturday
    },
    { 
      id: 'emp3', 
      name: 'Carol Davis', 
      email: 'carol.davis@company.com',
      department: 'Customer Service',
      position: 'Representative',
      color: '#dc3545',
      hourlyRate: 16.50,
      maxHoursPerWeek: 30,
      workingDays: [0, 1, 2, 3, 4] // Sunday to Thursday
    }
  ];
  
  const defaultShifts: Shift[] = [
    {
      id: 'shift1',
      employeeId: 'emp1',
      type: 'work',
      title: 'Morning Shift',
      date: new Date(),
      startTime: new Date(new Date().setHours(9, 0)),
      endTime: new Date(new Date().setHours(17, 0)),
      approved: true,
      hourlyRate: 25.00,
      breakTime: 60,
      location: 'Main Office'
    },
    {
      id: 'shift2',
      employeeId: 'emp2',
      type: 'work',
      title: 'Sales Floor',
      date: new Date(),
      startTime: new Date(new Date().setHours(10, 0)),
      endTime: new Date(new Date().setHours(18, 0)),
      approved: true,
      hourlyRate: 18.00,
      breakTime: 30,
      location: 'Retail Floor'
    },
    {
      id: 'shift3',
      employeeId: 'emp1',
      type: 'vacation',
      title: 'Vacation Day',
      date: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
      allDay: true,
      approved: true,
      notes: 'Family vacation'
    }
  ];

  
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

  // Internal state management
  const [internalView, setInternalView] = useState<CalendarView>(initialView);
  const [internalCurrentDate, setInternalCurrentDate] = useState(initialDate);
  
  // Handle both new employee-focused data and legacy data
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
  const [internalEvents, setInternalEvents] = useState<CalendarEvent[]>(
    internalShifts.map(shift => ({ ...shift, personId: shift.employeeId }))
  );
  const [internalPeople, setInternalPeople] = useState<Person[]>(internalEmployees);
  const [dragState, setDragState] = useState<{
    isDragging: boolean;
    eventId: string;
    dragType: 'move' | 'resize';
    startX: number;
    startY: number;
    originalDate: Date;
    originalStartTime?: Date;
    originalEndTime?: Date;
    originalPersonId: string;
    currentDate: Date;
    currentStartTime?: Date;
    currentEndTime?: Date;
    currentPersonId: string;
    isVerticalDrag: boolean;
    isCopyOperation: boolean;
    // Threshold-based movement tracking for positive stops
    thresholdSteps: number;
    lastThresholdX: number;
    accumulatedMovement: number;
  } | null>(null);
  const [showPersonModal, setShowPersonModal] = useState(false);
  const [editingPerson, setEditingPerson] = useState<Person | null>(null);
  const [visiblePeople, setVisiblePeople] = useState<Set<string>>(new Set());
  const [contextMenu, setContextMenu] = useState<{
    eventId: string;
    x: number;
    y: number;
  } | null>(null);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [showEventModal, setShowEventModal] = useState(false);
  const [keyboardState, setKeyboardState] = useState<{
    selectedEventId: string | null;
    adjustmentMode: 'move' | 'resize';
  }>({ selectedEventId: null, adjustmentMode: 'move' });
  // snapInterval is passed as prop
  const [fineAdjustmentStep] = useState(1); // minutes
  const [personForm, setPersonForm] = useState({
    name: '',
    email: '',
    department: '',
    position: '',
    color: '#0d6efd',
    hourlyRate: '',
    maxHoursPerWeek: '',
    workingDays: [1, 2, 3, 4, 5] as number[]
  });
  const [eventForm, setEventForm] = useState({
    title: '',
    description: '',
    startTime: '',
    endTime: '',
    personId: '',
    type: 'work' as ShiftType
  });
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Determine controlled vs uncontrolled mode
  const isControlledEvents = externalEvents !== undefined;
  const isControlledPeople = externalPeople !== undefined;
  const isControlledView = controlledView !== undefined;
  const isControlledDate = externalCurrentDate !== undefined;
  
  // Use controlled or internal state
  const currentView = isControlledView ? controlledView : internalView;
  const currentDate = isControlledDate ? externalCurrentDate : internalCurrentDate;
  const events = isControlledEvents ? externalEvents : internalEvents;
  const people = isControlledPeople ? externalPeople : internalPeople;

  // Initialize visible people with all people
  useEffect(() => {
    const allPeopleIds = new Set(people.map(p => p.id));
    setVisiblePeople(allPeopleIds);
  }, [people]);

  /**
   * =============================================================================
   * TIME MANIPULATION FUNCTIONS
   * =============================================================================
   */
  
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
   * Calculate pixel threshold for incremental movement in positive stops mode
   * 
   * This function implements the core logic for threshold-based movement:
   * Formula: width of time slot / (timeSlotDuration / positive stop interval)
   * 
   * Example with 30-minute time slots and 15-minute positive stops:
   * - Time slot width: 60px (estimated)
   * - Positive stops per slot: 30min ÷ 15min = 2 stops
   * - Threshold: 60px ÷ 2 = 30px per positive stop
   * 
   * @returns Pixel threshold for triggering movement to next position (0 if disabled)
   */
  const calculateMovementThreshold = useCallback((): number => {
    if (!positiveStops) {
      return 0; // No threshold-based movement when positive stops disabled
    }
    
    // Estimate time slot width based on view type (similar to TimelineView logic)
    const estimatedSlotWidth = currentView === 'day' ? 80 : currentView === 'week' ? 60 : 40;
    
    // Use provided interval or calculate automatically
    let effectiveInterval: number;
    
    if (positiveStopInterval) {
      effectiveInterval = positiveStopInterval;
    } else {
      // Auto-calculate: find largest interval that divides evenly into timeSlotDuration
      const maxSnapInterval = Math.min(timeSlotDuration, 60);
      effectiveInterval = 15;
      
      for (let interval = 15; interval <= maxSnapInterval; interval += 15) {
        if (timeSlotDuration % interval === 0) {
          effectiveInterval = interval;
        }
      }
    }
    
    // Calculate how many positive stops fit in one time slot
    const positiveStopsPerSlot = timeSlotDuration / effectiveInterval;
    
    // Calculate threshold: width of time slot / (timeSlotDuration / positive stop interval)
    const threshold = estimatedSlotWidth / positiveStopsPerSlot;
    
    return threshold;
  }, [positiveStops, positiveStopInterval, timeSlotDuration, currentView]);

  /**
   * Adjust time by a specific number of minutes
   * @param time - Original time to adjust
   * @param minutes - Number of minutes to add (can be negative)
   * @returns New Date object with adjusted time
   */
  const adjustTimeByMinutes = useCallback((time: Date, minutes: number): Date => {
    return new Date(time.getTime() + minutes * 60000);
  }, []);

  /**
   * =============================================================================
   * DRAG & DROP EVENT HANDLERS
   * =============================================================================
   */
  
  /**
   * Initialize drag operation when mouse is pressed on an event
   * Sets up drag state with original position and timing information
   * @param e - Mouse event from the drag handle
   * @param event - Calendar event being dragged
   * @param dragType - Type of drag operation (move or resize)
   */
  const handleEventMouseDown = useCallback((e: React.MouseEvent, event: CalendarEvent, dragType: 'move' | 'resize') => {
    if (!enableEventDrag && dragType === 'move') return;
    if (!enableEventResize && dragType === 'resize') return;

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
      originalDate: new Date(event.date),
      originalStartTime: event.startTime ? new Date(event.startTime) : undefined,
      originalEndTime: event.endTime ? new Date(event.endTime) : undefined,
      originalPersonId: event.personId || '',
      currentDate: new Date(event.date),
      currentStartTime: event.startTime ? new Date(event.startTime) : undefined,
      currentEndTime: event.endTime ? new Date(event.endTime) : undefined,
      currentPersonId: event.personId || '',
      isVerticalDrag: false,
      isCopyOperation: e.altKey || e.ctrlKey,
      // Initialize threshold-based movement tracking
      thresholdSteps: 0,
      lastThresholdX: startX,
      accumulatedMovement: 0
    });
  }, [enableEventDrag, enableEventResize]);

  /**
   * Handle mouse movement during drag operations with threshold-based positive stops
   * Supports both smooth movement and threshold-based locking behavior
   * @param e - Mouse move event with current cursor position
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

    // Implement threshold-based movement for positive stops
    if (positiveStops && !isVerticalDrag) {
      const threshold = calculateMovementThreshold();
      
      if (threshold > 0) {
        // Calculate movement since last mouse move
        const deltaMovement = currentX - dragState.lastThresholdX;
        const newAccumulatedMovement = dragState.accumulatedMovement + deltaMovement;
        
        // Check if we've accumulated enough movement to trigger the next step
        const absAccumulated = Math.abs(newAccumulatedMovement);
        
        if (absAccumulated >= threshold) {
          // Determine how many steps to move
          const stepsToMove = Math.floor(absAccumulated / threshold);
          const direction = newAccumulatedMovement > 0 ? 1 : -1;
          const actualSteps = stepsToMove * direction;
          
          // Update threshold step tracking
          const newThresholdSteps = dragState.thresholdSteps + actualSteps;
          const remainingMovement = newAccumulatedMovement - (actualSteps * threshold);
          
          // Update drag state with new position
          setDragState(prev => prev ? {
            ...prev,
            thresholdSteps: newThresholdSteps,
            lastThresholdX: currentX,
            accumulatedMovement: remainingMovement
          } : null);
          
          // Calculate time offset based on threshold steps
          const effectiveInterval = positiveStopInterval || 15; // fallback to 15 minutes
          const timeOffsetMinutes = newThresholdSteps * effectiveInterval;
          const timeOffsetMs = timeOffsetMinutes * 60000;
          
          let newStartTime = dragState.originalStartTime;
          let newEndTime = dragState.originalEndTime;
          
          if (dragState.dragType === 'move') {
            if (newStartTime && newEndTime) {
              const duration = newEndTime.getTime() - newStartTime.getTime();
              newStartTime = new Date(dragState.originalStartTime!.getTime() + timeOffsetMs);
              newEndTime = new Date(newStartTime.getTime() + duration);
            }
          }
          
          // Update drag state with new times (threshold-based)
          setDragState(prev => prev ? {
            ...prev,
            currentStartTime: newStartTime,
            currentEndTime: newEndTime
          } : null);
          
          return; // Exit early for threshold-based movement
        } else {
          // Update accumulated movement but don't change position
          setDragState(prev => prev ? {
            ...prev,
            lastThresholdX: currentX,
            accumulatedMovement: newAccumulatedMovement
          } : null);
          return; // Exit early, no position change yet
        }
      }
    }
    
    // Find the target date/time/person based on current mouse position
    const targetElement = document.elementFromPoint(e.clientX, e.clientY);
    let newDate = dragState.originalDate;
    let newStartTime = dragState.originalStartTime;
    let newEndTime = dragState.originalEndTime;
    let newPersonId = dragState.originalPersonId;
    
    // Handle vertical dragging for person switching
    if (isVerticalDrag && targetElement) {
      const personSection = targetElement.closest('[data-person-id]');
      if (personSection) {
        const personId = personSection.getAttribute('data-person-id');
        if (personId && personId !== dragState.originalPersonId) {
          newPersonId = personId;
        }
      }
    }
    
    // Handle horizontal dragging for time changes
    if (!isVerticalDrag && targetElement) {
      // Look for calendar grid cells or time slots
      const dateCell = targetElement.closest('[data-date]');
      const timeSlot = targetElement.closest('[data-time-slot]');
      
      if (dateCell) {
        const dateStr = dateCell.getAttribute('data-date');
        if (dateStr) {
          newDate = new Date(dateStr);
        }
      }
      
      if (timeSlot && dragState.originalStartTime && dragState.originalEndTime) {
        const timeStr = timeSlot.getAttribute('data-time-slot');
        if (timeStr) {
          const [hours, minutes] = timeStr.split(':').map(Number);
          const duration = dragState.originalEndTime.getTime() - dragState.originalStartTime.getTime();
          
          if (dragState.dragType === 'move') {
            newStartTime = new Date(newDate);
            newStartTime.setHours(hours, minutes, 0, 0);
            newStartTime = snapTimeToGrid(newStartTime);
            newEndTime = new Date(newStartTime.getTime() + duration);
          } else if (dragState.dragType === 'resize') {
            // For resize, determine if we're closer to start or end
            const originalDuration = dragState.originalEndTime!.getTime() - dragState.originalStartTime!.getTime();
            const midpoint = dragState.originalStartTime!.getTime() + (originalDuration / 2);
            const targetTime = new Date(newDate);
            targetTime.setHours(hours, minutes, 0, 0);
            
            if (targetTime.getTime() < midpoint) {
              // Resize start time
              newStartTime = snapTimeToGrid(targetTime);
              if (newStartTime.getTime() >= dragState.originalEndTime!.getTime()) {
                newStartTime = new Date(dragState.originalEndTime!.getTime() - (snapInterval || 15) * 60000);
              }
            } else {
              // Resize end time
              newEndTime = snapTimeToGrid(targetTime);
              if (newEndTime.getTime() <= dragState.originalStartTime!.getTime()) {
                newEndTime = new Date(dragState.originalStartTime!.getTime() + (snapInterval || 15) * 60000);
              }
            }
          }
        }
      }
    }
    
    // Visual feedback - highlight drop zones
    document.querySelectorAll('.calendar-drop-zone').forEach(el => {
      el.classList.remove('calendar-drop-zone');
    });
    
    if (targetElement) {
      const dropZone = targetElement.closest('.calendar-date-cell, .time-slot-cell');
      if (dropZone) {
        dropZone.classList.add('calendar-drop-zone');
      }
    }
    
    setDragState(prev => prev ? {
      ...prev,
      currentDate: newDate,
      currentStartTime: newStartTime,
      currentEndTime: newEndTime,
      currentPersonId: newPersonId,
      isVerticalDrag
    } : null);
  }, [dragState, snapTimeToGrid, calculateMovementThreshold]);

  /**
   * Complete drag operation and apply changes
   * Handles both move/resize operations and copy operations
   * Updates event data and triggers appropriate callbacks
   */
  const handleMouseUp = useCallback(() => {
    if (!dragState) return;

    const originalEvent = events.find(e => e.id === dragState.eventId);
    if (!originalEvent) {
      setDragState(null);
      return;
    }

    // Handle vertical dragging (copying event to different person) or copy operation
    if ((dragState.isVerticalDrag && dragState.currentPersonId !== dragState.originalPersonId) || dragState.isCopyOperation) {
      // Create a copy of the event for the new person or as a copy
      const newEvent: CalendarEvent = {
        ...originalEvent,
        id: `${originalEvent.id}_copy_${Date.now()}`, // Generate unique ID
        personId: dragState.currentPersonId,
        employeeId: dragState.currentPersonId,
        date: dragState.currentDate,
        startTime: dragState.currentStartTime || originalEvent.startTime,
        endTime: dragState.currentEndTime || originalEvent.endTime
      };

      // Add the new event to the calendar
      updateEvents(prevEvents => [...prevEvents, newEvent]);
    } else {
      // Handle normal horizontal dragging/resizing
      const dateChanged = dragState.currentDate.getTime() !== dragState.originalDate.getTime();
      const startTimeChanged = dragState.currentStartTime && dragState.originalStartTime && 
        dragState.currentStartTime.getTime() !== dragState.originalStartTime.getTime();
      const endTimeChanged = dragState.currentEndTime && dragState.originalEndTime &&
        dragState.currentEndTime.getTime() !== dragState.originalEndTime.getTime();

      if (dateChanged || startTimeChanged || endTimeChanged) {
        // Update the event in the events array
        updateEvents(prevEvents => 
          prevEvents.map(e => 
            e.id === originalEvent.id 
              ? { 
                  ...e, 
                  date: dragState.currentDate,
                  startTime: dragState.currentStartTime || e.startTime,
                  endTime: dragState.currentEndTime || e.endTime
                }
              : e
          )
        );
        
        // Call the appropriate callback
        if (dragState.dragType === 'move' && onEventMove) {
          onEventMove(originalEvent, dragState.currentDate, dragState.currentStartTime, dragState.currentEndTime);
        } else if (dragState.dragType === 'resize' && onEventResize && dragState.currentStartTime && dragState.currentEndTime) {
          onEventResize(originalEvent, dragState.currentStartTime, dragState.currentEndTime);
        }
      }
    }

    // Clean up drop zone highlighting
    document.querySelectorAll('.calendar-drop-zone').forEach(el => {
      el.classList.remove('calendar-drop-zone');
    });
    
    setDragState(null);
  }, [dragState, events, onEventMove, onEventResize]);

  /**
   * =============================================================================
   * STATE MANAGEMENT FUNCTIONS
   * =============================================================================
   */
  
  /**
   * Update events in both controlled and uncontrolled modes
   * Handles state synchronization between parent and internal state
   * @param updater - Function that takes current events and returns updated events
   */
  const updateEvents = useCallback((updater: (events: CalendarEvent[]) => CalendarEvent[]) => {
    if (isControlledEvents) {
      // In controlled mode, notify parent of changes
      const newEvents = updater(events);
      onEventsChange?.(newEvents);
    } else {
      // In uncontrolled mode, update internal state
      setInternalEvents(updater);
      // Still notify parent of changes
      onEventsChange?.(updater(events));
    }
  }, [isControlledEvents, events, onEventsChange]);

  /**
   * Update people/employees in both controlled and uncontrolled modes
   * @param updater - Function that takes current people and returns updated people
   */
  const updatePeople = useCallback((updater: (people: Person[]) => Person[]) => {
    if (isControlledPeople) {
      // In controlled mode, would need callback to notify parent
      // For now, just log - parent should handle updates
      console.warn('People updates in controlled mode not yet implemented');
    } else {
      // In uncontrolled mode, update internal state
      setInternalPeople(updater);
      setInternalEmployees(updater);
    }
  }, [isControlledPeople]);

  /**
   * =============================================================================
   * REACT EFFECTS
   * =============================================================================
   */
  
  /**
   * Effect: Add global mouse event listeners during drag operations
   * Sets up document-level event listeners when drag state is active
   * and cleans up when drag ends
   */
  useEffect(() => {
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
   * Effect: Close context menu when clicking elsewhere
   */
  useEffect(() => {
    if (contextMenu) {
      const handleClickOutside = (e: MouseEvent) => {
        handleCloseContextMenu();
      };
      
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [contextMenu]);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  /**
   * =============================================================================
   * UI EVENT HANDLERS
   * =============================================================================
   */
  
  /**
   * Handle calendar view changes (day/week/month)
   * Updates view in controlled or uncontrolled mode
   * @param newView - The new view type to switch to
   */
  const handleViewChange = (newView: CalendarView) => {
    if (isControlledView) {
      onViewChange?.(newView);
    } else {
      setInternalView(newView);
    }
    // Always notify parent of view changes
    onViewChange?.(newView);
  };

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

  /**
   * =============================================================================
   * DATE & VIEW UTILITY FUNCTIONS
   * =============================================================================
   */
  
  /**
   * Get all dates in the week containing the given date
   * Returns array of 7 dates starting from Sunday
   * @param date - Reference date to get the week for
   * @returns Array of 7 Date objects for the week
   */
  const getWeekDates = (date: Date): Date[] => {
    const startOfWeek = new Date(date);
    startOfWeek.setDate(date.getDate() - date.getDay());
    
    const weekDates = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      weekDates.push(day);
    }
    return weekDates;
  };

  /**
   * Get all dates to display in month view (6 weeks = 42 dates)
   * Includes dates from previous/next months to fill the grid
   * @param date - Reference date to get the month for
   * @returns Array of 42 Date objects for month grid
   */
  const getMonthDates = (date: Date): Date[] => {
    const firstDayOfMonth = new Date(date.getFullYear(), date.getMonth(), 1);
    const startDate = new Date(firstDayOfMonth);
    startDate.setDate(startDate.getDate() - startDate.getDay());
    
    const dates = [];
    for (let i = 0; i < 42; i++) {
      const current = new Date(startDate);
      current.setDate(startDate.getDate() + i);
      dates.push(current);
    }
    return dates;
  };

  /**
   * Get all events for a specific date, optionally filtered by person
   * Includes visibility filtering based on person visibility settings
   * @param date - Date to get events for
   * @param personId - Optional person ID to filter by
   * @returns Array of events for the date
   */
  const getEventsForDate = (date: Date, personId?: string): CalendarEvent[] => {
    return events.filter(event => {
      const matchesDate = event.date.toDateString() === date.toDateString();
      const matchesPerson = !personId || event.personId === personId;
      const isVisible = !personId || visiblePeople.has(personId);
      return matchesDate && matchesPerson && isVisible;
    });
  };
  
  /**
   * Get list of people who are currently visible in the calendar
   * Used for filtering which employees to show
   * @returns Array of visible people/employees
   */
  const getVisiblePeople = (): Person[] => {
    return people.filter(person => visiblePeople.has(person.id));
  };

  /**
   * Find a person by their ID
   * @param personId - ID of the person to find
   * @returns Person object or undefined if not found
   */
  const getPersonById = (personId: string): Person | undefined => {
    return people.find(person => person.id === personId);
  };

  /**
   * Check if a date is today
   * @param date - Date to check
   * @returns True if date is today, false otherwise
   */
  const isToday = (date: Date): boolean => {
    return date.toDateString() === new Date().toDateString();
  };

  /**
   * Check if a date is in the currently displayed month
   * @param date - Date to check
   * @returns True if date is in current month, false otherwise
   */
  const isCurrentMonth = (date: Date): boolean => {
    return date.getMonth() === currentDate.getMonth();
  };

  /**
   * Format duration between two times for display
   * @param startTime - Start time of the duration
   * @param endTime - End time of the duration
   * @returns Formatted duration string (e.g., "2h 30m", "45m", "1h")
   */
  const formatDuration = (startTime: Date, endTime: Date): string => {
    const durationMs = endTime.getTime() - startTime.getTime();
    const hours = Math.floor(durationMs / (1000 * 60 * 60));
    const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours === 0) {
      return `${minutes}m`;
    } else if (minutes === 0) {
      return `${hours}h`;
    } else {
      return `${hours}h ${minutes}m`;
    }
  };

  /**
   * =============================================================================
   * KEYBOARD NAVIGATION FUNCTIONS
   * =============================================================================
   */
  
  /**
   * Handle keyboard events for precise event adjustment
   * Supports arrow keys for moving/resizing events and Tab for mode switching
   * @param e - Keyboard event with key information
   */
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (!keyboardState.selectedEventId) return;

    const selectedEvent = events.find(event => event.id === keyboardState.selectedEventId);
    if (!selectedEvent || !selectedEvent.startTime || !selectedEvent.endTime) return;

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
        } else if (keyboardState.adjustmentMode === 'resize') {
          // Shrink end time (make event shorter)
          newEndTime = adjustTimeByMinutes(selectedEvent.endTime, -fineAdjustmentStep);
          if (newEndTime.getTime() <= selectedEvent.startTime.getTime()) {
            newEndTime = new Date(selectedEvent.startTime.getTime() + fineAdjustmentStep * 60000);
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
        } else if (keyboardState.adjustmentMode === 'resize') {
          // Extend end time (make event longer)
          newEndTime = adjustTimeByMinutes(selectedEvent.endTime, fineAdjustmentStep);
        }
        break;
        
      case 'Escape':
        // Deselect event
        setKeyboardState({ selectedEventId: null, adjustmentMode: 'move' });
        handled = true;
        break;
        
      case 'Tab':
        e.preventDefault();
        // Cycle through adjustment modes
        setKeyboardState(prev => ({
          ...prev,
          adjustmentMode: prev.adjustmentMode === 'move' ? 'resize' : 'move'
        }));
        handled = true;
        break;
    }

    if (handled && (newStartTime.getTime() !== selectedEvent.startTime.getTime() || newEndTime.getTime() !== selectedEvent.endTime.getTime())) {
      // Update the event
      updateEvents(prevEvents => 
        prevEvents.map(e => 
          e.id === selectedEvent.id 
            ? { ...e, startTime: newStartTime, endTime: newEndTime }
            : e
        )
      );
      
      // Call appropriate callback
      if (keyboardState.adjustmentMode === 'move' && onEventMove) {
        onEventMove(selectedEvent, selectedEvent.date, newStartTime, newEndTime);
      } else if (keyboardState.adjustmentMode === 'resize' && onEventResize) {
        onEventResize(selectedEvent, newStartTime, newEndTime);
      }
    }

    if (handled) {
      e.stopPropagation();
    }
  }, [keyboardState, events, onEventMove, onEventResize, adjustTimeByMinutes, fineAdjustmentStep, updateEvents]);

  // Add keyboard event listener for selected events
  useEffect(() => {
    if (keyboardState.selectedEventId) {
      const handleKeyDownWrapper = (e: KeyboardEvent) => {
        // Only handle if the calendar component or its children have focus
        const activeElement = document.activeElement;
        const calendarElement = containerRef.current;
        if (calendarElement && (calendarElement.contains(activeElement) || activeElement === calendarElement)) {
          handleKeyDown(e);
        }
      };
      
      document.addEventListener('keydown', handleKeyDownWrapper);
      return () => {
        document.removeEventListener('keydown', handleKeyDownWrapper);
      };
    }
  }, [keyboardState.selectedEventId, handleKeyDown]);

  // Make calendar focusable for keyboard events
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.setAttribute('tabindex', '0');
    }
  }, []);

  /**
   * Navigate to previous or next date based on current view type
   * Updates calendar to show different time periods
   * @param direction - Direction to navigate: 'prev' for previous, 'next' for next
   */
  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (currentView === 'day') {
      newDate.setDate(currentDate.getDate() + (direction === 'next' ? 1 : -1));
    } else if (currentView === 'week') {
      newDate.setDate(currentDate.getDate() + (direction === 'next' ? 7 : -7));
    } else {
      newDate.setMonth(currentDate.getMonth() + (direction === 'next' ? 1 : -1));
    }
    
    if (isControlledDate) {
      onDateChange?.(newDate);
    } else {
      setInternalCurrentDate(newDate);
    }
  };

  /**
   * Handle click events on calendar dates
   * Creates new events and triggers date click callbacks
   * @param date - The clicked date
   */
  const handleDateClick = (date: Date) => {
    // Create new event when clicking on empty date
    createNewEvent(date);
    
    if (onDateClick) {
      onDateClick(date);
    }
  };

  /**
   * Handle click events on calendar events
   * Manages event selection for keyboard controls and triggers callbacks
   * @param event - The clicked calendar event
   * @param e - Mouse event for preventing propagation
   */
  const handleEventClick = (event: CalendarEvent, e: React.MouseEvent) => {
    if (!dragState) {
      e.stopPropagation();
      if (onEventClick) {
        onEventClick(event);
      }
    }
  };

  /**
   * Handle click events on time slots
   * Creates new events at specific times and triggers callbacks
   * @param date - Date of the time slot
   * @param hour - Hour of the time slot (optional)
   * @param personId - ID of the person/employee (optional)
   */
  const handleTimeSlotClick = (date: Date, hour?: number, personId?: string) => {
    // Create new event when clicking on empty time slot
    createNewEvent(date, hour, personId);
    
    if (onTimeSlotClick) {
      onTimeSlotClick(date, hour, personId);
    }
  };

  /**
   * =============================================================================
   * EVENT CREATION FUNCTIONS
   * =============================================================================
   */
  
  /**
   * Create new calendar event with validation and store hours constraints
   * Generates new event with appropriate timing and person assignment
   * @param date - Date for the new event
   * @param hour - Optional specific hour for the event
   * @param personId - Optional specific person to assign event to
   */
  const createNewEvent = (date: Date, hour?: number, personId?: string) => {
    // Check if date/time is within store hours
    if (!isWithinStoreHours(date)) {
      console.warn('Cannot create event: Date is outside store hours');
      return;
    }
    
    let startTime: Date;
    let endTime: Date;
    
    if (hour !== undefined) {
      // Time slot click - create event with specific time
      startTime = new Date(date);
      startTime.setHours(hour, 0, 0, 0);
      endTime = new Date(startTime);
      endTime.setHours(hour + 1, 0, 0, 0); // Default 1 hour duration
      
      // Adjust times to store hours if needed
      startTime = adjustTimeToStoreHours(date, startTime);
      endTime = adjustTimeToStoreHours(date, endTime);
    } else {
      // Date click - create all-day event or default time
      startTime = new Date(date);
      startTime.setHours(9, 0, 0, 0); // Default to 9 AM
      endTime = new Date(date);
      endTime.setHours(10, 0, 0, 0); // Default 1 hour duration
      
      // Adjust times to store hours if needed
      startTime = adjustTimeToStoreHours(date, startTime);
      endTime = adjustTimeToStoreHours(date, endTime);
    }
    
    // Final validation after adjustment
    if (!isWithinStoreHours(date, startTime, endTime)) {
      console.warn('Cannot create event: Time is outside store hours');
      return;
    }
    
    const newEvent: CalendarEvent = {
      id: `shift-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      title: 'New Shift',
      description: 'Click to edit',
      date: new Date(date),
      startTime,
      endTime,
      personId: personId || people[0]?.id, // Use first person if no specific person
      employeeId: personId || people[0]?.id, // Map to employeeId
      type: 'work' as ShiftType // Default to work shift
    };

    // Add to events using the updateEvents helper
    updateEvents(prevEvents => [...prevEvents, newEvent]);
  };
  
  /**
   * =============================================================================
   * PERSON/EMPLOYEE MANAGEMENT FUNCTIONS
   * =============================================================================
   */
  
  /**
   * Initialize form for adding a new person/employee
   * Resets form state and opens the person modal
   */
  const handleAddPerson = () => {
    setEditingPerson(null);
    setPersonForm({
      name: '',
      email: '',
      department: '',
      position: '',
      color: `#${Math.floor(Math.random()*16777215).toString(16)}`,
      hourlyRate: '',
      maxHoursPerWeek: '40',
      workingDays: [1, 2, 3, 4, 5]
    });
    setShowPersonModal(true);
  };
  
  /**
   * Initialize form for editing an existing person/employee
   * Populates form with existing data and opens the person modal
   * @param person - Person to edit
   */
  const handleEditPerson = (person: Person) => {
    setEditingPerson(person);
    setPersonForm({
      name: person.name,
      email: person.email || '',
      department: person.department || '',
      position: person.position || '',
      color: person.color || '#0d6efd',
      hourlyRate: person.hourlyRate?.toString() || '',
      maxHoursPerWeek: person.maxHoursPerWeek?.toString() || '40',
      workingDays: person.workingDays || [1, 2, 3, 4, 5]
    });
    setShowPersonModal(true);
  };
  
  /**
   * Delete a person/employee and all their events
   * Shows confirmation dialog before deletion
   * @param personId - ID of the person to delete
   */
  const handleDeletePerson = (personId: string) => {
    if (window.confirm('Are you sure you want to delete this person? All their events will also be removed.')) {
      // Remove person
      updatePeople(prev => prev.filter(p => p.id !== personId));
      
      // Remove their events
      updateEvents(prev => prev.filter(e => e.personId !== personId));
      
      // Remove from visible people
      setVisiblePeople(prev => {
        const newSet = new Set(prev);
        newSet.delete(personId);
        return newSet;
      });
    }
  };
  
  /**
   * Save person/employee data from form
   * Validates form and either creates new person or updates existing
   */
  const handleSavePerson = () => {
    if (!personForm.name.trim()) return;
    
    const personData: Person = {
      id: editingPerson?.id || `person_${Date.now()}`,
      name: personForm.name.trim(),
      email: personForm.email.trim() || undefined,
      department: personForm.department.trim() || undefined,
      position: personForm.position.trim() || undefined,
      color: personForm.color,
      hourlyRate: personForm.hourlyRate ? parseFloat(personForm.hourlyRate) : undefined,
      maxHoursPerWeek: personForm.maxHoursPerWeek ? parseInt(personForm.maxHoursPerWeek) : undefined,
      workingDays: personForm.workingDays
    };
    
    if (editingPerson) {
      // Update existing person
      updatePeople(prev => prev.map(p => p.id === editingPerson.id ? personData : p));
    } else {
      // Add new person
      updatePeople(prev => [...prev, personData]);
      // Make new person visible
      setVisiblePeople(prev => {
        const newSet = new Set(prev);
        newSet.add(personData.id);
        return newSet;
      });
    }
    
    setShowPersonModal(false);
  };
  
  /**
   * Toggle visibility of a person in the calendar view
   * Used for filtering which employees are shown
   * @param personId - ID of the person to toggle
   */
  const togglePersonVisibility = (personId: string) => {
    setVisiblePeople(prev => {
      const newSet = new Set(prev);
      if (newSet.has(personId)) {
        newSet.delete(personId);
      } else {
        newSet.add(personId);
      }
      return newSet;
    });
  };
  
  /**
   * Toggle working day selection in person form
   * @param dayIndex - Day of week index (0=Sunday, 1=Monday, etc.)
   */
  const handleWorkingDayToggle = (dayIndex: number) => {
    setPersonForm(prev => ({
      ...prev,
      workingDays: prev.workingDays.includes(dayIndex)
        ? prev.workingDays.filter(d => d !== dayIndex)
        : [...prev.workingDays, dayIndex].sort()
    }));
  };

  /**
   * =============================================================================
   * EVENT MANAGEMENT FUNCTIONS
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
      personId: event.personId || event.employeeId || '',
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

    const updatedEvent: CalendarEvent = {
      ...editingEvent,
      title: eventForm.title.trim(),
      description: eventForm.description.trim() || undefined,
      startTime: eventForm.startTime ? new Date(eventForm.startTime) : editingEvent.startTime,
      endTime: eventForm.endTime ? new Date(eventForm.endTime) : editingEvent.endTime,
      personId: eventForm.personId,
      employeeId: eventForm.personId,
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

    const copiedEvent: CalendarEvent = {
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
   * =============================================================================
   * VIEW RENDERING FUNCTIONS
   * =============================================================================
   */
  
  /**
   * Render the month view with calendar grid
   * Shows 6 weeks of dates with events displayed as badges
   * @returns JSX.Element - Month view calendar grid
   */
  const renderMonthView = () => {
    const monthDates = getMonthDates(currentDate);
    
    return (
      <div className="calendar-grid">
        <Row className="g-0 border-bottom">
          {daysOfWeek.map(day => (
            <Col key={day} className="text-center p-2 fw-bold bg-light border-end">
              {day}
            </Col>
          ))}
        </Row>
        {Array.from({ length: 6 }, (_, weekIndex) => (
          <Row key={weekIndex} className="g-0">
            {monthDates.slice(weekIndex * 7, (weekIndex + 1) * 7).map(date => {
              const dayEvents = getEventsForDate(date);
              const isCurrentMonthDay = isCurrentMonth(date);
              const isTodayDate = isToday(date);
              
              return (
                <Col 
                  key={date.toISOString()} 
                  className={`calendar-day calendar-date-cell border-end border-bottom p-1 ${
                    !isCurrentMonthDay ? 'text-muted bg-light' : ''
                  } ${isTodayDate && highlightToday ? 'bg-primary-subtle' : ''}`}
                  style={{ height: '120px', cursor: onDateClick ? 'pointer' : 'default' }}
                  data-date={date.toISOString()}
                  onClick={() => handleDateClick(date)}
                >
                  <div className="d-flex flex-column h-100">
                    <div className={`text-end ${isTodayDate && highlightToday ? 'fw-bold' : ''}`}>
                      {date.getDate()}
                      {/* Holiday indicator */}
                      {showHolidays && (() => {
                        const holiday = isUSHoliday(date);
                        if (holiday && holidayCategories.includes(holiday.category)) {
                          return (
                            <div 
                              className="holiday-indicator d-inline-block ms-1"
                              style={{ 
                                width: '6px', 
                                height: '6px', 
                                borderRadius: '50%', 
                                backgroundColor: holiday.category === 'federal' ? '#dc3545' : 
                                                holiday.category === 'religious' ? '#6f42c1' :
                                                holiday.category === 'cultural' ? '#fd7e14' : '#198754',
                                cursor: onHolidayClick ? 'pointer' : 'default'
                              }}
                              title={`${holiday.name} - ${holiday.description}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                onHolidayClick?.(holiday);
                              }}
                            />
                          );
                        }
                        return null;
                      })()}
                    </div>
                    <div className="flex-grow-1 overflow-hidden">
                      {dayEvents.map(event => {
                        const person = event.personId ? getPersonById(event.personId) : null;
                        const isSelected = keyboardState.selectedEventId === event.id;
                        const showDuration = event.startTime && event.endTime && !event.allDay;
                        return (
                          <div
                            key={event.id}
                            className={`small text-white rounded px-1 mb-1 text-truncate d-flex align-items-center ${
                              dragState?.eventId === event.id ? 'calendar-dragging-event' : ''
                            } ${isSelected ? 'calendar-selected-event' : ''}`}
                            style={{ 
                              backgroundColor: person?.color || event.color || '#0d6efd',
                              cursor: enableEventDrag ? 'grab' : (onEventClick ? 'pointer' : 'default'),
                              border: isSelected ? '2px solid #fff' : 'none',
                              boxShadow: isSelected ? '0 0 0 2px rgba(13, 110, 253, 0.8)' : 'none'
                            }}
                            onClick={(e) => handleEventClick(event, e)}
                            onMouseDown={(e) => enableEventDrag ? handleEventMouseDown(e, event, 'move') : undefined}
                            title={`${event.title}${person ? ` - ${person.name}` : ''}${showDuration ? ` (${formatDuration(event.startTime!, event.endTime!)})` : ''}`}
                          >
                            {person && (
                              <span className="me-1" style={{ fontSize: '0.7rem' }}>
                                {person.name.charAt(0)}
                              </span>
                            )}
                            <span className="text-truncate flex-grow-1">{event.title}</span>
                            {showDuration && (
                              <span className="ms-1 badge bg-light text-dark" style={{ fontSize: '0.6rem' }}>
                                {formatDuration(event.startTime!, event.endTime!)}
                              </span>
                            )}
                            {/* Resize handles for timed events */}
                            {enableEventResize && event.startTime && event.endTime && (
                              <>
                                <div
                                  className="resize-handle resize-handle-left"
                                  style={{
                                    position: 'absolute',
                                    left: 0,
                                    top: 0,
                                    bottom: 0,
                                    width: '4px',
                                    cursor: 'col-resize',
                                    backgroundColor: 'rgba(255, 255, 255, 0.3)',
                                    borderLeft: '1px solid rgba(255, 255, 255, 0.6)'
                                  }}
                                  onMouseDown={(e) => {
                                    e.stopPropagation();
                                    handleEventMouseDown(e, event, 'resize');
                                  }}
                                />
                                <div
                                  className="resize-handle resize-handle-right"
                                  style={{
                                    position: 'absolute',
                                    right: 0,
                                    top: 0,
                                    bottom: 0,
                                    width: '4px',
                                    cursor: 'col-resize',
                                    backgroundColor: 'rgba(255, 255, 255, 0.3)',
                                    borderRight: '1px solid rgba(255, 255, 255, 0.6)'
                                  }}
                                  onMouseDown={(e) => {
                                    e.stopPropagation();
                                    handleEventMouseDown(e, event, 'resize');
                                  }}
                                />
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </Col>
              );
            })}
          </Row>
        ))}
      </div>
    );
  };

  /**
   * Render the week view with time slots and events
   * Shows hourly time slots for 7 days with positioned events
   * @returns JSX.Element - Week view time grid
   */
  const renderWeekView = () => {
    const weekDates = getWeekDates(currentDate);
    const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);

    return (
      <div className="week-view">
        <Row className="g-0 border-bottom bg-light">
          <Col xs={2} className="p-2 border-end"></Col>
          {weekDates.map(date => (
            <Col key={date.toISOString()} className="text-center p-2 border-end">
              <div className="fw-bold">{daysOfWeek[date.getDay()]}</div>
              <div className={`${isToday(date) && highlightToday ? 'bg-primary text-white rounded-circle' : ''} p-1`}>
                {date.getDate()}
              </div>
            </Col>
          ))}
        </Row>

        {getVisiblePeople().length > 0 ? (
          getVisiblePeople().map(person => (
            <div key={person.id} className="person-section border-bottom" data-person-id={person.id}>
              <Row className="g-0 bg-light">
                <Col xs={12} className="p-2 fw-bold border-bottom">
                  <Badge bg="secondary" className="me-2" style={{ backgroundColor: person.color }}>
                    {person.name.charAt(0)}
                  </Badge>
                  {person.name}
                </Col>
              </Row>
              {hours.map(hour => (
                <Row key={`${person.id}-${hour}`} className="g-0 position-relative" style={{ height: '40px' }}>
                  <Col xs={2} className="border-end p-1 bg-light">
                    <small className="text-muted">{formatTime(hour)}</small>
                  </Col>
                  {weekDates.map(date => {
                    const dateHour = new Date(date);
                    dateHour.setHours(hour, 0, 0, 0);
                    const hourEvents = events.filter(event => 
                      event.personId === person.id &&
                      event.startTime &&
                      event.startTime <= dateHour &&
                      (!event.endTime || event.endTime > dateHour)
                    );

                    return (
                      <Col 
                        key={date.toISOString()} 
                        className="border-end position-relative"
                        style={{ cursor: onTimeSlotClick ? 'pointer' : 'default' }}
                        onClick={() => handleTimeSlotClick(date, hour, person.id)}
                      >
                        {hourEvents.map(event => {
                          const isSelected = keyboardState.selectedEventId === event.id;
                          const showDuration = event.startTime && event.endTime;
                          return (
                            <div
                              key={event.id}
                              className={`position-absolute w-100 small text-white px-1 rounded d-flex align-items-center ${
                                isSelected ? 'calendar-selected-event' : ''
                              }`}
                              style={{
                                backgroundColor: person.color || event.color || '#0d6efd',
                                zIndex: 10,
                                fontSize: '0.7rem',
                                cursor: enableEventDrag ? 'grab' : (onEventClick ? 'pointer' : 'default'),
                                border: isSelected ? '2px solid #fff' : 'none',
                                boxShadow: isSelected ? '0 0 0 2px rgba(13, 110, 253, 0.8)' : 'none'
                              }}
                              onClick={(e) => handleEventClick(event, e)}
                              onMouseDown={(e) => enableEventDrag ? handleEventMouseDown(e, event, 'move') : undefined}
                              title={`${event.title}${showDuration ? ` (${formatDuration(event.startTime!, event.endTime!)})` : ''}`}
                            >
                              <span className="text-truncate flex-grow-1">{event.title}</span>
                              {showDuration && (
                                <span className="ms-1 badge bg-light text-dark" style={{ fontSize: '0.5rem' }}>
                                  {formatDuration(event.startTime!, event.endTime!)}
                                </span>
                              )}
                              {/* Resize handles for timed events */}
                              {enableEventResize && event.startTime && event.endTime && (
                                <>
                                  <div
                                    className="resize-handle resize-handle-left"
                                    style={{
                                      position: 'absolute',
                                      left: 0,
                                      top: 0,
                                      bottom: 0,
                                      width: '4px',
                                      cursor: 'col-resize',
                                      backgroundColor: 'rgba(255, 255, 255, 0.3)',
                                      borderLeft: '1px solid rgba(255, 255, 255, 0.6)'
                                    }}
                                    onMouseDown={(e) => {
                                      e.stopPropagation();
                                      handleEventMouseDown(e, event, 'resize');
                                    }}
                                  />
                                  <div
                                    className="resize-handle resize-handle-right"
                                    style={{
                                      position: 'absolute',
                                      right: 0,
                                      top: 0,
                                      bottom: 0,
                                      width: '4px',
                                      cursor: 'col-resize',
                                      backgroundColor: 'rgba(255, 255, 255, 0.3)',
                                      borderRight: '1px solid rgba(255, 255, 255, 0.6)'
                                    }}
                                    onMouseDown={(e) => {
                                      e.stopPropagation();
                                      handleEventMouseDown(e, event, 'resize');
                                    }}
                                  />
                                </>
                              )}
                              {/* Context menu button */}
                              <div
                                className="event-context-menu-btn"
                                style={{
                                  position: 'absolute',
                                  right: '4px',
                                  bottom: '2px',
                                  width: '14px',
                                  height: '14px',
                                  backgroundColor: 'rgba(0, 0, 0, 0.6)',
                                  borderRadius: '3px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: '10px',
                                  color: 'white',
                                  opacity: 0.9,
                                  transition: 'opacity 0.2s, background-color 0.2s',
                                  zIndex: 20,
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
                          );
                        })}
                      </Col>
                    );
                  })}
                </Row>
              ))}
            </div>
          ))
        ) : getVisiblePeople().length === 0 && people.length > 0 ? (
          <Row className="g-0">
            <Col className="text-center py-5 text-muted">
              <p>No people are currently visible.</p>
              <p>Use the person filter to show people.</p>
            </Col>
          </Row>
        ) : (
          hours.map(hour => (
            <Row key={hour} className="g-0 border-bottom" style={{ height: '40px' }}>
              <Col xs={2} className="border-end p-1 bg-light">
                <small className="text-muted">{formatTime(hour)}</small>
              </Col>
              {weekDates.map(date => {
                const dayEvents = getEventsForDate(date).filter(event => {
                  if (!event.startTime) return false;
                  const eventHour = event.startTime.getHours();
                  return eventHour === hour;
                });

                return (
                  <Col 
                    key={date.toISOString()} 
                    className="border-end position-relative time-slot-cell"
                    style={{ cursor: onTimeSlotClick ? 'pointer' : 'default' }}
                    data-date={date.toISOString()}
                    data-time-slot={`${hour}:00`}
                    onClick={() => handleTimeSlotClick(date, hour)}
                  >
                    {dayEvents.map(event => (
                      <div
                        key={event.id}
                        className="small text-white rounded px-1 text-truncate"
                        style={{
                          backgroundColor: people.find(p => p.id === event.personId)?.color || event.color || '#0d6efd',
                          fontSize: '0.7rem',
                          cursor: enableEventDrag ? 'grab' : (onEventClick ? 'pointer' : 'default')
                        }}
                        onClick={(e) => handleEventClick(event, e)}
                        onMouseDown={(e) => enableEventDrag ? handleEventMouseDown(e, event, 'move') : undefined}
                        title={event.title}
                      >
                        {event.title}
                        {/* Resize handles for timed events */}
                        {enableEventResize && event.startTime && event.endTime && (
                          <>
                            <div
                              className="resize-handle resize-handle-left"
                              style={{
                                position: 'absolute',
                                left: 0,
                                top: 0,
                                bottom: 0,
                                width: '4px',
                                cursor: 'col-resize',
                                backgroundColor: 'rgba(255, 255, 255, 0.3)',
                                borderLeft: '1px solid rgba(255, 255, 255, 0.6)'
                              }}
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                handleEventMouseDown(e, event, 'resize');
                              }}
                            />
                            <div
                              className="resize-handle resize-handle-right"
                              style={{
                                position: 'absolute',
                                right: 0,
                                top: 0,
                                bottom: 0,
                                width: '4px',
                                cursor: 'col-resize',
                                backgroundColor: 'rgba(255, 255, 255, 0.3)',
                                borderRight: '1px solid rgba(255, 255, 255, 0.6)'
                              }}
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                handleEventMouseDown(e, event, 'resize');
                              }}
                            />
                          </>
                        )}
                      </div>
                    ))}
                  </Col>
                );
              })}
            </Row>
          ))
        )}
      </div>
    );
  };

  /**
   * Render the day view with detailed time slots
   * Shows hourly breakdown for a single day with positioned events
   * @returns JSX.Element - Day view time grid
   */
  const renderDayView = () => {
    const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
    const dayEvents = getEventsForDate(currentDate);

    return (
      <div className="day-view">
        <Row className="g-0 border-bottom bg-light">
          <Col className="text-center p-3">
            <h5 className="mb-0">
              {currentDate.toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric'
              })}
            </h5>
          </Col>
        </Row>

        {getVisiblePeople().length > 0 ? (
          <Row className="g-0">
            <Col xs={2} className="bg-light border-end">
              <div className="p-2 fw-bold">Time</div>
              {hours.map(hour => (
                <div key={hour} className="p-2 border-bottom" style={{ height: '60px' }}>
                  <small className="text-muted">{formatTime(hour)}</small>
                </div>
              ))}
            </Col>
            {getVisiblePeople().map(person => (
              <Col key={person.id} className="border-end" data-person-id={person.id}>
                <div className="p-2 text-center fw-bold bg-light border-bottom">
                  <Badge bg="secondary" className="me-2" style={{ backgroundColor: person.color }}>
                    {person.name.charAt(0)}
                  </Badge>
                  {person.name}
                </div>
                {hours.map(hour => {
                  const hourEvents = dayEvents.filter(event => 
                    event.personId === person.id &&
                    event.startTime &&
                    event.startTime.getHours() === hour
                  );

                  return (
                    <div 
                      key={hour}
                      className="position-relative border-bottom"
                      style={{ 
                        height: '60px',
                        cursor: onTimeSlotClick ? 'pointer' : 'default'
                      }}
                      onClick={() => handleTimeSlotClick(currentDate, hour, person.id)}
                    >
                      {hourEvents.map(event => (
                        <div
                          key={event.id}
                          className="position-absolute w-100 p-1 small text-white rounded m-1"
                          style={{
                            backgroundColor: person.color || event.color || '#0d6efd',
                            zIndex: 10,
                            cursor: enableEventDrag ? 'grab' : (onEventClick ? 'pointer' : 'default')
                          }}
                          onClick={(e) => handleEventClick(event, e)}
                          onMouseDown={(e) => enableEventDrag ? handleEventMouseDown(e, event, 'move') : undefined}
                        >
                          <div className="fw-bold">{event.title}</div>
                          {event.startTime && event.endTime && (
                            <div style={{ fontSize: '0.7rem' }}>
                              {formatEventTime(event.startTime)} - {formatEventTime(event.endTime)}
                            </div>
                          )}
                          {/* Resize handles for timed events */}
                          {enableEventResize && event.startTime && event.endTime && (
                            <>
                              <div
                                className="resize-handle resize-handle-left"
                                style={{
                                  position: 'absolute',
                                  left: 0,
                                  top: 0,
                                  bottom: 0,
                                  width: '4px',
                                  cursor: 'col-resize',
                                  backgroundColor: 'rgba(255, 255, 255, 0.3)',
                                  borderLeft: '1px solid rgba(255, 255, 255, 0.6)'
                                }}
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  handleEventMouseDown(e, event, 'resize');
                                }}
                              />
                              <div
                                className="resize-handle resize-handle-right"
                                style={{
                                  position: 'absolute',
                                  right: 0,
                                  top: 0,
                                  bottom: 0,
                                  width: '4px',
                                  cursor: 'col-resize',
                                  backgroundColor: 'rgba(255, 255, 255, 0.3)',
                                  borderRight: '1px solid rgba(255, 255, 255, 0.6)'
                                }}
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  handleEventMouseDown(e, event, 'resize');
                                }}
                              />
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  );
                })}
              </Col>
            ))}
          </Row>
        ) : getVisiblePeople().length === 0 && people.length > 0 ? (
          <Row className="g-0">
            <Col className="text-center py-5 text-muted">
              <p>No people are currently visible.</p>
              <p>Use the person filter to show people.</p>
            </Col>
          </Row>
        ) : (
          <div>
            {hours.map(hour => {
              const hourEvents = dayEvents.filter(event => 
                event.startTime && event.startTime.getHours() === hour
              );

              return (
                <Row key={hour} className="g-0 border-bottom" style={{ height: '60px' }}>
                  <Col xs={3} className="border-end p-2 bg-light">
                    <small className="text-muted">{formatTime(hour)}</small>
                  </Col>
                  <Col 
                    className="position-relative"
                    style={{ cursor: onTimeSlotClick ? 'pointer' : 'default' }}
                    onClick={() => handleTimeSlotClick(currentDate, hour)}
                  >
                    {hourEvents.map(event => (
                      <div
                        key={event.id}
                        className="p-2 m-1 text-white rounded"
                        style={{
                          backgroundColor: people.find(p => p.id === event.personId)?.color || event.color || '#0d6efd',
                          cursor: enableEventDrag ? 'grab' : (onEventClick ? 'pointer' : 'default')
                        }}
                        onClick={(e) => handleEventClick(event, e)}
                        onMouseDown={(e) => enableEventDrag ? handleEventMouseDown(e, event, 'move') : undefined}
                      >
                        <div className="fw-bold">{event.title}</div>
                        {event.startTime && event.endTime && (
                          <small>
                            {formatEventTime(event.startTime)} - {formatEventTime(event.endTime)}
                          </small>
                        )}
                        {/* Resize handles for timed events */}
                        {enableEventResize && event.startTime && event.endTime && (
                          <>
                            <div
                              className="resize-handle resize-handle-left"
                              style={{
                                position: 'absolute',
                                left: 0,
                                top: 0,
                                bottom: 0,
                                width: '4px',
                                cursor: 'col-resize',
                                backgroundColor: 'rgba(255, 255, 255, 0.3)',
                                borderLeft: '1px solid rgba(255, 255, 255, 0.6)'
                              }}
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                handleEventMouseDown(e, event, 'resize');
                              }}
                            />
                            <div
                              className="resize-handle resize-handle-right"
                              style={{
                                position: 'absolute',
                                right: 0,
                                top: 0,
                                bottom: 0,
                                width: '4px',
                                cursor: 'col-resize',
                                backgroundColor: 'rgba(255, 255, 255, 0.3)',
                                borderRight: '1px solid rgba(255, 255, 255, 0.6)'
                              }}
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                handleEventMouseDown(e, event, 'resize');
                              }}
                            />
                          </>
                        )}
                      </div>
                    ))}
                  </Col>
                </Row>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  /**
   * Get the display title for the current view and date
   * Formats title based on view type (day/week/month)
   * @returns Formatted title string for the current view
   */
  const getViewTitle = () => {
    if (currentView === 'day') {
      return currentDate.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric'
      });
    } else if (currentView === 'week') {
      const weekDates = getWeekDates(currentDate);
      const startDate = weekDates[0];
      const endDate = weekDates[6];
      
      if (startDate.getMonth() === endDate.getMonth()) {
        return `${monthNames[startDate.getMonth()]} ${startDate.getDate()} - ${endDate.getDate()}, ${startDate.getFullYear()}`;
      } else {
        return `${startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} - ${endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
      }
    } else {
      return `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    }
  };

  return (
    <>
      <style>
        {`
          .calendar-drop-zone {
            background-color: rgba(13, 110, 253, 0.1) !important;
            border: 2px dashed #0d6efd !important;
          }
          .calendar-dragging-event {
            opacity: 0.5;
            z-index: 1000;
            pointer-events: none;
          }
          .dropdown-item.d-flex {
            align-items: center;
          }
          .dropdown-item .btn-link {
            text-decoration: none;
          }
          .dropdown-item .btn-link:hover {
            text-decoration: none;
            background: none;
          }
        `}
      </style>
      <Card ref={containerRef} className={`calendar-component ${className}`}>
      <Card.Header>
        <Row className="align-items-center">
          <Col>
            <h4 className="mb-0">{getViewTitle()}</h4>
          </Col>
          <Col xs="auto">
            {showViewSelector && (
              <ButtonGroup size="sm" className="me-2">
                <Button 
                  variant={currentView === 'day' ? 'primary' : 'outline-primary'}
                  onClick={() => handleViewChange('day')}
                >
                  Day
                </Button>
                <Button 
                  variant={currentView === 'week' ? 'primary' : 'outline-primary'}
                  onClick={() => handleViewChange('week')}
                >
                  Week
                </Button>
                <Button 
                  variant={currentView === 'month' ? 'primary' : 'outline-primary'}
                  onClick={() => handleViewChange('month')}
                >
                  Month
                </Button>
              </ButtonGroup>
            )}
            {(currentView === 'day' || currentView === 'week') && people.length > 0 && (
              <>
                <DropdownButton
                  id="person-filter-dropdown"
                  title="People"
                  variant="outline-info"
                  size="sm"
                  className="me-2"
                >
                  <Dropdown.Header>Manage People</Dropdown.Header>
                  <Dropdown.Item onClick={handleAddPerson}>
                    + Add Person
                  </Dropdown.Item>
                  <Dropdown.Divider />
                  <Dropdown.Header>Show/Hide People</Dropdown.Header>
                  {people.map(person => (
                    <Dropdown.Item
                      key={person.id}
                      onClick={() => togglePersonVisibility(person.id)}
                      className="d-flex align-items-center justify-content-between"
                    >
                      <div className="d-flex align-items-center">
                        <Badge
                          bg="secondary"
                          className="me-2"
                          style={{ backgroundColor: person.color }}
                        >
                          {person.name.charAt(0)}
                        </Badge>
                        {person.name}
                      </div>
                      <div className="d-flex align-items-center">
                        {visiblePeople.has(person.id) ? '👁️' : '👁️‍🗨️'}
                        <Button
                          variant="link"
                          size="sm"
                          className="p-0 ms-2"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEditPerson(person);
                          }}
                        >
                          ✏️
                        </Button>
                        <Button
                          variant="link"
                          size="sm"
                          className="p-0 ms-1 text-danger"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeletePerson(person.id);
                          }}
                        >
                          🗑️
                        </Button>
                      </div>
                    </Dropdown.Item>
                  ))}
                  {people.length === 0 && (
                    <Dropdown.Item disabled>No people added yet</Dropdown.Item>
                  )}
                </DropdownButton>
              </>
            )}
            {showNavigation && (
              <>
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
              </>
            )}
          </Col>
        </Row>
      </Card.Header>
      <Card.Body className="p-0">
        {currentView === 'month' && renderMonthView()}
        {currentView === 'week' && renderWeekView()}
        {currentView === 'day' && renderDayView()}
      </Card.Body>
    </Card>
    
    {/* Person Management Modal */}
    <Modal show={showPersonModal} onHide={() => setShowPersonModal(false)} size="lg">
      <Modal.Header closeButton>
        <Modal.Title>{editingPerson ? 'Edit Person' : 'Add Person'}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Name *</Form.Label>
                <Form.Control
                  type="text"
                  value={personForm.name}
                  onChange={(e) => setPersonForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Enter full name"
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Email</Form.Label>
                <Form.Control
                  type="email"
                  value={personForm.email}
                  onChange={(e) => setPersonForm(prev => ({ ...prev, email: e.target.value }))}
                  placeholder="Enter email address"
                />
              </Form.Group>
            </Col>
          </Row>
          
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Department</Form.Label>
                <Form.Control
                  type="text"
                  value={personForm.department}
                  onChange={(e) => setPersonForm(prev => ({ ...prev, department: e.target.value }))}
                  placeholder="Enter department"
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Position</Form.Label>
                <Form.Control
                  type="text"
                  value={personForm.position}
                  onChange={(e) => setPersonForm(prev => ({ ...prev, position: e.target.value }))}
                  placeholder="Enter job position"
                />
              </Form.Group>
            </Col>
          </Row>
          
          <Row>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Color</Form.Label>
                <InputGroup>
                  <Form.Control
                    type="color"
                    value={personForm.color}
                    onChange={(e) => setPersonForm(prev => ({ ...prev, color: e.target.value }))}
                    style={{ width: '60px' }}
                  />
                  <Form.Control
                    type="text"
                    value={personForm.color}
                    onChange={(e) => setPersonForm(prev => ({ ...prev, color: e.target.value }))}
                    placeholder="#000000"
                  />
                </InputGroup>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Hourly Rate</Form.Label>
                <InputGroup>
                  <InputGroup.Text>$</InputGroup.Text>
                  <Form.Control
                    type="number"
                    step="0.01"
                    value={personForm.hourlyRate}
                    onChange={(e) => setPersonForm(prev => ({ ...prev, hourlyRate: e.target.value }))}
                    placeholder="0.00"
                  />
                </InputGroup>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>Max Hours/Week</Form.Label>
                <Form.Control
                  type="number"
                  value={personForm.maxHoursPerWeek}
                  onChange={(e) => setPersonForm(prev => ({ ...prev, maxHoursPerWeek: e.target.value }))}
                  placeholder="40"
                />
              </Form.Group>
            </Col>
          </Row>
          
          <Form.Group className="mb-3">
            <Form.Label>Working Days</Form.Label>
            <div className="d-flex gap-2 flex-wrap">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => (
                <Form.Check
                  key={day}
                  type="checkbox"
                  id={`working-day-${index}`}
                  label={day}
                  checked={personForm.workingDays.includes(index)}
                  onChange={() => handleWorkingDayToggle(index)}
                />
              ))}
            </div>
          </Form.Group>
        </Form>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={() => setShowPersonModal(false)}>
          Cancel
        </Button>
        <Button variant="primary" onClick={handleSavePerson} disabled={!personForm.name.trim()}>
          {editingPerson ? 'Update Person' : 'Add Person'}
        </Button>
      </Modal.Footer>
    </Modal>
    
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
    <Modal show={showEventModal} onHide={() => setShowEventModal(false)}>
      <Modal.Header closeButton>
        <Modal.Title>{editingEvent ? 'Edit Event' : 'New Event'}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form>
          <Form.Group className="mb-3">
            <Form.Label>Title *</Form.Label>
            <Form.Control
              type="text"
              value={eventForm.title}
              onChange={(e) => setEventForm(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Enter event title"
            />
          </Form.Group>
          
          <Form.Group className="mb-3">
            <Form.Label>Description</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              value={eventForm.description}
              onChange={(e) => setEventForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Enter event description"
            />
          </Form.Group>
          
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Start Time</Form.Label>
                <Form.Control
                  type="datetime-local"
                  value={eventForm.startTime}
                  onChange={(e) => setEventForm(prev => ({ ...prev, startTime: e.target.value }))}
                />
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>End Time</Form.Label>
                <Form.Control
                  type="datetime-local"
                  value={eventForm.endTime}
                  onChange={(e) => setEventForm(prev => ({ ...prev, endTime: e.target.value }))}
                />
              </Form.Group>
            </Col>
          </Row>
          
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Person</Form.Label>
                <Form.Select
                  value={eventForm.personId}
                  onChange={(e) => setEventForm(prev => ({ ...prev, personId: e.target.value }))}
                >
                  <option value="">Select person...</option>
                  {people.map(person => (
                    <option key={person.id} value={person.id}>
                      {person.name}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>Type</Form.Label>
                <Form.Select
                  value={eventForm.type}
                  onChange={(e) => setEventForm(prev => ({ ...prev, type: e.target.value as ShiftType }))}
                >
                  <option value="work">Work</option>
                  <option value="meeting">Meeting</option>
                  <option value="vacation">Vacation</option>
                  <option value="sick_leave">Sick Leave</option>
                  <option value="personal_day">Personal Day</option>
                  <option value="training">Training</option>
                  <option value="break">Break</option>
                </Form.Select>
              </Form.Group>
            </Col>
          </Row>
        </Form>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={() => setShowEventModal(false)}>
          Cancel
        </Button>
        <Button variant="primary" onClick={handleSaveEvent} disabled={!eventForm.title.trim()}>
          {editingEvent ? 'Update Event' : 'Create Event'}
        </Button>
      </Modal.Footer>
    </Modal>
    </>
  );
};

export default Calendar;