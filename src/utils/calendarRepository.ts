import { AppSettings, CalendarConfig, CalendarEvent, DayFreeTimeResult, TimeInterval } from "../types";
import { ICalParser } from "./icalParser";

interface EventsCacheEntry {
  timestamp: number;
  events: CalendarEvent[];
}

export class CalendarRepository {
  private static eventsCache: Map<string, EventsCacheEntry> = new Map();
  private static CACHE_TTL_MS = 60 * 1000; // 1 minute fresh cache for instant responsiveness

  public static clearCache() {
    this.eventsCache.clear();
  }

  /**
   * Normalizes URLs into standard iCal .ics URLs
   * Handles Google Calendar embed URLs, Apple webcal://, bare calendar IDs, etc.
   */
  public static normalizeCalendarUrl(rawUrl: string): string {
    if (!rawUrl) return "";
    let url = rawUrl.trim();
    if (!url) return "";

    if (url.toLowerCase().startsWith("webcal://")) {
      url = "https://" + url.substring(9);
    }

    // Handle Google Calendar embed/view URLs
    try {
      const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
      if (parsed.hostname.includes("calendar.google.com")) {
        const src = parsed.searchParams.get("src") || parsed.searchParams.get("cid");
        if (src) {
          const cleanSrc = decodeURIComponent(src);
          return `https://calendar.google.com/calendar/ical/${encodeURIComponent(cleanSrc)}/public/basic.ics`;
        }
      }
    } catch {
      // ignore
    }

    // Handle bare group ID or email
    if (url.includes("@group.calendar.google.com") || url.includes("@gmail.com")) {
      if (!url.startsWith("http")) {
        const cleanId = decodeURIComponent(url.trim());
        return `https://calendar.google.com/calendar/ical/${encodeURIComponent(cleanId)}/public/basic.ics`;
      }
    }

    if (!url.toLowerCase().startsWith("http://") && !url.toLowerCase().startsWith("https://")) {
      url = "https://" + url;
    }

    return url;
  }

  /**
   * Computes free time for multiple target dates in a single pass.
   * Remote URLs are fetched in parallel once, then reused across dates.
   */
  public static async getFreeTimeForDates(
    targetDates: string[], // YYYY-MM-DD
    settings: AppSettings,
    calendars: CalendarConfig[],
    forceRefresh: boolean = false
  ): Promise<DayFreeTimeResult[]> {
    const enabledCalendars = calendars.filter((c) => c.isEnabled);
    const configuredCalendars = enabledCalendars.filter((c) => c.url.trim().length > 0);

    const activeCalendarNames =
      configuredCalendars.length > 0
        ? configuredCalendars.map((c) => c.name || `Calendar ${c.id}`)
        : enabledCalendars.length > 0
        ? enabledCalendars.map((c) => c.name || `Calendar ${c.id}`)
        : ["No Calendars Enabled"];

    const allEvents: CalendarEvent[] = [];
    const failedCalendarNames: string[] = [];
    let usingSampleData = false;

    if (configuredCalendars.length === 0) {
      usingSampleData = true;
      for (const date of targetDates) {
        allEvents.push(...this.generateSampleEvents(date));
      }
    } else {
      const fetchPromises = configuredCalendars.map(async (cal) => {
        try {
          const events = await this.fetchEventsFromUrl(cal.url.trim(), cal.name, forceRefresh);
          return { name: cal.name, events, error: null };
        } catch (err: any) {
          return { name: cal.name, events: [], error: err?.message || "Failed to load calendar" };
        }
      });

      const results = await Promise.all(fetchPromises);
      for (const res of results) {
        if (res.error) {
          failedCalendarNames.push(res.name);
        } else {
          allEvents.push(...res.events);
        }
      }
    }

    const monitoredStart = this.parseMonitoredTime(settings.monitoredStartTime, true);
    const monitoredEnd = this.parseMonitoredTime(settings.monitoredEndTime, false);

    return targetDates.map((date) =>
      this.calculateFreeTime(
        date,
        monitoredStart,
        monitoredEnd,
        allEvents,
        activeCalendarNames,
        failedCalendarNames,
        usingSampleData
      )
    );
  }

  private static async fetchEventsFromUrl(
    rawUrl: string,
    calendarName: string,
    forceRefresh: boolean = false
  ): Promise<CalendarEvent[]> {
    const normalizedUrl = this.normalizeCalendarUrl(rawUrl);
    const now = Date.now();

    if (!forceRefresh && this.eventsCache.has(normalizedUrl)) {
      const entry = this.eventsCache.get(normalizedUrl)!;
      if (now - entry.timestamp < this.CACHE_TTL_MS) {
        return entry.events;
      }
    }

    let parsedEvents: CalendarEvent[] | null = null;

    // Try server proxy first
    const proxyUrl = `/api/fetch-calendar?url=${encodeURIComponent(normalizedUrl)}`;
    try {
      const response = await fetch(proxyUrl);
      if (response.ok) {
        const text = await response.text();
        parsedEvents = ICalParser.parseIcs(text, calendarName);
      }
    } catch {
      // Fallback: try direct fetch if proxy unavailable
    }

    if (!parsedEvents) {
      const directResponse = await fetch(normalizedUrl);
      if (!directResponse.ok) {
        throw new Error(`HTTP ${directResponse.status} fetching ${calendarName}`);
      }
      const directText = await directResponse.text();
      parsedEvents = ICalParser.parseIcs(directText, calendarName);
    }

    this.eventsCache.set(normalizedUrl, {
      timestamp: now,
      events: parsedEvents,
    });

    return parsedEvents;
  }

  public static parseMonitoredTime(timeStr: string | undefined, isStartTime: boolean): string {
    if (!timeStr || !timeStr.trim()) {
      return isStartTime ? "00:00:00" : "23:59:59";
    }
    const clean = timeStr.trim().toLowerCase();

    // Check if AM/PM is present
    const isPM = clean.includes("pm");
    const isAM = clean.includes("am");
    const numOnly = clean.replace(/[^0-9:]/g, "");

    const parts = numOnly.split(":");
    let hour = parseInt(parts[0], 10);
    const minute = parts.length > 1 ? parseInt(parts[1], 10) : 0;

    if (isNaN(hour) || isNaN(minute)) {
      return isStartTime ? "06:00:00" : "23:00:00";
    }

    if (isPM && hour < 12) {
      hour += 12;
    } else if (isAM && hour === 12) {
      hour = 0;
    }

    hour = Math.max(0, Math.min(23, hour));
    const safeMin = Math.max(0, Math.min(59, minute));

    return `${String(hour).padStart(2, "0")}:${String(safeMin).padStart(2, "0")}:00`;
  }

  public static timeStringToMinutes(timeStr: string): number {
    const parts = timeStr.split(":");
    const h = parseInt(parts[0], 10) || 0;
    const m = parseInt(parts[1], 10) || 0;
    const s = parseInt(parts[2], 10) || 0;
    return h * 60 + m + (s >= 30 ? 1 : 0);
  }

  public static minutesToTimeString(minutes: number): string {
    const totalMins = Math.max(0, Math.min(1439, Math.round(minutes)));
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
  }

  public static formatTime12H(timeStr: string): string {
    const parts = timeStr.split(":");
    let h = parseInt(parts[0], 10) || 0;
    const m = parseInt(parts[1], 10) || 0;
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12;
    if (h === 0) h = 12;
    return `${h}:${String(m).padStart(2, "0")} ${ampm}`;
  }

  public static formatTimeHourOnly(timeStr: string): string {
    const parts = timeStr.split(":");
    let h = parseInt(parts[0], 10) || 0;
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12;
    if (h === 0) h = 12;
    return `${h} ${ampm}`;
  }

  public static calculateFreeTime(
    targetDate: string,
    monitoredStart: string,
    monitoredEnd: string,
    allEvents: CalendarEvent[],
    activeCalendarNames: string[],
    failedCalendarNames: string[],
    usingSampleData: boolean
  ): DayFreeTimeResult {
    const dayEvents = allEvents.filter((e) => e.date === targetDate);

    const startMins = this.timeStringToMinutes(monitoredStart);
    let endMins = this.timeStringToMinutes(monitoredEnd);
    if (endMins <= startMins) {
      endMins = 1440;
    }
    const totalMonitoredMins = endMins - startMins;

    const rawBusyIntervals: { start: number; end: number }[] = [];

    for (const ev of dayEvents) {
      if (ev.isAllDay) {
        rawBusyIntervals.push({ start: startMins, end: endMins });
      } else {
        const eStart = Math.max(startMins, this.timeStringToMinutes(ev.startTime));
        const eEnd = Math.min(endMins, this.timeStringToMinutes(ev.endTime));
        if (eStart < eEnd) {
          rawBusyIntervals.push({ start: eStart, end: eEnd });
        }
      }
    }

    // Merge busy intervals
    const mergedBusy = this.mergeMinutesIntervals(rawBusyIntervals);

    // Compute free intervals (minimum 15 min block)
    const freeMinuteIntervals: { start: number; end: number }[] = [];
    let curr = startMins;

    for (const busy of mergedBusy) {
      if (busy.start > curr) {
        const duration = busy.start - curr;
        if (duration >= 15) {
          freeMinuteIntervals.push({ start: curr, end: busy.start });
        }
      }
      if (busy.end > curr) {
        curr = busy.end;
      }
    }

    if (curr < endMins) {
      const duration = endMins - curr;
      if (duration >= 15) {
        freeMinuteIntervals.push({ start: curr, end: endMins });
      }
    }

    const freeIntervals: TimeInterval[] = freeMinuteIntervals.map((i) => ({
      start: this.minutesToTimeString(i.start),
      end: this.minutesToTimeString(i.end),
      durationMinutes: i.end - i.start,
    }));

    const busyIntervals: TimeInterval[] = mergedBusy.map((i) => ({
      start: this.minutesToTimeString(i.start),
      end: this.minutesToTimeString(i.end),
      durationMinutes: i.end - i.start,
    }));

    const totalFreeMinutes = freeIntervals.reduce((acc, cur) => acc + cur.durationMinutes, 0);
    const isAllDayFree = mergedBusy.length === 0 || totalFreeMinutes >= totalMonitoredMins - 15;

    let freeRanges: string[];
    if (isAllDayFree) {
      freeRanges = ["Free All Day 😊"];
    } else if (freeIntervals.length === 0) {
      freeRanges = ["No Free Time 🙁"];
    } else {
      freeRanges = freeIntervals.map((interval) => {
        const startFormatted = this.formatTime12H(interval.start);
        const endFormatted = this.formatTime12H(interval.end);
        return `${startFormatted} – ${endFormatted}`;
      });
    }

    let formattedTotalFree: string;
    if (isAllDayFree) {
      formattedTotalFree = "Free All Day 😊";
    } else if (freeIntervals.length === 0 || totalFreeMinutes === 0) {
      formattedTotalFree = "No Free Time 🙁";
    } else {
      const hoursDecimal = totalFreeMinutes / 60;
      // Round to at most 1 decimal place cleanly (e.g. 14.5, 4, 0.5)
      const roundedHours = Math.round(hoursDecimal * 10) / 10;
      const unit = roundedHours > 1 ? "hrs" : "hr";

      if (roundedHours === 0 && totalFreeMinutes > 0) {
        formattedTotalFree = `${totalFreeMinutes}m free`;
      } else {
        formattedTotalFree = `${roundedHours}${unit} free`;
      }
    }

    const targetDateObj = new Date(targetDate + "T00:00:00");
    const monthStr = targetDateObj.toLocaleDateString("en-US", { month: "short" });
    const dayOfMonth = targetDateObj.getDate();
    const dayLabel = `${monthStr} ${dayOfMonth}`;

    return {
      date: targetDate,
      formattedDayLabel: dayLabel,
      freeRanges,
      isAllDayFree,
      totalFreeMinutes,
      formattedTotalFree,
      activeCalendarNames,
      freeIntervals,
      busyIntervals,
      monitoredStart,
      monitoredEnd,
      failedCalendarNames,
      usingSampleData,
    };
  }

  private static mergeMinutesIntervals(
    intervals: { start: number; end: number }[]
  ): { start: number; end: number }[] {
    if (intervals.length === 0) return [];
    const sorted = [...intervals].sort((a, b) => a.start - b.start);
    const merged: { start: number; end: number }[] = [];

    let current = sorted[0];
    for (let i = 1; i < sorted.length; i++) {
      const next = sorted[i];
      if (next.start <= current.end) {
        current = {
          start: current.start,
          end: Math.max(current.end, next.end),
        };
      } else {
        merged.push(current);
        current = next;
      }
    }
    merged.push(current);
    return merged;
  }

  public static generateSampleEvents(targetDate: string): CalendarEvent[] {
    const epochDays = Math.floor(new Date(targetDate + "T00:00:00").getTime() / (86400 * 1000));
    const dayOffset = Math.abs(epochDays % 3);

    switch (dayOffset) {
      case 0:
        return [
          { title: "Morning Sync", calendarName: "Work Calendar", date: targetDate, startTime: "09:30:00", endTime: "10:30:00", isAllDay: false },
          { title: "Lunch & Alignment", calendarName: "Work Calendar", date: targetDate, startTime: "13:00:00", endTime: "14:00:00", isAllDay: false },
          { title: "Client Review", calendarName: "Work Calendar", date: targetDate, startTime: "15:30:00", endTime: "16:30:00", isAllDay: false },
          { title: "Evening Workout", calendarName: "Personal", date: targetDate, startTime: "18:00:00", endTime: "19:00:00", isAllDay: false },
        ];
      case 1:
        return [
          { title: "Focus Block", calendarName: "Work Calendar", date: targetDate, startTime: "10:00:00", endTime: "12:00:00", isAllDay: false },
          { title: "Product Demo", calendarName: "Work Calendar", date: targetDate, startTime: "14:30:00", endTime: "15:30:00", isAllDay: false },
          { title: "Dinner with Friends", calendarName: "Personal", date: targetDate, startTime: "19:30:00", endTime: "21:00:00", isAllDay: false },
        ];
      default:
        return [
          { title: "Dentist Appointment", calendarName: "Personal", date: targetDate, startTime: "11:00:00", endTime: "12:00:00", isAllDay: false },
          { title: "Team Strategy", calendarName: "Work Calendar", date: targetDate, startTime: "16:00:00", endTime: "17:30:00", isAllDay: false },
        ];
    }
  }
}
