
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    const projectId = process.env.GEMINI_PROJECT_ID;

    if (!apiKey || !projectId) {
      return res.status(500).json({
        error: "Missing Gemini configuration.",
        details: "Check GEMINI_API_KEY and GEMINI_PROJECT_ID in Vercel."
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

    const endpoint =
      "https://aiplatform.googleapis.com/v1/projects/" +
      encodeURIComponent(projectId) +
      "/locations/global/publishers/google/models/" +
      "gemini-4-neon:generateContent";

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text:
              "You are CodeGen AI, an expert software developer. " +
              "Generate complete, functional code for the requested languages. " +
              "Return valid JSON only in this format: " +
              '{"codes":{"HTML":"code","CSS":"code"}}. ' +
              "Use the exact language names requested. " +
              "Do not include Markdown fences or explanations outside JSON."
          }]
        },
        contents: [{
          role: "user",
          parts: [{
            text:
              "Project description:\n" + prompt +
              "\nGenerate complete code for these languages: " +
              selectedLanguages.join(", ")
          }]
        }],
        generationConfig: {
          responseMimeType: "application/json",
          thinkingConfig: {
            thinkingLevel: "HIGH"
          },
          maxOutputTokens: 8192
        }
      })
    });

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: "Gemini 4 Neon API request failed.",
        details: data.error?.message || "Unknown Google API error."
      });
    }

    const generatedText =
      data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("");

    if (!generatedText) {
      return res.status(502).json({
        error: "Gemini returned no code.",
        details: data.promptFeedback?.blockReason ||
          "No generated text was returned."
      });
    }

    const result = JSON.parse(generatedText);

    return res.status(200).json({
      codes: result.codes || result
    });

  } catch (error) {
    return res.status(500).json({
      error: "Code generation failed.",
      details: error.message
    });
  }
};
