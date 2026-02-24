"use client";

import { useEffect, useRef, useState } from "react";
import { Id } from "@/convex/_generated/dataModel";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { formatMessageTime } from "@/lib/utils";
import Image from "next/image";
import { MessageSkeleton } from "./SkeletonLoader";

interface Message {
  _id: Id<"messages">;
  content: string;
  senderId: Id<"users">;
  isDeleted: boolean;
  createdAt: number;
  sender: any;
  reactionCounts: { emoji: string; count: number }[];
  userReactions: any[];
  readByCount: number;
}

interface MessageListProps {
  messages: Message[] | undefined;
  currentUserId: Id<"users">;
  conversationId: Id<"conversations">;
}

const REACTION_EMOJIS = ["👍", "❤️", "😂", "😮", "😢"];

export function MessageList({
  messages,
  currentUserId,
  conversationId,
}: MessageListProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const [userScrolled, setUserScrolled] = useState(false);
  const deleteMessage = useMutation(api.messages.deleteMessage);
  const toggleReaction = useMutation(api.messages.toggleReaction);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    setShowScrollButton(false);
    setUserScrolled(false);
  };

  useEffect(() => {
    if (!userScrolled) {
      scrollToBottom();
    } else {
      setShowScrollButton(true);
    }
  }, [messages, userScrolled]);

  const handleScroll = () => {
    if (containerRef.current) {
      const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
      const isAtBottom = scrollHeight - scrollTop - clientHeight < 100;
      setUserScrolled(!isAtBottom);
      setShowScrollButton(!isAtBottom);
    }
  };

  if (messages === undefined) {
    return (
      <div className="flex-1 p-4 space-y-4">
        <MessageSkeleton />
        <MessageSkeleton />
        <MessageSkeleton />
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-500">
        <div className="text-center">
          <div className="text-4xl mb-2">💬</div>
          <p>No messages yet</p>
          <p className="text-sm">Send a message to start the conversation</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 relative bg-gray-50">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="absolute inset-0 overflow-y-auto p-4"
      >
        <div className="space-y-2">
        {messages.map((message, index) => {
          const isOwn = message.senderId === currentUserId;
          const showAvatar =
            index === 0 ||
            messages[index - 1].senderId !== message.senderId;

          return (
            <div
              key={message._id}
              className={`flex gap-2 ${isOwn ? "justify-end" : "justify-start"}`}
            >
              {!isOwn && (
                <div className="w-8 flex-shrink-0">
                  {showAvatar && message.sender && (
                    <>
                      {message.sender.imageUrl ? (
                        <Image
                          src={message.sender.imageUrl}
                          alt={message.sender.name}
                          width={32}
                          height={32}
                          className="rounded-full"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm font-semibold">
                          {message.sender.name[0]}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              <div className={`flex flex-col max-w-[75%] ${isOwn ? "items-end" : "items-start"}`}>
                {showAvatar && message.sender && !isOwn && (
                  <div className="text-xs text-gray-600 mb-1 px-1">
                    {message.sender.name}
                  </div>
                )}

                <div className="group relative">
                  <div
                    className={`px-4 py-2 rounded-lg ${
                      isOwn
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-900"
                    }`}
                  >
                    {message.isDeleted ? (
                      <p className="italic text-sm opacity-70">
                        This message was deleted
                      </p>
                    ) : (
                      <p className="break-words">{message.content}</p>
                    )}
                  </div>

                  <div
                    className={`flex items-center gap-2 mt-1 ${
                      isOwn ? "justify-end" : "justify-start"
                    }`}
                  >
                    <span className="text-xs text-gray-500 flex items-center gap-1">
                      {formatMessageTime(message.createdAt)}
                      {isOwn && !message.isDeleted && (
                        <span className="ml-1">
                          {message.readByCount > 0 ? (
                            <span className="text-blue-500">✓✓</span>
                          ) : (
                            <span className="text-gray-400">✓✓</span>
                          )}
                        </span>
                      )}
                    </span>

                    {!message.isDeleted && (
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                        {REACTION_EMOJIS.map((emoji) => (
                          <button
                            key={emoji}
                            onClick={() =>
                              toggleReaction({
                                messageId: message._id,
                                userId: currentUserId,
                                emoji,
                              })
                            }
                            className="hover:scale-125 transition-transform text-base"
                          >
                            {emoji}
                          </button>
                        ))}
                        {isOwn && (
                          <button
                            onClick={() =>
                              deleteMessage({ messageId: message._id })
                            }
                            className="text-red-500 hover:text-red-700 text-base ml-1"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {message.reactionCounts && message.reactionCounts.length > 0 && (
                    <div className={`flex gap-1 mt-1 flex-wrap ${isOwn ? "justify-end" : "justify-start"}`}>
                      {message.reactionCounts.map(({ emoji, count }) => {
                        const userReacted = message.userReactions.some(
                          (r) => r.userId === currentUserId && r.emoji === emoji
                        );
                        return (
                            <button
                              key={emoji}
                              onClick={() =>
                                toggleReaction({
                                  messageId: message._id,
                                  userId: currentUserId,
                                  emoji,
                                })
                              }
                              className={`px-1.5 py-0.5 rounded-full text-xs flex items-center gap-0.5 ${
                                userReacted
                                  ? "bg-blue-100 border border-blue-400"
                                  : "bg-gray-100 hover:bg-gray-200"
                              }`}
                            >
                              <span className="text-sm">{emoji}</span>
                              <span className="text-xs font-medium">{count}</span>
                            </button>
                          );
                        }
                      )}
                    </div>
                  )}
                </div>
              </div>

              {isOwn && (
                <div className="w-8 flex-shrink-0">
                  {showAvatar && message.sender && (
                    <>
                      {message.sender.imageUrl ? (
                        <Image
                          src={message.sender.imageUrl}
                          alt={message.sender.name}
                          width={32}
                          height={32}
                          className="rounded-full"
                        />
                      ) : (
                        <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm font-semibold">
                          {message.sender.name[0]}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
        <div ref={messagesEndRef} />
        </div>
      </div>

      {showScrollButton && (
        <button
          onClick={scrollToBottom}
          className="absolute bottom-4 right-4 bg-blue-600 text-white rounded-full p-3 shadow-lg hover:bg-blue-700 transition-colors z-10"
        >
          ↓ New messages
        </button>
      )}
    </div>
  );
}
