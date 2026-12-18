
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Only POST requests are allowed."
    });
  }

  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "ANTHROPIC_API_KEY is missing."
      });
    }

    const prompt =
      req.body?.prompt ||
      req.body?.description ||
      req.body?.project ||
      req.body?.message;

    if (!prompt) {
      return res.status(400).json({
        error: "Project description is missing."
      });
    }

    const response = await fetch(
      "https://api.anthropic.com/v1/messages",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01"
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-6",
          max_tokens: 12000,
          messages: [{
            role: "user",
            content: `Generate working code for this project:
${prompt}

Return only valid JSON in this format:
{
  "codes": {
    "HTML": "",
    "CSS": "",
    "JavaScript": "",
    "Python": "",
    "Java": "",
    "C": "",
    "C++": ""
  }
}
Use empty strings for languages not needed.`
          }]
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return res.status(502).json({
        error: "Claude API request failed.",
        details: result.error?.message || "Unknown API error"
      });
    }

    const text = result.content
      ?.filter(item => item.type === "text")
      .map(item => item.text)
      .join("");

    if (!text) {
      throw new Error("Claude returned an empty response.");
    }

    const clean = text
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();

    const parsed = JSON.parse(clean);

    return res.status(200).json({
      codes: parsed.codes
    });

  } catch (error) {
    console.error("CODEGEN ERROR:", error);

    return res.status(500).json({
      error: "Code generation failed.",
      details: error.message
    });
  }
}
