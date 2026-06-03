import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import multer from "multer";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const upload = multer({ storage: multer.memoryStorage() });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // AI Extraction Endpoint
  app.post("/api/extract", upload.single("file"), async (req, res) => {
    try {
      const type = req.body.type; // 'flight' or 'car_rental'
      const file = req.file;

      if (!file) {
        return res.status(400).json({ error: "Missing file" });
      }

      let prompt = "";
      if (type === "flight") {
        prompt = `Extract the following flight details from the provided document and return ONLY a JSON object: 
        { "flightNumber": "...", "departureTime": milliseconds_timestamp, "arrivalTime": milliseconds_timestamp, "airline": "...", "flightDetailsAI": "gate, terminal, seat details, baggage info"}. 
        Return null for unavailable fields. For times, assume the current year if not specified, convert the local times to epoch milliseconds if possible.`;
      } else if (type === "car_rental") {
        prompt = `Extract the car rental details from the provided document and return ONLY a JSON object:
        { "carType": "...", "pickupLocation": "...", "dropoffLocation": "...", "pickupTime": milliseconds_timestamp, "dropoffTime": milliseconds_timestamp, "rentalClausesAI": "main clauses, warnings, insurance details, penalties highlighted as bullet points"}.
        Return null for unavailable fields. For times, try to resolve to epoch milliseconds.`;
      } else {
        return res.status(400).json({ error: "Invalid type" });
      }

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          { role: "user", parts: [{ text: prompt }, { inlineData: { mimeType: file.mimetype, data: file.buffer.toString("base64") } }] }
        ],
        config: {
            responseMimeType: "application/json"
        }
      });

      const text = response.text;
      if (text) {
        res.json(JSON.parse(text));
      } else {
        res.status(500).json({ error: "Empty AI response" });
      }
    } catch (error) {
      console.error("AI extraction error:", error);
      res.status(500).json({ error: "AI extraction failed" });
    }
  });

  app.post("/api/maps-link", async (req, res) => {
    try {
      const { title, context } = req.body;
      const prompt = `Given the place name / attraction / hotel "${title}" (Context: ${context || 'Travel location'}), return ONLY a JSON object with a direct Google Maps search URL to this location on google maps. Include no markdown formatting, just the raw JSON: { "mapsLinkAI": "https://www.google.com/maps/search/?api=1&query=..." }`;
      
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [ { role: "user", parts: [{ text: prompt }] } ],
        config: { responseMimeType: "application/json" }
      });
      
      const text = response.text;
      if (text) {
        res.json(JSON.parse(text));
      } else {
        res.status(500).json({ error: "Empty AI response" });
      }
    } catch (e) {
      console.error(e);
      res.status(500).json({ error: "Geocoding failed" });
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
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
