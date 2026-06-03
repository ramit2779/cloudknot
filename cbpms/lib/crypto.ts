import crypto from "crypto";

function getKey(): Buffer {
  const raw = process.env.MESSENGER_ENC_KEY;
  if (!raw) {
    // Dev fallback; set MESSENGER_ENC_KEY in production.
    return Buffer.from("BQlbhhUqdED7qNKJ6qVMb1TxDsHhyp9oauwu+bUL6gc=", "base64");
  }
  const buf = Buffer.from(raw, "base64");
  if (buf.length !== 32) {
    throw new Error("MESSENGER_ENC_KEY must be 32 bytes base64");
  }
  return buf;
}

export type EncryptedPayload = {
  v: 1;
  iv: string; // base64
  tag: string; // base64
  data: string; // base64
};

export function encryptJson<T>(value: T): EncryptedPayload {
  const key = getKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = Buffer.from(JSON.stringify(value), "utf8");
  const enc = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const tag = cipher.getAuthTag();
  return {
    v: 1,
    iv: iv.toString("base64"),
    tag: tag.toString("base64"),
    data: enc.toString("base64"),
  };
}

export function decryptJson<T>(payload: EncryptedPayload): T {
  const key = getKey();
  const iv = Buffer.from(payload.iv, "base64");
  const tag = Buffer.from(payload.tag, "base64");
  const data = Buffer.from(payload.data, "base64");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAuthTag(tag);
  const dec = Buffer.concat([decipher.update(data), decipher.final()]);
  return JSON.parse(dec.toString("utf8")) as T;
}

