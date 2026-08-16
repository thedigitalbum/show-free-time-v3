import React from "react";

interface NebulaBackgroundProps {
  isDarkTheme: boolean;
}

export const NebulaBackground: React.FC<NebulaBackgroundProps> = ({ isDarkTheme }) => {
  return (
    <div
      className="fixed inset-0 pointer-events-none -z-10 overflow-hidden transition-colors duration-500"
      style={{
        backgroundColor: isDarkTheme ? "#141218" : "#FDF8FF",
      }}
    >
      {/* Top-left soft gradient orb */}
      <div
        className="absolute w-[180vw] sm:w-[900px] h-[180vw] sm:h-[900px] -top-[40vw] sm:-top-[250px] -left-[40vw] sm:-left-[250px] rounded-full blur-[70px] sm:blur-[110px] pointer-events-none transition-all duration-700"
        style={{
          background: isDarkTheme
            ? "radial-gradient(circle, rgba(79, 55, 139, 0.45) 0%, rgba(79, 55, 139, 0) 70%)"
            : "radial-gradient(circle, rgba(208, 188, 255, 0.55) 0%, rgba(208, 188, 255, 0) 70%)",
        }}
      />

      {/* Bottom-right soft pinkish orb */}
      <div
        className="absolute w-[180vw] sm:w-[850px] h-[180vw] sm:h-[850px] -bottom-[40vw] sm:-bottom-[200px] -right-[40vw] sm:-right-[200px] rounded-full blur-[70px] sm:blur-[110px] pointer-events-none transition-all duration-700"
        style={{
          background: isDarkTheme
            ? "radial-gradient(circle, rgba(99, 59, 72, 0.4) 0%, rgba(99, 59, 72, 0) 70%)"
            : "radial-gradient(circle, rgba(255, 216, 228, 0.6) 0%, rgba(255, 216, 228, 0) 70%)",
        }}
      />
    </div>
  );
};
