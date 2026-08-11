export async function withConditionalCleanup({ start, isStarted, work, cleanup, onCleanupError = () => {} }) {
  let started = false;
  let primaryError;
  try {
    await start();
    started = true;
    return await work();
  } catch (error) {
    primaryError = error;
    if (!started) {
      try { started = await isStarted(); } catch { started = false; }
    }
    throw error;
  } finally {
    if (started) {
      try { await cleanup(); }
      catch (cleanupError) {
        if (primaryError) onCleanupError(cleanupError);
        else throw cleanupError;
      }
    }
  }
}
