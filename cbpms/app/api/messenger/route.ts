// ─────────────────────────────────────────────────────────────
//  Messenger API — messages are now persisted in SQLite via
//  Prisma. Replacing the previous in-memory global store.
//
//  GET  /api/messenger?channelId=...  →  fetch messages
//  POST /api/messenger                →  send message
// ─────────────────────────────────────────────────────────────

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { decryptJson, encryptJson, type EncryptedPayload } from "@/lib/crypto";

type ChannelType = "direct" | "team" | "community";

type MessagePayload = {
  body:         string;
  attachments?: Array<{ name: string; type: string; size: number }>;
};

// ── Access control ─────────────────────────────────────────────
function canAccess(channelType: ChannelType, memberIds: string[], userId: string): boolean {
  if (channelType === "community") return true;
  if (memberIds.includes("*"))     return true;
  return memberIds.includes(userId);
}

// ── GET ────────────────────────────────────────────────────────
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const channelId = searchParams.get("channelId");
  if (!channelId) {
    return NextResponse.json({ error: "Missing channelId" }, { status: 400 });
  }

  const records = await prisma.message.findMany({
    where:   { channelId },
    orderBy: { createdAt: "asc" },
    take:    200,
  });

  // Access check against the first record's memberIds
  if (records.length > 0) {
    const memberIds = JSON.parse(records[0].memberIds) as string[];
    if (!canAccess(records[0].channelType as ChannelType, memberIds, session.user.id)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const messages = records.map((r) => {
    try {
      const payload  = JSON.parse(r.body) as EncryptedPayload;
      const decrypted = decryptJson<MessagePayload>(payload);
      return {
        id:          r.id,
        channelId:   r.channelId,
        fromId:      r.fromId,
        fromEmail:   r.fromEmail,
        body:        decrypted.body,
        attachments: decrypted.attachments ?? [],
        createdAt:   r.createdAt.toISOString(),
      };
    } catch {
      // Decryption failed (e.g. key rotation) — return redacted message
      return {
        id:          r.id,
        channelId:   r.channelId,
        fromId:      r.fromId,
        fromEmail:   r.fromEmail,
        body:        "[message unavailable]",
        attachments: [],
        createdAt:   r.createdAt.toISOString(),
      };
    }
  });

  return NextResponse.json({ messages });
}

// ── POST ───────────────────────────────────────────────────────
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || !session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const b = (raw ?? {}) as Record<string, unknown>;

  const channelId   = typeof b.channelId   === "string" ? b.channelId   : "";
  const channelType = typeof b.channelType === "string" ? b.channelType : "";
  const text        = typeof b.body        === "string" ? b.body        : "";
  const memberIds   = Array.isArray(b.memberIds)
    ? (b.memberIds.filter((x: unknown) => typeof x === "string") as string[])
    : [];
  const attachments = Array.isArray(b.attachments) ? b.attachments : [];

  if (!channelId || !channelType) {
    return NextResponse.json({ error: "Missing channel info" }, { status: 400 });
  }

  const resolvedMembers = channelType === "community" ? ["*"]
    : memberIds.length ? memberIds
    : ["*"];

  if (!canAccess(channelType as ChannelType, resolvedMembers, session.user.id)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const cleanAttachments = (attachments as unknown[])
    .map((a) => {
      const r = (a ?? {}) as Record<string, unknown>;
      return {
        name: typeof r.name === "string" ? r.name : "",
        type: typeof r.type === "string" ? r.type : "application/octet-stream",
        size: typeof r.size === "number" ? r.size : 0,
      };
    })
    .filter((a) => a.name);

  const encrypted = encryptJson<MessagePayload>({ body: text, attachments: cleanAttachments });

  await prisma.message.create({
    data: {
      channelId,
      channelType,
      fromId:    session.user.id,
      fromEmail: session.user.email,
      body:      JSON.stringify(encrypted),
      memberIds: JSON.stringify(resolvedMembers),
    },
  });

  return NextResponse.json({ ok: true });
}
