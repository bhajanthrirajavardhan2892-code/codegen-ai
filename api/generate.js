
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

    const apiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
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

    const data = await apiResponse.json();

    if (!apiResponse.ok) {
      return res.status(apiResponse.status).json({
        error: "Gemini API request failed",
        details: data.error?.message || "Google API returned an error."
      });
    }

    const generatedText =
      data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("");

    if (!generatedText) {
      return res.status(502).json({
        error: "Gemini returned an empty response.",
        details: data.promptFeedback?.blockReason ||
          "No generated code was returned."
      });
    }

    let result;

    try {
      result = JSON.parse(generatedText);
    } catch {
      return res.status(502).json({
        error: "Invalid JSON returned by Gemini.",
        details: "Please try generating the code again."
      });
    }

    const codes = result.codes || result;

    if (!codes || typeof codes !== "object" ||
        Array.isArray(codes) || Object.keys(codes).length === 0) {
      return res.status(502).json({
        error: "No programming code was returned."
      });
    }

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
