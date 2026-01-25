## Packages
date-fns | Formatting message timestamps
framer-motion | Smooth animations for messages and page transitions
clsx | Utility for conditional classes
tailwind-merge | Utility for merging tailwind classes

## Notes
WebSocket connection required at /ws (or appropriate protocol upgrade path)
Authentication uses Replit Auth (useAuth hook already provided)
Messages should be fetched via REST for history, then updates via WebSocket
REST API available for message creation (POST /api/messages)
