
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

    const { prompt, languages } =
      JSON.parse(event.body || "{}");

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
        error: "Enter a valid project description."
      });
    }

    if (
      !Array.isArray(languages) ||
      languages.length === 0 ||
      !languages.every(lang => allowed.includes(lang))
    ) {
      return reply(400, {
        error: "Select valid programming languages."
      });
    }

    const instruction = `
You are CodeGen AI.

PROJECT:
${prompt}

Generate complete, separate, working code for:
${languages.join(", ")}

Return ONLY valid JSON in this structure:
{
  "codes": {
    "HTML": "complete code",
    "Python": "complete code"
  }
}

Rules:
- Generate every requested language.
- Keep each language separate.
- Include necessary imports and functions.
- Do not return pseudocode.
- Return source code as strings.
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
        error: "Gemini returned an empty response."
      });
    }

    const generated = JSON.parse(generatedText);

    if (
      !generated.codes ||
      typeof generated.codes !== "object"
    ) {
      return reply(502, {
        error: "Invalid code response from Gemini."
      });
    }

    const codes = {};

    for (const language of languages) {
      if (typeof generated.codes[language] === "string") {
        codes[language] = generated.codes[language];
      }
    }

    if (Object.keys(codes).length !== languages.length) {
      return reply(502, {
        error: "Gemini did not generate code for every selected language."
      });
    }

    return reply(200, { codes });

  } catch (error) {
    return reply(500, {
      error: error.message || "Unexpected backend error."
    });
  }
};
