"use client";

import { useState, useRef, useEffect } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

interface MessageInputProps {
  conversationId: Id<"conversations">;
  currentUserId: Id<"users">;
}

export function MessageInput({
  conversationId,
  currentUserId,
}: MessageInputProps) {
  const [message, setMessage] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const sendMessage = useMutation(api.messages.sendMessage);
  const setTyping = useMutation(api.messages.setTyping);
  const typingTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (isTyping) {
        setTyping({
          conversationId,
          userId: currentUserId,
          isTyping: false,
        });
      }
    };
  }, [conversationId, currentUserId, setTyping, isTyping]);

  const handleTyping = () => {
    if (!isTyping) {
      setIsTyping(true);
      setTyping({
        conversationId,
        userId: currentUserId,
        isTyping: true,
      });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      setTyping({
        conversationId,
        userId: currentUserId,
        isTyping: false,
      });
    }, 2000);
  };

  const handleSend = async () => {
    if (!message.trim() || isSending) return;

    setIsSending(true);
    setError(null);

    try {
      await sendMessage({
        conversationId,
        senderId: currentUserId,
        content: message.trim(),
      });
      
      setMessage("");
      
      setIsTyping(false);
      setTyping({
        conversationId,
        userId: currentUserId,
        isTyping: false,
      });
      
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    } catch (err) {
      setError("Failed to send message");
      console.error(err);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="p-4 border-t bg-white">
      {error && (
        <div className="mb-2 p-2 bg-red-100 text-red-700 rounded flex items-center justify-between">
          <span className="text-sm">{error}</span>
          <button
            onClick={() => {
              setError(null);
              handleSend();
            }}
            className="text-xs underline"
          >
            Retry
          </button>
        </div>
      )}
      <div className="flex gap-2">
        <input
          type="text"
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            handleTyping();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder="Type a message..."
          disabled={isSending}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 bg-white text-gray-900 placeholder-gray-500"
        />
        <button
          onClick={handleSend}
          disabled={!message.trim() || isSending}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors font-medium"
        >
          {isSending ? "..." : "Send"}
        </button>
      </div>
    </div>
  );
}
