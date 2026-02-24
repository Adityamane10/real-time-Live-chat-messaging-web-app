"use client";

import { useUser } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useEffect, useState } from "react";
import { Id } from "@/convex/_generated/dataModel";
import { UserList } from "@/components/UserList";
import { ConversationList } from "@/components/ConversationList";
import { ChatArea } from "@/components/ChatArea";
import { GroupCreator } from "@/components/GroupCreator";
import { UserButton } from "@clerk/nextjs";

export default function Home() {
  const { user } = useUser();
  const syncUser = useMutation(api.users.syncUser);
  const getCurrentUser = useQuery(
    api.users.getCurrentUser,
    user ? { clerkId: user.id } : "skip"
  );
  const setOnlineStatus = useMutation(api.users.setOnlineStatus);

  const [currentUserId, setCurrentUserId] = useState<Id<"users"> | null>(null);
  const [selectedConversationId, setSelectedConversationId] =
    useState<Id<"conversations"> | null>(null);
  const [showUserList, setShowUserList] = useState(false);
  const [showGroupCreator, setShowGroupCreator] = useState(false);
  const [isMobileView, setIsMobileView] = useState(false);

  useEffect(() => {
    if (user) {
      // sync current user to database
      syncUser({
        clerkId: user.id,
        email: user.emailAddresses[0]?.emailAddress || "",
        name: user.fullName || user.username || "User",
        imageUrl: user.imageUrl,
      })
        .then((userId) => {
          setCurrentUserId(userId);
        })
        .catch((error) => {
          console.error("Failed to sync user:", error);
        });
    }
  }, [user, syncUser]);

  useEffect(() => {
    if (getCurrentUser && !currentUserId) {
      setCurrentUserId(getCurrentUser._id);
    }
  }, [getCurrentUser, currentUserId]);

  useEffect(() => {
    if (!currentUserId) return;

    // mark user as online
    setOnlineStatus({ userId: currentUserId, isOnline: true });

    const cleanup = () => {
      setOnlineStatus({ userId: currentUserId, isOnline: false });
    };

    window.addEventListener("beforeunload", cleanup);
    return () => {
      window.removeEventListener("beforeunload", cleanup);
      cleanup();
    };
  }, [currentUserId, setOnlineStatus]);

  useEffect(() => {
    const checkMobile = () => setIsMobileView(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  if (!user || !currentUserId) {
    return (
      <div className="flex items-center justify-center h-screen flex-col gap-4">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        <p className="text-gray-600">
          {!user ? "Loading authentication..." : "Setting up your account..."}
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100">
      <div
        className={`${
          isMobileView && selectedConversationId ? "hidden" : "flex"
        } flex-col w-full md:w-80 bg-white border-r`}
      >
        <div className="p-4 border-b flex items-center justify-between">
          <div className="flex items-center gap-3">
            <UserButton />
            <div>
              <h2 className="font-semibold">{user.fullName}</h2>
              <p className="text-xs text-gray-500">Online</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setShowGroupCreator(!showGroupCreator);
                setShowUserList(false);
              }}
              className="p-2 hover:bg-gray-100 rounded-lg"
              title="Create group"
            >
              ➕
            </button>
            <button
              onClick={() => {
                setShowUserList(!showUserList);
                setShowGroupCreator(false);
              }}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              {showUserList ? "💬" : "👥"}
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {showGroupCreator ? (
            <GroupCreator
              currentUserId={currentUserId}
              onCreateGroup={(conversationId) => {
                setSelectedConversationId(conversationId);
                setShowGroupCreator(false);
              }}
            />
          ) : showUserList ? (
            <UserList
              currentUserId={currentUserId}
              onSelectUser={(conversationId) => {
                setSelectedConversationId(conversationId);
                setShowUserList(false);
              }}
            />
          ) : (
            <ConversationList
              currentUserId={currentUserId}
              selectedConversationId={selectedConversationId}
              onSelectConversation={setSelectedConversationId}
            />
          )}
        </div>
      </div>

      <div
        className={`${
          isMobileView && !selectedConversationId ? "hidden" : "flex"
        } flex-1 flex flex-col overflow-hidden`}
      >
        {selectedConversationId ? (
          <ChatArea
            conversationId={selectedConversationId}
            currentUserId={currentUserId}
            onBack={
              isMobileView ? () => setSelectedConversationId(null) : undefined
            }
          />
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            <div className="text-center">
              <div className="text-6xl mb-4">💬</div>
              <h3 className="text-xl font-semibold mb-2">No conversation selected</h3>
              <p>Select a conversation or start a new one</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
