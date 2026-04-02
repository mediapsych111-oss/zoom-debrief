// utils/logSession.ts
export async function logSession(data: any) {
  try {
    console.log("🧠 Logging session (stub):", JSON.stringify(data, null, 2));
    // Future version: integrate with Vercel KV or Supabase here
    return { success: true };
  } catch (err) {
    console.error("❌ Error logging session:", err);
    return { success: false, error: String(err) };
  }
}

export default logSession;
