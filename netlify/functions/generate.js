
exports.handler = async (event) => {
  // Allow only POST requests
  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        error: "Only POST requests are allowed."
      })
    };
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is missing in Netlify.");
    }

    const body = JSON.parse(event.body || "{}");

    const prompt =
      body.prompt ||
      body.description ||
      body.project ||
      body.message;

    if (!prompt) {
      return {
        statusCode: 400,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          error: "Please enter a project description."
        })
      };
    }

    const instruction = `
You are CodeGen AI, an expert programming assistant.

Generate working code for this project:

${prompt}

Return ONLY valid JSON in this exact format:
{
  "codes": {
    "HTML": "HTML code here",
    "CSS": "CSS code here",
    "JavaScript": "JavaScript code here",
    "Python": "Python code here",
    "Java": "Java code here",
    "C": "C code here",
    "C++": "C++ code here"
  }
}

Use empty strings for languages that are not needed.
Do not use Markdown code fences.
`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: instruction }]
            }
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.2,
            maxOutputTokens: 12000
          }
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      return {
        statusCode: response.status,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          error: "Gemini API request failed.",
          details: result.error?.message || result
        })
      };
    }

    const generatedText =
      result.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("");

    if (!generatedText) {
      throw new Error("Gemini returned an empty response.");
    }

    const parsed = JSON.parse(generatedText);

    if (!parsed.codes || typeof parsed.codes !== "object") {
      throw new Error("Generated response has an invalid code format.");
    }

    return {
      statusCode: 200,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        codes: parsed.codes
      })
    };

  } catch (error) {
    return {
      statusCode: 500,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        error: "Code generation failed.",
        details: error.message
      })
    };
  }
};
