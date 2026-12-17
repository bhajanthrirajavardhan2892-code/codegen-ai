
exports.handler = async function (event) {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  };

  const reply = (statusCode, data) => ({
    statusCode,
    headers,
    body: JSON.stringify(data)
  });

  if (event.httpMethod === "OPTIONS") {
    return reply(200, {});
  }

  if (event.httpMethod !== "POST") {
    return reply(405, {
      error: "Only POST requests are allowed."
    });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return reply(500, {
        error: "GEMINI_API_KEY is missing in Netlify."
      });
    }

    let body;

    try {
      body = JSON.parse(event.body || "{}");
    } catch {
      return reply(400, {
        error: "Invalid request JSON."
      });
    }

    const { prompt, languages } = body;

    const allowed = [
      "HTML", "CSS", "JavaScript", "Python",
      "Java", "C", "C++", "PHP", "SQL",
      "TypeScript", "C#", "Go", "Ruby",
      "Kotlin", "Swift", "Dart", "Rust"
    ];

    if (
      typeof prompt !== "string" ||
      !prompt.trim() ||
      prompt.length > 10000
    ) {
      return reply(400, {
        error: "Please enter a valid project description."
      });
    }

    if (
      !Array.isArray(languages) ||
      languages.length === 0 ||
      languages.length > 17 ||
      !languages.every(lang => allowed.includes(lang))
    ) {
      return reply(400, {
        error: "Please select valid programming languages."
      });
    }

    const instruction = `
You are CodeGen AI, an expert software developer.

PROJECT DESCRIPTION:
${prompt}

Generate complete, working source code for these languages:
${languages.join(", ")}

IMPORTANT RULES:
1. Generate code for every requested language.
2. Each language must have its own separate code.
3. Generate code based on the actual project description.
4. Do not return Hello World unless requested.
5. Include necessary imports, functions and components.
6. Do not provide pseudocode.
7. Return valid JSON only.
8. Use exact language names as JSON keys.

Required format:
{
  "codes": {
    "HTML": "complete source code",
    "CSS": "complete source code"
  }
}
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{
            parts: [{ text: instruction }]
          }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
            maxOutputTokens: 12000
          }
        })
      }
    );

    const rawResponse = await response.text();

    let result;

    try {
      result = JSON.parse(rawResponse);
    } catch {
      return reply(502, {
        error: "Gemini returned an unreadable response.",
        details: rawResponse.slice(0, 1000)
      });
    }

    if (!response.ok) {
      return reply(response.status, {
        error: result.error?.message ||
          "Gemini API request failed.",
        status: response.status
      });
    }

    const generatedText =
      result.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("");

    if (!generatedText) {
      return reply(502, {
        error: "Gemini returned no code.",
        finishReason: result.candidates?.[0]?.finishReason ||
          "Unknown"
      });
    }

    let generated;

    try {
      generated = JSON.parse(generatedText);
    } catch {
      const cleaned = generatedText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/, "")
        .trim();

      try {
        generated = JSON.parse(cleaned);
      } catch {
        return reply(502, {
          error: "Gemini returned invalid JSON.",
          details: generatedText.slice(0, 1000)
        });
      }
    }

    if (
      !generated.codes ||
      typeof generated.codes !== "object"
    ) {
      return reply(502, {
        error: "Gemini did not return the expected code format."
      });
    }

    const codes = {};

    for (const language of languages) {
      if (
        typeof generated.codes[language] === "string" &&
        generated.codes[language].trim()
      ) {
        codes[language] = generated.codes[language];
      }
    }

    if (Object.keys(codes).length === 0) {
      return reply(502, {
        error: "No usable programming code was generated."
      });
    }

    return reply(200, { codes });

  } catch (error) {
    return reply(500, {
      error: error.message || "Unexpected backend error."
    });
  }
};
    
