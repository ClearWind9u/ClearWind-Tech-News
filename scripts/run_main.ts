import { closeMongo } from '../lib/mongodb';

/**
 * Runs a script's main task and then exits explicitly.
 *
 * Why not just let Node end: in Actions run #362 the crawler printed "Pipeline Done" and the process then
 * stayed alive for 10 more minutes until the job was cancelled, so the commit step never ran and the new
 * articles were lost. Leaked sockets from abandoned requests, or a MongoDB client, keep the event loop busy;
 * an explicit exit makes that class of bug harmless.
 */
export function runMain(task: () => Promise<void>, hardLimitMs: number): void {
  // Last resort: if the task itself hangs, end the process (exit code 2) so CI can go on to its commit step.
  const watchdog = setTimeout(() => {
    console.error(`[Fatal] Hard time limit of ${Math.round(hardLimitMs / 60_000)} min reached; exiting.`);
    process.exit(2);
  }, hardLimitMs);
  watchdog.unref();

  // An HTTP client bug (seen with undici's "false == true" assertion) must not kill a crawl that has
  // unsaved work. Each item is independent, so log it and keep going.
  process.on('uncaughtException', (error) => console.error('[Uncaught exception, continuing]', error));
  process.on('unhandledRejection', (reason) => console.error('[Unhandled rejection, continuing]', reason));

  task()
    .then(() => 0)
    .catch((error: unknown) => {
      console.error('[Pipeline Fatal Error]', error);
      return 1;
    })
    .then(async (code) => {
      await closeMongo().catch(() => undefined);
      process.exit(code || Number(process.exitCode ?? 0));
    });
}
