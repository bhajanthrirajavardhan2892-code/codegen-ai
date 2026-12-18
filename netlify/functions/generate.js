
exports.handler = async function (event) {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  };

  const reply = (status, data) => ({
    statusCode: status,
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
    const key = process.env.GEMINI_API_KEY;

    if (!key) {
      return reply(500, {
        error: "GEMINI_API_KEY is missing in Netlify."
      });
    }

    const { prompt, languages } =
      JSON.parse(event.body || "{}");

    if (
      typeof prompt !== "string" ||
      !prompt.trim() ||
      !Array.isArray(languages) ||
      languages.length === 0
    ) {
      return reply(400, {
        error: "Invalid prompt or language selection."
      });
    }

    const allowed = [
      "HTML", "CSS", "JavaScript", "Python",
      "Java", "C", "C++", "PHP", "SQL",
      "TypeScript", "C#", "Go", "Ruby",
      "Kotlin", "Swift", "Dart", "Rust"
    ];

    if (!languages.every(x => allowed.includes(x))) {
      return reply(400, {
        error: "Invalid language selected."
      });
    }

    const apiResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": key
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: `
Generate complete code for this project:
${prompt}

Languages: ${languages.join(", ")}

Return JSON only:
{"codes":{"HTML":"complete code"}}

Include every requested language as a separate key.
`
            }]
          }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
            maxOutputTokens: 12000
          }
        })
      }
    );

    const raw = await apiResponse.text();

    let data;

    try {
      data = JSON.parse(raw);
    } catch {
      return reply(502, {
        error: "Gemini returned non-JSON data.",
        details: raw.slice(0, 1500)
      });
    }

    if (!apiResponse.ok) {
      return reply(apiResponse.status, {
        error: data.error?.message || "Gemini API error",
        status: apiResponse.status
      });
    }

    const output = data.candidates?.[0]?.content?.parts
      ?.map(p => p.text || "")
      .join("");

    if (!output) {
      return reply(502, {
        error: "Gemini returned an empty response.",
        finishReason: data.candidates?.[0]?.finishReason
      });
    }

    let parsed;

    try {
      parsed = JSON.parse(output);
    } catch {
      return reply(502, {
        error: "Gemini generated invalid JSON.",
        details: output.slice(0, 1500)
      });
    }

    if (!parsed.codes || typeof parsed.codes !== "object") {
      return reply(502, {
        error: "The generated response has no codes object."
      });
    }

    const codes = {};

    for (const lang of languages) {
      if (typeof parsed.codes[lang] === "string") {
        codes[lang] = parsed.codes[lang];
      }
    }

    if (Object.keys(codes).length === 0) {
      return reply(502, {
        error: "No requested language code was generated."
      });
    }

    return reply(200, { codes });

  } catch (error) {
    return reply(500, {
      error: error.message || "Unexpected backend error."
    });
  }
};
      
