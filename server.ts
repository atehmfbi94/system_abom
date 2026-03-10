import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import * as googleSheets from "./googleSheets.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const useGoogleSheets = !!(process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && process.env.GOOGLE_PRIVATE_KEY && process.env.GOOGLE_SHEET_ID);

if (useGoogleSheets) {
  console.log("Google Sheets database enabled");
  googleSheets.initSheets().catch(err => console.error("Failed to initialize Google Sheets:", err));
} else {
  console.warn("No database initialized - missing environment variables for Google Sheets");
}

const app = express();
app.use(express.json());

// Middleware to check if a database is configured
const checkDatabase = (req: any, res: any, next: any) => {
  if (!useGoogleSheets) {
    return res.status(503).json({ 
      error: "Database is not configured. Please set Google Sheets environment variables." 
    });
  }
  next();
};

// API Routes
app.get("/api/teams", checkDatabase, async (req, res) => {
  try {
    const data = await googleSheets.getTeams();
    return res.json(data);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.get("/api/staff", checkDatabase, async (req, res) => {
  try {
    const data = await googleSheets.getStaff();
    return res.json(data);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/staff", checkDatabase, async (req, res) => {
  try {
    const data = await googleSheets.addStaff(req.body);
    return res.json(data);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete("/api/staff/:id", checkDatabase, async (req, res) => {
  try {
    await googleSheets.deleteStaff(req.params.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.put("/api/staff/:id", checkDatabase, async (req, res) => {
  try {
    await googleSheets.updateStaff(req.params.id, req.body);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.get("/api/bookings", checkDatabase, async (req, res) => {
  try {
    const data = await googleSheets.getBookings();
    return res.json(data);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.post("/api/bookings", checkDatabase, async (req, res) => {
  try {
    const data = await googleSheets.addBooking(req.body);
    return res.json(data);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.put("/api/bookings/:id", checkDatabase, async (req, res) => {
  try {
    await googleSheets.updateBooking(req.params.id, req.body);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.delete("/api/bookings/:id", checkDatabase, async (req, res) => {
  try {
    await googleSheets.deleteBooking(req.params.id);
    return res.json({ success: true });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

app.get("/api/stats", checkDatabase, async (req, res) => {
  try {
    const data = await googleSheets.getStats();
    return res.json(data);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

async function setupVite() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }
}

setupVite();

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
