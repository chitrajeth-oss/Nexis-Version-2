import packageJson from "../../package.json";

const currentYear = new Date().getFullYear();

export const APP_CONFIG = {
  name: "Nexis",
  version: packageJson.version,
  copyright: `© ${currentYear}, Nexis.`,
  meta: {
    title: "Nexis - Conversation-First Follow-Up Workspace",
    description:
      "Nexis is a conversation-first follow-up workspace for real estate agents. Capture leads, prioritize urgent follow-up, and take the next best action without losing context.",
  },
};
