
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });
  }

  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      success: false,
      error: "GEMINI_API_KEY is missing in Vercel."
    });
  }

  try {
    const body = typeof req.body === "string"
      ? JSON.parse(req.body)
      : req.body || {};

    const prompt = body.prompt;
    const allowed = [
      "HTML", "CSS", "JavaScript",
      "Python", "Java", "C", "C++"
    ];

    const languages = Array.isArray(body.languages)
      ? [...new Set(body.languages.filter(x => allowed.includes(x)))]
      : [];

    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        error: "Enter a project description."
      });
    }

    if (prompt.length > 12000) {
      return res.status(400).json({
        success: false,
        error: "Project description is too long."
      });
    }

    if (!languages.length) {
      return res.status(400).json({
        success: false,
        error: "Select at least one programming language."
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 45000);

    let response;
    let data;

    try {
      response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text:
                  "You are CodeGen AI, an expert programmer. " +
                  "Generate complete, functional code for the user's project. " +
                  "Return only valid JSON in this format: " +
                  '{"codes":{"HTML":"complete code","CSS":"complete code"}}. ' +
                  "Use the exact requested language names. " +
                  "Each code value must be a string. " +
                  "Do not use Markdown fences or add explanations. " +
                  "Do not omit important functions or required code."
              }]
            },
            contents: [{
              role: "user",
              parts: [{
                text:
                  "Project description:\n" + prompt.trim() +
                  "\n\nGenerate complete code for these languages: " +
                  languages.join(", ")
              }]
            }],
            generationConfig: {
              responseMimeType: "application/json",
              maxOutputTokens: 8192
            }
          })
        }
      );

      data = await response.json().catch(() => ({}));

    } finally {
      clearTimeout(timer);
    }

    if (!response.ok) {
      console.error("Gemini API:", response.status, data);

      const status = response.status === 429 ? 429 : 502;

      return res.status(status).json({
        success: false,
        error: data.error?.message ||
          "Gemini API request failed.",
        status: response.status
      });
    }

    const candidate = data.candidates?.[0];

    const text = candidate?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!text) {
      return res.status(502).json({
        success: false,
        error: "Gemini returned an empty response.",
        details: candidate?.finishReason || "No output received."
      });
    }

    let parsed;

    try {
      parsed = JSON.parse(text);
    } catch {
      return res.status(502).json({
        success: false,
        error: "Gemini returned invalid JSON. Please try again.",
        details: candidate?.finishReason || "JSON parsing failed."
      });
    }

    const source = parsed.codes || parsed;
    const codes = {};

    for (const language of languages) {
      if (
        typeof source[language] === "string" &&
        source[language].trim()
      ) {
        codes[language] = source[language];
      }
    }

    if (!Object.keys(codes).length) {
      return res.status(502).json({
        success: false,
        error: "No valid code was generated."
      });
    }

    return res.status(200).json({
      success: true,
      codes
    });

  } catch (error) {
    console.error("CodeGen server error:", error);

    if (error.name === "AbortError") {
      return res.status(504).json({
        success: false,
        error: "Gemini request timed out. Please try again."
      });
    }

    return res.status(500).json({
      success: false,
      error: "Server error during code generation.",
      details: error.message
    });
  }
};
