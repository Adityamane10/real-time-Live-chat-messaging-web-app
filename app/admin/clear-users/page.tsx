"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { ConvexClientProvider } from "@/app/ConvexClientProvider";

function ClearUsersContent() {
  const { user } = useUser();
  const [result, setResult] = useState<any>(null);
  const getCurrentUser = useQuery(
    api.users.getCurrentUser,
    user ? { clerkId: user.id } : "skip"
  );
  const clearAllUsersExcept = useMutation(api.users.clearAllUsersExcept);

  const handleClear = async () => {
    if (!getCurrentUser) {
      alert("Please wait for user to load");
      return;
    }

    if (confirm("This will delete all users except you. Continue?")) {
      const result = await clearAllUsersExcept({ keepUserId: getCurrentUser._id });
      setResult(result);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full">
        <h1 className="text-2xl font-bold mb-4">Clear Users</h1>
        <p className="text-gray-600 mb-6">
          This will delete all users from Convex except your current account.
          Other users will need to log in again to be added back.
        </p>

        <button
          onClick={handleClear}
          disabled={!getCurrentUser}
          className="w-full bg-red-600 text-white py-3 rounded-lg hover:bg-red-700 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          Clear All Other Users
        </button>

        {result && (
          <div className="mt-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <h3 className="font-semibold text-green-800 mb-2">✓ Success!</h3>
            <p className="text-green-700">
              Deleted {result.deletedCount} user(s)
            </p>
          </div>
        )}

        <div className="mt-6 text-center">
          <a href="/" className="text-blue-600 hover:underline">
            ← Back to Chat
          </a>
        </div>
      </div>
    </div>
  );
}

export default function ClearUsersPage() {
  return (
    <ConvexClientProvider>
      <ClearUsersContent />
    </ConvexClientProvider>
  );
}
