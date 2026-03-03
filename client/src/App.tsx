import { useState, useMemo, createContext, useContext } from "react";
import { AppBar, Toolbar, Typography, Container, Box, Button, IconButton, CssBaseline } from "@mui/material";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import UploadPage from "./pages/UploadPage";
import ChatPage from "./pages/ChatPage";
import FlashcardsPage from "./pages/FlashcardsPage";

const ColorModeContext = createContext({ toggleColorMode: () => {} });

const navLinks = [
  { label: "Upload", to: "/" },
  { label: "Chat", to: "/chat" },
  { label: "Flashcards", to: "/flashcards" },
];

function NavBar() {
  const location = useLocation();
  const { toggleColorMode } = useContext(ColorModeContext);
  const [mode, setMode] = useState<"light" | "dark">("dark");

  const handleToggle = () => {
    setMode((prev) => (prev === "light" ? "dark" : "light"));
    toggleColorMode();
  };

  return (
    <AppBar position="static" elevation={0} sx={{ backgroundColor: "#010409", borderBottom: "1px solid #30363d" }}>
      <Toolbar sx={{ display: "flex", justifyContent: "space-between" }}>
        <Typography variant="h6" component={Link} to="/"
          sx={{ fontWeight: 700, color: "#58a6ff", textDecoration: "none", fontFamily: "'JetBrains Mono', monospace", letterSpacing: "-0.5px" }}>
          &gt; DocuChat_
        </Typography>
        <Box sx={{ display: "flex", alignItems: "center" }}>
          {navLinks.map((link) => (
            <Button key={link.to} component={Link} to={link.to}
              sx={{
                color: location.pathname === link.to ? "#58a6ff" : "#8b949e",
                fontWeight: location.pathname === link.to ? 700 : 400,
                borderBottom: location.pathname === link.to ? "2px solid #58a6ff" : "2px solid transparent",
                borderRadius: 0, mx: 0.5, fontFamily: "monospace", fontSize: "0.85rem",
              }}>
              {link.label}
            </Button>
          ))}
          <IconButton onClick={handleToggle} sx={{ color: "#8b949e", ml: 1 }}>
            {mode === "dark" ? <LightModeIcon fontSize="small" /> : <DarkModeIcon fontSize="small" />}
          </IconButton>
        </Box>
      </Toolbar>
    </AppBar>
  );
}

function AppContent() {
  return (
    <BrowserRouter>
      <Box sx={{ minHeight: "100vh", backgroundColor: "background.default" }}>
        <NavBar />
        <Container maxWidth="lg" sx={{ mt: 5, pb: 8 }}>
          <Routes>
            <Route path="/" element={<UploadPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/flashcards" element={<FlashcardsPage />} />
          </Routes>
        </Container>
      </Box>
    </BrowserRouter>
  );
}

export default function App() {
  const [mode, setMode] = useState<"light" | "dark">("dark");

  const colorMode = useMemo(() => ({
    toggleColorMode: () => setMode((prev) => (prev === "light" ? "dark" : "light")),
  }), []);

  const theme = useMemo(() => createTheme({
    palette: {
      mode,
      primary: { main: "#58a6ff" },
      secondary: { main: "#3fb950" },
      ...(mode === "dark"
        ? { background: { default: "#0d1117", paper: "#161b22" } }
        : { background: { default: "#ffffff", paper: "#f6f8fa" } }),
    },
    typography: {
      fontFamily: "'Inter', 'Segoe UI', sans-serif",
    },
  }), [mode]);

  return (
    <ColorModeContext.Provider value={colorMode}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <AppContent />
      </ThemeProvider>
    </ColorModeContext.Provider>
  );
}