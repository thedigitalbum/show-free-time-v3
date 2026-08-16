import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DayFreeTimeResult } from "../types";
import { ICalParser } from "../utils/icalParser";

interface DaySelectorStripProps {
  selectedDate: string; // YYYY-MM-DD
  stripResults: Record<string, DayFreeTimeResult>;
  onDateSelected: (date: string) => void;
  onNextDayClicked: () => void;
  onPrevDayClicked: () => void;
  isDarkTheme: boolean;
}

export const DaySelectorStrip: React.FC<DaySelectorStripProps> = ({
  selectedDate,
  stripResults,
  onDateSelected,
  onNextDayClicked,
  onPrevDayClicked,
  isDarkTheme,
}) => {
  // Always center on selectedDate: [selectedDate - 1, selectedDate, selectedDate + 1]
  const dates: string[] = React.useMemo(() => {
    const mid = new Date(selectedDate + "T00:00:00");
    const prev = new Date(mid);
    prev.setDate(prev.getDate() - 1);
    const next = new Date(mid);
    next.setDate(next.getDate() + 1);

    return [
      ICalParser.toDateStr(prev),
      ICalParser.toDateStr(mid),
      ICalParser.toDateStr(next),
    ];
  }, [selectedDate]);

  const todayStr = React.useMemo(() => ICalParser.toDateStr(new Date()), []);

  return (
    <div className="w-full max-w-md mx-auto px-1 py-1 flex items-center justify-between gap-1.5 sm:gap-2 select-none">
      {/* Previous Day Button */}
      <button
        type="button"
        onClick={onPrevDayClicked}
        data-testid="prev_day_button"
        id="prev_day_button"
        className={`w-9.5 h-9.5 flex items-center justify-center rounded-full transition-colors cursor-pointer shrink-0 ${
          isDarkTheme
            ? "text-[#CAC4D0] hover:bg-[#36343B]"
            : "text-[#49454F] hover:bg-[#EADDFF]/50"
        }`}
        title="Previous Day"
        aria-label="Previous Day"
      >
        <ChevronLeft className="w-5.5 h-5.5" />
      </button>

      {/* 3 Day Slots: Left (prev), Middle (selected/active), Right (next) */}
      <div className="flex-1 grid grid-cols-3 gap-1.5 sm:gap-2 min-w-0">
        {dates.map((dateStr, index) => {
          // The middle block (index === 1) is ALWAYS the selected date!
          const isSelected = index === 1;
          const isToday = dateStr === todayStr;
          const freeResult = stripResults[dateStr];
          const dateObj = new Date(dateStr + "T00:00:00");
          const weekdayStr = dateObj
            .toLocaleDateString("en-US", { weekday: "short" })
            .toUpperCase();
          const monthStr = dateObj.toLocaleDateString("en-US", { month: "short" });
          const dayOfMonth = dateObj.getDate();
          const dateLabel = `${monthStr} ${dayOfMonth}`;

          let previewText = "Fetching...";
          if (freeResult) {
            previewText = freeResult.isAllDayFree
              ? "Free All Day 😊"
              : freeResult.formattedTotalFree;
          }

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onDateSelected(dateStr)}
              data-testid={`day_slot_${index}_${dayOfMonth}`}
              id={`day_slot_${index}_${dayOfMonth}`}
              className={`min-w-0 px-1 sm:px-2 py-2.5 sm:py-3 rounded-[18px] sm:rounded-[20px] transition-all flex flex-col items-center justify-center text-center cursor-pointer border overflow-hidden ${
                isSelected
                  ? isDarkTheme
                    ? "bg-[#D0BCFF] text-[#381E72] border-[#D0BCFF] shadow-md scale-[1.02] z-10"
                    : "bg-[#6750A4] text-white border-[#6750A4] shadow-md scale-[1.02] z-10"
                  : isToday
                  ? isDarkTheme
                    ? "bg-[#381E72]/45 text-[#EADDFF] border-[#D0BCFF]/60 shadow-xs ring-1 ring-[#D0BCFF]/30 opacity-95 hover:opacity-100"
                    : "bg-[#F3EDF7] text-[#381E72] border-[#6750A4]/45 shadow-xs ring-1 ring-[#6750A4]/20 opacity-95 hover:opacity-100"
                  : isDarkTheme
                  ? "bg-[#2B2930]/65 text-[#E6E0E9] border-[#49454F]/35 hover:bg-[#2B2930]/90 opacity-80 hover:opacity-100"
                  : "bg-white/70 text-[#1C1B1F] border-[#CAC4D0]/40 hover:bg-white opacity-80 hover:opacity-100"
              }`}
            >
              {/* Weekday on Top (MON, TUE, WED, THU, FRI, SAT, SUN) */}
              <span
                className={`text-[11px] sm:text-[12px] font-black tracking-wider uppercase leading-none whitespace-nowrap inline-flex items-center justify-center gap-1 ${
                  isSelected
                    ? isDarkTheme
                      ? "text-[#381E72]/90"
                      : "text-white/90"
                    : isToday
                    ? isDarkTheme
                      ? "text-[#D0BCFF]"
                      : "text-[#6750A4]"
                    : isDarkTheme
                    ? "text-[#CAC4D0]/80"
                    : "text-[#49454F]/80"
                }`}
              >
                {weekdayStr}
                {isToday && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isSelected
                        ? isDarkTheme
                          ? "bg-[#381E72]"
                          : "bg-white"
                        : "bg-emerald-500 animate-pulse"
                    }`}
                    title="Today"
                  />
                )}
              </span>

              {/* Date directly below Weekday */}
              <span
                className={`text-[12.5px] sm:text-[13.5px] mt-1 font-bold tracking-tight leading-tight whitespace-nowrap w-full px-0.5 ${
                  isSelected
                    ? "font-extrabold"
                    : isToday
                    ? isDarkTheme
                      ? "text-[#EADDFF] font-extrabold"
                      : "text-[#381E72] font-extrabold"
                    : ""
                }`}
              >
                {dateLabel}
              </span>

              {/* Free time / status below Date */}
              <span
                className={`text-[10.5px] sm:text-[11.5px] mt-0.5 leading-tight whitespace-nowrap w-full px-0.5 ${
                  isSelected
                    ? isDarkTheme
                      ? "text-[#381E72]/95 font-semibold"
                      : "text-white/95 font-semibold"
                    : isToday
                    ? isDarkTheme
                      ? "text-[#D0BCFF]/85 font-medium"
                      : "text-[#6750A4]/85 font-medium"
                    : isDarkTheme
                    ? "text-[#CAC4D0]/70"
                    : "text-[#49454F]/70"
                }`}
              >
                {previewText}
              </span>
            </button>
          );
        })}
      </div>

      {/* Next Day Button */}
      <button
        type="button"
        onClick={onNextDayClicked}
        data-testid="next_day_button"
        id="next_day_button"
        className={`w-9.5 h-9.5 flex items-center justify-center rounded-full transition-colors cursor-pointer shrink-0 ${
          isDarkTheme
            ? "text-[#CAC4D0] hover:bg-[#36343B]"
            : "text-[#49454F] hover:bg-[#EADDFF]/50"
        }`}
        title="Next Day"
        aria-label="Next Day"
      >
        <ChevronRight className="w-5.5 h-5.5" />
      </button>
    </div>
  );
};
