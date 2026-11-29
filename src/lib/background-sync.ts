import * as BackgroundTask from "expo-background-task"
import * as TaskManager from "expo-task-manager"

import { syncInBackground } from "@/lib/inbox"

/**
 * Checks for new council notifications and app updates while the app is
 * closed. Defined at module load (index.ts imports this file before the
 * router) so it also exists when the OS starts the app headless.
 */
const TASK = "cics-background-sync"

TaskManager.defineTask(TASK, async () => {
  try {
    await syncInBackground()
    return BackgroundTask.BackgroundTaskResult.Success
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed
  }
})

/** Every ~30 minutes at best; Android and iOS decide the real timing. */
export async function registerBackgroundSync() {
  try {
    const status = await BackgroundTask.getStatusAsync()
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return
    if (await TaskManager.isTaskRegisteredAsync(TASK)) return
    await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 30 })
  } catch {
    // The inbox still refreshes whenever the app is open.
  }
}
