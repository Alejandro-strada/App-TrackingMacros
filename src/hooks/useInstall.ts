import { useEffect, useState } from 'react'

type InstallPrompt = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: string }> }

export function useInstall() {
  const [prompt, setPrompt] = useState<InstallPrompt>()
  const [installed, setInstalled] = useState(() =>
    matchMedia('(display-mode: standalone)').matches || Boolean((navigator as Navigator & { standalone?: boolean }).standalone))
  useEffect(() => {
    const store = (event: Event) => { event.preventDefault(); setPrompt(event as InstallPrompt) }
    const complete = () => { setInstalled(true); setPrompt(undefined) }
    window.addEventListener('beforeinstallprompt', store)
    window.addEventListener('appinstalled', complete)
    return () => {
      window.removeEventListener('beforeinstallprompt', store)
      window.removeEventListener('appinstalled', complete)
    }
  }, [])
  return {
    installed,
    install: prompt ? async () => {
      try {
        await prompt.prompt()
        if ((await prompt.userChoice).outcome === 'accepted') setInstalled(true)
      } finally {
        setPrompt(undefined)
      }
    } : undefined,
  }
}
