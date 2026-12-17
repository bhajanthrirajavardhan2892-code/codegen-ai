
exports.handler = async function (event) {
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

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      codes: {
        HTML: "<h1>Hello World!</h1>"
      }
    })
  };
};
