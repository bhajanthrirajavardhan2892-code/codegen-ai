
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

    // Gemini request function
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
                  "Return valid JSON only using this format: " +
                  '{"codes":{"HTML":"code","CSS":"code"}}. ' +
                  "Use the exact language names requested. " +
                  "Do not include Markdown code fences."
              }]
            },
            contents: [{
              role: "user",
              parts: [{
                text:
                  "Project description:\n" + prompt +
                  "\n\nGenerate code for these languages: " +
                  selectedLanguages.join(", ")
              }]
            }],
            generationConfig: {
              responseMimeType: "application/json",
              temperature: 0.3,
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

    // Try primary model first
    let result = await requestGemini("gemini-3.8-flash");

    // Automatically try fallback for temporary server errors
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

    // Extract generated code
    const generatedText =
      data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("");

    if (!generatedText) {
      return res.status(502).json({
        error: "Gemini returned an empty response.",
        details:
          data.promptFeedback?.blockReason ||
          "No generated code was returned."
      });
    }

    // Convert JSON response
    let parsedResult;

    try {
      parsedResult = JSON.parse(generatedText);
    } catch (error) {
      return res.status(502).json({
        error: "Invalid JSON returned by Gemini.",
        details: "Please try generating the code again."
      });
    }

    const codes = parsedResult.codes || parsedResult;

    // Validate generated code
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
