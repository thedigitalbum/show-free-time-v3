import React, { useState } from "react";
import {
  ArrowLeft,
  Moon,
  Sun,
  Clock,
  Calendar as CalendarIcon,
  Info,
  ClipboardPaste,
  Check,
} from "lucide-react";
import { AppSettings, CalendarConfig } from "../types";
import { CalendarRepository } from "../utils/calendarRepository";

interface SettingsScreenProps {
  currentSettings: AppSettings;
  currentCalendars: CalendarConfig[];
  onBackClicked: () => void;
  onSaveSettings: (
    themeMode: "SYSTEM" | "LIGHT" | "DARK",
    startTime: string,
    endTime: string
  ) => void;
  onSaveCalendars: (calendars: CalendarConfig[]) => void;
  isDarkTheme: boolean;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  currentSettings,
  currentCalendars,
  onBackClicked,
  onSaveSettings,
  onSaveCalendars,
  isDarkTheme,
}) => {
  const [selectedThemeMode, setSelectedThemeMode] = useState<
    "SYSTEM" | "LIGHT" | "DARK"
  >(currentSettings.darkThemeMode || "SYSTEM");

  const [startTimeInput, setStartTimeInput] = useState<string>(
    currentSettings.monitoredStartTime ?? "06:00"
  );
  const [endTimeInput, setEndTimeInput] = useState<string>(
    currentSettings.monitoredEndTime ?? "23:00"
  );

  const [editableCalendars, setEditableCalendars] = useState<CalendarConfig[]>(() => {
    const list: CalendarConfig[] = [];
    for (let i = 1; i <= 5; i++) {
      const existing = currentCalendars.find((c) => c.id === i);
      if (existing) {
        list.push({ ...existing });
      } else {
        list.push({
          id: i,
          name: `Calendar ${i}`,
          url: "",
          isEnabled: i <= 2,
        });
      }
    }
    return list;
  });

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  const handleSave = () => {
    const cleanedCalendars = editableCalendars.map((c) => ({
      ...c,
      name: c.name.trim() || `Calendar ${c.id}`,
      url: CalendarRepository.normalizeCalendarUrl(c.url.trim()),
    }));
    onSaveSettings(selectedThemeMode, startTimeInput.trim(), endTimeInput.trim());
    onSaveCalendars(cleanedCalendars);
    showToast("Settings saved");
    setTimeout(() => {
      onBackClicked();
    }, 200);
  };

  const handlePasteUrl = async (index: number) => {
    try {
      const text = await navigator.clipboard.readText();
      if (text && text.trim()) {
        const normalized = CalendarRepository.normalizeCalendarUrl(text.trim());
        const next = [...editableCalendars];
        next[index] = { ...next[index], url: normalized };
        setEditableCalendars(next);
        showToast("Pasted & converted calendar URL");
      }
    } catch {
      showToast("Unable to read clipboard");
    }
  };

  return (
    <div
      className={`min-h-screen pb-12 transition-colors ${
        isDarkTheme ? "text-[#E6E0E9]" : "text-[#1C1B1F]"
      }`}
    >
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#1C1B1F] text-white text-xs font-medium shadow-lg flex items-center gap-2">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top App Bar */}
      <div
        className={`sticky top-0 z-40 backdrop-blur-md px-4 py-3.5 flex items-center justify-between border-b ${
          isDarkTheme
            ? "bg-[#141218]/80 border-[#36343B]"
            : "bg-[#FDF8FF]/85 border-[#EADDFF]/60"
        }`}
      >
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackClicked}
            data-testid="settings_back_button"
            id="settings_back_button"
            className={`p-2 rounded-full transition-colors cursor-pointer ${
              isDarkTheme ? "hover:bg-[#36343B]" : "hover:bg-[#EADDFF]/50"
            }`}
            aria-label="Back"
          >
            <ArrowLeft className="w-5.5 h-5.5" />
          </button>
          <h1 className="text-2xl font-bold font-['Outfit']">Settings</h1>
        </div>

        <button
          type="button"
          onClick={handleSave}
          data-testid="save_settings_button"
          id="save_settings_button"
          className={`px-6 py-2.5 rounded-full font-bold text-[15px] transition-all cursor-pointer shadow-sm ${
            isDarkTheme
              ? "bg-[#D0BCFF] text-[#381E72] hover:bg-[#E8DEF8]"
              : "bg-[#6750A4] text-white hover:bg-[#7D5260]"
          }`}
        >
          Save
        </button>
      </div>

      <div className="max-w-xl mx-auto px-4 py-6 flex flex-col gap-6">
        {/* Section 1: Appearance */}
        <div
          className={`p-5 sm:p-6 rounded-[22px] shadow-sm border transition-all ${
            isDarkTheme
              ? "bg-[#2B2930]/90 border-[#4F378B]/30"
              : "bg-white/90 border-white/80"
          }`}
        >
          <div className="flex items-center gap-2.5 mb-4">
            {selectedThemeMode === "DARK" ? (
              <Moon
                className={`w-5.5 h-5.5 ${
                  isDarkTheme ? "text-[#D0BCFF]" : "text-[#6750A4]"
                }`}
              />
            ) : (
              <Sun
                className={`w-5.5 h-5.5 ${
                  isDarkTheme ? "text-[#D0BCFF]" : "text-[#6750A4]"
                }`}
              />
            )}
            <h2 className="text-lg font-bold font-['Outfit']">Appearance</h2>
          </div>

          <div
            data-testid="theme_segmented_picker"
            id="theme_segmented_picker"
            className={`grid grid-cols-3 p-1 rounded-xl border ${
              isDarkTheme
                ? "bg-[#1E1B24] border-[#49454F]/40"
                : "bg-[#F3EDF7] border-[#CAC4D0]/40"
            }`}
          >
            {(["LIGHT", "DARK", "SYSTEM"] as const).map((mode) => {
              const label =
                mode === "LIGHT" ? "Light" : mode === "DARK" ? "Dark" : "System";
              const isSelected = selectedThemeMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSelectedThemeMode(mode)}
                  className={`py-2.5 rounded-lg text-[13.5px] font-semibold transition-all cursor-pointer ${
                    isSelected
                      ? isDarkTheme
                        ? "bg-[#D0BCFF] text-[#381E72] shadow-sm font-bold"
                        : "bg-[#6750A4] text-white shadow-sm font-bold"
                      : isDarkTheme
                      ? "text-[#CAC4D0] hover:text-white"
                      : "text-[#49454F] hover:text-black"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 2: Monitored Hours */}
        <div
          className={`p-5 sm:p-6 rounded-[22px] shadow-sm border transition-all ${
            isDarkTheme
              ? "bg-[#2B2930]/90 border-[#4F378B]/30"
              : "bg-white/90 border-white/80"
          }`}
        >
          <div className="flex items-center gap-2.5 mb-4">
            <Clock
              className={`w-5.5 h-5.5 ${
                isDarkTheme ? "text-[#D0BCFF]" : "text-[#6750A4]"
              }`}
            />
            <h2 className="text-lg font-bold font-['Outfit']">Monitored Hours</h2>
          </div>

          <div className="grid grid-cols-2 gap-3.5 mb-3">
            <div>
              <label
                htmlFor="monitored_start_time_input"
                className={`block text-[13.5px] font-medium mb-1.5 ${
                  isDarkTheme ? "text-[#CAC4D0]" : "text-[#49454F]"
                }`}
              >
                Start (e.g. 06:00)
              </label>
              <input
                id="monitored_start_time_input"
                data-testid="monitored_start_time_input"
                type="text"
                value={startTimeInput}
                onChange={(e) => setStartTimeInput(e.target.value)}
                placeholder="06:00"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-[14.5px] outline-none transition-all ${
                  isDarkTheme
                    ? "bg-[#1E1B24] border-[#49454F]/50 text-white focus:border-[#D0BCFF]"
                    : "bg-white border-[#CAC4D0] text-[#1C1B1F] focus:border-[#6750A4]"
                }`}
              />
            </div>

            <div>
              <label
                htmlFor="monitored_end_time_input"
                className={`block text-[13.5px] font-medium mb-1.5 ${
                  isDarkTheme ? "text-[#CAC4D0]" : "text-[#49454F]"
                }`}
              >
                End (e.g. 23:00)
              </label>
              <input
                id="monitored_end_time_input"
                data-testid="monitored_end_time_input"
                type="text"
                value={endTimeInput}
                onChange={(e) => setEndTimeInput(e.target.value)}
                placeholder="23:00"
                className={`w-full px-3.5 py-2.5 rounded-xl border text-[14.5px] outline-none transition-all ${
                  isDarkTheme
                    ? "bg-[#1E1B24] border-[#49454F]/50 text-white focus:border-[#D0BCFF]"
                    : "bg-white border-[#CAC4D0] text-[#1C1B1F] focus:border-[#6750A4]"
                }`}
              />
            </div>
          </div>

          <div className="flex items-start gap-1.5 mt-2">
            <Info
              className={`w-4.5 h-4.5 mt-0.5 shrink-0 ${
                isDarkTheme ? "text-[#CAC4D0]/70" : "text-[#49454F]/70"
              }`}
            />
            <p
              className={`text-[13px] ${
                isDarkTheme ? "text-[#CAC4D0]/75" : "text-[#49454F]/75"
              }`}
            >
              Leave start or end fields blank to monitor the full 24 hours of each day.
            </p>
          </div>
        </div>

        {/* Section 3: Calendars */}
        <div
          className={`p-5 sm:p-6 rounded-[22px] shadow-sm border transition-all ${
            isDarkTheme
              ? "bg-[#2B2930]/90 border-[#4F378B]/30"
              : "bg-white/90 border-white/80"
          }`}
        >
          <div className="flex items-center gap-2.5 mb-1">
            <CalendarIcon
              className={`w-5.5 h-5.5 ${
                isDarkTheme ? "text-[#D0BCFF]" : "text-[#6750A4]"
              }`}
            />
            <h2 className="text-lg font-bold font-['Outfit']">Calendars (Up to 5)</h2>
          </div>

          <p
            className={`text-[13.5px] mb-4 ${
              isDarkTheme ? "text-[#CAC4D0]/80" : "text-[#49454F]/80"
            }`}
          >
            Add iCal (.ics) links or webcal:// URLs from Google Calendar, Apple iCal, or Outlook.
          </p>

          <div className="flex flex-col gap-3.5">
            {editableCalendars.map((cal, idx) => (
              <div
                key={cal.id}
                className={`p-4 rounded-2xl border transition-all ${
                  isDarkTheme
                    ? "bg-[#1E1B24]/70 border-[#49454F]/30"
                    : "bg-[#F3EDF7]/70 border-[#CAC4D0]/40"
                }`}
              >
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-sm font-bold font-['Outfit']">
                    Calendar {idx + 1}
                  </span>

                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <span
                      className={`text-xs font-medium ${
                        cal.isEnabled
                          ? isDarkTheme
                            ? "text-[#D0BCFF]"
                            : "text-[#6750A4]"
                          : isDarkTheme
                          ? "text-[#CAC4D0]/60"
                          : "text-[#49454F]/60"
                      }`}
                    >
                      {cal.isEnabled ? "Active" : "Off"}
                    </span>
                    <input
                      type="checkbox"
                      id={`calendar_switch_${idx}`}
                      data-testid={`calendar_switch_${idx}`}
                      checked={cal.isEnabled}
                      onChange={(e) => {
                        const next = [...editableCalendars];
                        next[idx] = { ...next[idx], isEnabled: e.target.checked };
                        setEditableCalendars(next);
                      }}
                      className="sr-only peer"
                    />
                    <div className="relative w-9 h-5 bg-gray-300 dark:bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#6750A4] dark:peer-checked:bg-[#D0BCFF] dark:peer-checked:after:bg-[#381E72]"></div>
                  </label>
                </div>

                <div className="flex flex-col gap-2.5">
                  <input
                    type="text"
                    id={`calendar_name_input_${idx}`}
                    data-testid={`calendar_name_input_${idx}`}
                    value={cal.name}
                    onChange={(e) => {
                      const next = [...editableCalendars];
                      next[idx] = { ...next[idx], name: e.target.value };
                      setEditableCalendars(next);
                    }}
                    placeholder="Calendar Name"
                    className={`w-full px-3.5 py-2 rounded-xl border text-[13.5px] outline-none transition-all ${
                      isDarkTheme
                        ? "bg-[#2B2930] border-[#49454F]/50 text-white focus:border-[#D0BCFF]"
                        : "bg-white border-[#CAC4D0] text-[#1C1B1F] focus:border-[#6750A4]"
                    }`}
                  />

                  <div className="relative flex items-center">
                    <input
                      type="text"
                      id={`calendar_url_input_${idx}`}
                      data-testid={`calendar_url_input_${idx}`}
                      value={cal.url}
                      onChange={(e) => {
                        const next = [...editableCalendars];
                        next[idx] = { ...next[idx], url: e.target.value };
                        setEditableCalendars(next);
                      }}
                      placeholder="https://... or webcal://..."
                      className={`w-full pl-3.5 pr-10 py-2 rounded-xl border text-[13.5px] outline-none transition-all ${
                        isDarkTheme
                          ? "bg-[#2B2930] border-[#49454F]/50 text-white focus:border-[#D0BCFF]"
                          : "bg-white border-[#CAC4D0] text-[#1C1B1F] focus:border-[#6750A4]"
                      }`}
                    />

                    <button
                      type="button"
                      onClick={() => handlePasteUrl(idx)}
                      className={`absolute right-2 p-1.5 rounded-md transition-colors cursor-pointer ${
                        isDarkTheme
                          ? "text-[#CAC4D0] hover:bg-[#36343B]"
                          : "text-[#49454F] hover:bg-[#EADDFF]/50"
                      }`}
                      title="Paste URL from clipboard"
                      aria-label="Paste URL"
                    >
                      <ClipboardPaste className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col items-center justify-center gap-1 mt-4 text-center">
          <span
            className={`text-xs ${
              isDarkTheme ? "text-[#CAC4D0]/50" : "text-[#49454F]/50"
            }`}
          >
            Version 1.0
          </span>
          <span
            data-testid="settings_footer_credit"
            id="settings_footer_credit"
            className={`text-[13px] ${
              isDarkTheme ? "text-[#CAC4D0]/50" : "text-[#49454F]/50"
            }`}
          >
            Vibe coded by H. Rama / thedigitalbum@gmail.com
          </span>
        </div>
      </div>
    </div>
  );
};
