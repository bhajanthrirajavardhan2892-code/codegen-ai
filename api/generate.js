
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
      error: "Gemini API key is missing."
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
        error: "Enter your project description."
      });
    }

    if (prompt.length > 12000 || !languages.length) {
      return res.status(400).json({
        success: false,
        error: "Check your project description and language selection."
      });
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55000);

    let response;
    let data;

    try {
      response = await fetch(
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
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
                  "Generate complete, functional code for the requested project. " +
                  "Return only JSON in this format: " +
                  '{"codes":{"HTML":"code","CSS":"code"}}. ' +
                  "Use exact requested language names. " +
                  "Every code value must be a string. " +
                  "No Markdown fences or explanations."
              }]
            },
            contents: [{
              role: "user",
              parts: [{
                text:
                  "Create this project:\n" +
                  prompt.trim() +
                  "\nLanguages: " +
                  languages.join(", ")
              }]
            }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.2,
              candidateCount: 1,
              maxOutputTokens: 4096
            }
          })
        }
      );

      data = await response.json().catch(() => ({}));

    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      console.error("Gemini API error:", response.status, data);

      return res.status(502).json({
        success: false,
        error: data.error?.message || "Gemini generation failed.",
        status: response.status
      });
    }

    const candidate = data.candidates?.[0];

    const generatedText = candidate?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    if (!generatedText) {
      return res.status(502).json({
        success: false,
        error: "Gemini returned no code.",
        details: candidate?.finishReason || "Empty response."
      });
    }

    const parsed = JSON.parse(generatedText);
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
        error: "No valid code generated."
      });
    }

    return res.status(200).json({
      success: true,
      codes
    });

  } catch (error) {
    console.error("CodeGen error:", error);

    return res.status(
      error.name === "AbortError" ? 504 : 500
    ).json({
      success: false,
      error: error.name === "AbortError"
        ? "Request timed out. Please try again."
        : "Code generation failed.",
      details: error.message
    });
  }
};
