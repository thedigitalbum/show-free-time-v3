import React from "react";
import { DayFreeTimeResult } from "../types";
import { CalendarRepository } from "../utils/calendarRepository";
import { ICalParser } from "../utils/icalParser";

interface TimelineVisualizerProps {
  freeResult: DayFreeTimeResult | null;
  isDarkTheme: boolean;
}

export const TimelineVisualizer: React.FC<TimelineVisualizerProps> = ({
  freeResult,
  isDarkTheme,
}) => {
  if (!freeResult) return null;

  const monitoredStart = freeResult.monitoredStart || "06:00:00";
  const monitoredEnd = freeResult.monitoredEnd || "23:00:00";

  const startMins = CalendarRepository.timeStringToMinutes(monitoredStart);
  let endMins = CalendarRepository.timeStringToMinutes(monitoredEnd);
  if (endMins <= startMins) endMins = 1440;
  const totalMins = Math.max(1, endMins - startMins);

  const startFormatted = CalendarRepository.formatTime12H(monitoredStart);
  const endFormatted = CalendarRepository.formatTime12H(monitoredEnd);

  // Compute current time position if today
  const nowDate = new Date();
  const todayStr = ICalParser.toDateStr(nowDate);
  const isToday = freeResult.date === todayStr;
  const nowMins = nowDate.getHours() * 60 + nowDate.getMinutes();
  const showNowMarker = isToday && nowMins >= startMins && nowMins <= endMins;
  const nowPercent = showNowMarker ? ((nowMins - startMins) / totalMins) * 100 : 0;

  return (
    <div
      data-testid="timeline_visualizer_card"
      id="timeline_visualizer_card"
      className={`w-full max-w-md mx-auto p-4 sm:p-5 rounded-[22px] border transition-all ${
        isDarkTheme
          ? "bg-[#232127]/80 border-[#4F378B]/25 text-[#E6E0E9]"
          : "bg-white/90 border-slate-200/80 text-[#1C1B1F] shadow-xs"
      }`}
    >
      {/* Header Label */}
      <div className="flex items-center justify-between mb-2.5 px-0.5">
        <span
          className={`text-xs sm:text-[13px] font-black tracking-wider uppercase ${
            isDarkTheme ? "text-[#D0BCFF]" : "text-[#6750A4]"
          }`}
        >
          Daily Timeline
        </span>
      </div>

      {/* Timeline Bar Track */}
      <div
        className={`w-full h-5.5 rounded-full overflow-hidden relative border ${
          isDarkTheme
            ? "bg-[#1C1B1F] border-[#49454F]/40"
            : "bg-[#F1F5F9] border-[#CBD5E1]"
        }`}
      >
        {freeResult.isAllDayFree ? (
          <div
            className={`w-full h-full rounded-full ${
              isDarkTheme
                ? "bg-gradient-to-r from-[#10B981] to-[#34D399]"
                : "bg-gradient-to-r from-[#059669] to-[#10B981]"
            }`}
          />
        ) : (
          freeResult.freeIntervals.map((interval, idx) => {
            const intStartMins = CalendarRepository.timeStringToMinutes(interval.start);
            const intEndMins = CalendarRepository.timeStringToMinutes(interval.end);

            const clampedStart = Math.max(startMins, Math.min(endMins, intStartMins));
            const clampedEnd = Math.max(startMins, Math.min(endMins, intEndMins));
            const durationMins = Math.max(0, clampedEnd - clampedStart);

            if (durationMins <= 0) return null;

            const leftPercent = ((clampedStart - startMins) / totalMins) * 100;
            const widthPercent = (durationMins / totalMins) * 100;

            return (
              <div
                key={idx}
                className={`absolute top-0 bottom-0 rounded-full shadow-xs ${
                  isDarkTheme
                    ? "bg-gradient-to-r from-[#10B981] to-[#34D399]"
                    : "bg-gradient-to-r from-[#059669] to-[#10B981]"
                }`}
                style={{
                  left: `${leftPercent}%`,
                  width: `${widthPercent}%`,
                }}
                title={`Free: ${CalendarRepository.formatTime12H(interval.start)} – ${CalendarRepository.formatTime12H(interval.end)}`}
              />
            );
          })
        )}

        {/* Current Time Indicator Marker (if Viewing Today) */}
        {showNowMarker && (
          <div
            className="absolute top-0 bottom-0 w-1 bg-amber-400 z-10 shadow-sm"
            style={{ left: `${nowPercent}%` }}
            title={`Current Time: ${CalendarRepository.formatTime12H(
              `${String(nowDate.getHours()).padStart(2, "0")}:${String(
                nowDate.getMinutes()
              ).padStart(2, "0")}:00`
            )}`}
          >
            <div className="w-2.5 h-2.5 -ml-[3px] -mt-[2px] bg-amber-400 rounded-full border border-white" />
          </div>
        )}
      </div>

      {/* Time Ticks at Both Ends */}
      <div className="flex items-center justify-between mt-2.5 text-xs sm:text-[12.5px] font-semibold px-0.5">
        <span
          className={
            isDarkTheme ? "text-[#CAC4D0]/80" : "text-[#49454F]/80"
          }
        >
          {startFormatted}
        </span>
        <div className="flex items-center gap-3 text-[11px]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#10B981]" />
            <span className={isDarkTheme ? "text-[#CAC4D0]/70" : "text-[#49454F]/70"}>
              Free
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full ${
                isDarkTheme ? "bg-[#36343B]" : "bg-[#CBD5E1]"
              }`}
            />
            <span className={isDarkTheme ? "text-[#CAC4D0]/70" : "text-[#49454F]/70"}>
              Busy
            </span>
          </span>
        </div>
        <span
          className={
            isDarkTheme ? "text-[#CAC4D0]/80" : "text-[#49454F]/80"
          }
        >
          {endFormatted}
        </span>
      </div>
    </div>
  );
};
