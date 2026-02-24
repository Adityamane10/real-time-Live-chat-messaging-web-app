"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useEffect } from "react";
import { MessageList } from "./MessageList";
import { MessageInput } from "./MessageInput";
import Image from "next/image";

interface ChatAreaProps {
  conversationId: Id<"conversations">;
  currentUserId: Id<"users">;
  onBack?: () => void;
}

export function ChatArea({
  conversationId,
  currentUserId,
  onBack,
}: ChatAreaProps) {
  const messages = useQuery(api.messages.getMessages, { conversationId });
  const conversations = useQuery(api.conversations.getConversations, {
    userId: currentUserId,
  });
  const typingUsers = useQuery(api.messages.getTypingUsers, {
    conversationId,
    currentUserId,
  });
  const markAsRead = useMutation(api.messages.markAsRead);

  const conversation = conversations?.find((c) => c._id === conversationId);
  const otherParticipants = conversation?.participants.filter(
    (p) => p._id !== currentUserId
  );
  const displayName = conversation?.isGroup
    ? conversation.name || "Group Chat"
    : otherParticipants?.[0]?.name || "Unknown";
  const displayImage = !conversation?.isGroup
    ? otherParticipants?.[0]?.imageUrl
    : undefined;

  useEffect(() => {
    if (messages && messages.length > 0) {
      markAsRead({ conversationId, userId: currentUserId });
    }
  }, [messages, conversationId, currentUserId, markAsRead]);

  return (
    <div className="flex flex-col h-full bg-white">
      <div className="p-4 border-b flex items-center gap-3">
        {onBack && (
          <button
            onClick={onBack}
            className="p-2 hover:bg-gray-100 rounded-lg md:hidden"
          >
            ←
          </button>
        )}
        {displayImage ? (
          <Image
            src={displayImage}
            alt={displayName}
            width={40}
            height={40}
            className="rounded-full"
          />
        ) : (
          <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
            {conversation?.isGroup ? "👥" : displayName[0]}
          </div>
        )}
        <div className="flex-1">
          <div className="font-semibold">{displayName}</div>
          {typingUsers && typingUsers.length > 0 ? (
            <div className="text-sm text-blue-600">
              {typingUsers.map((u) => u.name).join(", ")} typing...
            </div>
          ) : (
            <div className="text-sm text-gray-500">
              {conversation?.isGroup
                ? `${conversation.participants.length} members`
                : otherParticipants?.[0]?.isOnline
                ? "Online"
                : "Offline"}
            </div>
          )}
        </div>
      </div>

      <MessageList
        messages={messages}
        currentUserId={currentUserId}
        conversationId={conversationId}
      />

      <MessageInput
        conversationId={conversationId}
        currentUserId={currentUserId}
      />
    </div>
  );
}
