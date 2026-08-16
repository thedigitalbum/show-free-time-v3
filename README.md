# Show Free Time

Show Free Time is a minimalist web application designed to instantly visualize free blocks of time on your calendar or combination of up to 5 calendars in the clearest, least cluttered way possible.

## Features

- **Free Time Calculation & Merging**: Automatically parses iCal (.ics) / webcal feeds, merges busy periods across calendars, and calculates available free time intervals.
- **Dynamic 3-Day Strip Selector**: Easily navigate across days with intuitive Today/Tomorrow/Yesterday indicators.
- **Auto-scaled Typography**: Clean single-line free time range presentation using the Outfit font.
- **Live Time Highlighting**: Dynamically labels and highlights upcoming intervals in real time with a "NEXT UP" badge.
- **Timeline Visualizer**: Compact horizontal visual bar displaying busy vs. free intervals within your configured monitored hours.
- **Multi-Calendar Support**: Configure up to 5 active calendars with custom labels and feed URLs.
- **Customizable Monitored Hours**: Restrict monitored time range or monitor the full 24 hours.
- **Theme Support**: Seamless Light, Dark, and System appearance modes with an animated nebula ambient background.

## Technology Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide React
- **Backend / Proxy**: Express (Node.js) for CORS-free iCal feed retrieval
- **Build Tool**: Vite & esbuild

## Development

```bash
npm run dev
```

## Production Build

```bash
npm run build
npm start
```
