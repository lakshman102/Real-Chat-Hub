import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useMessages, useSendMessage, useOnlineUsers } from "@/hooks/use-messages";
import { useWebSocket } from "@/hooks/use-websocket";
import { useQueryClient } from "@tanstack/react-query";
import { api, type MessagesListResponse, type MessageWithUser, WS_EVENTS } from "@shared/routes";
import { AvatarWithStatus } from "@/components/AvatarWithStatus";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { format } from "date-fns";
import { Send, LogOut, Menu, Loader2, Users } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

export default function Chat() {
  const { user, logout } = useAuth();
  const { data: messages = [], isLoading: isLoadingMessages } = useMessages();
  const { data: onlineUsers = [] } = useOnlineUsers();
  const { mutate: sendMessage, isPending: isSending } = useSendMessage();
  const { isConnected, on } = useWebSocket();
  const queryClient = useQueryClient();
  
  const [inputValue, setInputValue] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  // Handle WebSocket events
  useEffect(() => {
    // Listen for new messages
    const unsubscribeMessage = on(WS_EVENTS.MESSAGE, (newMessage: MessageWithUser) => {
      queryClient.setQueryData<MessagesListResponse>([api.messages.list.path], (old) => {
        if (!old) return [newMessage];
        // Deduplicate based on ID just in case
        if (old.some(m => m.id === newMessage.id)) return old;
        return [...old, newMessage];
      });
      // Scroll to bottom on new message
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    });

    // Listen for user join/leave to refetch online users
    const unsubscribeJoin = on(WS_EVENTS.USER_JOIN, () => {
      queryClient.invalidateQueries({ queryKey: [api.users.online.path] });
    });
    
    const unsubscribeLeave = on(WS_EVENTS.USER_LEAVE, () => {
      queryClient.invalidateQueries({ queryKey: [api.users.online.path] });
    });

    return () => {
      unsubscribeMessage();
      unsubscribeJoin();
      unsubscribeLeave();
    };
  }, [on, queryClient]);

  // Initial scroll to bottom
  useEffect(() => {
    if (messages.length > 0) {
      bottomRef.current?.scrollIntoView();
    }
  }, [messages.length, isLoadingMessages]);

  const handleSend = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputValue.trim() || isSending) return;

    sendMessage({ content: inputValue });
    setInputValue("");
  };

  const OnlineUsersList = ({ className }: { className?: string }) => (
    <div className={cn("flex flex-col h-full", className)}>
      <div className="p-4 border-b border-border/50">
        <h2 className="font-display font-semibold text-lg flex items-center gap-2">
          <Users className="w-5 h-5 text-primary" />
          Online ({onlineUsers.length})
        </h2>
      </div>
      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {onlineUsers.map((u) => (
            <div key={u.id} className="flex items-center gap-3 group p-2 rounded-xl hover:bg-secondary/50 transition-colors">
              <AvatarWithStatus 
                src={u.profileImageUrl} 
                name={`${u.firstName} ${u.lastName}`} 
                isOnline={true}
                size="sm"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate text-foreground group-hover:text-primary transition-colors">
                  {u.firstName} {u.lastName}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  @{u.username || 'user'}
                </p>
              </div>
            </div>
          ))}
          {onlineUsers.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">No one else is online</p>
          )}
        </div>
      </ScrollArea>
      
      <div className="p-4 border-t border-border/50 mt-auto">
        <div className="flex items-center gap-3 mb-4 p-3 bg-secondary/50 rounded-xl">
          <AvatarWithStatus 
            src={user?.profileImageUrl} 
            name={`${user?.firstName} ${user?.lastName}`}
            isOnline={isConnected}
          />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">You</p>
            <p className="text-xs text-muted-foreground truncate">
              {isConnected ? "Connected" : "Reconnecting..."}
            </p>
          </div>
        </div>
        <Button 
          variant="outline" 
          className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10 hover:border-destructive/20"
          onClick={() => logout()}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-80 flex-col border-r border-border bg-card/50 backdrop-blur-xl">
        <OnlineUsersList />
      </aside>

      {/* Main Chat Area */}
      <main className="flex-1 flex flex-col min-w-0 bg-background/50 relative">
        {/* Header */}
        <header className="h-16 border-b border-border/50 bg-background/80 backdrop-blur-md flex items-center justify-between px-4 z-10 sticky top-0">
          <div className="flex items-center gap-3">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="p-0 w-80">
                <OnlineUsersList />
              </SheetContent>
            </Sheet>
            
            <div>
              <h1 className="font-display font-bold text-lg">General Chat</h1>
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <span className={cn("w-2 h-2 rounded-full", isConnected ? "bg-green-500 animate-pulse" : "bg-red-500")} />
                {isConnected ? "Live Connection" : "Disconnected"}
              </p>
            </div>
          </div>
        </header>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4 md:p-6" ref={scrollRef}>
          {isLoadingMessages ? (
            <div className="flex h-full items-center justify-center">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="space-y-6 max-w-4xl mx-auto pb-4">
              {messages.length === 0 ? (
                <div className="text-center py-20 opacity-50">
                  <MessageSquare className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-xl font-medium">No messages yet</p>
                  <p className="text-sm">Be the first to say hello!</p>
                </div>
              ) : (
                messages.map((msg, i) => {
                  const isMe = msg.userId === user?.id;
                  const showHeader = i === 0 || messages[i-1].userId !== msg.userId;
                  
                  return (
                    <motion.div
                      key={msg.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cn(
                        "flex gap-3 max-w-[85%]",
                        isMe ? "ml-auto flex-row-reverse" : ""
                      )}
                    >
                      {showHeader ? (
                        <AvatarWithStatus 
                          src={msg.user.profileImageUrl} 
                          name={`${msg.user.firstName} ${msg.user.lastName}`}
                          className="mt-0.5"
                          size="sm"
                        />
                      ) : (
                        <div className="w-8" /> 
                      )}
                      
                      <div className={cn("flex flex-col", isMe ? "items-end" : "items-start")}>
                        {showHeader && (
                          <div className="flex items-center gap-2 mb-1 px-1">
                            <span className="text-xs font-semibold text-foreground/80">
                              {msg.user.firstName}
                            </span>
                            <span className="text-[10px] text-muted-foreground">
                              {format(new Date(msg.createdAt), "h:mm a")}
                            </span>
                          </div>
                        )}
                        <div 
                          className={cn(
                            "px-4 py-2.5 rounded-2xl text-sm shadow-sm",
                            isMe 
                              ? "bg-primary text-primary-foreground rounded-tr-none" 
                              : "bg-card border border-border text-foreground rounded-tl-none"
                          )}
                        >
                          {msg.content}
                        </div>
                      </div>
                    </motion.div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </ScrollArea>

        {/* Input Area */}
        <div className="p-4 bg-background/80 backdrop-blur-md border-t border-border/50">
          <form 
            onSubmit={handleSend}
            className="max-w-4xl mx-auto relative flex items-center gap-2 bg-card p-2 rounded-2xl shadow-lg border border-border/50 focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary transition-all"
          >
            <Input
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 border-0 bg-transparent focus-visible:ring-0 px-4 py-3 h-auto text-base placeholder:text-muted-foreground/50 shadow-none"
              disabled={!isConnected}
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  type="submit" 
                  size="icon" 
                  disabled={!inputValue.trim() || !isConnected || isSending}
                  className={cn(
                    "rounded-xl h-10 w-10 transition-all",
                    inputValue.trim() ? "bg-primary hover:bg-primary/90" : "bg-muted text-muted-foreground"
                  )}
                >
                  {isSending ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5 ml-0.5" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent>Send Message</TooltipContent>
            </Tooltip>
          </form>
        </div>
      </main>
    </div>
  );
}
