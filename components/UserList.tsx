"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useState } from "react";
import Image from "next/image";
import { UserSkeleton } from "./SkeletonLoader";

interface UserListProps {
  currentUserId: Id<"users">;
  onSelectUser: (conversationId: Id<"conversations">) => void;
}

export function UserList({ currentUserId, onSelectUser }: UserListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const users = useQuery(
    api.users.searchUsers,
    searchQuery
      ? { query: searchQuery, currentUserId }
      : { query: "", currentUserId }
  );
  const createOrGetConversation = useMutation(
    api.conversations.createOrGetConversation
  );

  const handleUserClick = async (userId: Id<"users">) => {
    const conversationId = await createOrGetConversation({
      participantIds: [currentUserId, userId],
      isGroup: false,
    });
    onSelectUser(conversationId);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4">
        <input
          type="text"
          placeholder="Search users..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="flex-1 overflow-y-auto">
        {users === undefined ? (
          <div>
            <UserSkeleton />
            <UserSkeleton />
            <UserSkeleton />
          </div>
        ) : users.length === 0 ? (
          <div className="text-center p-8 text-gray-500">
            <div className="text-4xl mb-2">🔍</div>
            <p>No users found</p>
          </div>
        ) : (
          <div>
            {users.map((user) => (
              <button
                key={user._id}
                onClick={() => handleUserClick(user._id)}
                className="w-full p-4 hover:bg-gray-50 flex items-center gap-3 border-b"
              >
                <div className="relative">
                  {user.imageUrl ? (
                    <Image
                      src={user.imageUrl}
                      alt={user.name}
                      width={40}
                      height={40}
                      className="rounded-full"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
                      {user.name[0]}
                    </div>
                  )}
                  {user.isOnline && (
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white"></div>
                  )}
                </div>
                <div className="flex-1 text-left">
                  <div className="font-semibold">{user.name}</div>
                  <div className="text-sm text-gray-500">
                    {user.isOnline ? "Online" : "Offline"}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
