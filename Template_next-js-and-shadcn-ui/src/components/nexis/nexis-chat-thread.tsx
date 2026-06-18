"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type { Lead, Message } from "@/data/leads";
import { contactInitials } from "@/lib/nexis/contacts-view";

const URL_PATTERN = /(https?:\/\/[^\s]+)/g;

function formatChatTime(timestamp: Date): string {
  return timestamp.toLocaleString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function senderAccent(name: string): string {
  const palette = ["#1d6fb8", "#c026a3", "#b45309", "#0f766e", "#7c3aed"];
  let hash = 0;
  for (const char of name) {
    hash = (hash + char.charCodeAt(0)) % palette.length;
  }
  return palette[hash] ?? palette[0];
}

function formatPhone(phone: string | undefined): string {
  if (!phone?.trim()) {
    return "";
  }
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  return phone.trim();
}

function linkifyContent(text: string): ReactNode[] {
  const parts = text.split(URL_PATTERN);
  return parts.map((part, index) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a key={`${part}-${index}`} href={part} className="nexis-chat-thread__link" target="_blank" rel="noreferrer">
          {part}
        </a>
      );
    }
    return part;
  });
}

function IconChecks() {
  return (
    <svg width="16" height="11" viewBox="0 0 16 11" aria-hidden className="nexis-chat-thread__checks">
      <path
        d="M11.071.653a.457.457 0 01.632.04l4.2 4.2a.457.457 0 01-.04.646l-6.4 6.4a.457.457 0 01-.646-.04L.653 7.925a.457.457 0 01.04-.646l1.2-1.2a.457.457 0 01.646.04l2.954 2.954L11.03.693a.457.457 0 01.04-.04z"
        fill="currentColor"
      />
      <path
        d="M5.071.653a.457.457 0 01.632.04l4.2 4.2a.457.457 0 01-.04.646l-1.2 1.2a.457.457 0 01-.646-.04L3.053 4.745 1.099 6.699a.457.457 0 01-.646-.04l-1.2-1.2a.457.457 0 01.04-.646L4.493.693a.457.457 0 01.577-.04z"
        fill="currentColor"
      />
    </svg>
  );
}

function ChatQuote({ quote, accent }: { quote: NonNullable<Message["replyTo"]>; accent: string }) {
  return (
    <div className="nexis-chat-thread__quote">
      <span className="nexis-chat-thread__quote-bar" style={{ backgroundColor: accent }} aria-hidden />
      <div className="nexis-chat-thread__quote-body">
        <span className="nexis-chat-thread__quote-author" style={{ color: accent }}>
          {quote.author}
        </span>
        <span className="nexis-chat-thread__quote-text">{quote.text}</span>
      </div>
    </div>
  );
}

function ChatBubble({
  message,
  lead,
  variant,
}: {
  message: Message;
  lead: Lead;
  variant: "text" | "whatsapp";
}) {
  const outgoing = message.from === "agent";
  const senderName = outgoing ? "You" : lead.name;
  const accent = senderAccent(senderName);
  const phone = formatPhone(lead.phone);

  return (
    <div
      className={`nexis-chat-thread__row${outgoing ? " nexis-chat-thread__row--out" : " nexis-chat-thread__row--in"}`}
    >
      {!outgoing ? (
        <div className="nexis-chat-thread__avatar" aria-hidden>
          {contactInitials(lead.name)}
        </div>
      ) : null}

      <div className="nexis-chat-thread__bubble-wrap">
        {!outgoing ? (
          <div className="nexis-chat-thread__sender-meta">
            <span className="nexis-chat-thread__sender-name" style={{ color: accent }}>
              {lead.name}
            </span>
            {phone ? <span className="nexis-chat-thread__sender-phone muted">{phone}</span> : null}
          </div>
        ) : null}

        <article
          className={`nexis-chat-thread__bubble nexis-chat-thread__bubble--${variant}${outgoing ? " nexis-chat-thread__bubble--out" : " nexis-chat-thread__bubble--in"}`}
        >
          {message.replyTo ? <ChatQuote quote={message.replyTo} accent={accent} /> : null}
          <p className="nexis-chat-thread__text">{linkifyContent(message.content)}</p>
          <footer className="nexis-chat-thread__meta">
            <time dateTime={message.timestamp.toISOString()}>{formatChatTime(message.timestamp)}</time>
            {outgoing ? <IconChecks /> : null}
          </footer>
        </article>
      </div>
    </div>
  );
}

export function NexisChatThread({
  lead,
  messages,
  variant,
}: {
  lead: Lead;
  messages: Message[];
  variant: "text" | "whatsapp";
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const [showJump, setShowJump] = useState(false);
  const [draft, setDraft] = useState("");

  const visibleMessages = useMemo(
    () => [...messages].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()),
    [messages],
  );

  const scrollToLatest = useCallback((behavior: ScrollBehavior = "smooth") => {
    endRef.current?.scrollIntoView({ behavior, block: "end" });
  }, []);

  useEffect(() => {
    scrollToLatest("auto");
  }, [scrollToLatest, visibleMessages.length, variant]);

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) {
      return;
    }

    const onScroll = () => {
      const distanceFromBottom = node.scrollHeight - node.scrollTop - node.clientHeight;
      setShowJump(distanceFromBottom > 120);
    };

    node.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => node.removeEventListener("scroll", onScroll);
  }, [visibleMessages.length]);

  if (!visibleMessages.length) {
    return <p className="muted nexis-chat-thread__empty">No messages for this channel yet.</p>;
  }

  return (
    <div className={`nexis-chat-thread nexis-chat-thread--${variant}`}>
      <div ref={scrollRef} className="nexis-chat-thread__scroll" aria-label={variant === "whatsapp" ? "WhatsApp thread" : "Text thread"}>
        <div className="nexis-chat-thread__messages">
          {visibleMessages.map((message) => (
            <ChatBubble key={message.id} message={message} lead={lead} variant={variant} />
          ))}
          <div ref={endRef} className="nexis-chat-thread__end" aria-hidden />
        </div>
      </div>

      {showJump ? (
        <button
          type="button"
          className="nexis-chat-thread__jump"
          aria-label="Jump to latest messages"
          onClick={() => scrollToLatest()}
        >
          ↓
        </button>
      ) : null}

      <div className="nexis-chat-thread__composer" aria-label="Message composer (preview)">
        <button type="button" className="nexis-chat-thread__composer-icon" aria-label="Add attachment" disabled>
          +
        </button>
        <label className="nexis-chat-thread__input-wrap">
          <span className="nexis-chat-thread__emoji" aria-hidden>
            ☺
          </span>
          <input
            type="text"
            className="nexis-chat-thread__input"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Type a message"
            aria-label="Type a message"
          />
        </label>
        <button type="button" className="nexis-chat-thread__composer-icon" aria-label="Record voice note" disabled>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
            <path d="M12 14a3 3 0 003-3V6a3 3 0 10-6 0v5a3 3 0 003 3zm5-3a5 5 0 01-10 0H5a7 7 0 006 6.92V21h2v-3.08A7 7 0 0019 11h-2z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
