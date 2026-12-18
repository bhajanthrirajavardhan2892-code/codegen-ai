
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
        error: "GEMINI_API_KEY is missing in Vercel."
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

    const response = await fetch(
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
                'Generate complete working programming code. ' +
                'Return JSON only in this format: ' +
                '{"codes":{"HTML":"code","CSS":"code"}}. ' +
                'Use the requested language names exactly.'
            }]
          },
          contents: [{
            role: "user",
            parts: [{
              text:
                "Project: " + prompt +
                "\nLanguages: " + selectedLanguages.join(", ")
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

    if (!response.ok) {
      return res.status(response.status).json({
        error: "Gemini API request failed.",
        details: data.error?.message || "Unknown API error"
      });
    }

    const generatedText =
      data.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("");

    if (!generatedText) {
      return res.status(502).json({
        error: "Gemini returned an empty response."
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
