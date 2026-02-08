import Anthropic from "@anthropic-ai/sdk";
import { SOCRATES_SYSTEM_PROMPT } from "./socrates";
import { formatForClaude } from "./conversation";

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function getSocratesReply(
  history: { role: "user" | "assistant"; content: string }[]
): Promise<string> {
  const response = await client.messages.create({
    model: "claude-sonnet-4-5-20250929",
    max_tokens: 300, // Keep responses short for SMS
    system: SOCRATES_SYSTEM_PROMPT,
    messages: formatForClaude(history),
  });

  const block = response.content[0];
  if (block.type !== "text") {
    throw new Error("Unexpected response type from Claude");
  }

  return block.text;
}
