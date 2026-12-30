export async function countVisits(): Promise<void> {
  if (import.meta.env.VITE_COUNT_VISITS !== "yes") return;
  const { inject } = await import("@vercel/analytics");
  inject({ mode: "production", framework: "react" });
}
