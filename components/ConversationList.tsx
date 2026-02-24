"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import Image from "next/image";
import { formatMessageTime } from "@/lib/utils";
import { ConversationSkeleton } from "./SkeletonLoader";

interface ConversationListProps {
  currentUserId: Id<"users">;
  selectedConversationId: Id<"conversations"> | null;
  onSelectConversation: (id: Id<"conversations">) => void;
}

export function ConversationList({
  currentUserId,
  selectedConversationId,
  onSelectConversation,
}: ConversationListProps) {
  const conversations = useQuery(api.conversations.getConversations, {
    userId: currentUserId,
  });

  if (conversations === undefined) {
    return (
      <div>
        <ConversationSkeleton />
        <ConversationSkeleton />
        <ConversationSkeleton />
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="text-center p-8 text-gray-500">
        <div className="text-4xl mb-2">💬</div>
        <p className="font-semibold mb-1">No conversations yet</p>
        <p className="text-sm">Click 👥 to find users and start chatting</p>
      </div>
    );
  }

  return (
    <div>
      {conversations.map((conv) => {
        const otherParticipants = conv.participants.filter(
          (p) => p._id !== currentUserId
        );
        const displayName = conv.isGroup
          ? conv.name || "Group Chat"
          : otherParticipants[0]?.name || "Unknown";
        const displayImage = !conv.isGroup
          ? otherParticipants[0]?.imageUrl
          : undefined;
        const isOnline = !conv.isGroup && otherParticipants[0]?.isOnline;

        return (
          <button
            key={conv._id}
            onClick={() => onSelectConversation(conv._id)}
            className={`w-full p-4 hover:bg-gray-50 flex items-center gap-3 border-b ${
              selectedConversationId === conv._id ? "bg-blue-50" : ""
            }`}
          >
            <div className="relative">
              {displayImage ? (
                <Image
                  src={displayImage}
                  alt={displayName}
                  width={48}
                  height={48}
                  className="rounded-full"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
                  {conv.isGroup ? "👥" : displayName[0]}
                </div>
              )}
              {isOnline && (
                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
              )}
            </div>
            <div className="flex-1 text-left min-w-0">
              <div className="flex items-center justify-between mb-1">
                <div className="font-semibold truncate">{displayName}</div>
                {conv.lastMessage && (
                  <div className="text-xs text-gray-500 ml-2">
                    {formatMessageTime(conv.lastMessage.createdAt)}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-500 truncate">
                  {conv.lastMessage
                    ? conv.lastMessage.isDeleted
                      ? "This message was deleted"
                      : conv.lastMessage.content
                    : "No messages yet"}
                </div>
                {conv.unreadCount > 0 && (
                  <div className="ml-2 bg-blue-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                    {conv.unreadCount}
                  </div>
                )}
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
