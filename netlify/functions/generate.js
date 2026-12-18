
exports.handler = async (event) => {
  console.log("CODEGEN FUNCTION STARTED");

  const headers = {
    "Content-Type": "application/json"
  };

  if (event.httpMethod !== "POST") {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({
        error: "Only POST requests are allowed."
      })
    };
  }

  try {
    console.log("POST REQUEST RECEIVED");

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is missing in Netlify.");
    }

    const body = JSON.parse(event.body || "{}");

    console.log("REQUEST BODY RECEIVED");

    const prompt =
      body.prompt ||
      body.description ||
      body.project ||
      body.message;

    if (!prompt) {
      throw new Error("No project description received.");
    }

    const instruction = `
You are CodeGen AI, an expert programming assistant.

Generate code for this project:
${prompt}

Return ONLY valid JSON in this format:
{
  "codes": {
    "HTML": "HTML code",
    "CSS": "CSS code",
    "JavaScript": "JavaScript code",
    "Python": "Python code",
    "Java": "Java code",
    "C": "C code",
    "C++": "C++ code"
  }
}

Use empty strings for languages not needed.
Do not use Markdown code fences.
`;

    console.log("SENDING REQUEST TO GEMINI");

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent",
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

    const result = await response.json();

    console.log("GEMINI STATUS:", response.status);

    if (!response.ok) {
      console.error("GEMINI ERROR:", result.error?.message || result);

      return {
        statusCode: 502,
        headers,
        body: JSON.stringify({
          error: "Gemini API request failed.",
          details: result.error?.message || "Unknown Gemini error"
        })
      };
    }

    const generatedText =
      result.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("");

    if (!generatedText) {
      throw new Error(
        "Gemini returned no generated text. Finish reason: " +
        (result.candidates?.[0]?.finishReason || "Unknown")
      );
    }

    const parsed = JSON.parse(generatedText);

    if (!parsed.codes || typeof parsed.codes !== "object") {
      throw new Error("Invalid generated code format.");
    }

    console.log("CODE GENERATION SUCCESSFUL");

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        codes: parsed.codes
      })
    };

  } catch (error) {
    console.error("CODEGEN ERROR:", error.message);

    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: "Code generation failed.",
        details: error.message
      })
    };
  }
};
  
