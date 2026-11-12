import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { Button } from "./ui/button";

export function useAudioPreview() {
  const current = useRef<HTMLAudioElement | null>(null);
  const objectUrl = useRef<string | null>(null);
  const request = useRef(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const release = useCallback(() => {
    request.current++;
    const audio = current.current;
    current.current = null;
    if (audio) {
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    }
    if (objectUrl.current) {
      URL.revokeObjectURL(objectUrl.current);
      objectUrl.current = null;
    }
  }, []);

  useEffect(() => release, [release]);

  const stop = useCallback(() => {
    release();
    setActiveId(null);
    setError("");
  }, [release]);

  function toggle(id: string, source: string | (() => Promise<Blob | null>)) {
    const stopping = activeId === id;
    stop();
    if (stopping) return;

    setActiveId(id);
    const pending = request.current;
    const fail = () => {
      if (request.current !== pending) return;
      stop();
      setError("Audio tidak bisa diputar. Coba lagi.");
    };
    const play = (url: string) => {
      const audio = new Audio(url);
      current.current = audio;
      audio.onended = () => { if (current.current === audio) stop(); };
      audio.onerror = fail;
      void audio.play().catch(fail);
    };
    if (typeof source === "string") {
      play(source);
    } else {
      void source().then(blob => {
        if (request.current !== pending) return;
        if (!blob) { fail(); return; }
        objectUrl.current = URL.createObjectURL(blob);
        play(objectUrl.current);
      }).catch(fail);
    }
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
