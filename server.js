
import express from "express";
import cors from "cors";
import OpenAI from "openai";

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
      timeout: 30000,
      maxRetries: 1
    })
  : null;

// Test server
app.get("/", (req, res) => {
  res.json({
    status: "online",
    message: "MeshAI OpenAI Backend is running!"
  });
});

// Chat endpoint
app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        error: "Message is required"
      });
    }

    if (!openai) {
      return res.status(503).json({
        error: "OpenAI API key is not configured."
      });
    }

    const response = await openai.responses.create({
      model: "gpt-5.5",
      instructions:
        "You are MeshAI, a helpful and intelligent AI assistant. Answer clearly, accurately and politely.",
      input: message,
      max_output_tokens: 700
    });

    const reply = response.output_text;

    if (!reply) {
      return res.status(502).json({
        error: "OpenAI returned an empty response."
      });
    }

    res.json({
      reply: reply
    });

  } catch (error) {
    console.error("MeshAI OpenAI error:", error);

    res.status(500).json({
      error: "MeshAI could not get a response. Please try again."
    });
  }
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(`MeshAI OpenAI server running on port ${PORT}`);
});
