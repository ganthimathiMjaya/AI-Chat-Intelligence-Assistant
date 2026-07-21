const fs = require("fs");
const pdfParse = require("pdf-parse");

async function extractText(filePath, mimetype) {
  if (mimetype === "application/pdf") {
    const buffer = fs.readFileSync(filePath);
    const parsed = await pdfParse(buffer);
    return parsed.text;
  }

  return fs.readFileSync(filePath, "utf-8");
}

module.exports = { extractText };
