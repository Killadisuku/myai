import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

export const Route = createFileRoute("/bot")({
  component: BotPage,
});

type Message = {
  role: "user" | "bot";
  text: string;
};

function BotPage() {
  const [messages, setMessages] = useState<Message[]>([
    { role: "bot", text: "Hello bro, ask me anything." },
  ]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function send() {
    const text = input.trim();
    if (!text || sending) return;

    setMessages((current) => [...current, { role: "user", text }]);
    setInput("");
    setSending(true);

    try {
      const response = await fetch("/api/public-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
      };
      setMessages((current) => [
        ...current,
        {
          role: "bot",
          text: data.reply || data.error || "No reply. Please try again.",
        },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        { role: "bot", text: "Connection error. Please try again." },
      ]);
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="mx-auto flex h-dvh w-full max-w-3xl flex-col bg-background text-foreground">
      <header className="border-b px-5 py-4">
        <h1 className="text-xl font-semibold">My AI Bot</h1>
        <p className="text-sm text-muted-foreground">Ask me anything.</p>
      </header>

      <section className="flex-1 space-y-3 overflow-y-auto px-4 py-5">
        {messages.map((message, index) => (
          <div
            key={index}
            className={
              message.role === "user"
                ? "ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl bg-primary px-4 py-3 text-primary-foreground"
                : "w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl bg-muted px-4 py-3"
            }
          >
            {message.text}
          </div>
        ))}
        {sending ? (
          <div className="w-fit rounded-2xl bg-muted px-4 py-3">Thinking...</div>
        ) : null}
        <div ref={bottomRef} />
      </section>

      <form
        className="flex gap-2 border-t p-3"
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        <input
          className="min-w-0 flex-1 rounded-xl border bg-background px-4 py-3 text-base outline-none focus:ring-2 focus:ring-ring"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Type message"
          autoComplete="off"
        />
        <button
          className="rounded-xl bg-primary px-5 py-3 font-medium text-primary-foreground disabled:opacity-50"
          type="submit"
          disabled={sending || !input.trim()}
        >
          Send
        </button>
      </form>
    </main>
  );
}
