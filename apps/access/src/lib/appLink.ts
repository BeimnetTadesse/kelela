// Where "Get the App" goes. The mobile app does not exist yet, so by default it opens the /app page that says so.
// When the app is published, set VITE_APP_URL (https only) to its store or download page.
export function appUrl(value: string | undefined = import.meta.env?.VITE_APP_URL as string | undefined): string | null {
  const v = value?.trim()
  return v && /^https:\/\//i.test(v) ? v : null
}
