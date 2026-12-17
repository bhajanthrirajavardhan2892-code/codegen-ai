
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
    return reply(405, { error: "Only POST requests are allowed." });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return reply(500, {
        error: "Gemini API key is missing in Netlify environment variables."
      });
    }

    const { prompt, languages } = JSON.parse(event.body || "{}");

    const allowed = [
      "HTML", "CSS", "JavaScript", "Python", "Java",
      "C", "C++", "PHP", "SQL", "TypeScript", "C#",
      "Go", "Ruby", "Kotlin", "Swift", "Dart", "Rust"
    ];

    if (
      typeof prompt !== "string" ||
      !prompt.trim() ||
      prompt.length > 10000
    ) {
      return reply(400, { error: "Enter a valid project description." });
    }

    if (
      !Array.isArray(languages) ||
      languages.length === 0 ||
      languages.length > 17 ||
      !languages.every(lang => allowed.includes(lang))
    ) {
      return reply(400, { error: "Select valid programming languages." });
    }

    const instruction = `
You are CodeGen AI, an expert programming assistant.

PROJECT DESCRIPTION:
${prompt}

GENERATE SEPARATE, COMPLETE AND WORKING CODE FOR EACH OF THESE LANGUAGES:
${languages.join(", ")}

RULES:
1. Generate code for every requested language.
2. Keep each language's code separate.
3. Provide complete code, not pseudocode.
4. Include necessary imports and functions.
5. Do not combine different languages into one file.
6. Return ONLY valid JSON.
7. Use the exact language names as JSON keys.
8. Each value must be a string containing the complete source code.

Required JSON structure:
{
  "codes": {
    "HTML": "complete source code",
    "Python": "complete source code"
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
            maxOutputTokens: 30000
          }
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return reply(response.status, {
        error: result.error?.message || "Gemini API request failed."
      });
    }

    const text = result.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("");

    if (!text) {
      return reply(502, {
        error: "Gemini returned an empty response."
      });
    }

    const generated = JSON.parse(text);

    if (!generated.codes || typeof generated.codes !== "object") {
      return reply(502, {
        error: "Gemini returned an invalid code response."
      });
    }

    const codes = {};

    for (const language of languages) {
      if (typeof generated.codes[language] === "string") {
        codes[language] = generated.codes[language];
      }
    }

    if (Object.keys(codes).length === 0) {
      return reply(502, {
        error: "No programming code was generated."
      });
    }

    return reply(200, { codes });

  } catch (error) {
    return reply(500, {
      error: error.message || "Unexpected server error."
    });
  }
};
