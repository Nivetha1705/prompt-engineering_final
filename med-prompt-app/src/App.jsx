import { useState, useEffect } from "react";
import axios from "axios";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";

function App() {
  const [question, setQuestion] = useState("");
  const [type, setType] = useState("cot");
  const [loading, setLoading] = useState(false);
  const [theme, setTheme] = useState("dark");
  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Load saved chats
  useEffect(() => {
    const saved = localStorage.getItem("biomed_chats_v2");
    if (saved) setChats(JSON.parse(saved));
  }, []);

  // Save chats
  useEffect(() => {
    localStorage.setItem("biomed_chats_v2", JSON.stringify(chats));
  }, [chats]);

  // Active chat
  const activeChat = chats.find((c) => c.id === activeChatId);

  // Create a new chat
  const handleNewChat = () => {
    const newChat = {
      id: Date.now(),
      title: `Chat ${chats.length + 1}`,
      createdAt: new Date().toLocaleString(),
      messages: [],
    };
    setChats([newChat, ...chats]);
    setActiveChatId(newChat.id);
    setQuestion("");
  };

  // Send question to backend
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!question.trim()) return;

    if (!activeChatId) {
      handleNewChat();
    }

    setLoading(true);

    try {
      const res = await axios.post("http://localhost:3030/chat", {
        prompt: question,
        type,
      });
      const response = res.data.text || "⚠️ No response from backend";

      setChats((prev) =>
        prev.map((chat) =>
          chat.id === (activeChatId || prev[0].id)
            ? {
                ...chat,
                messages: [...chat.messages, { question, answer: response }],
              }
            : chat
        )
      );

      setQuestion("");
    } catch (err) {
      console.error("Frontend error:", err);
      alert("Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Select chat from sidebar
  const handleSelectChat = (chat) => {
    setActiveChatId(chat.id);
    setIsSidebarOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-b from-gray-950 via-gray-900 to-black text-gray-100 transition-all duration-500 relative">
      {/* Sidebar */}
      <Sidebar
        chats={chats}
        onSelect={handleSelectChat}
        activeChatId={activeChatId}
        onNewChat={handleNewChat}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
      />

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <Navbar
          theme={theme}
          setTheme={setTheme}
          onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        />

        <main className="flex flex-col items-center justify-start pt-24 px-6 pb-10">
          {/* Chat messages */}
          {activeChat && activeChat.messages.length > 0 ? (
            <div className="w-full max-w-3xl space-y-6 mb-10">
              {activeChat.messages.map((msg, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="bg-gray-800/70 border border-gray-700 rounded-2xl shadow-lg p-4"
                >
                  <p className="text-blue-400 font-semibold mb-2">
                    Q: {msg.question}
                  </p>
                  <pre className="whitespace-pre-wrap text-sm text-gray-200">
                    {msg.answer}
                  </pre>
                </motion.div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 mt-8">
              {activeChatId
                ? "No messages yet. Ask your first question!"
                : "Start a new chat from the sidebar."}
            </p>
          )}

          {/* Input Form */}
          <motion.form
            onSubmit={handleSubmit}
            className="w-full max-w-2xl bg-gray-800/70 backdrop-blur-md border border-gray-700 rounded-2xl shadow-lg p-6 space-y-4"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <input
              type="text"
              placeholder="Ask your biomedical question..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              className="w-full p-3 rounded-lg border border-gray-700 bg-gray-900 text-gray-100 focus:ring-2 focus:ring-blue-500 outline-none"
            />

            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="p-3 rounded-lg w-full border border-gray-700 bg-gray-900 text-gray-100"
            >
              <option value="cot">🧩 Chain of Thought (CoT)</option>
              <option value="tot">🌿 Tree of Thought (ToT)</option>
            </select>

            <button
              type="submit"
              disabled={loading}
              className="w-full px-4 py-2 flex justify-center items-center bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white rounded-lg font-semibold transition-all duration-300 shadow-lg hover:shadow-cyan-500/30"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Ask Question"}
            </button>
          </motion.form>
        </main>

        <footer className="mt-auto text-center py-4 text-sm text-gray-500">
          © 2025 Biomedical AI  
        </footer>
      </div>
    </div>
  );
}

export default App;
