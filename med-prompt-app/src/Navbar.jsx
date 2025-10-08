import { useEffect } from "react";
import { Menu, Moon, Sun, Monitor } from "lucide-react";

function Navbar({ theme, setTheme, onToggleSidebar }) {
  useEffect(() => {
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (theme === "dark" || (theme === "system" && systemDark)) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  return (
    <nav className="fixed top-0 left-0 right-0 bg-gray-900/80 backdrop-blur-md border-b border-gray-700 shadow-md z-40">
      <div className="max-w-6xl mx-auto px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-3">
          <button
            onClick={onToggleSidebar}
            className="p-2 rounded-lg hover:bg-gray-700 text-gray-300 transition"
          >
            <Menu className="w-6 h-6" />
          </button>

          <h1 className="text-2xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400 select-none">
            🧬 Biomedical Assistant
          </h1>
        </div>


      </div>
    </nav>
  );
}

export default Navbar;
