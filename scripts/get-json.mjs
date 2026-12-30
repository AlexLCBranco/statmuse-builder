/** One JSON answer. A site that stumbles gets two more tries, so one bad moment does not stop a whole sync. */
export async function getJson(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(30_000) })
      if (!res.ok) throw new Error(`${res.status} ${url}`)
      return await res.json()
    } catch (error) {
      if (i >= tries) throw error
      await new Promise((r) => setTimeout(r, 1000 * i))
    }
  }
}
