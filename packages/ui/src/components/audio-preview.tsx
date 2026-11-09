import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "./ui/button";

export function useAudioPreview() {
  const current = useRef<HTMLAudioElement | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const release = useCallback(() => {
    const audio = current.current;
    current.current = null;
    if (!audio) return;
    audio.onended = null;
    audio.onerror = null;
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }, []);

  useEffect(() => release, [release]);

  const stop = useCallback(() => {
    release();
    setActiveId(null);
    setError("");
  }, [release]);

  function toggle(id: string, url: string) {
    const stopping = activeId === id;
    stop();
    if (stopping) return;

    const audio = new Audio(url);
    current.current = audio;
    setActiveId(id);
    const finish = (failed = false) => {
      if (current.current !== audio) return;
      release();
      setActiveId(null);
      if (failed) setError("Musik tidak bisa diputar. Coba lagi.");
    };
    audio.onended = () => finish();
    audio.onerror = () => finish(true);
    void audio.play().catch(() => finish(true));
  }

  return { activeId, error, toggle, stop };
}

export function AudioPreviewButton({ title, active, onClick }: {
  title: string;
  active: boolean;
  onClick: () => void;
}) {
  const Icon = active ? Pause : Play;
  const label = `${active ? "Hentikan pratinjau" : "Putar"} ${title}`;
  return (
    <Button variant="outline" size="icon" aria-label={label} title={label} onClick={onClick}>
      <Icon aria-hidden="true" />
    </Button>
  );
}
