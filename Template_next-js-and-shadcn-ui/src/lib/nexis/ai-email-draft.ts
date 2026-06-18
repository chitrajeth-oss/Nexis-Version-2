import { applyReplyTemplate, DEFAULT_REPLY_TEMPLATE } from "@/lib/nexis/reply-template";
import { parseEmailContent } from "@/lib/nexis/email-message-view";

export type AiDraftInput = {
  leadName: string;
  propertyInterest?: string | null;
  stage?: string | null;
  subject: string;
  inboundBody: string;
  agentTemplate?: string | null;
};

type EmailIntent = "property" | "showing" | "investment" | "pricing" | "general";

function leadFirstName(name: string): string {
  return name.trim().split(/\s+/)[0] || "there";
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripLeadingGreeting(body: string, firstName: string): string {
  let text = body.trim();
  const patterns = [
    new RegExp(`^hi\\s+${escapeRegExp(firstName)}\\s*[,!]?\\s*`, "i"),
    /^hi\s+there\s*[,!]?\s*/i,
    /^hello\s+[\w.-]+\s*[,!]?\s*/i,
    /^dear\s+[\w.-]+\s*[,!]?\s*/i,
  ];
  for (const pattern of patterns) {
    text = text.replace(pattern, "");
  }
  return text.trim();
}

function detectIntent(subject: string, body: string): EmailIntent {
  const text = `${subject} ${body}`.toLowerCase();
  if (/\b(showing|tour|visit|walkthrough|see the (home|house|property))\b/.test(text)) {
    return "showing";
  }
  if (/\b(invest|wholesale|flip|roi|cap rate|portfolio)\b/.test(text)) {
    return "investment";
  }
  if (/\b(price|offer|cma|comps?|valuation|worth|appraisal)\b/.test(text)) {
    return "pricing";
  }
  if (/\b(property|listing|address|bedroom|bathroom|mls|square feet|sq\.?ft)\b/.test(text)) {
    return "property";
  }
  return "general";
}

function firstMeaningfulSentence(body: string, max = 140): string | null {
  const chunks = body
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);
  const sentence = chunks[0];
  if (!sentence) {
    return null;
  }
  if (sentence.length <= max) {
    return sentence;
  }
  return `${sentence.slice(0, max).trim()}…`;
}

function topicLabel(subject: string, propertyInterest?: string | null): string {
  const s = subject.trim();
  if (s && s !== "(no subject)") {
    return s;
  }
  return propertyInterest?.trim() || "your inquiry";
}

function intentParagraph(intent: EmailIntent, note: string | null): string {
  switch (intent) {
    case "showing":
      return note
        ? `I saw your note about scheduling a visit${note ? ` — especially regarding ${note.replace(/\.$/, "")}` : ""}. I'll check availability and send a few time options that work.`
        : "I'd be happy to help set up a showing. I'll check availability and send a few time options shortly.";
    case "investment":
      return note
        ? `Thanks for sharing your investment interest${note ? ` (${note.replace(/\.$/, "")})` : ""}. I'll review the numbers and follow up with opportunities that fit your criteria.`
        : "Thanks for sharing your investment interest. I'll review the details and follow up with opportunities that match what you're looking for.";
    case "pricing":
      return "I'll pull recent comps and market context for this property and send you a clear pricing snapshot with next steps.";
    case "property":
      return note
        ? `I read your message about ${note.replace(/\.$/, "")}. I'll gather the latest listing details and send the most relevant options for you to review.`
        : "I'll gather the latest listing details and send the most relevant options for you to review.";
    default:
      return note
        ? `I read your message${note ? ` about ${note.replace(/\.$/, "")}` : ""}. I'll review everything and follow up with a clear next step shortly.`
        : "I'll review your message and follow up with a clear next step shortly.";
  }
}

/** Context-aware draft without an LLM — unique per subject/body/intent. */
export function buildContextualEmailDraft(input: AiDraftInput): string {
  const first = leadFirstName(input.leadName);
  const topic = topicLabel(input.subject, input.propertyInterest);
  const cleaned = stripLeadingGreeting(input.inboundBody, first);
  const intent = detectIntent(input.subject, cleaned);
  const note = firstMeaningfulSentence(cleaned);
  const middle = intentParagraph(intent, note);

  const template = input.agentTemplate?.trim() || DEFAULT_REPLY_TEMPLATE;
  if (template.includes("{{")) {
    const fromTemplate = applyReplyTemplate(template, { name: first, topic, agent: "Agent" });
    if (!fromTemplate.includes("{{")) {
      return `${fromTemplate}\n\n${middle}`;
    }
  }

  return `Hi ${first},\n\nThank you for your email about "${topic}". ${middle}\n\nBest,\nAgent`;
}

async function generateWithOpenAi(input: AiDraftInput): Promise<string | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }

  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const first = leadFirstName(input.leadName);
  const topic = topicLabel(input.subject, input.propertyInterest);
  const template = input.agentTemplate?.trim() || DEFAULT_REPLY_TEMPLATE;

  const system = [
    "You draft professional real estate agent email replies.",
    "Write TO the lead FROM the agent — never impersonate the lead or quote their email verbatim.",
    "Use a warm, concise tone (2–4 short paragraphs).",
    "Address the lead's specific questions or requests when present.",
    "End with a simple sign-off from the agent (use 'Best,' then 'Agent' unless a name is provided).",
    "Return only the email body text — no subject line.",
  ].join(" ");

  const user = [
    `Lead name: ${input.leadName}`,
    input.propertyInterest ? `Property interest: ${input.propertyInterest}` : null,
    input.stage ? `Pipeline stage: ${input.stage}` : null,
    `Email subject: ${topic}`,
    `Inbound email:\n${input.inboundBody.trim().slice(0, 4000)}`,
    `Agent style template (adapt, do not copy placeholders literally):\n${template}`,
    `Greet the lead as: Hi ${first},`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!res.ok) {
    return null;
  }

  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const draft = json.choices?.[0]?.message?.content?.trim();
  return draft || null;
}

export async function generateAiEmailDraft(input: AiDraftInput): Promise<{
  draft: string;
  source: "openai" | "contextual";
}> {
  const llmDraft = await generateWithOpenAi(input);
  if (llmDraft) {
    return { draft: llmDraft, source: "openai" };
  }
  return { draft: buildContextualEmailDraft(input), source: "contextual" };
}

/** Build draft input from a stored message content string. */
export function aiDraftInputFromMessage(
  leadName: string,
  messageContent: string,
  opts?: {
    propertyInterest?: string | null;
    stage?: string | null;
    agentTemplate?: string | null;
  },
): AiDraftInput {
  const { subject, body } = parseEmailContent({
    id: "",
    from: "lead",
    channel: "email",
    content: messageContent,
    timestamp: new Date(),
  });
  return {
    leadName,
    propertyInterest: opts?.propertyInterest,
    stage: opts?.stage,
    subject,
    inboundBody: body,
    agentTemplate: opts?.agentTemplate,
  };
}
