/**
 * =============================================================================
 * SCHEDULER COMPONENTS DEMO APP
 * =============================================================================
 * 
 * Main React application demonstrating the scheduler component library.
 * Provides interactive demos for Calendar, Timeline, and TimelineView components
 * with configurable settings and sample data.
 * 
 * Key Features:
 * - Tabbed interface showcasing different scheduling components
 * - Live configuration controls for component behavior
 * - Sample employee and event data for demonstration
 * - Holiday integration with interactive notifications
 * - Drag & drop functionality with snapping controls
 * - Responsive design with Bootstrap components
 * 
 * Components Demonstrated:
 * - Calendar: Monthly/weekly/daily view with drag & drop events
 * - Timeline: Vertical timeline with employee scheduling
 * - TimelineView: Advanced horizontal timeline with fractional positioning
 * 
 * @author Generated with Claude Code
 * @version 2.0.0
 */

import React, { useState } from 'react';
import { Container, Row, Col, Tab, Tabs } from 'react-bootstrap';
import Calendar, { CalendarView } from './components/Calendar';
import Timeline from './components/Timeline';
import TimelineView, { TimelineViewType } from './components/TimelineView';
import { Holiday, getNextUSHoliday } from './utils/holidays';
import './App.css';

/**
 * Main App component - Demonstrates scheduler components with interactive controls
 * 
 * Provides a comprehensive demo environment for testing and showcasing
 * the scheduling component library's capabilities.
 * 
 * @returns JSX.Element - Main application interface
 */
function App() {
  const [calendarView, setCalendarView] = useState<CalendarView>('month');
  const [timelineViewType, setTimelineViewType] = useState<TimelineViewType>('day');
  const [timeSlotDuration, setTimeSlotDuration] = useState(30);
  
  // Snapping settings
  const [enableSnapping, setEnableSnapping] = useState(false);
  const [snapInterval, setSnapInterval] = useState<number | undefined>(undefined);
  const [snapToTimeSlots, setSnapToTimeSlots] = useState(true);
  const [positiveStops, setPositiveStops] = useState(true);
  const [positiveStopInterval, setPositiveStopInterval] = useState<number>(15); // Default to 15 minutes
  
  /**
   * =============================================================================
   * EVENT HANDLERS
   * =============================================================================
   */
  
  /**
   * Handle holiday click events with informational alerts
   * Displays holiday details in a user-friendly alert dialog
   * @param holiday - Holiday object containing name, category, and description
   */
  const handleHolidayClick = (holiday: Holiday) => {
    alert(`🎉 ${holiday.name}\n\nCategory: ${holiday.category}\nDescription: ${holiday.description || 'No description available'}`);
  };
  
  /**
   * =============================================================================
   * SAMPLE DATA
   * =============================================================================
   */
  
  // Get next holiday for demo purposes
  const nextHoliday = getNextUSHoliday();
  
  /**
   * Sample employee/people data for component demonstrations
   * Includes diverse roles and color assignments for visual distinction
   */
  const samplePeople = [
    {
      id: 'person1',
      name: 'Alice Johnson',
      color: '#0d6efd',
      role: 'Senior Developer'
    },
    {
      id: 'person2',
      name: 'Bob Smith',
      color: '#198754',
      role: 'Project Manager'
    },
    {
      id: 'person3',
      name: 'Carol Davis',
      color: '#dc3545',
      role: 'UX Designer'
    },
    {
      id: 'person4',
      name: 'David Wilson',
      color: '#fd7e14',
      role: 'DevOps Engineer'
    },
    {
      id: 'person5',
      name: 'Eva Martinez',
      color: '#6f42c1',
      role: 'QA Engineer'
    }
  ];
  
  /**
   * Sample event data for calendar and timeline demonstrations
   * Includes various event types, times, and employee assignments
   */
  const sampleCalendarEvents = [
    {
      id: '1',
      title: 'Team Meeting',
      date: new Date(2024, 11, 15),
      startTime: new Date(2024, 11, 15, 9, 0),
      endTime: new Date(2024, 11, 15, 10, 0),
      personId: 'person1',
      employeeId: 'person1',
      type: 'meeting' as const
    },
    {
      id: '2',
      title: 'Project Review',
      date: new Date(2024, 11, 18),
      startTime: new Date(2024, 11, 18, 14, 0),
      endTime: new Date(2024, 11, 18, 15, 30),
      personId: 'person2',
      employeeId: 'person2',
      type: 'work' as const
    },
    {
      id: '3',
      title: 'Client Call',
      date: new Date(2024, 11, 20),
      startTime: new Date(2024, 11, 20, 11, 0),
      endTime: new Date(2024, 11, 20, 12, 0),
      personId: 'person3',
      employeeId: 'person3',
      type: 'meeting' as const
    },
    {
      id: '4',
      title: 'Sprint Planning',
      date: new Date(),
      startTime: new Date(new Date().setHours(13, 0)),
      endTime: new Date(new Date().setHours(14, 30)),
      personId: 'person1',
      employeeId: 'person1',
      type: 'work' as const
    }
  ];

  const initialTimelineEvents = [
    {
      id: '1',
      title: 'Morning Standup',
      description: 'Daily team sync',
      startTime: new Date(new Date().setHours(9, 0)),
      endTime: new Date(new Date().setHours(9, 30)),
      personId: 'person1'
    },
    {
      id: '2',
      title: 'Code Review',
      description: 'Review pull requests',
      startTime: new Date(new Date().setHours(10, 30)),
      endTime: new Date(new Date().setHours(11, 30)),
      personId: 'person2'
    },
    {
      id: '3',
      title: 'Client Presentation',
      description: 'Present project updates',
      startTime: new Date(new Date().setHours(14, 0)),
      endTime: new Date(new Date().setHours(15, 30)),
      personId: 'person3'
    }
  ];

  const sampleTimelineViewEvents = [
    {
      id: 'tv1',
      title: 'Feature Development',
      description: 'Work on user authentication feature',
      startTime: new Date(new Date().setHours(9, 0, 0, 0)),
      endTime: new Date(new Date().setHours(11, 30, 0, 0)),
      personId: 'person1'
    },
    {
      id: 'tv2',
      title: 'Team Meeting',
      description: 'Sprint planning session',
      startTime: new Date(new Date().setHours(10, 0, 0, 0)),
      endTime: new Date(new Date().setHours(11, 0, 0, 0)),
      personId: 'person2'
    },
    {
      id: 'tv3',
      title: 'Design Workshop',
      description: 'UX wireframe review',
      startTime: new Date(new Date().setHours(9, 30, 0, 0)),
      endTime: new Date(new Date().setHours(12, 0, 0, 0)),
      personId: 'person3'
    },
    {
      id: 'tv4',
      title: 'Testing Session',
      description: 'End-to-end testing',
      startTime: new Date(new Date().setHours(13, 0, 0, 0)),
      endTime: new Date(new Date().setHours(15, 30, 0, 0)),
      personId: 'person5'
    },
    // Overlapping events to demonstrate conflict detection
    {
      id: 'tv5',
      title: 'Code Review',
      description: 'Review pull requests',
      startTime: new Date(new Date().setHours(10, 30, 0, 0)),
      endTime: new Date(new Date().setHours(12, 0, 0, 0)),
      personId: 'person1'
    },
    {
      id: 'tv6',
      title: 'Client Call',
      description: 'Weekly status update',
      startTime: new Date(new Date().setHours(10, 30, 0, 0)),
      endTime: new Date(new Date().setHours(11, 30, 0, 0)),
      personId: 'person2'
    }
  ];

  return (
    <Container fluid className="py-4">
      <Row>
        <Col>
          <h1 className="text-center mb-4">React Scheduling Components</h1>
          <p className="text-center text-muted mb-4">
            Independent, self-contained Calendar and Timeline components
          </p>
        </Col>
      </Row>

      <Row>
        <Col>
          <Tabs defaultActiveKey="calendar" className="mb-3">
            <Tab eventKey="calendar" title="Multi-View Calendar">
              <Row>
                <Col lg={10} className="mx-auto">
                  <Calendar 
                    initialEvents={sampleCalendarEvents}
                    initialPeople={samplePeople}
                    initialView={calendarView}
                    onViewChange={setCalendarView}
                    startHour={8}
                    endHour={18}
                    timeFormat="12h"
                    enableEventDrag={true}
                    enableEventResize={true}
                    showHolidays={true}
                    holidayCategories={['federal', 'cultural']}
                    onHolidayClick={handleHolidayClick}
                    // Advanced snapping and time slot controls
                    timeSlotDuration={timeSlotDuration}
                    onTimeSlotDurationChange={setTimeSlotDuration}
                    enableSnapping={enableSnapping}
                    snapInterval={snapInterval}
                    snapToTimeSlots={snapToTimeSlots}
                    positiveStops={positiveStops}
                    positiveStopInterval={positiveStopInterval}
                  />
                  <div className="mt-3">
                    <h5>Calendar Features:</h5>
                    <Row>
                      <Col md={6}>
                        <ul>
                          <li>✅ Day, Week, and Month views</li>
                          <li>✅ Multi-person scheduling</li>
                          <li>✅ Person-specific colors</li>
                          <li>✅ Drag & drop events</li>
                          <li>✅ Interactive time slots</li>
                        </ul>
                      </Col>
                      <Col md={6}>
                        <ul>
                          <li>✅ Today highlighting</li>
                          <li>✅ Built-in event handlers</li>
                          <li>✅ Customizable time ranges</li>
                          <li>✅ 12h/24h time formats</li>
                          <li>✅ Responsive design</li>
                          <li>🎉 <strong>US Holiday support</strong></li>
                        </ul>
                      </Col>
                    </Row>
                  </div>
                </Col>
              </Row>
            </Tab>

            <Tab eventKey="timeline" title="Multi-Person Timeline">
              <Row>
                <Col lg={10} className="mx-auto">
                  <Timeline 
                    initialEvents={initialTimelineEvents}
                    initialPeople={samplePeople}
                    startHour={8}
                    endHour={24}
                    timeFormat="12h"
                    showAllDay={true}
                    showHolidays={true}
                    holidayCategories={['federal', 'cultural']}
                    onHolidayClick={handleHolidayClick}
                    // Advanced snapping and time slot controls
                    timeSlotDuration={timeSlotDuration}
                    onTimeSlotDurationChange={setTimeSlotDuration}
                    enableSnapping={enableSnapping}
                    snapInterval={snapInterval}
                    snapToTimeSlots={snapToTimeSlots}
                    positiveStops={positiveStops}
                    positiveStopInterval={positiveStopInterval}
                    enableEventDrag={true}
                    enableEventResize={true}
                  />
                  <div className="mt-3">
                    <h5>Timeline Features:</h5>
                    <Row>
                      <Col md={6}>
                        <ul>
                          <li>✅ Multi-person timeline view</li>
                          <li>✅ Person-specific scheduling</li>
                          <li>✅ Individual person headers</li>
                          <li>✅ Color-coded avatars</li>
                          <li>✅ All-day events section</li>
                        </ul>
                      </Col>
                      <Col md={6}>
                        <ul>
                          <li>✅ Event duration visualization</li>
                          <li>✅ Built-in navigation</li>
                          <li>✅ 12h/24h time format</li>
                          <li>✅ Customizable hour range</li>
                          <li>✅ Interactive time slots</li>
                          <li>🎉 <strong>US Holiday indicators</strong></li>
                        </ul>
                      </Col>
                    </Row>
                  </div>
                </Col>
              </Row>
            </Tab>

            <Tab eventKey="timelineview" title="Timeline View (Horizontal)">
              <Row>
                <Col>
                  <TimelineView
                    initialEvents={sampleTimelineViewEvents}
                    initialPeople={samplePeople}
                    viewType={timelineViewType}
                    onViewTypeChange={setTimelineViewType}
                    workingHours={{ start: 0, end: 24 }}
                    defaultStartHour={8}
                    timeSlotDuration={timeSlotDuration}
                    onTimeSlotDurationChange={setTimeSlotDuration}
                    fineAdjustmentStep={1}
                    rowHeight={70}
                    showTimeHeader={true}
                    timeFormat="12h"
                    enableEventDrag={true}
                    enableEventResize={true}
                    showDurationBadge={true}
                    durationBadgeColor="primary"
                    showViewTypeControl={true}
                    showTimeSlotControl={true}
                    showHolidays={true}
                    holidayCategories={['federal', 'cultural']}
                    onHolidayClick={handleHolidayClick}
                    enableSnapping={enableSnapping}
                    snapInterval={snapInterval}
                    snapToTimeSlots={snapToTimeSlots}
                    positiveStops={positiveStops}
                    positiveStopInterval={positiveStopInterval}
                  />
                  <div className="mt-3">
                    <h5>Timeline View Features:</h5>
                    <Row>
                      <Col md={6}>
                        <ul>
                          <li>✅ Horizontal timeline with user rows</li>
                          <li>✅ Day, Work Week, and Week views</li>
                          <li>✅ 30-minute time slots</li>
                          <li>✅ Resource-based scheduling</li>
                          <li>🔥 <strong>Drag-to-move events</strong></li>
                          <li>🔥 <strong>Resize events</strong></li>
                        </ul>
                      </Col>
                      <Col md={6}>
                        <ul>
                          <li>🔥 <strong>Keyboard fine adjustment</strong></li>
                          <li>🔥 <strong>Event selection modes</strong></li>
                          <li>✅ Scrollable horizontal timeline</li>
                          <li>✅ Interactive time slots</li>
                          <li>✅ Visual drag feedback</li>
                          <li>🔥 <strong>Duration badges</strong></li>
                          <li>⚡ <strong>Smart fractional movement</strong></li>
                          <li>⚠️ <strong>Overlap conflict detection</strong></li>
                          <li>🎉 <strong>Holiday indicators</strong></li>
                        </ul>
                      </Col>
                    </Row>
                    <div className="mt-3 p-3 bg-light rounded">
                      <h6>🎹 Keyboard Controls:</h6>
                      <div className="row">
                        <div className="col-md-6">
                          <small>
                            <strong>1.</strong> Click event to select it<br/>
                            <strong>2.</strong> Use <kbd>←</kbd> <kbd>→</kbd> arrows for 1-minute adjustments<br/>
                            <strong>3.</strong> Press <kbd>Tab</kbd> to cycle modes
                          </small>
                        </div>
                        <div className="col-md-6">
                          <small>
                            <strong>MOVE:</strong> Shifts entire event<br/>
                            <strong>START:</strong> Adjusts start time<br/>
                            <strong>END:</strong> Adjusts end time<br/>
                            <strong><kbd>Esc</kbd>:</strong> Deselect event
                          </small>
                        </div>
                      </div>
                    </div>
                    
                    <div className="mt-3 p-3 bg-primary bg-opacity-10 rounded">
                      <h6>⚡ Snapping Controls:</h6>
                      <Row className="g-3">
                        <Col xs={12} sm={6} md={3}>
                          <div className="form-check">
                            <input 
                              className="form-check-input" 
                              type="checkbox" 
                              id="enableSnapping"
                              checked={enableSnapping}
                              onChange={(e) => setEnableSnapping(e.target.checked)}
                            />
                            <label className="form-check-label" htmlFor="enableSnapping">
                              <strong>Enable Snapping</strong>
                            </label>
                          </div>
                        </Col>
                        <Col xs={12} sm={6} md={3}>
                          <div className="form-check mb-2">
                            <input 
                              className="form-check-input" 
                              type="checkbox" 
                              id="positiveStops"
                              checked={positiveStops}
                              onChange={(e) => setPositiveStops(e.target.checked)}
                              disabled={!enableSnapping}
                            />
                            <label className="form-check-label" htmlFor="positiveStops">
                              <strong className="text-primary">⚡ Positive Stops</strong>
                            </label>
                          </div>
                          {positiveStops && (
                            <div>
                              <label className="form-label" htmlFor="positiveStopInterval">
                                <small>Interval (min):</small>
                              </label>
                              <select 
                                className="form-select form-select-sm" 
                                id="positiveStopInterval"
                                value={positiveStopInterval}
                                onChange={(e) => setPositiveStopInterval(parseInt(e.target.value))}
                                disabled={!enableSnapping || !positiveStops}
                              >
                                <option value="5">5 min</option>
                                <option value="10">10 min</option>
                                <option value="15">15 min</option>
                                <option value="20">20 min</option>
                                <option value="30">30 min</option>
                              </select>
                            </div>
                          )}
                        </Col>
                        <Col xs={12} sm={6} md={3}>
                          <div className="form-check">
                            <input 
                              className="form-check-input" 
                              type="checkbox" 
                              id="snapToTimeSlots"
                              checked={snapToTimeSlots}
                              onChange={(e) => setSnapToTimeSlots(e.target.checked)}
                              disabled={!enableSnapping || positiveStops}
                            />
                            <label className="form-check-label" htmlFor="snapToTimeSlots">
                              Snap to Time Slots
                            </label>
                          </div>
                        </Col>
                        <Col xs={12} sm={6} md={3}>
                          <label className="form-label" htmlFor="snapInterval">
                            <small>Custom Snap (min):</small>
                          </label>
                          <select 
                            className="form-select form-select-sm" 
                            id="snapInterval"
                            value={snapInterval || ''}
                            onChange={(e) => setSnapInterval(e.target.value ? parseInt(e.target.value) : undefined)}
                            disabled={!enableSnapping || positiveStops}
                          >
                            <option value="">Auto</option>
                            <option value="1">1 min</option>
                            <option value="5">5 min</option>
                            <option value="10">10 min</option>
                            <option value="15">15 min</option>
                            <option value="30">30 min</option>
                            <option value="60">60 min</option>
                          </select>
                        </Col>
                      </Row>
                      <div className="mt-2">
                        <small className="text-muted">
                          {!enableSnapping ? 
                            "🔓 Free movement (no snapping)" :
                            positiveStops ? 
                              `🎯 Positive stops: ${timeSlotDuration >= 5 ? Math.min(timeSlotDuration, 60) : 5}-minute intervals (max ${timeSlotDuration} min)` :
                              snapInterval ? 
                                `🎯 Snapping to ${snapInterval}-minute intervals` : 
                                (snapToTimeSlots ? 
                                  `🎯 Snapping to ${timeSlotDuration}-minute time slot boundaries` : 
                                  "🎯 Snapping to 5-minute intervals"
                                )
                          }
                        </small>
                      </div>
                    </div>
                  </div>
                </Col>
              </Row>
            </Tab>

            <Tab eventKey="both" title="Side by Side">
              <Row>
                <Col md={6}>
                  <h4>Calendar (Week View)</h4>
                  <Calendar 
                    initialEvents={sampleCalendarEvents}
                    initialPeople={samplePeople}
                    initialView="week"
                    startHour={8}
                    endHour={18}
                    timeFormat="12h"
                    showHolidays={true}
                    holidayCategories={['federal']}
                    onHolidayClick={handleHolidayClick}
                    // Advanced snapping and time slot controls
                    timeSlotDuration={timeSlotDuration}
                    enableSnapping={enableSnapping}
                    snapToTimeSlots={snapToTimeSlots}
                    positiveStops={positiveStops}
                    positiveStopInterval={positiveStopInterval}
                  />
                </Col>
                <Col md={6}>
                  <h4>Timeline</h4>
                  <Timeline 
                    initialEvents={initialTimelineEvents}
                    initialPeople={samplePeople}
                    startHour={8}
                    endHour={18}
                    timeFormat="12h"
                    showAllDay={true}
                    hourHeight={50}
                    showHolidays={true}
                    holidayCategories={['federal']}
                    onHolidayClick={handleHolidayClick}
                    // Advanced snapping and time slot controls
                    timeSlotDuration={timeSlotDuration}
                    enableSnapping={enableSnapping}
                    snapToTimeSlots={snapToTimeSlots}
                    positiveStops={positiveStops}
                    positiveStopInterval={positiveStopInterval}
                    enableEventDrag={true}
                    enableEventResize={true}
                  />
                </Col>
              </Row>
              <Row className="mt-3">
                <Col>
                  <div className="text-center">
                    <h5>Team Members</h5>
                    <div className="d-flex justify-content-center gap-3 flex-wrap">
                      {samplePeople.map(person => (
                        <div key={person.id} className="d-flex align-items-center">
                          <div 
                            className="rounded-circle me-2 d-flex align-items-center justify-content-center text-white fw-bold"
                            style={{ 
                              width: '30px', 
                              height: '30px', 
                              backgroundColor: person.color,
                              fontSize: '0.9rem'
                            }}
                          >
                            {person.name.charAt(0)}
                          </div>
                          <div>
                            <div>{person.name}</div>
                            {person.role && (
                              <small className="text-muted">{person.role}</small>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </Col>
              </Row>
            </Tab>
          </Tabs>
        </Col>
      </Row>

      <Row className="mt-5">
        <Col>
          <div className="text-center">
            <h5>🎉 US Holiday Support</h5>
            <Row className="mt-3 mb-4">
              <Col md={4}>
                <h6>✅ Federal Holidays</h6>
                <p className="small">New Year's Day, MLK Day, Presidents Day, Memorial Day, Independence Day, Labor Day, Columbus Day, Veterans Day, Thanksgiving, Christmas</p>
              </Col>
              <Col md={4}>
                <h6>✅ Cultural Holidays</h6>
                <p className="small">Valentine's Day, St. Patrick's Day, Mother's Day, Father's Day, Halloween, etc.</p>
              </Col>
              <Col md={4}>
                <h6>✅ Interactive Features</h6>
                <p className="small">Click holiday indicators to see details. Categories: Federal, Cultural, Religious, Observance</p>
                {nextHoliday && (
                  <div className="mt-2 p-2 bg-light rounded">
                    <small><strong>Next Holiday:</strong><br/>
                    {nextHoliday.name}<br/>
                    {nextHoliday.date.toLocaleDateString()}
                    </small>
                  </div>
                )}
              </Col>
            </Row>
            <h5>Independent Component Architecture</h5>
            <Row className="mt-3">
              <Col md={4}>
                <h6>✅ Self-Contained</h6>
                <p className="small">Components include their own sample data and event handlers</p>
              </Col>
              <Col md={4}>
                <h6>✅ Controlled & Uncontrolled</h6>
                <p className="small">Works with external state or manages its own internal state</p>
              </Col>
              <Col md={4}>
                <h6>✅ Plug & Play</h6>
                <p className="small">Drop into any React app without complex setup</p>
              </Col>
            </Row>
          </div>
        </Col>
      </Row>
    </Container>
  );
}

export default App;