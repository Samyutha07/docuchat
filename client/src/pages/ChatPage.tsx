import { useState, useRef, useEffect } from "react";
import { Box, Typography, Paper, TextField, Button, Alert, CircularProgress, Avatar, Chip, IconButton, Tooltip, Drawer, List, ListItem, ListItemText, Divider } from "@mui/material";
import SendIcon from "@mui/icons-material/Send";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import PersonIcon from "@mui/icons-material/Person";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import HistoryIcon from "@mui/icons-material/History";
import CheckIcon from "@mui/icons-material/Check";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";

interface Message {
  role: "user" | "ai";
  content: string;
  timestamp: Date;
  followUps?: string[];
}

const SAMPLE_QUESTIONS = [
  "Summarize this document",
  "What are the key findings?",
  "What is the main argument?",
  "List the most important points",
];

const BASE_URL = import.meta.env.VITE_API_URL ?? "";

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (question: string) => {
    if (!question.trim() || loading) return;

    const userMessage: Message = { role: "user", content: question, timestamp: new Date() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`${BASE_URL}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to get answer");

      // Generate follow-up suggestions based on the question
      const followUps = generateFollowUps(question);

      const aiMessage: Message = { role: "ai", content: data.answer, timestamp: new Date(), followUps };
      setMessages((prev) => [...prev, aiMessage]);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const generateFollowUps = (question: string): string[] => {
    const q = question.toLowerCase();
    if (q.includes("summar")) return ["What are the key arguments?", "What evidence supports this?", "What are the conclusions?"];
    if (q.includes("key") || q.includes("important")) return ["Can you explain the first point in more detail?", "What is the least important point?", "How are these points connected?"];
    if (q.includes("argument") || q.includes("claim")) return ["What evidence supports this argument?", "Are there counterarguments mentioned?", "How strong is this argument?"];
    return ["Can you elaborate on that?", "What are the implications of this?", "Is there more detail on this topic?"];
  };

  const handleCopy = (content: string, idx: number) => {
    navigator.clipboard.writeText(content);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const userMessages = messages.filter((m) => m.role === "user");

  return (
    <Box sx={{ display: "flex", gap: 3 }}>
      {/* Main chat area */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3 }}>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 700, fontFamily: "monospace", color: "primary.main" }}>
              // chat
            </Typography>
            <Typography color="text.secondary" variant="body2">Ask anything about your document</Typography>
          </Box>
          <Box sx={{ display: "flex", gap: 1 }}>
            <Tooltip title="View chat history">
              <IconButton onClick={() => setHistoryOpen(true)} sx={{ color: "text.secondary" }}>
                <HistoryIcon />
              </IconButton>
            </Tooltip>
            <Button variant="outlined" size="small" onClick={() => navigate("/")} sx={{ fontFamily: "monospace", fontSize: "0.75rem" }}>
              ← upload
            </Button>
          </Box>
        </Box>

        {messages.length === 0 && (
          <Paper elevation={0} sx={{ p: 3, mb: 3, border: "1px solid", borderColor: "divider", borderRadius: 2, bgcolor: "background.paper" }}>
            <Typography variant="caption" sx={{ fontFamily: "monospace", color: "primary.main", display: "block", mb: 1.5 }}>
              // suggested queries
            </Typography>
            <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
              {SAMPLE_QUESTIONS.map((q) => (
                <Chip key={q} label={q} onClick={() => sendMessage(q)} sx={{ cursor: "pointer", fontFamily: "monospace", fontSize: "0.75rem" }} variant="outlined" size="small" />
              ))}
            </Box>
          </Paper>
        )}

        <Paper elevation={0} sx={{ border: "1px solid", borderColor: "divider", borderRadius: 2, mb: 2, minHeight: 420, maxHeight: 480, overflow: "auto", p: 2, bgcolor: "background.paper" }}>
          {messages.length === 0 ? (
            <Box sx={{ display: "flex", alignItems: "center", justifyContent: "center", height: 380 }}>
              <Typography color="text.disabled" align="center" sx={{ fontFamily: "monospace", fontSize: "0.85rem" }}>
                waiting for input...
              </Typography>
            </Box>
          ) : (
            messages.map((msg, i) => (
              <Box key={i} sx={{ display: "flex", gap: 2, mb: 3, flexDirection: msg.role === "user" ? "row-reverse" : "row" }}>
                <Avatar sx={{ bgcolor: msg.role === "user" ? "primary.main" : "#1c2128", width: 32, height: 32, flexShrink: 0, border: "1px solid", borderColor: msg.role === "user" ? "primary.main" : "divider" }}>
                  {msg.role === "user" ? <PersonIcon sx={{ fontSize: 16 }} /> : <SmartToyIcon sx={{ fontSize: 16, color: "primary.main" }} />}
                </Avatar>
                <Box sx={{ maxWidth: "82%" }}>
                  <Paper elevation={0} sx={{
                    p: 2, borderRadius: 2,
                    bgcolor: msg.role === "user" ? "primary.main" : "#1c2128",
                    color: msg.role === "user" ? "#fff" : "text.primary",
                    border: "1px solid", borderColor: msg.role === "user" ? "primary.main" : "divider",
                    position: "relative",
                  }}>
                    {msg.role === "ai" && (
                      <Tooltip title={copiedIdx === i ? "Copied!" : "Copy"}>
                        <IconButton size="small" onClick={() => handleCopy(msg.content, i)}
                          sx={{ position: "absolute", top: 6, right: 6, color: "text.disabled", "&:hover": { color: "primary.main" } }}>
                          {copiedIdx === i ? <CheckIcon sx={{ fontSize: 14 }} /> : <ContentCopyIcon sx={{ fontSize: 14 }} />}
                        </IconButton>
                      </Tooltip>
                    )}
                    {msg.role === "ai" ? (
                      <Box sx={{
                        pr: 3,
                        "& p": { margin: "0 0 8px 0", fontSize: "0.875rem", fontFamily: "monospace" },
                        "& ul, & ol": { margin: "0 0 8px 0", paddingLeft: "20px", fontSize: "0.875rem" },
                        "& li": { marginBottom: "4px", fontFamily: "monospace", fontSize: "0.85rem" },
                        "& strong": { fontWeight: 700, color: "primary.main" },
                        "& h1, & h2, & h3": { margin: "8px 0 4px 0", fontSize: "1rem", fontWeight: 700, color: "primary.main" },
                      }}>
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </Box>
                    ) : (
                      <Typography variant="body2" sx={{ fontFamily: "monospace", fontSize: "0.85rem" }}>{msg.content}</Typography>
                    )}
                  </Paper>

                  <Typography variant="caption" color="text.disabled" sx={{ mt: 0.5, display: "block", fontFamily: "monospace", fontSize: "0.7rem", textAlign: msg.role === "user" ? "right" : "left" }}>
                    {msg.timestamp.toLocaleTimeString()}
                  </Typography>

                  {/* Follow-up suggestions */}
                  {msg.role === "ai" && msg.followUps && i === messages.length - 1 && !loading && (
                    <Box sx={{ mt: 1.5, display: "flex", gap: 1, flexWrap: "wrap" }}>
                      {msg.followUps.map((fq) => (
                        <Chip key={fq} label={fq} size="small" onClick={() => sendMessage(fq)}
                          sx={{ cursor: "pointer", fontFamily: "monospace", fontSize: "0.7rem", bgcolor: "action.hover" }} variant="outlined" />
                      ))}
                    </Box>
                  )}
                </Box>
              </Box>
            ))
          )}
          {loading && (
            <Box sx={{ display: "flex", gap: 2, mb: 3 }}>
              <Avatar sx={{ bgcolor: "#1c2128", width: 32, height: 32, border: "1px solid", borderColor: "divider" }}>
                <SmartToyIcon sx={{ fontSize: 16, color: "primary.main" }} />
              </Avatar>
              <Paper elevation={0} sx={{ p: 2, borderRadius: 2, bgcolor: "#1c2128", border: "1px solid", borderColor: "divider", display: "flex", alignItems: "center", gap: 1 }}>
                <CircularProgress size={14} color="primary" />
                <Typography variant="body2" sx={{ fontFamily: "monospace", fontSize: "0.8rem", color: "text.secondary" }}>thinking...</Typography>
              </Paper>
            </Box>
          )}
          <div ref={messagesEndRef} />
        </Paper>

        {error && <Alert severity="error" sx={{ mb: 2, fontFamily: "monospace", fontSize: "0.8rem" }}>{error}</Alert>}

        <Box sx={{ display: "flex", gap: 1 }}>
          <TextField fullWidth multiline maxRows={4}
            placeholder="ask anything about your document... (enter to send)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={loading}
            sx={{ "& input, & textarea": { fontFamily: "monospace", fontSize: "0.875rem" } }}
          />
          <Button variant="contained" onClick={() => sendMessage(input)} disabled={loading || !input.trim()} sx={{ px: 3, minWidth: 52 }}>
            <SendIcon fontSize="small" />
          </Button>
        </Box>
        <Typography variant="caption" color="text.disabled" sx={{ mt: 1, display: "block", fontFamily: "monospace", fontSize: "0.7rem" }}>
          enter to send · shift+enter for new line
        </Typography>
      </Box>

      {/* History Drawer */}
      <Drawer anchor="right" open={historyOpen} onClose={() => setHistoryOpen(false)}>
        <Box sx={{ width: 300, p: 2, bgcolor: "background.default", height: "100%" }}>
          <Typography variant="h6" sx={{ fontFamily: "monospace", color: "primary.main", mb: 2 }}>// history</Typography>
          {userMessages.length === 0 ? (
            <Typography color="text.disabled" sx={{ fontFamily: "monospace", fontSize: "0.8rem" }}>no questions yet</Typography>
          ) : (
            <List dense>
              {userMessages.map((msg, i) => (
                <Box key={i}>
                  <ListItem  onClick={() => { sendMessage(msg.content); setHistoryOpen(false); }}
                    sx={{ borderRadius: 1, "&:hover": { bgcolor: "action.hover" } }}>
                    <ListItemText
                      primary={msg.content}
                      secondary={msg.timestamp.toLocaleTimeString()}
                      primaryTypographyProps={{ sx: { fontFamily: "monospace", fontSize: "0.8rem" }, noWrap: true }}
                      secondaryTypographyProps={{ sx: { fontFamily: "monospace", fontSize: "0.7rem" } }}
                    />
                  </ListItem>
                  <Divider sx={{ opacity: 0.3 }} />
                </Box>
              ))}
            </List>
          )}
        </Box>
      </Drawer>
    </Box>
  );
}