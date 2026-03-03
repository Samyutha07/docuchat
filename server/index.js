const express = require("express");
const cors = require("cors");
const multer = require("multer");
const dotenv = require("dotenv");
const Groq = require("groq-sdk");

dotenv.config();

const pdfParseModule = require("pdf-parse");
const pdfParse = pdfParseModule.default || pdfParseModule;

const app = express();
const upload = multer({ storage: multer.memoryStorage() });
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

app.use(cors({
  origin: "*"
}));
app.use(express.json());

let documentText = "";

app.post("/upload", upload.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "No file uploaded" });
    if (req.file.mimetype !== "application/pdf") {
      return res.status(400).json({ message: "Only PDF files are supported" });
    }

    const data = await pdfParse(req.file.buffer);
    documentText = data.text;

    if (!documentText || documentText.trim().length === 0) {
      return res.status(400).json({ message: "Could not extract text from this PDF. Try a different file." });
    }

    res.json({
      message: "PDF uploaded successfully",
      pages: data.numpages,
      characters: documentText.length,
      preview: documentText.substring(0, 200),
    });
  } catch (err) {
    console.error("Upload error:", err);
    res.status(500).json({ message: err.message || "Error processing PDF" });
  }
});

app.post("/ask", async (req, res) => {
  try {
    const { question } = req.body;

    if (!question || question.trim().length === 0) {
      return res.status(400).json({ message: "Please provide a question" });
    }
    if (!documentText) {
      return res.status(400).json({ message: "No document uploaded yet. Please upload a PDF first." });
    }

    const context = documentText.substring(0, 10000);

    const completion = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: `You are a helpful assistant that answers questions based only on the provided document. If the answer is not in the document, say "I couldn't find that information in the document." Be concise and helpful.\n\nDocument content:\n${context}`,
        },
        {
          role: "user",
          content: question,
        },
      ],
      max_tokens: 1024,
    });

    const answer = completion.choices[0].message.content;
    res.json({ answer });
  } catch (err) {
    console.error("Ask error:", err);
    res.status(500).json({ message: err.message || "Error getting answer from AI" });
  }
});

app.delete("/document", (req, res) => {
  documentText = "";
  res.json({ message: "Document cleared" });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));