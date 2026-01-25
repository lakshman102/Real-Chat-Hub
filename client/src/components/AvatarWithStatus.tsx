import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface AvatarWithStatusProps {
  src?: string | null;
  name?: string | null;
  isOnline?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function AvatarWithStatus({ 
  src, 
  name, 
  isOnline = false, 
  className,
  size = "md" 
}: AvatarWithStatusProps) {
  const initials = name
    ?.split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase() || "??";

  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-14 w-14"
  };

  const indicatorSizes = {
    sm: "h-2.5 w-2.5",
    md: "h-3 w-3",
    lg: "h-4 w-4"
  };

  return (
    <div className="relative inline-block">
      <Avatar className={cn(sizeClasses[size], "border-2 border-background shadow-sm", className)}>
        <AvatarImage src={src || undefined} alt={name || "User"} />
        <AvatarFallback className="bg-primary/10 text-primary font-medium">
          {initials}
        </AvatarFallback>
      </Avatar>
      
      {isOnline && (
        <span 
          className={cn(
            "absolute bottom-0 right-0 rounded-full border-2 border-background bg-green-500",
            indicatorSizes[size]
          )} 
        />
      )}
    </div>
  );
}
