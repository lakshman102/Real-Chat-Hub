import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type MessageInput, type MessagesListResponse, type MessageResponse } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

// ============================================
// REST HOOKS
// ============================================

export function useMessages() {
  return useQuery<MessagesListResponse>({
    queryKey: [api.messages.list.path],
    queryFn: async () => {
      const res = await fetch(api.messages.list.path, { credentials: "include" });
      if (res.status === 401) return []; // Handle unauthorized gracefully
      if (!res.ok) throw new Error("Failed to fetch messages");
      // Validate with Zod
      return api.messages.list.responses[200].parse(await res.json());
    },
    // Keep data fresh but don't poll (we use WS for updates)
    staleTime: Infinity, 
  });
}

export function useOnlineUsers() {
  return useQuery({
    queryKey: [api.users.online.path],
    queryFn: async () => {
      const res = await fetch(api.users.online.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch online users");
      return api.users.online.responses[200].parse(await res.json());
    },
    refetchInterval: 30000, // Fallback polling every 30s
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (message: MessageInput) => {
      // Client-side validation
      const validated = api.messages.create.input.parse(message);
      
      const res = await fetch(api.messages.create.path, {
        method: api.messages.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 401) throw new Error("Unauthorized");
        const error = await res.json();
        throw new Error(error.message || "Failed to send message");
      }

      return api.messages.create.responses[201].parse(await res.json());
    },
    onSuccess: (newMessage) => {
      // Optimistic updates are tricky with WS, so we usually wait for WS echo
      // OR we manually update cache if we want instant feedback
      queryClient.setQueryData<MessagesListResponse>([api.messages.list.path], (old) => {
        return old ? [...old, newMessage] : [newMessage];
      });
    },
    onError: (error) => {
      toast({
        title: "Error sending message",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
