import Anthropic from "@anthropic-ai/sdk";

type Message = {
  role: "user" | "assistant";
  content: string;
};

// In-memory store: phone number -> conversation history
// For production, replace with a database (Redis, Postgres, etc.)
const conversations = new Map<string, Message[]>();

const MAX_HISTORY = 20; // Keep last 20 messages to stay within token limits

export function getHistory(phoneNumber: string): Message[] {
  return conversations.get(phoneNumber) ?? [];
}

export function addMessage(
  phoneNumber: string,
  role: "user" | "assistant",
  content: string
): void {
  const history = getHistory(phoneNumber);
  history.push({ role, content });

  // Trim to max history to avoid token overflow
  if (history.length > MAX_HISTORY) {
    history.splice(0, history.length - MAX_HISTORY);
  }

  conversations.set(phoneNumber, history);
}

export function clearHistory(phoneNumber: string): void {
  conversations.delete(phoneNumber);
}

export function formatForClaude(history: Message[]): Anthropic.MessageParam[] {
  return history.map((msg) => ({
    role: msg.role,
    content: msg.content,
  }));
}
