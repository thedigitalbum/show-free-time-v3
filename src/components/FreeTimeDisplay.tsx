import React, { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { DayFreeTimeResult, RangeTimeState, TimeInterval } from "../types";
import { ICalParser } from "../utils/icalParser";
import { CalendarRepository } from "../utils/calendarRepository";

interface FreeTimeDisplayProps {
  freeResult: DayFreeTimeResult | null;
  isLoading?: boolean;
  isDarkTheme: boolean;
}

export const FreeTimeDisplay: React.FC<FreeTimeDisplayProps> = ({
  freeResult,
  isLoading = false,
  isDarkTheme,
}) => {
  // Live time tracking every 10 seconds for real-time past/upcoming/future evaluation
  const [nowDate, setNowDate] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNowDate(new Date());
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  const isAllDayFree = freeResult?.isAllDayFree === true;
  const freeRanges = freeResult?.freeRanges || [];
  const freeIntervals = freeResult?.freeIntervals || [];
  const targetDateStr = freeResult?.date || ICalParser.toDateStr(nowDate);

  const lineCount = isAllDayFree ? 1 : Math.max(1, freeRanges.length);

  return (
    <div
      data-testid="free_time_display_card"
      id="free_time_display_card"
      className={`w-full max-w-md mx-auto p-6 sm:p-8 rounded-[32px] border shadow-md transition-all duration-300 relative overflow-hidden ${
        isDarkTheme
          ? "bg-[#28262E]/90 border-[#6750A4]/40 text-[#E6E0E9] shadow-purple-950/20"
          : "bg-white border-purple-100 text-[#1C1B1F] shadow-purple-100/50"
      }`}
    >
      {/* Decorative subtle background tint glow */}
      <div
        className={`absolute -top-16 -right-16 w-36 h-36 rounded-full blur-2xl pointer-events-none ${
          isDarkTheme ? "bg-[#7C3AED]/15" : "bg-[#6750A4]/08"
        }`}
      />

      <div className="flex flex-col items-center text-center relative z-10 py-1">
        {/* Free Time Range(s) */}
        <div
          data-testid="free_ranges_container"
          id="free_ranges_container"
          className="w-full flex flex-col items-center justify-center gap-3 my-1 min-h-[58px]"
        >
          {!freeResult || (isLoading && !freeResult) ? (
            <div
              data-testid="fetching_calendar_state"
              id="fetching_calendar_state"
              className="w-full flex flex-col items-center justify-center gap-2 py-3.5"
            >
              <div className="flex items-center justify-center gap-2.5 flex-wrap">
                <Loader2
                  className={`w-5.5 h-5.5 animate-spin shrink-0 ${
                    isDarkTheme ? "text-[#D0BCFF]" : "text-[#6750A4]"
                  }`}
                />
                <span
                  data-testid="fetching_calendar_data_text"
                  id="fetching_calendar_data_text"
                  className={`text-[clamp(1.15rem,4.8vw,1.75rem)] font-black tracking-tight font-['Outfit'] ${
                    isDarkTheme ? "text-[#E6E0E9]" : "text-[#1C1B1F]"
                  }`}
                >
                  Fetching Calendar Data
                </span>
              </div>
              <span
                className={`text-[13px] sm:text-[13.5px] font-medium ${
                  isDarkTheme ? "text-[#CAC4D0]/70" : "text-[#49454F]/70"
                }`}
              >
                Checking your schedule...
              </span>
            </div>
          ) : isAllDayFree ? (
            <SingleTimeRangeRow
              text="Free All Day 😊"
              lineCount={1}
              state={getRangeTimeState(
                targetDateStr,
                null,
                true,
                freeIntervals,
                0,
                nowDate,
                freeResult?.monitoredStart || "06:00:00",
                freeResult?.monitoredEnd || "23:00:00"
              )}
              isDarkTheme={isDarkTheme}
              isToday={targetDateStr === ICalParser.toDateStr(nowDate)}
              testTag="primary_free_range_text"
            />
          ) : freeIntervals.length === 0 ? (
            <SingleTimeRangeRow
              text="No Free Time 🙁"
              lineCount={1}
              state="FUTURE"
              isDarkTheme={isDarkTheme}
              isToday={targetDateStr === ICalParser.toDateStr(nowDate)}
              testTag="primary_free_range_text"
            />
          ) : (
            freeRanges.map((rangeStr, idx) => {
              const interval = freeIntervals[idx];
              const isToday = targetDateStr === ICalParser.toDateStr(nowDate);
              const state = getRangeTimeState(
                targetDateStr,
                interval,
                false,
                freeIntervals,
                idx,
                nowDate,
                freeResult?.monitoredStart || "06:00:00",
                freeResult?.monitoredEnd || "23:00:00"
              );

              return (
                <SingleTimeRangeRow
                  key={idx}
                  text={rangeStr}
                  lineCount={lineCount}
                  state={state}
                  isDarkTheme={isDarkTheme}
                  isToday={isToday}
                  testTag={`primary_free_range_text_${idx}`}
                />
              );
            })
          )}
        </div>

        <div className="h-2" />

        {/* Total Free Time Duration */}
        {freeResult && !isAllDayFree && freeIntervals.length > 0 && (
          <div
            data-testid="total_free_time_text"
            id="total_free_time_text"
            className={`text-[15px] font-semibold tracking-tight ${
              isDarkTheme ? "text-[#CAC4D0]/80" : "text-[#49454F]/80"
            }`}
          >
            {freeResult.formattedTotalFree}
          </div>
        )}
      </div>
    </div>
  );
};

function getRangeTimeState(
  targetDateStr: string,
  interval: TimeInterval | null | undefined,
  isAllDayFree: boolean,
  freeIntervals: TimeInterval[],
  index: number,
  nowDate: Date,
  monitoredStart: string,
  monitoredEnd: string
): RangeTimeState {
  const todayStr = ICalParser.toDateStr(nowDate);
  const nowTimeMins = nowDate.getHours() * 60 + nowDate.getMinutes();

  if (targetDateStr < todayStr) {
    return "PAST";
  }

  if (targetDateStr > todayStr) {
    return "FUTURE";
  }

  // Today
  if (isAllDayFree) {
    const startMins = CalendarRepository.timeStringToMinutes(monitoredStart);
    const endMins = CalendarRepository.timeStringToMinutes(monitoredEnd);
    if (nowTimeMins < startMins) return "UPCOMING";
    if (nowTimeMins < endMins) return "PRESENT";
    return "PAST";
  }

  if (!interval) return "FUTURE";

  const startMins = CalendarRepository.timeStringToMinutes(interval.start);
  const endMins = CalendarRepository.timeStringToMinutes(interval.end);

  // Interval already finished
  if (endMins <= nowTimeMins) {
    return "PAST";
  }

  // Interval currently in progress (Free Now / Present)
  if (startMins <= nowTimeMins && nowTimeMins < endMins) {
    return "PRESENT";
  }

  // Check if there is already an active PRESENT interval today
  const hasPresentInterval = freeIntervals.some((i) => {
    const s = CalendarRepository.timeStringToMinutes(i.start);
    const e = CalendarRepository.timeStringToMinutes(i.end);
    return s <= nowTimeMins && nowTimeMins < e;
  });

  if (hasPresentInterval) {
    return "FUTURE";
  }

  // If not currently free, mark the very first upcoming interval as "UPCOMING" (Next Up)
  const firstUpcomingIdx = freeIntervals.findIndex(
    (i) => CalendarRepository.timeStringToMinutes(i.start) > nowTimeMins
  );

  return index === firstUpcomingIdx ? "UPCOMING" : "FUTURE";
}

interface SingleTimeRangeRowProps {
  text: string;
  lineCount: number;
  state: RangeTimeState;
  isDarkTheme: boolean;
  isToday: boolean;
  testTag: string;
}

const SingleTimeRangeRow: React.FC<SingleTimeRangeRowProps> = ({
  text,
  lineCount,
  state,
  isDarkTheme,
  isToday,
  testTag,
}) => {
  // Sizing and weight logic (stepped up 1 level for enhanced clarity and presence):
  let fontSizeClass = "";
  if (lineCount === 1) {
    fontSizeClass = "text-[clamp(1.4rem,6vw,2.75rem)] font-black tracking-tight";
  } else if (isToday) {
    if (state === "PRESENT" || state === "UPCOMING") {
      fontSizeClass = "text-[clamp(1.25rem,5.2vw,1.95rem)] font-black tracking-tight";
    } else if (state === "PAST") {
      fontSizeClass = "text-[clamp(0.95rem,3.8vw,1.25rem)] font-medium tracking-tight";
    } else {
      // FUTURE
      fontSizeClass = "text-[clamp(1rem,4.2vw,1.35rem)] font-semibold tracking-tight";
    }
  } else {
    // Non-today multi-line
    fontSizeClass =
      lineCount === 2
        ? "text-[clamp(1.15rem,4.6vw,1.75rem)] font-bold tracking-tight"
        : "text-[clamp(1rem,4vw,1.45rem)] font-bold tracking-tight";
  }

  let textColor = "";
  if (text.startsWith("No Free Time")) {
    textColor = isDarkTheme ? "text-[#E6E0E9]" : "text-[#1C1B1F]";
  } else if (state === "PAST") {
    textColor = isDarkTheme ? "text-[#94A3B8]/45" : "text-[#64748B]/50";
  } else if (state === "PRESENT" || state === "UPCOMING") {
    textColor = isDarkTheme ? "text-[#D0BCFF]" : "text-[#6750A4]";
  } else {
    textColor = isDarkTheme ? "text-[#E6E0E9]" : "text-[#1C1B1F]";
  }

  const isHighlighted = (state === "PRESENT" || state === "UPCOMING") && isToday;

  return (
    <div
      className={`w-full flex flex-col items-center justify-center rounded-2xl transition-all duration-200 ${
        isHighlighted
          ? isDarkTheme
            ? "bg-[#4F378B]/25 px-3 sm:px-4 py-2 border border-[#D0BCFF]/30 shadow-xs ring-1 ring-[#D0BCFF]/15"
            : "bg-[#6750A4]/10 px-3 sm:px-4 py-2 border border-[#6750A4]/25 shadow-xs ring-1 ring-[#6750A4]/15"
          : state === "PAST"
          ? "px-1 py-0.5 opacity-60"
          : "px-1 py-0.5 opacity-90"
      }`}
    >
      {state === "PRESENT" && isToday && (
        <span
          className={`text-[11px] font-black tracking-wider uppercase mb-0.5 flex items-center gap-1.5 ${
            isDarkTheme ? "text-[#D0BCFF]" : "text-[#6750A4]"
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
          FREE NOW
        </span>
      )}
      {state === "UPCOMING" && isToday && (
        <span
          className={`text-[11px] font-black tracking-wider uppercase mb-0.5 ${
            isDarkTheme ? "text-[#D0BCFF]" : "text-[#6750A4]"
          }`}
        >
          NEXT UP
        </span>
      )}
      <span
        data-testid={testTag}
        id={testTag}
        className={`${fontSizeClass} ${textColor} leading-tight text-center whitespace-nowrap font-['Outfit'] select-text`}
      >
        {text}
      </span>
    </div>
  );
};
