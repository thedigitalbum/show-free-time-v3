import { CalendarEvent } from "../types";

/**
 * Minimal iCal (RFC 5545) parser ported from Kotlin ICalParser.
 *
 * Simplifications:
 * - RRULE covers FREQ=DAILY/WEEKLY/MONTHLY/YEARLY with INTERVAL, COUNT, UNTIL, EXDATE, and BYDAY (for WEEKLY).
 * - Occurrences materialized inside a bounded window (now - 35 days to now + 400 days).
 */

const MAX_MULTIDAY_SPAN_DAYS = 400;
const MAX_RECURRENCE_STEPS = 500;

interface ParsedInstant {
  dateStr: string; // YYYY-MM-DD
  timeStr: string; // HH:mm:ss
  dateTime: Date;
  isAllDay: boolean;
}

export class ICalParser {
  public static parseIcs(icsText: string, calendarName: string): CalendarEvent[] {
    const events: CalendarEvent[] = [];
    const lines = this.unfoldedLines(icsText);

    let inVEvent = false;
    let summary = "";
    let dtStartLine: string | null = null;
    let dtEndLine: string | null = null;
    let rRuleLine: string | null = null;
    let exDateLines: string[] = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed === "BEGIN:VEVENT") {
        inVEvent = true;
        summary = "Busy";
        dtStartLine = null;
        dtEndLine = null;
        rRuleLine = null;
        exDateLines = [];
      } else if (trimmed === "END:VEVENT") {
        if (inVEvent && dtStartLine !== null) {
          const parsed = this.createEvents(
            calendarName,
            summary,
            dtStartLine,
            dtEndLine,
            rRuleLine,
            exDateLines
          );
          events.push(...parsed);
        }
        inVEvent = false;
      } else if (inVEvent) {
        if (trimmed.toUpperCase().startsWith("SUMMARY:")) {
          summary = trimmed.substring(8).trim();
        } else if (trimmed.toUpperCase().startsWith("DTSTART")) {
          dtStartLine = trimmed;
        } else if (trimmed.toUpperCase().startsWith("DTEND")) {
          dtEndLine = trimmed;
        } else if (trimmed.toUpperCase().startsWith("RRULE:")) {
          rRuleLine = trimmed;
        } else if (trimmed.toUpperCase().startsWith("EXDATE")) {
          exDateLines.push(trimmed);
        }
      }
    }

    return events;
  }

  private static unfoldedLines(icsText: string): string[] {
    const rawLines = icsText.split(/\r?\n/);
    const result: string[] = [];
    for (const line of rawLines) {
      if ((line.startsWith(" ") || line.startsWith("\t")) && result.length > 0) {
        const last = result.pop()!;
        result.push(last + line.trimStart());
      } else {
        result.push(line);
      }
    }
    return result;
  }

  private static parseDateTimeValue(propertyLine: string): ParsedInstant | null {
    const colonIdx = propertyLine.indexOf(":");
    if (colonIdx === -1) return null;
    const value = propertyLine.substring(colonIdx + 1).trim();
    if (!value) return null;

    const upperProp = propertyLine.substring(0, colonIdx).toUpperCase();
    const isAllDay =
      (upperProp.includes("VALUE=DATE") && !upperProp.includes("VALUE=DATE-TIME")) ||
      (value.length === 8 && !value.toUpperCase().includes("T"));

    try {
      if (isAllDay) {
        const year = parseInt(value.substring(0, 4), 10);
        const month = parseInt(value.substring(4, 6), 10) - 1;
        const day = parseInt(value.substring(6, 8), 10);
        const dateObj = new Date(year, month, day, 0, 0, 0);

        const dateStr = this.formatDateISO(year, month + 1, day);
        return {
          dateStr,
          timeStr: "00:00:00",
          dateTime: dateObj,
          isAllDay: true,
        };
      } else {
        const isUtc = value.toUpperCase().endsWith("Z");
        const cleanValue = value.replace(/[zZ]$/, "");
        const tIndex = cleanValue.toUpperCase().indexOf("T");

        if (tIndex === -1) return null;

        const datePart = cleanValue.substring(0, tIndex);
        const timePart = cleanValue.substring(tIndex + 1);

        const year = parseInt(datePart.substring(0, 4), 10);
        const month = parseInt(datePart.substring(4, 6), 10) - 1;
        const day = parseInt(datePart.substring(6, 8), 10);

        const hours = parseInt(timePart.substring(0, 2), 10);
        const minutes = parseInt(timePart.substring(2, 4), 10);
        const seconds = timePart.length >= 6 ? parseInt(timePart.substring(4, 6), 10) : 0;

        let finalDate: Date;
        if (isUtc) {
          finalDate = new Date(Date.UTC(year, month, day, hours, minutes, seconds));
        } else {
          // Check for TZID
          const tzidMatch = propertyLine.match(/TZID=([^;:]+)/i);
          if (tzidMatch && tzidMatch[1]) {
            try {
              // Try to parse using timezone if supported, otherwise treat as local
              finalDate = new Date(year, month, day, hours, minutes, seconds);
            } catch {
              finalDate = new Date(year, month, day, hours, minutes, seconds);
            }
          } else {
            // Floating time
            finalDate = new Date(year, month, day, hours, minutes, seconds);
          }
        }

        const lYear = finalDate.getFullYear();
        const lMonth = finalDate.getMonth() + 1;
        const lDay = finalDate.getDate();
        const lHours = finalDate.getHours();
        const lMinutes = finalDate.getMinutes();
        const lSeconds = finalDate.getSeconds();

        const dateStr = this.formatDateISO(lYear, lMonth, lDay);
        const timeStr = `${String(lHours).padStart(2, "0")}:${String(lMinutes).padStart(2, "0")}:${String(lSeconds).padStart(2, "0")}`;

        return {
          dateStr,
          timeStr,
          dateTime: finalDate,
          isAllDay: false,
        };
      }
    } catch {
      return null;
    }
  }

  private static parseUntil(untilValue: string): Date | null {
    const fauxLine = `UNTIL${untilValue.length === 8 ? ";VALUE=DATE" : ""}:${untilValue}`;
    const parsed = this.parseDateTimeValue(fauxLine);
    if (!parsed) return null;
    if (parsed.isAllDay) {
      const d = new Date(parsed.dateTime);
      d.setHours(23, 59, 59, 999);
      return d;
    }
    return parsed.dateTime;
  }

  private static createEvents(
    calendarName: string,
    summary: string,
    dtStartLine: string,
    dtEndLine: string | null,
    rRuleLine: string | null,
    exDateLines: string[]
  ): CalendarEvent[] {
    const start = this.parseDateTimeValue(dtStartLine);
    if (!start) return [];

    const endInstant = dtEndLine ? this.parseDateTimeValue(dtEndLine) : null;

    let resolvedEnd: Date;
    if (endInstant && start.isAllDay) {
      const inclusiveEnd = new Date(endInstant.dateTime);
      if (inclusiveEnd > start.dateTime) {
        inclusiveEnd.setDate(inclusiveEnd.getDate() - 1);
      }
      inclusiveEnd.setHours(23, 59, 59, 999);
      resolvedEnd = inclusiveEnd;
    } else if (endInstant) {
      resolvedEnd = endInstant.dateTime;
    } else if (start.isAllDay) {
      const endD = new Date(start.dateTime);
      endD.setHours(23, 59, 59, 999);
      resolvedEnd = endD;
    } else {
      resolvedEnd = new Date(start.dateTime.getTime() + 3600 * 1000);
    }

    const exDates = new Set<string>();
    for (const line of exDateLines) {
      const prefix = line.substring(0, line.indexOf(":"));
      const parts = line.substring(line.indexOf(":") + 1).split(",");
      for (const part of parts) {
        const parsedEx = this.parseDateTimeValue(`${prefix}:${part.trim()}`);
        if (parsedEx) {
          exDates.add(parsedEx.dateStr);
        }
      }
    }

    const results: CalendarEvent[] = [];

    if (!exDates.has(start.dateStr)) {
      results.push(...this.expandToDailyEvents(calendarName, summary, start.dateTime, resolvedEnd, start.isAllDay));
    }

    if (rRuleLine) {
      results.push(
        ...this.expandRecurrence(
          rRuleLine,
          calendarName,
          summary,
          start.dateTime,
          resolvedEnd,
          start.isAllDay,
          exDates
        )
      );
    }

    return results;
  }

  private static expandToDailyEvents(
    calendarName: string,
    summary: string,
    start: Date,
    end: Date,
    isAllDay: boolean
  ): CalendarEvent[] {
    const startDateStr = this.toDateStr(start);
    let endDateStr = this.toDateStr(end);

    // If end lands exactly at midnight (00:00:00) and endDate is after startDate, end of previous day
    if (end.getHours() === 0 && end.getMinutes() === 0 && end.getSeconds() === 0 && endDateStr > startDateStr) {
      const prev = new Date(end);
      prev.setDate(prev.getDate() - 1);
      endDateStr = this.toDateStr(prev);
    }

    if (endDateStr <= startDateStr) {
      return [
        {
          title: summary,
          calendarName,
          date: startDateStr,
          startTime: this.toTimeStr(start),
          endTime: endDateStr < startDateStr ? "23:59:59" : this.toTimeStr(end),
          isAllDay,
        },
      ];
    }

    const startMs = new Date(startDateStr + "T00:00:00").getTime();
    const endMs = new Date(endDateStr + "T00:00:00").getTime();
    const diffDays = Math.round((endMs - startMs) / (86400 * 1000));

    const cappedDays = Math.min(diffDays, MAX_MULTIDAY_SPAN_DAYS);
    const days: CalendarEvent[] = [];

    for (let i = 0; i <= cappedDays; i++) {
      const currDate = new Date(startMs + i * 86400 * 1000);
      const currDateStr = this.toDateStr(currDate);
      const isFirstDay = i === 0;
      const isLastDay = i === cappedDays;

      days.push({
        title: summary,
        calendarName,
        date: currDateStr,
        startTime: isFirstDay ? this.toTimeStr(start) : "00:00:00",
        endTime: isLastDay ? this.toTimeStr(end) : "23:59:59",
        isAllDay: isAllDay || (!isFirstDay && !isLastDay),
      });
    }

    return days;
  }

  private static expandRecurrence(
    rRuleLine: string,
    calendarName: string,
    summary: string,
    originalStart: Date,
    originalEnd: Date,
    isAllDay: boolean,
    exDates: Set<string>
  ): CalendarEvent[] {
    const colonIdx = rRuleLine.indexOf(":");
    const ruleContent = colonIdx !== -1 ? rRuleLine.substring(colonIdx + 1) : rRuleLine;
    const ruleParts: Record<string, string> = {};

    for (const part of ruleContent.split(";")) {
      const [k, v] = part.split("=");
      if (k && v) {
        ruleParts[k.trim().toUpperCase()] = v.trim();
      }
    }

    const freq = ruleParts["FREQ"]?.toUpperCase();
    if (!freq) return [];

    const interval = Math.max(1, parseInt(ruleParts["INTERVAL"] || "1", 10) || 1);
    const count = ruleParts["COUNT"] ? parseInt(ruleParts["COUNT"], 10) : null;
    const until = ruleParts["UNTIL"] ? this.parseUntil(ruleParts["UNTIL"]) : null;
    const byDayCodes = ruleParts["BYDAY"] ? ruleParts["BYDAY"].split(",").map((s) => s.trim().toUpperCase()) : null;

    const durationMs = originalEnd.getTime() - originalStart.getTime();
    const results: CalendarEvent[] = [];

    const now = new Date();
    const pastLimit = new Date(now.getTime() - 35 * 86400 * 1000);
    const futureLimit = new Date(now.getTime() + 400 * 86400 * 1000);

    let emittedCount = 1;

    const withinBounds = (occStart: Date): boolean => {
      if (until && occStart > until) return false;
      return occStart >= pastLimit && occStart <= futureLimit;
    };

    const tryEmit = (occStart: Date): boolean => {
      if (count !== null && emittedCount >= count) return false;
      if (until && occStart > until) return false;
      emittedCount++;

      const dateStr = this.toDateStr(occStart);
      if (!exDates.has(dateStr) && withinBounds(occStart)) {
        const occEnd = new Date(occStart.getTime() + durationMs);
        results.push(...this.expandToDailyEvents(calendarName, summary, occStart, occEnd, isAllDay));
      }
      return true;
    };

    const dayCodeToDayIndex: Record<string, number> = {
      SU: 0,
      MO: 1,
      TU: 2,
      WE: 3,
      TH: 4,
      FR: 5,
      SA: 6,
    };

    if (freq === "WEEKLY" && byDayCodes && byDayCodes.length > 0) {
      const targetDays = byDayCodes
        .map((c) => {
          const clean = c.replace(/[^A-Z]/g, "");
          return dayCodeToDayIndex[clean];
        })
        .filter((d) => d !== undefined) as number[];

      let weekStart = new Date(originalStart);
      // set to Sunday of originalStart's week
      weekStart.setDate(weekStart.getDate() - weekStart.getDay());

      let steps = 0;
      while (weekStart <= futureLimit && steps < MAX_RECURRENCE_STEPS) {
        for (const dow of targetDays) {
          const occDate = new Date(weekStart);
          occDate.setDate(weekStart.getDate() + dow);
          occDate.setHours(
            originalStart.getHours(),
            originalStart.getMinutes(),
            originalStart.getSeconds(),
            originalStart.getMilliseconds()
          );

          if (occDate <= originalStart) continue;
          if (!tryEmit(occDate)) return results;
        }
        weekStart.setDate(weekStart.getDate() + 7 * interval);
        steps++;
      }
      return results;
    }

    let cursor = new Date(originalStart);
    let steps = 0;
    while (steps < MAX_RECURRENCE_STEPS) {
      if (freq === "DAILY") {
        cursor.setDate(cursor.getDate() + interval);
      } else if (freq === "WEEKLY") {
        cursor.setDate(cursor.getDate() + 7 * interval);
      } else if (freq === "MONTHLY") {
        cursor.setMonth(cursor.getMonth() + interval);
      } else if (freq === "YEARLY") {
        cursor.setFullYear(cursor.getFullYear() + interval);
      } else {
        break;
      }

      if (cursor > futureLimit) break;
      if (!tryEmit(new Date(cursor))) break;
      steps++;
    }

    return results;
  }

  private static formatDateISO(year: number, month: number, day: number): string {
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  }

  public static toDateStr(d: Date): string {
    return this.formatDateISO(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }

  public static toTimeStr(d: Date): string {
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}:${String(d.getSeconds()).padStart(2, "0")}`;
  }
}
