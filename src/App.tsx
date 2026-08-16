import React, { useState, useEffect, useCallback, useMemo } from "react";
import { AppSettings, CalendarConfig, DayFreeTimeResult } from "./types";
import { CalendarRepository } from "./utils/calendarRepository";
import { ICalParser } from "./utils/icalParser";
import { NebulaBackground } from "./components/NebulaBackground";
import { MainScreen } from "./components/MainScreen";
import { SettingsScreen } from "./components/SettingsScreen";

const DEFAULT_SETTINGS: AppSettings = {
  id: 1,
  darkThemeMode: "SYSTEM",
  monitoredStartTime: "06:00",
  monitoredEndTime: "23:00",
};

const DEFAULT_CALENDARS: CalendarConfig[] = [
  { id: 1, name: "Work Calendar", url: "", isEnabled: true },
  { id: 2, name: "Personal", url: "", isEnabled: true },
  { id: 3, name: "Side Projects", url: "", isEnabled: false },
  { id: 4, name: "Calendar 4", url: "", isEnabled: false },
  { id: 5, name: "Calendar 5", url: "", isEnabled: false },
];

export function App() {
  const [appSettings, setAppSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem("sft_app_settings");
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  const [calendarConfigs, setCalendarConfigs] = useState<CalendarConfig[]>(() => {
    try {
      const saved = localStorage.getItem("sft_calendar_configs");
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return DEFAULT_CALENDARS;
  });

  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);

  // Dates state - selectedDate is the primary focused date (always centered in the 3-block strip)
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    ICalParser.toDateStr(new Date())
  );

  const [currentDayResult, setCurrentDayResult] = useState<DayFreeTimeResult | null>(null);
  const [stripResults, setStripResults] = useState<Record<string, DayFreeTimeResult>>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // System Dark Theme Detection
  const [systemIsDark, setSystemIsDark] = useState<boolean>(() => {
    if (typeof window !== "undefined" && window.matchMedia) {
      return window.matchMedia("(prefers-color-scheme: dark)").matches;
    }
    return false;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = (e: MediaQueryListEvent) => setSystemIsDark(e.matches);
    mediaQuery.addEventListener("change", handler);
    return () => mediaQuery.removeEventListener("change", handler);
  }, []);

  const isDarkTheme = useMemo(() => {
    if (appSettings.darkThemeMode === "DARK") return true;
    if (appSettings.darkThemeMode === "LIGHT") return false;
    return systemIsDark;
  }, [appSettings.darkThemeMode, systemIsDark]);

  // Sync dark class on root document for tailwind dark styling
  useEffect(() => {
    if (isDarkTheme) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkTheme]);

  // Data refreshing function: preloads from today up to next 5+ days and surrounding selectedDate
  const refreshData = useCallback(async (forceRefresh = false) => {
    setIsLoading(true);

    const datesToCompute = new Set<string>();

    // 1. Strip surrounding dates: previous day, selected day, next day
    const midDate = new Date(selectedDate + "T00:00:00");
    const prevDate = new Date(midDate);
    prevDate.setDate(prevDate.getDate() - 1);
    const nextDate = new Date(midDate);
    nextDate.setDate(nextDate.getDate() + 1);

    const stripDates = [
      ICalParser.toDateStr(prevDate),
      ICalParser.toDateStr(midDate),
      ICalParser.toDateStr(nextDate),
    ];
    stripDates.forEach((d) => datesToCompute.add(d));

    // 2. Preload next 5 days from present day (Today + 1, +2, +3, +4, +5)
    const today = new Date();
    datesToCompute.add(ICalParser.toDateStr(today));
    for (let i = 1; i <= 5; i++) {
      const futureDate = new Date(today);
      futureDate.setDate(today.getDate() + i);
      datesToCompute.add(ICalParser.toDateStr(futureDate));
    }

    // 3. Also preload next 2 days from selectedDate if user navigated forward
    for (let i = 1; i <= 2; i++) {
      const forwardDate = new Date(midDate);
      forwardDate.setDate(midDate.getDate() + i);
      datesToCompute.add(ICalParser.toDateStr(forwardDate));
    }

    const allDatesArray = Array.from(datesToCompute);

    try {
      const results = await CalendarRepository.getFreeTimeForDates(
        allDatesArray,
        appSettings,
        calendarConfigs,
        forceRefresh
      );

      const resultMap: Record<string, DayFreeTimeResult> = {};
      for (const res of results) {
        resultMap[res.date] = res;
      }

      setCurrentDayResult(resultMap[selectedDate] || null);

      const newStripResults: Record<string, DayFreeTimeResult> = {};
      for (const d of stripDates) {
        if (resultMap[d]) {
          newStripResults[d] = resultMap[d];
        }
      }
      setStripResults(newStripResults);
    } catch (e) {
      console.error("Error refreshing calendar free time:", e);
    } finally {
      setIsLoading(false);
    }
  }, [selectedDate, appSettings, calendarConfigs]);

  useEffect(() => {
    refreshData(false);
  }, [refreshData]);

  // Actions
  const handleSelectDate = (date: string) => {
    setSelectedDate(date);
  };

  const handleSelectToday = () => {
    const today = new Date();
    setSelectedDate(ICalParser.toDateStr(today));
  };

  const handleShiftNextDay = () => {
    const current = new Date(selectedDate + "T00:00:00");
    current.setDate(current.getDate() + 1);
    setSelectedDate(ICalParser.toDateStr(current));
  };

  const handleShiftPrevDay = () => {
    const current = new Date(selectedDate + "T00:00:00");
    current.setDate(current.getDate() - 1);
    setSelectedDate(ICalParser.toDateStr(current));
  };

  const handleSaveSettings = (
    darkThemeMode: "SYSTEM" | "LIGHT" | "DARK",
    monitoredStartTime: string,
    monitoredEndTime: string
  ) => {
    const updated: AppSettings = {
      id: 1,
      darkThemeMode,
      monitoredStartTime,
      monitoredEndTime,
    };
    setAppSettings(updated);
    try {
      localStorage.setItem("sft_app_settings", JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const handleSaveCalendars = (calendars: CalendarConfig[]) => {
    setCalendarConfigs(calendars);
    try {
      localStorage.setItem("sft_calendar_configs", JSON.stringify(calendars));
    } catch {
      // ignore
    }
  };

  return (
    <div className="relative min-h-screen">
      <NebulaBackground isDarkTheme={isDarkTheme} />

      {isSettingsOpen ? (
        <SettingsScreen
          currentSettings={appSettings}
          currentCalendars={calendarConfigs}
          onBackClicked={() => setIsSettingsOpen(false)}
          onSaveSettings={handleSaveSettings}
          onSaveCalendars={handleSaveCalendars}
          isDarkTheme={isDarkTheme}
        />
      ) : (
        <MainScreen
          selectedDate={selectedDate}
          currentDayResult={currentDayResult}
          stripResults={stripResults}
          isLoading={isLoading}
          isDarkTheme={isDarkTheme}
          onDateSelected={handleSelectDate}
          onTodayClicked={handleSelectToday}
          onNextDayClicked={handleShiftNextDay}
          onPrevDayClicked={handleShiftPrevDay}
          onRefreshClicked={() => refreshData(true)}
          onSettingsClicked={() => setIsSettingsOpen(true)}
        />
      )}
    </div>
  );
}

export default App;
