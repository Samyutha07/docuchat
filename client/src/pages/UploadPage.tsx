import { Box, Typography, Paper, Button, Alert, LinearProgress, Chip } from "@mui/material";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

type UploadStatus = "idle" | "uploading" | "success" | "error";

interface UploadResult {
  message: string;
  pages: number;
  characters: number;
  preview: string;
}

const BASE_URL = import.meta.env.VITE_API_URL ?? "";

export default function UploadPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [result, setResult] = useState<UploadResult | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState("");

  const handleFile = async (file: File) => {
    if (file.type !== "application/pdf") {
      setStatus("error");
      setErrorMsg("Only PDF files are supported.");
      return;
    }
    setFileName(file.name);
    setStatus("uploading");
    setResult(null);
    setErrorMsg("");

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch(`${BASE_URL}/upload`, { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Upload failed");
      setResult(data);
      setStatus("success");
    } catch (err: unknown) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Upload failed");
    }
  };

  const handleBrowseClick = () => fileInputRef.current?.click();
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    e.target.value = "";
  };
  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
  const handleDragLeave = () => setIsDragging(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleClear = async () => {
    await fetch(`${BASE_URL}/document`, { method: "DELETE" });
    setStatus("idle");
    setResult(null);
    setFileName("");
  };

  return (
    <Box sx={{ maxWidth: 700, mx: "auto" }}>
      <Box sx={{ mb: 5 }}>
        <Typography variant="h3" sx={{ fontWeight: 800, mb: 1, fontFamily: "monospace", color: "primary.main" }}>
          DocuChat
        </Typography>
        <Typography color="text.secondary" sx={{ fontSize: "1.1rem" }}>
          Upload a PDF. Ask it anything.
        </Typography>
      </Box>

      {status === "success" && result ? (
        <Paper elevation={0} sx={{ p: 4, border: "1px solid", borderColor: "secondary.main", borderRadius: 2, mb: 3, bgcolor: "background.paper" }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 3 }}>
            <CheckCircleIcon color="success" />
            <Typography variant="h6" sx={{ fontWeight: 700 }}>Document ready</Typography>
          </Box>

          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", mb: 3 }}>
            <Chip label={fileName} size="small" sx={{ fontFamily: "monospace", bgcolor: "action.selected" }} />
            <Chip label={`${result.pages} pages`} size="small" color="primary" variant="outlined" />
            <Chip label={`${result.characters.toLocaleString()} chars`} size="small" color="secondary" variant="outlined" />
          </Box>

          <Box sx={{ p: 2, bgcolor: "action.hover", borderRadius: 1, mb: 3, border: "1px solid", borderColor: "divider" }}>
            <Typography variant="caption" sx={{ fontFamily: "monospace", color: "primary.main", display: "block", mb: 0.5 }}>
              // preview
            </Typography>
            <Typography variant="body2" sx={{ fontFamily: "monospace", color: "text.secondary", fontSize: "0.75rem" }}>
              {result.preview}...
            </Typography>
          </Box>

          <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap" }}>
            <Button variant="contained" size="large" onClick={() => navigate("/chat")} sx={{ fontWeight: 700 }}>
              Start chatting →
            </Button>
            <Button variant="outlined" onClick={() => navigate("/flashcards")}>
              Generate flashcards
            </Button>
            <Button variant="text" color="inherit" onClick={handleClear} sx={{ color: "text.secondary" }}>
              Upload different PDF
            </Button>
          </Box>
        </Paper>
      ) : (
        <>
          <Paper elevation={0} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
            sx={{
              p: 8, border: "2px dashed", borderColor: isDragging ? "primary.main" : "divider",
              bgcolor: isDragging ? "action.selected" : "background.paper",
              textAlign: "center", borderRadius: 2, transition: "all 0.2s ease", cursor: "pointer",
            }}
            onClick={handleBrowseClick}>
            <UploadFileIcon sx={{ fontSize: 48, mb: 2, color: isDragging ? "primary.main" : "text.disabled" }} />
            <Typography variant="h6" sx={{ mb: 1, fontWeight: 600 }}>
              {isDragging ? "Drop it here" : "Drop your PDF here"}
            </Typography>
            <Typography color="text.secondary" sx={{ mb: 3, fontSize: "0.9rem" }}>or click to browse your files</Typography>
            <Button variant="outlined" color="primary" onClick={(e) => { e.stopPropagation(); handleBrowseClick(); }}
              disabled={status === "uploading"} sx={{ fontFamily: "monospace" }}>
              browse_file()
            </Button>
            <input type="file" hidden ref={fileInputRef} accept=".pdf" onChange={handleFileChange} />
          </Paper>

          {status === "uploading" && (
            <Box sx={{ mt: 3 }}>
              <LinearProgress color="primary" />
              <Typography sx={{ mt: 1, fontFamily: "monospace", fontSize: "0.8rem" }} color="text.secondary" align="center">
                parsing document...
              </Typography>
            </Box>
          )}
          {status === "error" && <Alert severity="error" sx={{ mt: 3 }}>{errorMsg}</Alert>}
        </>
      )}
    </Box>
  );
}