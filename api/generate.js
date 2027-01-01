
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
      error: "Gemini API key is missing. Check Vercel Environment Variables."
    });
  }

  try {
    let body = req.body || {};

    if (typeof body === "string") {
      try {
        body = JSON.parse(body);
      } catch {
        return res.status(400).json({
          success: false,
          error: "Invalid request JSON."
        });
      }
    }

    const prompt = body.prompt;
    const languages = body.languages;

    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        error: "Please enter a project description."
      });
    }

    if (prompt.length > 12000) {
      return res.status(400).json({
        success: false,
        error: "Project description is too long."
      });
    }

    const allowedLanguages = [
      "HTML",
      "CSS",
      "JavaScript",
      "Python",
      "Java",
      "C",
      "C++"
    ];

    const selectedLanguages = Array.isArray(languages)
      ? [...new Set(
          languages.filter(language =>
            allowedLanguages.includes(language)
          )
        )]
      : [];

    if (!selectedLanguages.length) {
      return res.status(400).json({
        success: false,
        error: "Select at least one programming language."
      });
    }

    const controller = new AbortController();

    const timeout = setTimeout(() => {
      controller.abort();
    }, 50000);

    let response;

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
                  "You are CodeGen AI, an expert software developer. " +
                  "Generate complete, functional and well-structured code. " +
                  "Return only valid JSON in this exact format: " +
                  '{"codes":{"HTML":"code","CSS":"code"}}. ' +
                  "Use only the exact requested language names. " +
                  "Every code value must be a string. " +
                  "Do not include Markdown fences or explanations. " +
                  "Include all necessary code."
              }]
            },
            contents: [{
              role: "user",
              parts: [{
                text:
                  "Project description:\n" +
                  prompt.trim() +
                  "\n\nGenerate code for: " +
                  selectedLanguages.join(", ")
              }]
            }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.2,
              maxOutputTokens: 8192
            }
          })
        }
      );
    } finally {
      clearTimeout(timeout);
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error("Gemini API error:", response.status, data);

      return res.status(502).json({
        success: false,
        error: data.error?.message || "Gemini API request failed.",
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
        error:
          candidate?.finishReason === "MAX_TOKENS"
            ? "Output was too long. Try a smaller project."
            : "Gemini returned an empty response."
      });
    }

    let result;

    try {
      result = JSON.parse(generatedText);
    } catch {
      return res.status(502).json({
        success: false,
        error: "Gemini returned invalid JSON. Please try again."
      });
    }

    const generatedCodes = result.codes || result;
    const codes = {};

    for (const language of selectedLanguages) {
      const value = generatedCodes[language];

      if (typeof value === "string" && value.trim()) {
        codes[language] = value;
      }
    }

    if (!Object.keys(codes).length) {
      return res.status(502).json({
        success: false,
        error: "No valid code was generated. Please try again."
      });
    }

    return res.status(200).json({
      success: true,
      codes
    });

  } catch (error) {
    console.error("CodeGen backend error:", error);

    if (error.name === "AbortError") {
      return res.status(504).json({
        success: false,
        error: "Gemini took too long to respond. Please try again."
      });
    }

    return res.status(500).json({
      success: false,
      error: "Server error while generating code.",
      details: error.message
    });
  }
};
