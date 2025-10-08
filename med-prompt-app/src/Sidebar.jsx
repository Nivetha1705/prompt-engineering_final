import { motion } from "framer-motion";
import { MessageSquare, X, PlusCircle } from "lucide-react";

function Sidebar({
  chats = [],
  onSelect,
  activeChatId,
  onNewChat,
  isOpen,
  onClose,
}) {
  return (
    <motion.div
      initial={{ x: -300 }}
      animate={{ x: isOpen ? 0 : -300 }}
      transition={{ duration: 0.4 }}
      className="fixed top-0 left-0 h-screen w-72 bg-gray-900 border-r border-gray-800 p-5 flex flex-col overflow-y-auto z-50 shadow-lg"
    >
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-blue-400">💬 Chat History</h2>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-200 transition"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* New Chat Button */}
      <button
        onClick={onNewChat}
        className="flex items-center gap-2 px-3 py-2 mb-4 text-sm font-semibold bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white rounded-lg shadow-lg transition-all duration-300"
      >
        <PlusCircle className="w-4 h-4" /> New Chat
      </button>

      {chats.length === 0 ? (
        <p className="text-gray-500 text-sm">No chats yet.</p>
      ) : (
        <div className="space-y-3">
          {chats.map((chat) => (
            <motion.div
              key={chat.id}
              onClick={() => onSelect(chat)}
              whileHover={{ scale: 1.03 }}
              className={`cursor-pointer rounded-lg p-3 border transition ${
                activeChatId === chat.id
                  ? "border-blue-500 bg-gray-800"
                  : "border-gray-700 hover:border-blue-400 hover:bg-gray-800/50"
              }`}
            >
              <div className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-blue-400" />
                <p className="text-sm text-gray-200 truncate">
                  {chat.title || "Untitled Chat"}
                </p>
              </div>
              <p className="text-xs text-gray-500 mt-1">{chat.createdAt}</p>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
}

export default Sidebar;
