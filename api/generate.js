
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "Gemini API key missing",
        details: "Add GEMINI_API_KEY in Vercel Environment Variables."
      });
    }

    const { prompt, languages } = req.body || {};

    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        error: "Please enter a project description."
      });
    }

    if (prompt.length > 12000) {
      return res.status(400).json({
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

    const selectedLanguages =
      Array.isArray(languages)
        ? [...new Set(
            languages.filter(language =>
              allowedLanguages.includes(language)
            )
          )]
        : [];

    if (selectedLanguages.length === 0) {
      return res.status(400).json({
        error: "Please select at least one programming language."
      });
    }

    const requestGemini = async (model) => {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": apiKey
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text:
                  "You are CodeGen AI, an expert programmer. " +
                  "Generate complete and functional programming code. " +
                  "Return ONLY valid JSON using this format: " +
                  '{"codes":{"Python":"complete code"}}. ' +
                  "Use the exact language names requested. " +
                  "Every code value must be a string. " +
                  "Escape newlines and quotation marks correctly. " +
                  "Do not include Markdown code fences."
              }]
            },
            contents: [{
              role: "user",
              parts: [{
                text:
                  "Project description:\n" + prompt +
                  "\n\nGenerate complete code for these languages: " +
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

      let data = {};

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      return { response, data };
    };

    // Primary Gemini model
    let result = await requestGemini("gemini-3.8-flash");

    // Fallback for temporary errors
    if (
      !result.response.ok &&
      [429, 500, 503].includes(result.response.status)
    ) {
      result = await requestGemini("gemini-3.5-flash-lite");
    }

    const apiResponse = result.response;
    const data = result.data;

    if (!apiResponse.ok) {
      console.error("Gemini error:", data.error?.message);

      return res.status(502).json({
        error: "Gemini API request failed.",
        details:
          data.error?.message ||
          "Google API returned an error."
      });
    }

    const candidate = data.candidates?.[0];

    const generatedText =
      candidate?.content?.parts
        ?.map(part => part.text || "")
        .join("")
        .trim();

    if (!generatedText) {
      return res.status(502).json({
        error: "Gemini returned an empty response.",
        details:
          candidate?.finishReason ||
          data.promptFeedback?.blockReason ||
          "No generated code was returned."
      });
    }

    let parsedResult;

    try {
      let cleanedText = generatedText
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

      const firstBrace = cleanedText.indexOf("{");
      const lastBrace = cleanedText.lastIndexOf("}");

      if (firstBrace === -1 || lastBrace === -1) {
        throw new Error("No JSON object found.");
      }

      cleanedText = cleanedText.substring(
        firstBrace,
        lastBrace + 1
      );

      parsedResult = JSON.parse(cleanedText);

    } catch (error) {
      return res.status(502).json({
        error: "Invalid JSON returned by Gemini.",
        details:
          candidate?.finishReason === "MAX_TOKENS"
            ? "Response incomplete. Try a shorter project description."
            : error.message
      });
    }

    const codes = parsedResult.codes || parsedResult;

    if (
      !codes ||
      typeof codes !== "object" ||
      Array.isArray(codes)
    ) {
      return res.status(502).json({
        error: "No programming code was returned."
      });
    }

    const filteredCodes = {};

    for (const language of selectedLanguages) {
      const code = codes[language];

      if (typeof code === "string" && code.trim()) {
        filteredCodes[language] = code;
      }
    }

    if (Object.keys(filteredCodes).length === 0) {
      return res.status(502).json({
        error: "No valid programming code was returned."
      });
    }

    return res.status(200).json({
      codes: filteredCodes
    });

  } catch (error) {
    console.error("CodeGen API error:", error);

    return res.status(500).json({
      error: "Code generation failed.",
      details: "An unexpected server error occurred."
    });
  }
};
