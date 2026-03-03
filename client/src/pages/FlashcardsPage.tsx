import { useState } from "react";
import { Box, Typography, Paper, Button, CircularProgress, Alert, Chip, LinearProgress } from "@mui/material";
import FlipIcon from "@mui/icons-material/Flip";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import NavigateBeforeIcon from "@mui/icons-material/NavigateBefore";
import RefreshIcon from "@mui/icons-material/Refresh";
import { useNavigate } from "react-router-dom";

interface Flashcard {
  question: string;
  answer: string;
}

const BASE_URL = import.meta.env.VITE_API_URL ?? "";

export default function FlashcardsPage() {
  const [cards, setCards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState<Set<number>>(new Set());
  const navigate = useNavigate();

  const generateFlashcards = async () => {
    setLoading(true);
    setError("");
    setCards([]);
    setCurrentIdx(0);
    setFlipped(false);
    setKnown(new Set());

    try {
      const res = await fetch(`${BASE_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: `Generate exactly 8 flashcards from this document. Return ONLY a JSON array, no other text, no markdown, no backticks. Format: [{"question": "...", "answer": "..."}]. Make questions test understanding of key concepts.`,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to generate flashcards");

      // Parse the JSON from AI response
      const text = data.answer.trim();
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (!jsonMatch) throw new Error("Could not parse flashcards from AI response. Try again.");
      const parsed: Flashcard[] = JSON.parse(jsonMatch[0]);
      if (!Array.isArray(parsed) || parsed.length === 0) throw new Error("No flashcards generated. Try again.");
      setCards(parsed);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to generate flashcards");
    } finally {
      setLoading(false);
    }
  };

  const handleNext = () => {
    setFlipped(false);
    setTimeout(() => setCurrentIdx((i) => Math.min(i + 1, cards.length - 1)), 150);
  };

  const handlePrev = () => {
    setFlipped(false);
    setTimeout(() => setCurrentIdx((i) => Math.max(i - 1, 0)), 150);
  };

  const markKnown = () => {
    setKnown((prev) => new Set([...prev, currentIdx]));
    if (currentIdx < cards.length - 1) handleNext();
  };

  const current = cards[currentIdx];
  const progress = cards.length > 0 ? ((currentIdx + 1) / cards.length) * 100 : 0;

  return (
    <Box sx={{ maxWidth: 700, mx: "auto" }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 4 }}>
        <Box>
          <Typography variant="h5" sx={{ fontWeight: 700, fontFamily: "monospace", color: "primary.main" }}>
            // flashcards
          </Typography>
          <Typography color="text.secondary" variant="body2">Test your knowledge from the document</Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 1 }}>
          <Button variant="outlined" size="small" onClick={() => navigate("/chat")} sx={{ fontFamily: "monospace", fontSize: "0.75rem" }}>
            ← chat
          </Button>
          <Button variant="outlined" size="small" onClick={() => navigate("/")} sx={{ fontFamily: "monospace", fontSize: "0.75rem" }}>
            upload
          </Button>
        </Box>
      </Box>

      {cards.length === 0 && !loading && (
        <Paper elevation={0} sx={{ p: 5, border: "1px solid", borderColor: "divider", borderRadius: 2, textAlign: "center", bgcolor: "background.paper" }}>
          <Typography sx={{ fontFamily: "monospace", fontSize: "2rem", mb: 2 }}>🃏</Typography>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>Generate flashcards</Typography>
          <Typography color="text.secondary" sx={{ mb: 3, fontSize: "0.9rem" }}>
            AI will read your document and create 8 flashcards to test your knowledge.
          </Typography>
          <Button variant="contained" onClick={generateFlashcards} size="large" sx={{ fontFamily: "monospace" }}>
            generate_cards()
          </Button>
        </Paper>
      )}

      {loading && (
        <Paper elevation={0} sx={{ p: 5, border: "1px solid", borderColor: "divider", borderRadius: 2, textAlign: "center", bgcolor: "background.paper" }}>
          <CircularProgress color="primary" sx={{ mb: 2 }} />
          <Typography sx={{ fontFamily: "monospace", fontSize: "0.85rem", color: "text.secondary" }}>
            reading document and generating cards...
          </Typography>
        </Paper>
      )}

      {error && <Alert severity="error" sx={{ mb: 3, fontFamily: "monospace", fontSize: "0.8rem" }}>{error}</Alert>}

      {cards.length > 0 && current && (
        <>
          {/* Progress */}
          <Box sx={{ mb: 3 }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", mb: 1 }}>
              <Typography variant="caption" sx={{ fontFamily: "monospace", color: "text.secondary" }}>
                card {currentIdx + 1} of {cards.length}
              </Typography>
              <Typography variant="caption" sx={{ fontFamily: "monospace", color: "secondary.main" }}>
                {known.size} known
              </Typography>
            </Box>
            <LinearProgress variant="determinate" value={progress} color="primary" sx={{ borderRadius: 1, height: 4 }} />
          </Box>

          {/* Flashcard */}
          <Paper elevation={0} onClick={() => setFlipped(!flipped)}
            sx={{
              p: 5, border: "2px solid", borderColor: flipped ? "secondary.main" : "primary.main",
              borderRadius: 2, textAlign: "center", cursor: "pointer", minHeight: 260,
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              bgcolor: "background.paper", transition: "border-color 0.2s ease",
              "&:hover": { bgcolor: "action.hover" },
            }}>
            <Chip
              label={flipped ? "answer" : "question"}
              size="small"
              color={flipped ? "secondary" : "primary"}
              sx={{ fontFamily: "monospace", mb: 3, fontSize: "0.7rem" }}
            />
            <Typography variant="h6" sx={{ fontFamily: "monospace", lineHeight: 1.6, fontWeight: flipped ? 400 : 600 }}>
              {flipped ? current.answer : current.question}
            </Typography>
            <Typography variant="caption" sx={{ mt: 3, color: "text.disabled", fontFamily: "monospace", fontSize: "0.7rem" }}>
              click to {flipped ? "see question" : "reveal answer"}
            </Typography>
          </Paper>

          {/* Controls */}
          <Box sx={{ display: "flex", gap: 1, mt: 2, justifyContent: "center", flexWrap: "wrap" }}>
            <Button variant="outlined" onClick={handlePrev} disabled={currentIdx === 0} startIcon={<NavigateBeforeIcon />} sx={{ fontFamily: "monospace", fontSize: "0.75rem" }}>
              prev
            </Button>
            <Button variant="outlined" color="secondary" onClick={markKnown}
              disabled={known.has(currentIdx)}
              sx={{ fontFamily: "monospace", fontSize: "0.75rem" }}>
              {known.has(currentIdx) ? "✓ known" : "mark known"}
            </Button>
            <Button variant="outlined" onClick={handleNext} disabled={currentIdx === cards.length - 1} endIcon={<NavigateNextIcon />} sx={{ fontFamily: "monospace", fontSize: "0.75rem" }}>
              next
            </Button>
            <Button variant="text" onClick={generateFlashcards} startIcon={<RefreshIcon />} sx={{ fontFamily: "monospace", fontSize: "0.75rem", color: "text.secondary" }}>
              regenerate
            </Button>
          </Box>

          {/* Flip hint */}
          <Box sx={{ mt: 2, textAlign: "center" }}>
            <Button size="small" startIcon={<FlipIcon />} onClick={() => setFlipped(!flipped)} sx={{ color: "text.disabled", fontFamily: "monospace", fontSize: "0.7rem" }}>
              flip card
            </Button>
          </Box>
        </>
      )}
    </Box>
  );
}