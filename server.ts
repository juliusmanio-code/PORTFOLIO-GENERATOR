import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Shared Gemini client utility on the server
  const apiKey = process.env.GEMINI_API_KEY;
  const ai = apiKey
    ? new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      })
    : null;

  // API endpoint for generating words from a topic
  app.post("/api/generate-words", async (req, res) => {
    try {
      const { topic, count } = req.body;
      if (!topic) {
        return res.status(400).json({ error: "Topic is required" });
      }

      if (!ai) {
        return res.status(500).json({
          error: "Gemini API Key is not configured. Please add GEMINI_API_KEY in Secrets.",
        });
      }

      const numWords = Math.min(Math.max(parseInt(count) || 10, 5), 25);

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Generate a list of exactly ${numWords} vocabulary words/terms related to the educational topic: "${topic}".
Each word/term must be a single word (no spaces), or hyphenated if necessary, suitable for a school word scramble game (appropriate for students).
Provide the response in raw JSON format, containing a JSON array of strings, for example: ["word1", "word2", "word3"]. Do not include markdown code block formatting (like \`\`\`json) or any extra text. Just return the raw JSON array string.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
      });

      const responseText = response.text || "[]";
      let words: string[] = [];
      try {
        words = JSON.parse(responseText.trim());
      } catch (parseError) {
        // Fallback matching
        const match = responseText.match(/\[.*\]/s);
        if (match) {
          words = JSON.parse(match[0]);
        } else {
          throw new Error("Could not parse JSON response from AI");
        }
      }

      // Filter to keep only alphabetics or hyphens, clean whitespace
      words = words
        .map((w) => w.trim().replace(/\s+/g, ""))
        .filter((w) => w.length > 1);

      res.json({ words });
    } catch (error: any) {
      console.error("Error generating words:", error);
      res.status(500).json({ error: error.message || "Failed to generate words" });
    }
  });

  // API endpoint for generating educational clue/definition for hints
  app.post("/api/get-clue", async (req, res) => {
    const { word, topic } = req.body || {};
    try {
      if (!word) {
        return res.status(400).json({ error: "Word is required" });
      }

      if (!ai) {
        return res.json({ clue: `A word related to the topic of ${topic || 'General'}.` });
      }

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Provide a single-sentence simple educational clue, hint, or definition for the vocabulary word: "${word}", which is in the topic context of: "${topic || 'General'}".
CRITICAL: Do NOT mention the word "${word}" itself (or any variations/plural/anagrams of it) in your clue. Keep it simple, inspiring, and kid-friendly (suitable for elementary or high school classroom students).
Keep the response very short (under 20 words) and do not include any quotes. Just return the raw clue text directly.`,
      });

      const clue = (response.text || `A key term in ${topic || 'this lesson'}.`).trim();
      res.json({ clue });
    } catch (error: any) {
      console.error("Error generating clue:", error);
      res.json({ clue: `A key vocabulary word related to ${topic || 'this lesson'}.` });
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
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
