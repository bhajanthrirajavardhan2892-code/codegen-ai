
module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Only POST requests are allowed."
    });
  }

  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    const model =
      process.env.CLAUDE_MODEL || "claude-sonnet-4-6";

    if (!apiKey) {
      return res.status(500).json({
        error: "ANTHROPIC_API_KEY is missing.",
        details: "Add the API key in Vercel Environment Variables."
      });
    }

    const prompt = req.body?.prompt;
    const languages = req.body?.languages;

    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({
        error: "Please provide a project description."
      });
    }

    if (!Array.isArray(languages) || languages.length === 0) {
      return res.status(400).json({
        error: "Please select at least one programming language."
      });
    }

    const allowed = [
      "HTML", "CSS", "JavaScript", "Python",
      "Java", "C", "C++"
    ];

    const selected = languages.filter(
      language => allowed.includes(language)
    );

    if (selected.length === 0) {
      return res.status(400).json({
        error: "No supported languages were selected."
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
          model: model,
          max_tokens: 12000,
          messages: [
            {
              role: "user",
              content:
                "You are a professional programming code generator.\n\n" +
                "Project description:\n" + prompt + "\n\n" +
                "Generate complete, usable code for these languages only:\n" +
                selected.join(", ") + "\n\n" +
                "Return ONLY valid JSON. Do not use Markdown fences.\n" +
                "Use exactly this structure:\n" +
                JSON.stringify({
                  codes: Object.fromEntries(
                    selected.map(language => [language, ""])
                  )
                }) +
                "\nPut the complete code as strings in the corresponding fields. " +
                "Use empty strings only if a language is genuinely not applicable."
            }
          ]
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("Claude API error:", result);

      return res.status(502).json({
        error: "Claude API request failed.",
        details:
          result.error?.message ||
          result.message ||
          "Claude returned an unsuccessful response.",
        api_status: response.status
      });
    }

    const answer = (result.content || [])
      .filter(item => item.type === "text")
      .map(item => item.text)
      .join("\n")
      .trim();

    if (!answer) {
      return res.status(502).json({
        error: "Claude returned an empty response."
      });
    }

    const cleaned = answer
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();

    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start === -1 || end === -1) {
      throw new Error("Claude did not return valid JSON.");
    }

    const parsed = JSON.parse(
      cleaned.substring(start, end + 1)
    );

    if (!parsed.codes || typeof parsed.codes !== "object") {
      throw new Error("The response does not contain a codes object.");
    }

    const codes = {};

    for (const language of selected) {
      const code = parsed.codes[language];

      if (typeof code === "string" && code.trim()) {
        codes[language] = code;
      }
    }

    if (Object.keys(codes).length === 0) {
      throw new Error("No usable code was returned.");
    }

    return res.status(200).json({ codes });

  } catch (error) {
    console.error("CODEGEN ERROR:", error);

    return res.status(500).json({
      error: "Code generation failed.",
      details: error.message || "Unknown server error."
    });
  }
};
          
