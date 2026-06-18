/** Default reply template (Settings → Default reply template). */
export const DEFAULT_REPLY_TEMPLATE =
  "Hi {{name}},\n\nThanks for reaching out about {{topic}}. I'll pull the latest details and follow up shortly.\n\n— {{agent}}";

export const NEXIS_REPLY_TEMPLATE_STORAGE_KEY = "nexis-reply-template";

export function readReplyTemplate(): string {
  if (typeof window === "undefined") {
    return DEFAULT_REPLY_TEMPLATE;
  }
  try {
    const saved = window.localStorage.getItem(NEXIS_REPLY_TEMPLATE_STORAGE_KEY);
    return saved?.trim() ? saved : DEFAULT_REPLY_TEMPLATE;
  } catch {
    return DEFAULT_REPLY_TEMPLATE;
  }
}

export function writeReplyTemplate(template: string): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(NEXIS_REPLY_TEMPLATE_STORAGE_KEY, template);
  } catch {
    /* ignore */
  }
}

export function applyReplyTemplate(
  template: string,
  vars: { name: string; topic: string; agent?: string },
): string {
  return template
    .replaceAll("{{name}}", vars.name)
    .replaceAll("{{topic}}", vars.topic)
    .replaceAll("{{agent}}", vars.agent ?? "Agent");
}
