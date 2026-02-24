import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const createOrGetConversation = mutation({
  args: {
    participantIds: v.array(v.id("users")),
    isGroup: v.boolean(),
    name: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!args.isGroup && args.participantIds.length === 2) {
      const existing = await ctx.db.query("conversations").collect();
      const found = existing.find(
        (c) =>
          !c.isGroup &&
          c.participants.length === 2 &&
          c.participants.every((p) => args.participantIds.includes(p))
      );
      if (found) return found._id;
    }

    return await ctx.db.insert("conversations", {
      isGroup: args.isGroup,
      name: args.name,
      participants: args.participantIds,
      lastMessageAt: Date.now(),
    });
  },
});

export const getConversations = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const conversations = await ctx.db.query("conversations").collect();
    const userConversations = conversations.filter((c) =>
      c.participants.includes(args.userId)
    );

    const enriched = await Promise.all(
      userConversations.map(async (conv) => {
        const messages = await ctx.db
          .query("messages")
          .withIndex("by_conversation", (q) => q.eq("conversationId", conv._id))
          .collect();
        
        const lastMessage = messages.sort((a, b) => b.createdAt - a.createdAt)[0];
        
        const participants = await Promise.all(
          conv.participants.map((id) => ctx.db.get(id))
        );

        const readReceipt = await ctx.db
          .query("readReceipts")
          .withIndex("by_user_conversation", (q) =>
            q.eq("userId", args.userId).eq("conversationId", conv._id)
          )
          .first();

        const unreadCount = messages.filter(
          (m) =>
            m.senderId !== args.userId &&
            (!readReceipt || m.createdAt > readReceipt.lastReadAt)
        ).length;

        return {
          ...conv,
          lastMessage,
          participants: participants.filter((p) => p !== null),
          unreadCount,
        };
      })
    );

    return enriched.sort((a, b) => b.lastMessageAt - a.lastMessageAt);
  },
});
