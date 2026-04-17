require("dotenv").config();

const express = require("express");
const cors = require("cors");
const axios = require("axios");
const summarizeRouter = require("./routes/summarize");

const app = express();
const PORT = 3000;
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = "liquid/lfm-2.5-1.2b-thinking:free";

app.use(cors());
app.use(express.json());
app.use("/summarize", summarizeRouter);

console.log("OpenRouter key loaded:", !!OPENROUTER_API_KEY);
console.log(
  "OpenRouter key format looks valid:",
  OPENROUTER_API_KEY?.startsWith("sk-or-v1-") || false
);

app.post("/chat", async (req, res) => {
  const { message } = req.body;

  console.log("Received message:", req.body);

  if (!message || typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      reply: "Please send a valid message in the request body.",
    });
  }

  if (!OPENROUTER_API_KEY) {
    console.error("OPENROUTER_API_KEY is missing from the environment variables.");

    return res.status(500).json({
      reply: "Chat service is not configured yet.",
    });
  }

  try {
    console.log("Sending request to OpenRouter with model:", MODEL);

    const response = await axios.post(
      OPENROUTER_URL,
      {
        model: MODEL,
        messages: [{ role: "user", content: message.trim() }],
      },
      {
        headers: {
          Authorization: `Bearer ${OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: 30000,
      }
    );

    console.log("OpenRouter response received.");
    console.log("OpenRouter response status:", response.status);
    console.log("OpenRouter response data:", response.data);

    const reply =
      response.data?.choices?.[0]?.message?.content?.trim() ||
      "No valid response from AI.";

    console.log("Reply sent to client:", reply);

    return res.json({ reply });
  } catch (error) {
    const statusCode = error.response?.status;
    const errorData = error.response?.data;

    console.log("OpenRouter response status:", statusCode || "No status");
    console.error("OpenRouter error:", errorData || error.message);

    if (statusCode === 504) {
      return res.status(500).json({
        reply: "The AI service took too long to respond. Please try again.",
      });
    }

    return res.status(500).json({
      reply: "Sorry, the chatbot is unavailable right now. Please try again later.",
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
});
