import "dotenv/config";
import express, { Request, Response } from "express";
import { addMessage, getHistory, clearHistory } from "./conversation";
import { getSocratesReply } from "./claude";

const app = express();
app.use(express.urlencoded({ extended: false }));
app.use(express.json());

const PORT = process.env.PORT ?? 3000;

// Twilio sends POST to this endpoint when an SMS is received
app.post("/sms", async (req: Request, res: Response) => {
  const incomingMessage: string = req.body.Body?.trim() ?? "";
  const fromNumber: string = req.body.From ?? "";

  console.log(`[${new Date().toISOString()}] SMS from ${fromNumber}: ${incomingMessage}`);

  // Handle opt-out
  if (["STOP", "QUIT", "UNSUBSCRIBE", "CANCEL", "END"].includes(incomingMessage.toUpperCase())) {
    clearHistory(fromNumber);
    return res.type("text/xml").send(twimlResponse("Farewell. Remember: the unexamined life is not worth living. Return whenever you wish to examine yours."));
  }

  try {
    // Add user message to history
    addMessage(fromNumber, "user", incomingMessage);

    // Get conversation history and generate reply
    const history = getHistory(fromNumber);
    const reply = await getSocratesReply(history);

    // Store Socrates' reply in history
    addMessage(fromNumber, "assistant", reply);

    console.log(`[${new Date().toISOString()}] Socrates to ${fromNumber}: ${reply}`);

    return res.type("text/xml").send(twimlResponse(reply));
  } catch (error) {
    console.error("Error generating reply:", error);
    return res.type("text/xml").send(twimlResponse("Forgive me — it seems the oracle is silent at the moment. Try again shortly."));
  }
});

// Health check
app.get("/", (_req: Request, res: Response) => {
  res.send("Socrates is alive and questioning.");
});

app.listen(PORT, () => {
  console.log(`Socrates SMS server running on port ${PORT}`);
});

function twimlResponse(message: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Message>${escapeXml(message)}</Message>
</Response>`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
