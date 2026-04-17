const express = require("express");
const router = express.Router();
const axios = require("axios");

const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY;
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = "liquid/lfm-2.5-1.2b-thinking:free";

router.post("/", async (req, res) => {
  const { text, type } = req.body;

  if (!text || !text.trim()) {
    return res.status(400).json({ error: "Invalid text" });
  }

  // 🔥 Prevent huge inputs (important)
  if (text.length > 5000) {
    return res.status(400).json({
      error: "Text too long. Please shorten it.",
    });
  }

  let prompt = "";

  switch (type) {
    case "summary":
      prompt = `Summarize the following text in 3-5 clear sentences:\n\n${text}`;
      break;

    case "bullets":
      prompt = `Summarize the following text into concise bullet points:\n\n${text}`;
      break;

    case "keywords":
      prompt = `Extract the most important keywords from the following text. Return only a clean list:\n\n${text}`;
      break;

    case "all":
      prompt = `
Analyze the following text and provide:

1. A short summary (3-5 lines)
2. Bullet points
3. Keywords (as a list)

Text:
${text}
`;
      break;

    default:
      prompt = `Summarize the following text:\n\n${text}`;
  }

  try {
    const response = await axios.post(
      OPENROUTER_URL,
      {
        model: MODEL,
        messages: [{ role: "user", content: prompt }],
      },
      {
        headers: {
          Authorization: `Bearer ${OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
        },
        timeout: 30000,
      }
    );

    const result =
      response.data?.choices?.[0]?.message?.content?.trim() ||
      "No result";

    return res.json({ result });

  } catch (error) {
    console.error("Summarization error:", error.response?.data || error.message);

    return res.status(500).json({
      error: "Summarization failed",
    });
  }
});

module.exports = router;