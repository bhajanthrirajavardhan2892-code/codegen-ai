
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    // Environment variables
    const apiKey = process.env.GEMINI_API_KEY;
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_ANON_KEY;

    if (!apiKey || !supabaseUrl || !supabaseKey) {
      return res.status(500).json({
        error: "Server configuration missing.",
        details: "Check Vercel environment variables."
      });
    }

    // Verify Supabase login token
    const authHeader = req.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        error: "Please log in to use CodeGen AI."
      });
    }

    const accessToken = authHeader.substring(7).trim();

    const authResponse = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/auth/v1/user`,
      {
        method: "GET",
        headers: {
          "apikey": supabaseKey,
          "Authorization": `Bearer ${accessToken}`
        }
      }
    );

    if (!authResponse.ok) {
      return res.status(401).json({
        error: "Login session expired. Please log in again."
      });
    }

    const user = await authResponse.json();

    if (!user || !user.id) {
      return res.status(401).json({
        error: "Authentication failed."
      });
    }

    // Read user request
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
        error: "Please select a valid programming language."
      });
    }

    // Gemini request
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

      let data;

      try {
        data = await response.json();
      } catch {
        data = {};
      }

      return { response, data };
    };

    // Primary Gemini model
    let result = await requestGemini("gemini-3.8-flash");

    // Fallback model for temporary errors
    if (
      !result.response.ok &&
      [429, 500, 503].includes(result.response.status)
    ) {
      result = await requestGemini("gemini-3.5-flash-lite");
    }

    const apiResponse = result.response;
    const data = result.data;

    if (!apiResponse.ok) {
      console.error("Gemini API error:", data.error?.message);

      return res.status(502).json({
        error: "Gemini API request failed.",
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

    // Parse JSON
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

    // Extract codes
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

    // Only return requested languages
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
