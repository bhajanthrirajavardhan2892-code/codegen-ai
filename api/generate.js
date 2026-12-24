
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
        details: "Add GEMINI_API_KEY in Vercel Environment Variables and redeploy."
      });
    }

    const { prompt, languages } = req.body || {};

    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        error: "Please enter a project description."
      });
    }

    const selectedLanguages =
      Array.isArray(languages) && languages.length
        ? languages
        : ["HTML", "CSS", "JavaScript"];

    // Gemini API request function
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

      const data = await response.json();

      return {
        response,
        data
      };
    };

    // Try primary Gemini model
    let result = await requestGemini("gemini-3.8-flash");

    // Try fallback model for temporary errors
    if (
      !result.response.ok &&
      [429, 500, 503].includes(result.response.status)
    ) {
      result = await requestGemini("gemini-3.5-flash-lite");
    }

    const apiResponse = result.response;
    const data = result.data;

    // Handle API errors
    if (!apiResponse.ok) {
      return res.status(apiResponse.status).json({
        error: "Gemini API request failed",
        details:
          data.error?.message ||
          "Google API returned an error."
      });
    }

    // Extract generated text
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

    // Parse JSON safely
    let parsedResult;

    try {
      let cleanedText = generatedText
        .replace(/```json/gi, "")
        .replace(/```/g, "")
        .trim();

      const firstBrace = cleanedText.indexOf("{");
      const lastBrace = cleanedText.lastIndexOf("}");

      if (firstBrace === -1 || lastBrace === -1) {
        throw new Error("No JSON object found in response.");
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
            ? "The response was incomplete. Try a shorter project description."
            : error.message
      });
    }

    // Extract generated codes
    const codes = parsedResult.codes || parsedResult;

    // Validate response
    if (
      !codes ||
      typeof codes !== "object" ||
      Array.isArray(codes) ||
      Object.keys(codes).length === 0
    ) {
      return res.status(502).json({
        error: "No programming code was returned."
      });
    }

    // Validate every language's code
    for (const language of Object.keys(codes)) {
      if (
        typeof codes[language] !== "string" ||
        !codes[language].trim()
      ) {
        return res.status(502).json({
          error: "Invalid code format.",
          details: "Gemini did not return valid code for " + language
        });
      }
    }

    // Send successful response
    return res.status(200).json({
      codes
    });

  } catch (error) {
    return res.status(500).json({
      error: "Code generation failed.",
      details: error.message
    });
  }
};
