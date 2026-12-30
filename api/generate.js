
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <title>CodeGen AI - Free AI Code Generator Online</title>

  <meta name="description" content="CodeGen AI generates programming code from your project ideas. Generate HTML, CSS, JavaScript, Python, Java, C and C++ code online.">
  <meta name="keywords" content="CodeGen AI, AI code generator, online code generator, Python, Java, C, C++, HTML, CSS, JavaScript">
  <meta name="robots" content="index, follow">

  <link rel="canonical" href="https://codegen-ai-seven.vercel.app/">

  <meta property="og:title" content="CodeGen AI - Free AI Code Generator">
  <meta property="og:description" content="Turn your ideas into programming code with CodeGen AI.">
  <meta property="og:url" content="https://codegen-ai-seven.vercel.app/">
  <meta property="og:type" content="website">

  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    html {
      scroll-behavior: smooth;
    }

    body {
      font-family: Arial, sans-serif;
      background: #0b1020;
      color: #f5f7ff;
      min-height: 100vh;
      line-height: 1.6;
    }

    header {
      background: #151d35;
      padding: 18px 7%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 15px;
      flex-wrap: wrap;
      border-bottom: 1px solid #283653;
    }

    .logo {
      font-size: 25px;
      font-weight: bold;
      color: #70a5ff;
    }

    .logo span {
      color: white;
    }

    nav a {
      color: #d7e0f5;
      text-decoration: none;
      margin-left: 20px;
      font-size: 14px;
    }

    nav a:hover {
      color: #70a5ff;
    }

    .hero {
      text-align: center;
      padding: 55px 18px 35px;
    }

    .hero h1 {
      font-size: clamp(30px, 5vw, 48px);
      margin-bottom: 12px;
    }

    .hero h1 span {
      color: #70a5ff;
    }

    .hero p {
      color: #aab7d0;
      max-width: 650px;
      margin: auto;
    }

    .container {
      width: min(950px, 92%);
      margin: 0 auto 55px;
    }

    .panel {
      background: #151d35;
      border: 1px solid #293957;
      border-radius: 18px;
      padding: 25px;
      box-shadow: 0 12px 35px rgba(0,0,0,.2);
    }

    .panel h2 {
      margin-bottom: 15px;
      font-size: 22px;
    }

    label {
      display: block;
      margin-bottom: 10px;
      font-weight: bold;
    }

    textarea {
      width: 100%;
      min-height: 150px;
      resize: vertical;
      padding: 16px;
      border-radius: 12px;
      border: 1px solid #3a4c70;
      background: #0c1428;
      color: white;
      font-size: 15px;
      outline: none;
      font-family: inherit;
    }

    textarea:focus {
      border-color: #70a5ff;
      box-shadow: 0 0 0 3px rgba(112,165,255,.12);
    }

    .language-title {
      margin: 22px 0 12px;
      font-weight: bold;
    }

    .languages {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(125px, 1fr));
      gap: 10px;
    }

    .language {
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 11px;
      border: 1px solid #354665;
      border-radius: 9px;
      background: #101a30;
      cursor: pointer;
      font-size: 14px;
      font-weight: normal;
      margin: 0;
    }

    .language input {
      accent-color: #70a5ff;
      width: 16px;
      height: 16px;
    }

    .language:has(input:checked) {
      border-color: #70a5ff;
      background: #1b2b4b;
    }

    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 22px;
    }

    button {
      border: none;
      border-radius: 9px;
      padding: 12px 19px;
      cursor: pointer;
      font-size: 14px;
      font-weight: bold;
      transition: .2s;
    }

    button:hover {
      transform: translateY(-2px);
      filter: brightness(1.1);
    }

    button:disabled {
      opacity: .6;
      cursor: not-allowed;
      transform: none;
    }

    .primary {
      background: #3978ed;
      color: white;
    }

    .secondary {
      background: #273653;
      color: white;
      border: 1px solid #435675;
    }

    .status {
      margin-top: 18px;
      color: #aab7d0;
      font-size: 14px;
      min-height: 22px;
      overflow-wrap: anywhere;
    }

    .status.error {
      color: #ff8585;
    }

    .status.success {
      color: #66dfa0;
    }

    .results {
      margin-top: 28px;
    }

    .results-heading {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 15px;
    }

    .results-heading h2 {
      font-size: 23px;
    }

    .code-card {
      border: 1px solid #30415f;
      border-radius: 12px;
      overflow: hidden;
      margin-bottom: 18px;
      background: #0b1325;
    }

    .code-header {
      background: #1b2944;
      padding: 12px 15px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }

    .code-header h3 {
      font-size: 16px;
      color: #a9c8ff;
    }

    .code-buttons {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }

    .code-buttons button {
      padding: 8px 12px;
      font-size: 12px;
    }

    pre {
      padding: 18px;
      overflow-x: auto;
      white-space: pre;
      color: #d9e5ff;
      font-size: 13px;
      line-height: 1.65;
      font-family: Consolas, Monaco, monospace;
    }

    .about {
      margin-top: 30px;
      text-align: center;
      padding: 30px 18px;
      border-top: 1px solid #293957;
    }

    .about h2 {
      margin-bottom: 10px;
    }

    .about p {
      color: #aab7d0;
      max-width: 650px;
      margin: auto;
    }

    footer {
      background: #080d19;
      border-top: 1px solid #26334c;
      text-align: center;
      padding: 20px;
      color: #91a0ba;
      font-size: 13px;
    }

    @media (max-width: 600px) {
      header {
        padding: 15px 5%;
      }

      nav a {
        margin-left: 10px;
        font-size: 12px;
      }

      .hero {
        padding-top: 38px;
      }

      .panel {
        padding: 17px;
      }

      .actions button {
        flex: 1;
      }

      .code-header {
        align-items: flex-start;
      }
    }
  </style>
</head>

<body>

  <header>
    <div class="logo">CodeGen <span>AI</span></div>

    <nav>
      <a href="#generator">Generator</a>
      <a href="#about">About</a>
    </nav>
  </header>

  <section class="hero">
    <h1>Turn Your Ideas Into <span>Code</span></h1>
    <p>
      Describe your project in simple English and let CodeGen AI
      generate programming code for you.
    </p>
  </section>

  <main class="container" id="generator">
    <section class="panel">

      <h2>AI Code Generator</h2>

      <label for="prompt">Describe your project</label>

      <textarea
        id="prompt"
        placeholder="Example: Create a student management system with login, add student, edit student and delete student features..."
      ></textarea>

      <div class="language-title">Select programming languages</div>

      <div class="languages">

        <label class="language">
          <input type="checkbox" value="HTML" checked>
          HTML
        </label>

        <label class="language">
          <input type="checkbox" value="CSS" checked>
          CSS
        </label>

        <label class="language">
          <input type="checkbox" value="JavaScript" checked>
          JavaScript
        </label>

        <label class="language">
          <input type="checkbox" value="Python">
          Python
        </label>

        <label class="language">
          <input type="checkbox" value="Java">
          Java
        </label>

        <label class="language">
          <input type="checkbox" value="C">
          C
        </label>

        <label class="language">
          <input type="checkbox" value="C++">
          C++
        </label>

      </div>

      <div class="actions">
        <button class="primary" id="generateBtn" onclick="generateCode()">
          Generate Code
        </button>

        <button class="secondary" onclick="clearAll()">
          Clear
        </button>
      </div>

      <div id="status" class="status" role="status" aria-live="polite"></div>

      <section class="results" id="results" hidden>
        <div class="results-heading">
          <h2>Generated Code</h2>

          <div class="code-buttons">
            <button class="secondary" onclick="copyAllCode()">
              Copy All
            </button>

            <button class="secondary" onclick="downloadAllCode()">
              Download All
            </button>
          </div>
        </div>

        <div id="codeOutput"></div>
      </section>

    </section>
  </main>

  <section class="about" id="about">
    <h2>About CodeGen AI</h2>

    <p>
      CodeGen AI is an AI-powered programming assistant that helps
      students and developers turn project descriptions into code.
      Select your preferred programming language and generate code
      from your ideas.
    </p>

    <p style="margin-top:12px">
      Created by Bhajanthri Rajavardhan<br>
      1st Year CSM<br>
      G. Pulla Reddy Engineering College
    </p>
  </section>

  <footer>
    © <span id="year"></span> CodeGen AI. All rights reserved.
  </footer>

  <script>
    const promptInput = document.getElementById("prompt");
    const generateBtn = document.getElementById("generateBtn");
    const statusBox = document.getElementById("status");
    const results = document.getElementById("results");
    const codeOutput = document.getElementById("codeOutput");

    let generatedCodes = {};

    document.getElementById("year").textContent =
      new Date().getFullYear();

    function showStatus(message, type = "") {
      statusBox.textContent = message;
      statusBox.className = "status " + type;
    }

    function getSelectedLanguages() {
      return Array.from(
        document.querySelectorAll(
          '.language input[type="checkbox"]:checked'
        )
      ).map(input => input.value);
    }

    async function generateCode() {
      const prompt = promptInput.value.trim();
      const languages = getSelectedLanguages();

      if (!prompt) {
        showStatus("Please enter your project description.", "error");
        promptInput.focus();
        return;
      }

      if (languages.length === 0) {
        showStatus("Please select at least one language.", "error");
        return;
      }

      generateBtn.disabled = true;
      generateBtn.textContent = "Generating...";
      results.hidden = true;
      codeOutput.innerHTML = "";
      generatedCodes = {};

      showStatus("CodeGen AI is generating your code. Please wait...");

      try {
        const response = await fetch("/api/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            prompt,
            languages
          })
        });

        let data;

        try {
          data = await response.json();
        } catch {
          throw new Error("Invalid response from server.");
        }

        if (!response.ok) {
          throw new Error(
            data.details || data.error || "Code generation failed."
          );
        }

        if (
          !data.codes ||
          typeof data.codes !== "object" ||
          Object.keys(data.codes).length === 0
        ) {
          throw new Error("No code was generated. Please try again.");
        }

        generatedCodes = data.codes;
        displayGeneratedCode(generatedCodes);

        results.hidden = false;
        showStatus("Code generated successfully!", "success");

      } catch (error) {
        console.error("Code generation error:", error);

        showStatus(
          error.message || "Something went wrong. Please try again.",
          "error"
        );

      } finally {
        generateBtn.disabled = false;
        generateBtn.textContent = "Generate Code";
      }
    }

    function displayGeneratedCode(codes) {
      codeOutput.innerHTML = "";

      Object.entries(codes).forEach(([language, code], index) => {
        const card = document.createElement("section");
        card.className = "code-card";

        const header = document.createElement("div");
        header.className = "code-header";

        const heading = document.createElement("h3");
        heading.textContent = language + " Code";

        const buttons = document.createElement("div");
        buttons.className = "code-buttons";

        const copyButton = document.createElement("button");
        copyButton.className = "secondary";
        copyButton.textContent = "Copy";

        copyButton.addEventListener("click", () => {
          copyText(code, copyButton);
        });

        const downloadButton = document.createElement("button");
        downloadButton.className = "secondary";
        downloadButton.textContent = "Download";

        downloadButton.addEventListener("click", () => {
          downloadCode(language, code);
        });

        buttons.append(copyButton, downloadButton);
        header.append(heading, buttons);

        const pre = document.createElement("pre");
        const codeElement = document.createElement("code");

        codeElement.textContent = code;
        pre.appendChild(codeElement);

        card.append(header, pre);
        codeOutput.appendChild(card);
      });
    }

    async function copyText(text, button) {
      try {
        await navigator.clipboard.writeText(text);

        const original = button.textContent;
        button.textContent = "Copied!";

        setTimeout(() => {
          button.textContent = original;
        }, 1500);

      } catch (error) {
        showStatus(
          "Copy failed. Please select and copy the code manually.",
          "error"
        );
      }
    }

    function copyAllCode() {
      const combined = Object.entries(generatedCodes)
        .map(([language, code]) =>
          "===== " + language + " =====\n\n" + code
        )
        .join("\n\n");

      if (!combined) {
        showStatus("No generated code available.", "error");
        return;
      }

      copyText(combined, {
        textContent: "Copy All",
        set textContent(value) {
          const button = document.querySelector(
            ".results-heading button"
          );
          if (button) button.textContent = value;
        }
      });
    }

    function getExtension(language) {
      const extensions = {
        HTML: "html",
        CSS: "css",
        JavaScript: "js",
        Python: "py",
        Java: "java",
        C: "c",
        "C++": "cpp"
      };

      return extensions[language] || "txt";
    }

    function downloadCode(language, code) {
      const extension = getExtension(language);
      const blob = new Blob([code], {
        type: "text/plain;charset=utf-8"
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = "codegen-" +
        language.toLowerCase().replace(/\+/g, "p") +
        "." + extension;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);
    }

    function downloadAllCode() {
      const entries = Object.entries(generatedCodes);

      if (!entries.length) {
        showStatus("No generated code available.", "error");
        return;
      }

      entries.forEach(([language, code]) => {
        downloadCode(language, code);
      });
    }

    function clearAll() {
      promptInput.value = "";

      document.querySelectorAll(
        '.language input[type="checkbox"]'
      ).forEach(input => {
        input.checked = ["HTML", "CSS", "JavaScript"].includes(
          input.value
        );
      });

      generatedCodes = {};
      codeOutput.innerHTML = "";
      results.hidden = true;

      showStatus("");
    }
  </script>

</body>
</html>
