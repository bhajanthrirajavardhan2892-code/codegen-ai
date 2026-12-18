
module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed"
    });
  }

  try {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "OPENAI_API_KEY is missing in Vercel environment variables."
      });
    }

    const { prompt, languages } = req.body || {};

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({
        error: "Please enter a project description."
      });
    }

    const selectedLanguages = Array.isArray(languages)
      ? languages
      : ["HTML", "CSS", "JavaScript"];

    const response = await fetch(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "You are CodeGen AI, an expert programming assistant. Generate complete, working code for the requested languages. Return valid JSON only, with a codes object whose keys are language names and values are code strings. Do not use Markdown code fences."
            },
            {
              role: "user",
              content:
                `Project description: ${prompt}\n\nGenerate code for: ${selectedLanguages.join(", ")}`
            }
          ],
          response_format: {
            type: "json_object"
          }
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error: "OpenAI API request failed.",
        details: data.error?.message || "Unknown API error"
      });
    }

    const result = JSON.parse(
      data.choices[0].message.content
    );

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
