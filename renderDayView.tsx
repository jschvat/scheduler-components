  const renderDayView = () => {
    const hours = Array.from({ length: 24 }, (_, i) => i); // Show all 24 hours
    const dayEvents = getEventsForDate(currentDate);
    const totalHeight = 24 * 60; // 60px per hour = 1440px total

    // Calculate event positions based on exact time
    const getEventPosition = (event: CalendarEvent) => {
      if (!event.startTime || !event.endTime) return { top: 0, height: 60 };
      
      const startHour = event.startTime.getHours();
      const startMinute = event.startTime.getMinutes();
      const endHour = event.endTime.getHours();
      const endMinute = event.endTime.getMinutes();
      
      const startPixels = (startHour * 60) + startMinute; // Minutes from midnight
      const endPixels = (endHour * 60) + endMinute;
      const duration = endPixels - startPixels;
      
      return {
        top: startPixels, // Direct pixel positioning
        height: Math.max(duration, 15) // Minimum 15 minutes height
      };
    };

    return (
      <div className="day-view" style={{ height: '600px', overflowY: 'auto' }}>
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

        <Row className="g-0">
          {/* Time column */}
          <Col xs={2} className="bg-light border-end">
            <div className="p-2 fw-bold border-bottom" style={{ height: '50px' }}>Time</div>
            <div className="position-relative" style={{ height: `${totalHeight}px` }}>
              {hours.map(hour => (
                <div 
                  key={hour} 
                  className="position-absolute w-100 border-bottom d-flex align-items-center px-2"
                  style={{ 
                    top: `${hour * 60}px`, 
                    height: '60px',
                    fontSize: '0.8rem',
                    color: '#666'
                  }}
                >
                  {formatTime(hour)}
                </div>
              ))}
            </div>
          </Col>

          {/* Person columns */}
          {getVisiblePeople().length > 0 ? (
            getVisiblePeople().map(person => (
              <Col key={person.id} className="border-end" data-person-id={person.id}>
                <div className="p-2 text-center fw-bold bg-light border-bottom" style={{ height: '50px' }}>
                  <Badge bg="secondary" className="me-2" style={{ backgroundColor: person.color }}>
                    {person.name.charAt(0)}
                  </Badge>
                  {person.name}
                </div>
                
                {/* Absolute positioning container for events */}
                <div 
                  className="position-relative" 
                  style={{ height: `${totalHeight}px` }}
                  data-person-id={person.id}
                >
                  {/* Hour grid lines */}
                  {hours.map(hour => (
                    <div 
                      key={`grid-${hour}`}
                      className="position-absolute w-100 border-bottom"
                      style={{ 
                        top: `${hour * 60}px`, 
                        height: '60px',
                        cursor: onTimeSlotClick ? 'pointer' : 'default'
                      }}
                      data-date={currentDate.toISOString()}
                      data-time-slot={`${hour}:00`}
                      onClick={() => handleTimeSlotClick(currentDate, hour, person.id)}
                    />
                  ))}
                  
                  {/* Events with absolute positioning */}
                  {dayEvents
                    .filter(event => event.personId === person.id && event.startTime && event.endTime)
                    .map(event => {
                      const position = getEventPosition(event);
                      const isSelected = keyboardState.selectedEventId === event.id;
                      
                      return (
                        <div
                          key={event.id}
                          className={`position-absolute small text-white rounded p-1 ${
                            dragState?.eventId === event.id ? 'calendar-dragging-event' : ''
                          } ${isSelected ? 'calendar-selected-event' : ''}`}
                          style={{
                            top: `${position.top}px`,
                            height: `${position.height}px`,
                            left: '2px',
                            right: '2px',
                            backgroundColor: person.color || event.color || '#0d6efd',
                            cursor: enableEventDrag ? 'grab' : (onEventClick ? 'pointer' : 'default'),
                            zIndex: 10,
                            border: isSelected ? '2px solid #fff' : 'none',
                            boxShadow: isSelected ? '0 0 0 2px rgba(13, 110, 253, 0.8)' : 'none',
                            minHeight: '20px'
                          }}
                          onClick={(e) => handleEventClick(event, e)}
                          onMouseDown={(e) => enableEventDrag ? handleEventMouseDown(e, event, 'move') : undefined}
                          title={`${event.title} (${formatEventTime(event.startTime!)} - ${formatEventTime(event.endTime!)})`}
                        >
                          <div className="fw-bold text-truncate" style={{ fontSize: '0.75rem' }}>
                            {event.title}
                          </div>
                          {position.height > 30 && (
                            <div style={{ fontSize: '0.65rem', opacity: 0.9 }}>
                              {formatEventTime(event.startTime!)} - {formatEventTime(event.endTime!)}
                            </div>
                          )}
                          
                          {/* Resize handles */}
                          {enableEventResize && (
                            <>
                              <div
                                className="resize-handle resize-handle-top"
                                style={{
                                  position: 'absolute',
                                  left: 0,
                                  right: 0,
                                  top: 0,
                                  height: '4px',
                                  cursor: 'row-resize',
                                  backgroundColor: 'rgba(255, 255, 255, 0.6)',
                                  zIndex: 20
                                }}
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  handleEventMouseDown(e, event, 'resize', 'top');
                                }}
                                title="Drag to adjust start time"
                              />
                              <div
                                className="resize-handle resize-handle-bottom"
                                style={{
                                  position: 'absolute',
                                  left: 0,
                                  right: 0,
                                  bottom: 0,
                                  height: '6px',
                                  cursor: 'row-resize',
                                  backgroundColor: 'rgba(255, 255, 255, 0.8)',
                                  zIndex: 20
                                }}
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  handleEventMouseDown(e, event, 'resize', 'bottom');
                                }}
                                title="Drag to adjust end time"
                              />
                            </>
                          )}
                        </div>
                      );
                    })}
                </div>
              </Col>
            ))
          ) : (
            /* Single column when no people */
            <Col className="border-end">
              <div className="p-2 text-center fw-bold bg-light border-bottom" style={{ height: '50px' }}>Events</div>
              <div 
                className="position-relative" 
                style={{ height: `${totalHeight}px` }}
              >
                {/* Hour grid lines */}
                {hours.map(hour => (
                  <div 
                    key={`grid-${hour}`}
                    className="position-absolute w-100 border-bottom time-slot-cell"
                    style={{ 
                      top: `${hour * 60}px`, 
                      height: '60px',
                      cursor: onTimeSlotClick ? 'pointer' : 'default'
                    }}
                    data-date={currentDate.toISOString()}
                    data-time-slot={`${hour}:00`}
                    onClick={() => handleTimeSlotClick(currentDate, hour)}
                  />
                ))}
                
                {/* Events with absolute positioning */}
                {dayEvents
                  .filter(event => event.startTime && event.endTime)
                  .map(event => {
                    const position = getEventPosition(event);
                    const person = event.personId ? getPersonById(event.personId) : null;
                    const isSelected = keyboardState.selectedEventId === event.id;
                    
                    return (
                      <div
                        key={event.id}
                        className={`position-absolute small text-white rounded p-1 ${
                          dragState?.eventId === event.id ? 'calendar-dragging-event' : ''
                        } ${isSelected ? 'calendar-selected-event' : ''}`}
                        style={{
                          top: `${position.top}px`,
                          height: `${position.height}px`,
                          left: '2px',
                          right: '2px',
                          backgroundColor: person?.color || event.color || '#0d6efd',
                          cursor: enableEventDrag ? 'grab' : (onEventClick ? 'pointer' : 'default'),
                          zIndex: 10,
                          border: isSelected ? '2px solid #fff' : 'none',
                          boxShadow: isSelected ? '0 0 0 2px rgba(13, 110, 253, 0.8)' : 'none',
                          minHeight: '20px'
                        }}
                        onClick={(e) => handleEventClick(event, e)}
                        onMouseDown={(e) => enableEventDrag ? handleEventMouseDown(e, event, 'move') : undefined}
                        title={`${event.title}${person ? ` - ${person.name}` : ''} (${formatEventTime(event.startTime!)} - ${formatEventTime(event.endTime!)})`}
                      >
                        <div className="fw-bold text-truncate" style={{ fontSize: '0.75rem' }}>
                          {person && (
                            <span className="me-1" style={{ fontSize: '0.7rem' }}>
                              {person.name.charAt(0)}
                            </span>
                          )}
                          {event.title}
                        </div>
                        {position.height > 30 && (
                          <div style={{ fontSize: '0.65rem', opacity: 0.9 }}>
                            {formatEventTime(event.startTime!)} - {formatEventTime(event.endTime!)}
                          </div>
                        )}
                        
                        {/* Resize handles */}
                        {enableEventResize && (
                          <>
                            <div
                              className="resize-handle resize-handle-top"
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                top: 0,
                                height: '4px',
                                cursor: 'row-resize',
                                backgroundColor: 'rgba(255, 255, 255, 0.6)',
                                zIndex: 20
                              }}
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                handleEventMouseDown(e, event, 'resize', 'top');
                              }}
                              title="Drag to adjust start time"
                            />
                            <div
                              className="resize-handle resize-handle-bottom"
                              style={{
                                position: 'absolute',
                                left: 0,
                                right: 0,
                                bottom: 0,
                                height: '6px',
                                cursor: 'row-resize',
                                backgroundColor: 'rgba(255, 255, 255, 0.8)',
                                zIndex: 20
                              }}
                              onMouseDown={(e) => {
                                e.stopPropagation();
                                handleEventMouseDown(e, event, 'resize', 'bottom');
                              }}
                              title="Drag to adjust end time"
                            />
                          </>
                        )}
                      </div>
                    );
                  })}
              </div>
            </Col>
          )}
        </Row>
      </div>
    );
  };