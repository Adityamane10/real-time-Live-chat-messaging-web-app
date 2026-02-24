"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useState } from "react";
import Image from "next/image";
import { UserSkeleton } from "./SkeletonLoader";

interface GroupCreatorProps {
  currentUserId: Id<"users">;
  onCreateGroup: (conversationId: Id<"conversations">) => void;
}

export function GroupCreator({
  currentUserId,
  onCreateGroup,
}: GroupCreatorProps) {
  const [groupName, setGroupName] = useState("");
  const [selectedUsers, setSelectedUsers] = useState<Set<Id<"users">>>(
    new Set()
  );
  const users = useQuery(api.users.getAllUsers, { currentUserId });
  const createOrGetConversation = useMutation(
    api.conversations.createOrGetConversation
  );

  const handleToggleUser = (userId: Id<"users">) => {
    const newSelected = new Set(selectedUsers);
    if (newSelected.has(userId)) {
      newSelected.delete(userId);
    } else {
      newSelected.add(userId);
    }
    setSelectedUsers(newSelected);
  };

  const handleCreateGroup = async () => {
    if (selectedUsers.size < 2 || !groupName.trim()) return;

    const conversationId = await createOrGetConversation({
      participantIds: [currentUserId, ...Array.from(selectedUsers)],
      isGroup: true,
      name: groupName.trim(),
    });

    onCreateGroup(conversationId);
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 space-y-4">
        <input
          type="text"
          placeholder="Group name..."
          value={groupName}
          onChange={(e) => setGroupName(e.target.value)}
          className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div className="text-sm text-gray-600">
          Select at least 2 members ({selectedUsers.size} selected)
        </div>

        <button
          onClick={handleCreateGroup}
          disabled={selectedUsers.size < 2 || !groupName.trim()}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
        >
          Create Group
        </button>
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
            <div className="text-4xl mb-2">👥</div>
            <p>No users available</p>
          </div>
        ) : (
          <div>
            {users.map((user) => (
              <button
                key={user._id}
                onClick={() => handleToggleUser(user._id)}
                className={`w-full p-4 hover:bg-gray-50 flex items-center gap-3 border-b ${
                  selectedUsers.has(user._id) ? "bg-blue-50" : ""
                }`}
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
                </div>
                <div className="flex-1 text-left">
                  <div className="font-semibold">{user.name}</div>
                  <div className="text-sm text-gray-500">{user.email}</div>
                </div>
                {selectedUsers.has(user._id) && (
                  <div className="text-blue-600">✓</div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
