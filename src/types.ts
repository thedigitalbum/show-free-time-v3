export interface CalendarEvent {
  title: string;
  calendarName: string;
  date: string; // ISO date YYYY-MM-DD
  startTime: string; // HH:mm:ss or HH:mm
  endTime: string; // HH:mm:ss or HH:mm
  isAllDay: boolean;
}

export interface TimeInterval {
  start: string; // HH:mm:ss
  end: string;   // HH:mm:ss
  durationMinutes: number;
}

export interface DayFreeTimeResult {
  date: string; // ISO date YYYY-MM-DD
  formattedDayLabel: string;
  freeRanges: string[];
  isAllDayFree: boolean;
  totalFreeMinutes: number;
  formattedTotalFree: string;
  activeCalendarNames: string[];
  freeIntervals: TimeInterval[];
  busyIntervals: TimeInterval[];
  monitoredStart: string; // HH:mm
  monitoredEnd: string;   // HH:mm
  failedCalendarNames: string[];
  usingSampleData: boolean;
}

export interface AppSettings {
  id: number;
  darkThemeMode: "SYSTEM" | "LIGHT" | "DARK";
  monitoredStartTime: string; // "06:00" or ""
  monitoredEndTime: string;   // "23:00" or ""
}

export interface CalendarConfig {
  id: number; // 1 to 5
  name: string;
  url: string;
  isEnabled: boolean;
}

export type RangeTimeState = "PAST" | "PRESENT" | "UPCOMING" | "FUTURE";
