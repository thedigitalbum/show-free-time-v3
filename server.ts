import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

function normalizeCalendarUrl(rawUrl: string): string {
  if (!rawUrl) return "";
  let url = rawUrl.trim();
  if (!url) return "";

  if (url.toLowerCase().startsWith("webcal://")) {
    url = "https://" + url.substring(9);
  }

  // Handle Google Calendar embed, html, and view URLs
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
    // continue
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

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Proxy endpoint to fetch remote iCal/ICS feeds avoiding client-side CORS limitations
  app.get("/api/fetch-calendar", async (req, res) => {
    const rawUrl = req.query.url as string;
    if (!rawUrl) {
      return res.status(400).json({ error: "Missing url parameter" });
    }

    try {
      const formattedUrl = normalizeCalendarUrl(rawUrl);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      const response = await fetch(formattedUrl, {
        signal: controller.signal,
        headers: {
          "User-Agent": "ShowFreeTime/1.0 (CalendarSync/Web)",
          "Accept": "text/calendar, text/plain, */*"
        }
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        return res.status(response.status).json({
          error: `HTTP error ${response.status}: ${response.statusText}`
        });
      }

      const icsText = await response.text();
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      return res.send(icsText);
    } catch (err: any) {
      return res.status(500).json({
        error: err?.message || "Failed to fetch calendar"
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
