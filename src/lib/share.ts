/** Whether this browser has a share menu of its own (Android, iPhone, some desktops). */
export function canShare(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.share === 'function'
}

/**
 * Opens the phone's share menu. "cancelled" when the person closed the menu
 * without picking an app, which is not an error; "failed" for anything else
 * (the browser said no). Never throws.
 */
export async function share(content: ShareData): Promise<'shared' | 'cancelled' | 'failed'> {
  try {
    await navigator.share(content)
    return 'shared'
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'failed'
  }
}
