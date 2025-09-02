export interface Holiday {
  name: string;
  date: Date;
  isObserved?: boolean; // For when holidays are observed on different days
  category: 'federal' | 'cultural' | 'religious' | 'observance';
  description?: string;
}

/**
 * Calculate Easter Sunday for a given year using the anonymous Gregorian algorithm
 */
function getEaster(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = Math.floor((h + l - 7 * m + 114) / 31);
  const p = (h + l - 7 * m + 114) % 31;
  return new Date(year, n - 1, p + 1);
}

/**
 * Get the nth occurrence of a weekday in a month
 * @param year - Year
 * @param month - Month (0-11)
 * @param weekday - Day of week (0=Sunday, 1=Monday, etc.)
 * @param occurrence - Which occurrence (1=first, 2=second, -1=last)
 */
function getNthWeekdayOfMonth(year: number, month: number, weekday: number, occurrence: number): Date {
  const lastDay = new Date(year, month + 1, 0);
  
  if (occurrence > 0) {
    // Find the nth occurrence from the beginning
    let count = 0;
    for (let day = 1; day <= lastDay.getDate(); day++) {
      const date = new Date(year, month, day);
      if (date.getDay() === weekday) {
        count++;
        if (count === occurrence) {
          return date;
        }
      }
    }
  } else {
    // Find from the end (e.g., last Monday)
    const targetOccurrence = Math.abs(occurrence);
    let count = 0;
    for (let day = lastDay.getDate(); day >= 1; day--) {
      const date = new Date(year, month, day);
      if (date.getDay() === weekday) {
        count++;
        if (count === targetOccurrence) {
          return date;
        }
      }
    }
  }
  
  throw new Error(`Could not find ${occurrence}${occurrence > 0 ? 'th' : 'th from end'} ${weekday} of month`);
}

/**
 * Generate all US holidays for a given year
 */
export function getUSHolidays(year: number): Holiday[] {
  const holidays: Holiday[] = [];
  
  // Fixed date holidays
  holidays.push(
    {
      name: "New Year's Day",
      date: new Date(year, 0, 1),
      category: 'federal',
      description: 'The first day of the year'
    },
    {
      name: "Independence Day",
      date: new Date(year, 6, 4),
      category: 'federal',
      description: 'Celebrates the Declaration of Independence'
    },
    {
      name: "Veterans Day",
      date: new Date(year, 10, 11),
      category: 'federal',
      description: 'Honors military veterans'
    },
    {
      name: "Christmas Day",
      date: new Date(year, 11, 25),
      category: 'federal',
      description: 'Christian holiday celebrating the birth of Jesus Christ'
    }
  );
  
  // Martin Luther King Jr. Day - 3rd Monday in January
  holidays.push({
    name: "Martin Luther King Jr. Day",
    date: getNthWeekdayOfMonth(year, 0, 1, 3),
    category: 'federal',
    description: 'Honors civil rights leader Martin Luther King Jr.'
  });
  
  // Presidents Day - 3rd Monday in February
  holidays.push({
    name: "Presidents Day",
    date: getNthWeekdayOfMonth(year, 1, 1, 3),
    category: 'federal',
    description: 'Honors all U.S. presidents'
  });
  
  // Memorial Day - Last Monday in May
  holidays.push({
    name: "Memorial Day",
    date: getNthWeekdayOfMonth(year, 4, 1, -1),
    category: 'federal',
    description: 'Honors those who died in military service'
  });
  
  // Labor Day - 1st Monday in September
  holidays.push({
    name: "Labor Day",
    date: getNthWeekdayOfMonth(year, 8, 1, 1),
    category: 'federal',
    description: 'Celebrates the contributions of workers'
  });
  
  // Columbus Day - 2nd Monday in October
  holidays.push({
    name: "Columbus Day",
    date: getNthWeekdayOfMonth(year, 9, 1, 2),
    category: 'federal',
    description: 'Commemorates Christopher Columbus\'s arrival in the Americas'
  });
  
  // Thanksgiving - 4th Thursday in November
  holidays.push({
    name: "Thanksgiving Day",
    date: getNthWeekdayOfMonth(year, 10, 4, 4),
    category: 'federal',
    description: 'Traditional harvest celebration'
  });
  
  // Easter and related holidays
  const easter = getEaster(year);
  holidays.push({
    name: "Easter Sunday",
    date: easter,
    category: 'religious',
    description: 'Christian holiday celebrating the resurrection of Jesus Christ'
  });
  
  // Good Friday - 2 days before Easter
  const goodFriday = new Date(easter);
  goodFriday.setDate(easter.getDate() - 2);
  holidays.push({
    name: "Good Friday",
    date: goodFriday,
    category: 'religious',
    description: 'Christian holiday commemorating the crucifixion of Jesus Christ'
  });
  
  // Additional cultural/observance holidays
  holidays.push(
    {
      name: "Groundhog Day",
      date: new Date(year, 1, 2),
      category: 'cultural',
      description: 'Traditional weather prediction day'
    },
    {
      name: "Valentine's Day",
      date: new Date(year, 1, 14),
      category: 'cultural',
      description: 'Day celebrating love and romance'
    },
    {
      name: "St. Patrick's Day",
      date: new Date(year, 2, 17),
      category: 'cultural',
      description: 'Irish cultural and religious celebration'
    },
    {
      name: "Earth Day",
      date: new Date(year, 3, 22),
      category: 'observance',
      description: 'Environmental awareness day'
    },
    {
      name: "Mother's Day",
      date: getNthWeekdayOfMonth(year, 4, 0, 2), // 2nd Sunday in May
      category: 'cultural',
      description: 'Day honoring mothers and motherhood'
    },
    {
      name: "Father's Day",
      date: getNthWeekdayOfMonth(year, 5, 0, 3), // 3rd Sunday in June
      category: 'cultural',
      description: 'Day honoring fathers and fatherhood'
    },
    {
      name: "Halloween",
      date: new Date(year, 9, 31),
      category: 'cultural',
      description: 'Traditional costume and candy holiday'
    }
  );
  
  // Juneteenth (became federal holiday in 2021)
  if (year >= 2021) {
    holidays.push({
      name: "Juneteenth",
      date: new Date(year, 5, 19),
      category: 'federal',
      description: 'Commemorates the end of slavery in the United States'
    });
  }
  
  // Sort holidays by date
  holidays.sort((a, b) => a.date.getTime() - b.date.getTime());
  
  return holidays;
}

/**
 * Check if a given date is a US holiday
 */
export function isUSHoliday(date: Date, category?: Holiday['category']): Holiday | null {
  const year = date.getFullYear();
  const holidays = getUSHolidays(year);
  
  const holiday = holidays.find(h => {
    const holidayDateString = h.date.toDateString();
    const checkDateString = date.toDateString();
    const isMatch = holidayDateString === checkDateString;
    
    if (category) {
      return isMatch && h.category === category;
    }
    return isMatch;
  });
  
  return holiday || null;
}

/**
 * Get holidays for a date range
 */
export function getUSHolidaysInRange(startDate: Date, endDate: Date, category?: Holiday['category']): Holiday[] {
  const holidays: Holiday[] = [];
  const startYear = startDate.getFullYear();
  const endYear = endDate.getFullYear();
  
  // Get holidays for all years in the range
  for (let year = startYear; year <= endYear; year++) {
    const yearHolidays = getUSHolidays(year);
    holidays.push(...yearHolidays);
  }
  
  // Filter by date range and category
  return holidays.filter(holiday => {
    const isInRange = holiday.date >= startDate && holiday.date <= endDate;
    if (category) {
      return isInRange && holiday.category === category;
    }
    return isInRange;
  });
}

/**
 * Get the next upcoming holiday
 */
export function getNextUSHoliday(fromDate: Date = new Date(), category?: Holiday['category']): Holiday | null {
  const currentYear = fromDate.getFullYear();
  const nextYear = currentYear + 1;
  
  // Get holidays for current and next year
  const currentYearHolidays = getUSHolidays(currentYear);
  const nextYearHolidays = getUSHolidays(nextYear);
  const allHolidays = [...currentYearHolidays, ...nextYearHolidays];
  
  // Filter by category if specified
  const filteredHolidays = category 
    ? allHolidays.filter(h => h.category === category)
    : allHolidays;
  
  // Find the next holiday after the given date
  const nextHoliday = filteredHolidays.find(holiday => holiday.date > fromDate);
  
  return nextHoliday || null;
}