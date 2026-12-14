export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs" || !process.env.BACK_URL) return;
  const { arrancarSincronizacion } = await import("@/lib/sincronizar");
  await arrancarSincronizacion(process.env.BACK_URL);
}
