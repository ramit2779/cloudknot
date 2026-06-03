"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useSession } from "next-auth/react";
import { Paperclip, Send, Shield, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/toast";

type ChannelType = "direct" | "team" | "community";

type Conversation = {
  id: string;
  type: ChannelType;
  title: string;
  subtitle?: string;
  memberIds: string[];
};

type Message = {
  id: string;
  channelId: string;
  fromId: string;
  fromEmail: string;
  body: string;
  createdAt: string;
  attachments?: Array<{ name: string; type: string; size: number }>;
};

const AVATAR_COLORS = ["#003A8F", "#0056D2", "#0891B2", "#059669", "#D97706"];

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  } catch { return ""; }
}

export default function MessengerPage() {
  const { data: session } = useSession();
  const { toast } = useToast();

  const userId    = session?.user.id    ?? "";
  const userEmail = session?.user.email ?? "—";

  const [activeType,           setActiveType]           = useState<ChannelType>("team");
  const [activeConversationId, setActiveConversationId] = useState<string>("");
  const [messages,             setMessages]             = useState<Message[]>([]);
  const [draft,                setDraft]                = useState("");
  const [isSending,            setIsSending]            = useState(false);
  const [selectedFiles,        setSelectedFiles]        = useState<File[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef    = useRef<HTMLDivElement | null>(null);

  const conversations: Conversation[] = useMemo(() => {
    const teammates = [
      { id: "RA2311003010204", email: "jm5794@srmist.edu.in", name: "Jashanveer" },
      { id: "RA2311003010215", email: "dk0248@srmist.edu.in", name: "Darshit" },
      { id: "RA2311003010216", email: "rs7887@srmist.edu.in", name: "Ramit" },
      { id: "student-demo",   email: "student@srmist.edu.in", name: "Student" },
    ];
    const directConvos: Conversation[] = teammates
      .filter(t => t.email !== userEmail)
      .slice(0, 6)
      .map(t => ({
        id: `direct-${t.id}`,
        type: "direct",
        title: t.name,
        subtitle: t.email,
        memberIds: [userId, t.id].filter(Boolean),
      }));

    return [
      { id: "team-cloudknot-alpha", type: "team",      title: "CloudKnot Alpha",    subtitle: "Team group chat",        memberIds: [userId, "team-member"].filter(Boolean) },
      { id: "community-global",     type: "community", title: "CloudKnot Community", subtitle: "Global community chat", memberIds: ["*"] },
      ...directConvos,
    ];
  }, [userEmail, userId]);

  const filteredConversations = useMemo(() => conversations.filter(c => c.type === activeType), [conversations, activeType]);

  const activeConversation = useMemo(() => {
    const found = filteredConversations.find(c => c.id === activeConversationId) ?? filteredConversations[0];
    return found ?? null;
  }, [filteredConversations, activeConversationId]);

  useEffect(() => {
    if (!activeConversationId && filteredConversations.length > 0) setActiveConversationId(filteredConversations[0].id);
  }, [activeConversationId, filteredConversations]);

  async function loadMessages() {
    if (!activeConversation) return;
    try {
      const res = await fetch(`/api/messenger?channelId=${encodeURIComponent(activeConversation.id)}`);
      if (!res.ok) { toast({ title: "Unable to load messages", description: "Coming soon." }); return; }
      const data = await res.json() as { messages: Message[] };
      setMessages(data.messages);
      requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: "auto" }));
    } catch { toast({ title: "Unable to load messages" }); }
  }

  useEffect(() => { void loadMessages(); }, [activeConversation?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function handleSend() {
    if (!activeConversation) return;
    const body = draft.trim();
    if (!body && selectedFiles.length === 0) return;
    setIsSending(true);
    try {
      const attachments = selectedFiles.map(f => ({ name: f.name, type: f.type || "application/octet-stream", size: f.size }));
      const res = await fetch("/api/messenger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channelId: activeConversation.id, channelType: activeConversation.type, memberIds: activeConversation.memberIds, body, attachments }),
      });
      if (!res.ok) { toast({ title: "Message not sent", description: "Coming soon." }); return; }
      setDraft(""); setSelectedFiles([]);
      await loadMessages();
      requestAnimationFrame(() => bottomRef.current?.scrollIntoView({ behavior: "smooth" }));
    } catch { toast({ title: "Message not sent" }); }
    finally { setIsSending(false); }
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="space-y-6">

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Messenger</h1>
          <p className="mt-1 text-sm text-gray-400">Chat with teammates, your team group, or the community.</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] px-4 py-3">
          <Shield className="h-4 w-4 text-[#0056D2]" />
          <p className="text-xs text-[#6B7280]">Messages are encrypted at rest and access-controlled.</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: conversations */}
        <section className="lg:col-span-4 rounded-xl overflow-hidden flex flex-col border border-[#E5E7EB] bg-white">
          {/* Tab selector */}
          <div className="p-3 border-b border-[#F3F6FB]">
            <div className="flex w-full gap-1 rounded-lg bg-[#F3F6FB] p-1">
              {([ ["direct","Direct"], ["team","Team"], ["community","Community"] ] as Array<[ChannelType, string]>).map(([t, label]) => (
                <button key={t} type="button"
                  onClick={() => { setActiveType(t); setActiveConversationId(""); }}
                  className={cn(
                    "flex-1 rounded-md px-2 py-2 text-xs font-medium transition-all",
                    activeType === t ? "bg-[#003A8F] text-white shadow-sm" : "text-[#6B7280] hover:text-[#1F2937]"
                  )}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#F9FAFB]">
            {filteredConversations.map((c, i) => {
              const isActive = c.id === activeConversation?.id;
              const avatarColor = AVATAR_COLORS[i % AVATAR_COLORS.length];
              return (
                <button key={c.id} type="button"
                  onClick={() => setActiveConversationId(c.id)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors",
                    isActive ? "bg-[#E6F0FF]" : "hover:bg-[#F9FAFB]"
                  )}>
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                    style={{ backgroundColor: avatarColor }}>
                    {c.title.charAt(0)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm font-semibold truncate", isActive ? "text-[#003A8F]" : "text-[#1F2937]")}>
                      {c.title}
                    </p>
                    {c.subtitle && <p className="mt-0.5 text-xs text-[#9CA3AF] line-clamp-1">{c.subtitle}</p>}
                  </div>
                  {isActive && <div className="h-2 w-2 shrink-0 rounded-full bg-[#003A8F]" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: chat */}
        <section className="lg:col-span-8 rounded-xl overflow-hidden flex flex-col min-h-[560px] border border-[#E5E7EB] bg-white">
          {/* Chat header */}
          <div className="flex items-center justify-between gap-3 border-b border-[#F3F6FB] bg-[#F9FAFB] px-5 py-4">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-[#1F2937]">{activeConversation?.title ?? "—"}</p>
              <p className="mt-0.5 text-xs text-[#9CA3AF]">
                {activeConversation?.type === "direct"
                  ? "Private chat (members only)"
                  : activeConversation?.type === "team"
                  ? "Team group chat (team members)"
                  : "Community chat (all authenticated users)"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-xs font-medium text-[#6B7280]">
                <Users className="h-3.5 w-3.5" />
                {activeConversation?.type === "direct" ? "2" : "—"}
              </span>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-5 py-4 bg-[#F9FAFB]">
            {messages.length === 0 ? (
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-6">
                <p className="text-sm font-medium text-[#1F2937]">No messages yet</p>
                <p className="mt-1 text-xs text-[#9CA3AF]">Send the first message to start the conversation.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {messages.map(m => {
                  const mine = m.fromId === userId;
                  return (
                    <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                      <div className={cn("max-w-[85%] rounded-2xl px-4 py-3", mine ? "rounded-br-sm" : "rounded-bl-sm")}
                        style={mine
                          ? { background: "#003A8F" }
                          : { background: "#ffffff", border: "1px solid #E5E7EB" }}>
                        <div className="flex items-center justify-between gap-4 mb-1.5">
                          <p className={cn("text-xs font-medium", mine ? "text-white/80" : "text-[#6B7280]")}>
                            {mine ? "You" : m.fromEmail}
                          </p>
                          <p className={cn("text-xs", mine ? "text-white/60" : "text-[#9CA3AF]")}>
                            {formatTime(m.createdAt)}
                          </p>
                        </div>
                        {m.body && (
                          <p className={cn("text-sm whitespace-pre-wrap", mine ? "text-white" : "text-[#1F2937]")}>
                            {m.body}
                          </p>
                        )}
                        {m.attachments?.length ? (
                          <div className="mt-3 space-y-2">
                            {m.attachments.map(a => (
                              <div key={`${m.id}-${a.name}`}
                                className="flex items-center justify-between rounded-lg border px-3 py-2"
                                style={mine
                                  ? { background: "rgba(0,0,0,0.2)", borderColor: "rgba(255,255,255,0.2)" }
                                  : { background: "#F9FAFB", borderColor: "#E5E7EB" }}>
                                <div className="min-w-0">
                                  <p className={cn("truncate text-xs font-medium", mine ? "text-white" : "text-[#1F2937]")}>{a.name}</p>
                                  <p className={cn("mt-0.5 text-[10px]", mine ? "text-white/50" : "text-[#9CA3AF]")}>
                                    {a.type} &bull; {(a.size / 1024).toFixed(0)} KB
                                  </p>
                                </div>
                                <button type="button"
                                  onClick={() => toast({ title: "Coming soon", description: "Secure file storage and downloads will be added." })}
                                  className={cn(
                                    "shrink-0 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                                    mine
                                      ? "border-white/30 bg-white/10 text-white hover:bg-white/20"
                                      : "border-[#E5E7EB] bg-white text-[#374151] hover:border-[#003A8F]/30 hover:text-[#003A8F]"
                                  )}>
                                  Open
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          {/* Input area */}
          <div className="border-t border-[#F3F6FB] bg-white px-5 py-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <textarea
                  value={draft}
                  onChange={e => setDraft(e.target.value)}
                  onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void handleSend(); } }}
                  placeholder="Write a message… (Enter to send)"
                  rows={2}
                  className="min-h-[44px] w-full resize-none rounded-xl border border-[#E5E7EB] bg-white px-4 py-3 text-sm text-[#1F2937] placeholder:text-[#9CA3AF] outline-none transition-colors focus:border-[#003A8F] focus:ring-2 focus:ring-[#003A8F]/10"
                />
                {selectedFiles.length ? (
                  <p className="mt-1.5 text-xs text-[#6B7280]">{selectedFiles.length} attachment(s) selected (uploads coming soon)</p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <input ref={fileInputRef} type="file" className="hidden" multiple accept="image/*,video/*,application/pdf"
                  onChange={e => {
                    const files = Array.from(e.target.files ?? []);
                    setSelectedFiles(files);
                    if (files.length) toast({ title: "Coming soon", description: "Files will be sent as secure uploads in a later module. For now we attach metadata only." });
                  }} />
                <button type="button" onClick={() => fileInputRef.current?.click()} aria-label="Attach files"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm font-medium text-[#6B7280] transition-all hover:border-[#003A8F]/30 hover:bg-[#E6F0FF] hover:text-[#003A8F]">
                  <Paperclip className="h-4 w-4" />
                </button>
                <button type="button" disabled={isSending} onClick={handleSend}
                  className={cn(
                    "inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#003A8F] px-4 text-sm font-semibold text-white transition-all hover:bg-[#0056D2]",
                    isSending && "opacity-60 pointer-events-none"
                  )}>
                  <Send className="h-4 w-4" />Send
                </button>
              </div>
            </div>
            <p className="mt-2.5 text-xs text-[#9CA3AF]">
              Security: access is restricted to intended members. Message bodies are encrypted at rest on the server.
            </p>
          </div>
        </section>
      </div>

    </motion.div>
  );
}
