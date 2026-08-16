import React from "react";
import { RefreshCw, Settings, CloudOff, Calendar as CalendarIcon } from "lucide-react";
import { DayFreeTimeResult } from "../types";
import { DaySelectorStrip } from "./DaySelectorStrip";
import { FreeTimeDisplay } from "./FreeTimeDisplay";
import { TimelineVisualizer } from "./TimelineVisualizer";
import { ICalParser } from "../utils/icalParser";

interface MainScreenProps {
  selectedDate: string; // YYYY-MM-DD
  currentDayResult: DayFreeTimeResult | null;
  stripResults: Record<string, DayFreeTimeResult>;
  isLoading: boolean;
  isDarkTheme: boolean;
  onDateSelected: (date: string) => void;
  onTodayClicked: () => void;
  onNextDayClicked: () => void;
  onPrevDayClicked: () => void;
  onRefreshClicked: () => void;
  onSettingsClicked: () => void;
}

export const MainScreen: React.FC<MainScreenProps> = ({
  selectedDate,
  currentDayResult,
  stripResults,
  isLoading,
  isDarkTheme,
  onDateSelected,
  onTodayClicked,
  onNextDayClicked,
  onPrevDayClicked,
  onRefreshClicked,
  onSettingsClicked,
}) => {
  const todayStr = React.useMemo(() => ICalParser.toDateStr(new Date()), []);
  // The Today button is clickable as long as the date in the main block is not showing the current date!
  const isCurrentDateShowing = selectedDate === todayStr;

  const [now, setNow] = React.useState(() => new Date());

  React.useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = React.useMemo(() => {
    return now.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }, [now.toDateString()]);

  const formattedTime = React.useMemo(() => {
    return now.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }, [now.getMinutes(), now.getHours()]);

  const activeCalendarsStr =
    currentDayResult?.activeCalendarNames && currentDayResult.activeCalendarNames.length > 0
      ? currentDayResult.activeCalendarNames.join(", ")
      : isLoading
      ? "Fetching..."
      : "No Calendar Selected";

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors ${
        isDarkTheme ? "text-[#E6E0E9]" : "text-[#1C1B1F]"
      }`}
    >
      {/* Top App Bar */}
      <header className="w-full max-w-xl mx-auto px-4 py-3 flex items-center justify-between">
        <div className="flex flex-col items-start gap-0.5">
          <h1 className="text-xl sm:text-2xl font-black font-['Outfit'] leading-tight tracking-tight">
            Show Free Time
          </h1>
          {/* Present Date & Live System Time in Requested Format */}
          <p
            data-testid="header_today_date"
            id="header_today_date"
            className={`text-[13px] sm:text-sm font-medium tracking-tight flex items-center flex-wrap gap-1.5 ${
              isDarkTheme ? "text-[#CAC4D0]/90" : "text-[#49454F]"
            }`}
          >
            <span>Today is {formattedDate}</span>
            <span className={isDarkTheme ? "text-[#CAC4D0]/40" : "text-[#49454F]/40"}>
              |
            </span>
            <span
              data-testid="header_current_time"
              id="header_current_time"
              className={`font-semibold transition-colors ${
                isDarkTheme ? "text-[#D0BCFF]" : "text-[#6750A4]"
              }`}
            >
              {formattedTime}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Refresh Button with Spin Animation */}
          <button
            type="button"
            onClick={onRefreshClicked}
            data-testid="refresh_button"
            id="refresh_button"
            className={`p-2.5 sm:p-3 rounded-full transition-all cursor-pointer border ${
              isDarkTheme
                ? "text-[#E6E0E9] bg-[#2B2930]/70 border-[#49454F]/40 hover:bg-[#36343B]"
                : "text-[#1C1B1F] bg-white/80 border-slate-200 hover:bg-[#EADDFF]/50"
            }`}
            title="Refresh Calendar Data"
            aria-label="Refresh Calendar Data"
          >
            <RefreshCw
              className={`w-5 h-5 transition-transform duration-700 ${
                isLoading ? "animate-spin text-purple-500" : ""
              }`}
            />
          </button>

          {/* Settings Button */}
          <button
            type="button"
            onClick={onSettingsClicked}
            data-testid="settings_button"
            id="settings_button"
            className={`p-2.5 sm:p-3 rounded-full transition-colors cursor-pointer border ${
              isDarkTheme
                ? "text-[#E6E0E9] bg-[#2B2930]/70 border-[#49454F]/40 hover:bg-[#36343B]"
                : "text-[#1C1B1F] bg-white/80 border-slate-200 hover:bg-[#EADDFF]/50"
            }`}
            title="Open Settings"
            aria-label="Open Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content Scrollable Area */}
      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-1 flex flex-col gap-3.5 items-center">
        {/* Day Selector Strip - middle block is ALWAYS selected and highlighted */}
        <DaySelectorStrip
          selectedDate={selectedDate}
          stripResults={stripResults}
          onDateSelected={onDateSelected}
          onNextDayClicked={onNextDayClicked}
          onPrevDayClicked={onPrevDayClicked}
          isDarkTheme={isDarkTheme}
        />

        {/* Sync Status Banner */}
        {currentDayResult && (
          <>
            {currentDayResult.usingSampleData && (
              <SyncStatusBanner
                text="No calendars linked yet — showing sample data. Add one in Settings."
                isDarkTheme={isDarkTheme}
              />
            )}
            {!currentDayResult.usingSampleData &&
              currentDayResult.failedCalendarNames &&
              currentDayResult.failedCalendarNames.length > 0 && (
                <SyncStatusBanner
                  text={`Couldn't reach: ${currentDayResult.failedCalendarNames.join(
                    ", "
                  )}. Showing your other calendars only.`}
                  isDarkTheme={isDarkTheme}
                />
              )}
          </>
        )}

        {/* PRIMARY FOCUS: Free Time Range Display with left-aligned header above main block */}
        <div className="w-full max-w-md mx-auto px-1 flex items-center justify-start -mb-0.5">
          <div
            data-testid="free_time_calendar_header"
            id="free_time_calendar_header"
            className="flex items-baseline gap-1.5 flex-wrap text-left"
          >
            <span
              className={`text-[13px] sm:text-[14px] font-black tracking-wider uppercase ${
                isDarkTheme ? "text-[#D0BCFF]" : "text-[#6750A4]"
              }`}
            >
              FREE TIME
            </span>
            <span
              className={`text-[13px] sm:text-[14px] font-medium ${
                isDarkTheme ? "text-[#CAC4D0]/90" : "text-[#49454F]"
              }`}
            >
              for calendar:
            </span>
            <span
              className={`text-[13.5px] sm:text-[14.5px] font-bold ${
                isDarkTheme ? "text-[#FFFFFF]" : "text-[#1C1B1F]"
              }`}
            >
              {activeCalendarsStr}
            </span>
          </div>
        </div>

        <FreeTimeDisplay
          freeResult={currentDayResult}
          isLoading={isLoading}
          isDarkTheme={isDarkTheme}
        />

        {/* Timeline Visualizer Bar with monitored hours indicators */}
        <TimelineVisualizer
          freeResult={currentDayResult}
          isDarkTheme={isDarkTheme}
        />

        <div className="h-1" />

        {/* Navigation Buttons: Today & Next Day */}
        <div className="w-full max-w-md mx-auto grid grid-cols-2 gap-3 px-1 pb-6">
          {/* Today Button - ALWAYS CLICKABLE as long as selectedDate is not today */}
          <button
            type="button"
            disabled={isCurrentDateShowing}
            onClick={onTodayClicked}
            data-testid="main_today_button"
            id="main_today_button"
            className={`h-[54px] rounded-full font-bold text-[15px] transition-all flex items-center justify-center border shadow-xs ${
              isCurrentDateShowing
                ? isDarkTheme
                  ? "bg-[#232127]/40 text-[#CAC4D0]/30 border-[#36343B]/30 cursor-default opacity-50"
                  : "bg-slate-100/60 text-slate-400 border-slate-200 cursor-default opacity-50"
                : isDarkTheme
                ? "bg-[#4F378B]/40 text-[#D0BCFF] border-[#D0BCFF]/30 hover:bg-[#4F378B]/70 cursor-pointer shadow-md"
                : "bg-[#EADDFF] text-[#381E72] border-[#6750A4]/30 hover:bg-[#D0BCFF] cursor-pointer shadow-md"
            }`}
            title={
              isCurrentDateShowing
                ? "Currently viewing Today"
                : "Jump back to Today"
            }
          >
            Today
          </button>

          {/* Next Day Button */}
          <button
            type="button"
            onClick={onNextDayClicked}
            data-testid="main_next_day_button"
            id="main_next_day_button"
            className={`h-[54px] rounded-full font-bold text-[15px] transition-all flex items-center justify-center cursor-pointer shadow-md ${
              isDarkTheme
                ? "bg-[#D0BCFF] text-[#381E72] hover:bg-[#E8DEF8] active:scale-[0.98]"
                : "bg-[#6750A4] text-white hover:bg-[#7D5260] active:scale-[0.98]"
            }`}
          >
            Next Day
          </button>
        </div>
      </main>
    </div>
  );
};

interface SyncStatusBannerProps {
  text: string;
  isDarkTheme: boolean;
}

const SyncStatusBanner: React.FC<SyncStatusBannerProps> = ({ text, isDarkTheme }) => {
  return (
    <div
      data-testid="sync_status_banner"
      id="sync_status_banner"
      className={`w-full max-w-md mx-auto px-4 py-3 rounded-2xl flex items-center gap-2.5 text-[13.5px] font-medium border ${
        isDarkTheme
          ? "bg-rose-950/40 text-rose-200 border-rose-900/50"
          : "bg-rose-50 text-rose-900 border-rose-200/80"
      }`}
    >
      <CloudOff className="w-4.5 h-4.5 shrink-0 text-rose-500" />
      <span className="leading-snug">{text}</span>
    </div>
  );
};
