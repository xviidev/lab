import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpRight,
  Clipboard,
  Hash,
  KeyRound,
  ShieldCheck,
  Timer,
} from "lucide-react";
import { CopyFeedback } from "@evetry/ui/components/copy-feedback";
import { Badge } from "@evetry/ui/components/ui/badge";
import { Button } from "@evetry/ui/components/ui/button";
import { Card, CardContent } from "@evetry/ui/components/ui/card";
import { Field, FieldGroup, FieldLabel } from "@evetry/ui/components/ui/field";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@evetry/ui/components/ui/input-otp";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@evetry/ui/components/ui/select";
import {
  defaultDuration,
  durationHeader,
  durations,
  isDuration,
} from "./duration";
import { Textarea } from "@evetry/ui/components/ui/textarea";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@evetry/ui/components/ui/tabs";

const endpoint = "/api/text-share";
const codePattern = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{3}$/;
const maxBytes = 16_384;

const limitMessage =
  "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";

function Send() {
  const durationId = useId();
  const textId = useId();
  const textField = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const [duration, setDuration] = useState<string>(defaultDuration);
  const [share, setShare] = useState<{
    code: string;
    expiresAt: number;
  } | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const byteCount = new TextEncoder().encode(text).length;
  const tooLong = byteCount > maxBytes;

  useEffect(() => {
    if (!share) return;
    const timer = setTimeout(
      () => {
        setShare(null);
        setStatus("Kode kedaluwarsa. Buat kode baru untuk mengirim teks ini.");
      },
      Math.max(0, share.expiresAt - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [share]);

  async function paste() {
    try {
      setText(await navigator.clipboard.readText());
      setStatus("");
    } catch {
      setStatus("Tempel teks langsung di kolom.");
    }
    textField.current?.focus();
  }

  async function send() {
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { [durationHeader]: duration },
        body: text,
      });
      if (response.status === 429) {
        setStatus(limitMessage);
        return;
      }
      if (!response.ok) throw new Error();
      const data: { code: string; expiresAt: number } = await response.json();
      if (!codePattern.test(data.code) || !Number.isFinite(data.expiresAt))
        throw new Error();
      setShare(data);
    } catch {
      setStatus("Kode belum bisa dibuat. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  if (share) {
    return (
      <div className="grid gap-4">
        <div className="flex flex-col items-center gap-4 rounded-xl border bg-muted/35 px-4 py-7 text-center sm:py-9">
          <p className="text-base font-semibold">Kode berbagi</p>
          <p aria-label={share.code.split("").join(" ")} className="flex gap-2">
            {share.code.split("").map((letter, index) => (
              <span
                key={index}
                aria-hidden="true"
                className="grid size-14 place-items-center rounded-lg border border-primary/20 bg-card font-mono text-3xl font-semibold text-primary shadow-xs sm:size-16"
              >
                {letter}
              </span>
            ))}
          </p>
          <p className="text-sm text-muted-foreground">
            Masukkan kode ini di tab Terima pada perangkat lain.
          </p>
          <Badge variant="secondary">
            <Timer className="size-4" aria-hidden="true" />
            Berlaku {duration} menit
          </Badge>
        </div>
        <Button
          variant="outline"
          className="min-h-11 justify-self-center"
          onClick={() => {
            setShare(null);
            setText("");
          }}
        >
          Bagikan teks lain
        </Button>
      </div>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <FieldGroup>
        <Field data-invalid={tooLong}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FieldLabel htmlFor={textId}>Teks yang dibagikan</FieldLabel>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => void paste()}
            >
              <Clipboard data-icon="inline-start" />
              Tempel
            </Button>
          </div>
          <Textarea
            ref={textField}
            id={textId}
            className="min-h-36 max-h-80 sm:min-h-48"
            placeholder="Tempel tautan, catatan, atau cuplikan kode…"
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setStatus("");
            }}
            disabled={busy}
            aria-invalid={tooLong}
            aria-describedby={textId + "-size"}
          />
          <p
            id={textId + "-size"}
            className="text-right text-xs tabular-nums text-muted-foreground"
          >
            {byteCount.toLocaleString("id-ID")} /{" "}
            {maxBytes.toLocaleString("id-ID")} byte
          </p>
          {tooLong && (
            <p role="alert" className="text-destructive">
              Teks melebihi 16 KB.
            </p>
          )}
        </Field>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 border-t border-border pt-4">
          <Field>
            <FieldLabel htmlFor={durationId}>Durasi kode</FieldLabel>
            <Select
              value={duration}
              disabled={busy}
              onValueChange={(next) => {
                if (next && isDuration(next)) setDuration(next);
              }}
            >
              <SelectTrigger
                id={durationId}
                className="w-full data-[size=default]:h-11 sm:w-36"
              >
                <Timer aria-hidden="true" />
                <SelectValue>{duration} menit</SelectValue>
              </SelectTrigger>
              <SelectContent align="start" alignItemWithTrigger={false}>
                <SelectGroup>
                  {durations.map((minutes) => (
                    <SelectItem key={minutes} value={minutes}>
                      {minutes} menit
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Button
            size="lg"
            className="min-h-11 sm:self-end"
            type="submit"
            disabled={busy || !text.trim() || tooLong}
          >
            {busy ? "Membuat kode…" : "Buat kode"}
            <ArrowUpRight data-icon="inline-end" />
          </Button>
        </div>
        <p
          role="status"
          className="text-center text-sm text-muted-foreground empty:hidden"
        >
          {status}
        </p>
      </FieldGroup>
    </form>
  );
}

function Receive() {
  const codeId = useId();
  const codeHintId = useId();
  const textId = useId();
  const field = useRef<HTMLTextAreaElement>(null);
  const [code, setCode] = useState("");
  const [text, setText] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedAt, setCopiedAt] = useState<number | null>(null);

  useEffect(() => {
    if (copiedAt === null) return;
    const timer = setTimeout(() => setCopiedAt(null), 2000);
    return () => clearTimeout(timer);
  }, [copiedAt]);

  async function receive() {
    setBusy(true);
    setStatus("");
    try {
      const response = await fetch(endpoint, {
        method: "PUT",
        headers: { Authorization: "Bearer " + code },
      });
      if (response.status === 429) {
        setStatus(limitMessage);
        return;
      }
      if (response.status === 404) {
        setStatus("Kode salah, sudah dipakai, atau kedaluwarsa.");
        return;
      }
      if (!response.ok) throw new Error();
      const data: { text: string } = await response.json();
      if (typeof data.text !== "string") throw new Error();
      setText(data.text);
    } catch {
      setStatus("Teks belum bisa dibuka. Coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (text === null) return;
    try {
      await navigator.clipboard.writeText(text);
      setStatus("");
      setCopiedAt(Date.now());
    } catch {
      setCopiedAt(null);
      field.current?.focus();
      field.current?.select();
      setStatus("Teks dipilih. Salin dari kolom teks.");
    }
  }

  return (
    <div className="grid gap-4">
      {text === null ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void receive();
          }}
        >
          <FieldGroup className="items-center py-3 sm:py-5">
            <Field className="items-center text-center">
              <div className="flex justify-center">
                <span className="grid size-11 place-items-center rounded-xl bg-primary/10 text-primary">
                  <KeyRound className="size-5" aria-hidden="true" />
                </span>
              </div>
              <FieldLabel
                htmlFor={codeId}
                className="justify-center text-base font-semibold"
              >
                Kode dari perangkat pengirim
              </FieldLabel>
              <p id={codeHintId} className="text-sm text-muted-foreground">
                Ketik atau tempel tiga karakter.
              </p>
              <InputOTP
                id={codeId}
                maxLength={3}
                aria-describedby={codeHintId}
                containerClassName="justify-center"
                pattern="[23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjklmnpqrstuvwxyz]*"
                inputMode="text"
                autoCapitalize="characters"
                autoComplete="off"
                value={code}
                onChange={(value) => {
                  setCode(value.toUpperCase());
                  setStatus("");
                }}
                pasteTransformer={(value) =>
                  value
                    .toUpperCase()
                    .replace(/[^23456789ABCDEFGHJKLMNPQRSTUVWXYZ]/g, "")
                }
                disabled={busy}
              >
                <InputOTPGroup>
                  {[0, 1, 2].map((index) => (
                    <InputOTPSlot
                      key={index}
                      index={index}
                      className="size-14 font-mono text-2xl sm:size-16"
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
            </Field>
            <Button
              size="lg"
              className="min-h-11 min-w-42 self-center"
              type="submit"
              disabled={busy || !codePattern.test(code)}
            >
              {busy ? "Membuka teks…" : "Buka teks"}
            </Button>
          </FieldGroup>
        </form>
      ) : (
        <>
          <Field>
            <FieldLabel htmlFor={textId}>Teks diterima</FieldLabel>
            <Textarea
              ref={field}
              id={textId}
              className="min-h-36 max-h-80 sm:min-h-48"
              value={text}
              readOnly
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            <Button
              size="lg"
              className="min-h-11 min-w-30"
              aria-label="Salin teks"
              onClick={() => void copy()}
            >
              <CopyFeedback copied={copiedAt !== null} label="Salin teks" />
            </Button>
            <Button
              size="lg"
              className="min-h-11"
              variant="outline"
              onClick={() => {
                setCopiedAt(null);
                setText(null);
                setCode("");
                setStatus("");
              }}
            >
              Buka kode lain
            </Button>
          </div>
        </>
      )}
      <p
        role="status"
        className="text-center text-sm text-muted-foreground empty:hidden"
      >
        {status}
      </p>
    </div>
  );
}

export function Relay() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-6 sm:px-8 sm:py-10">
      <header className="mb-5 flex items-center gap-3 sm:mb-6">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
          <ArrowLeftRight className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h1 className="font-heading text-3xl font-semibold">Relay</h1>
          <p className="text-sm text-muted-foreground">
            Kirim teks antarperangkat
          </p>
        </div>
      </header>
      <Card>
        <CardContent className="sm:px-7">
          <Tabs defaultValue="send" className="gap-6">
            <TabsList
              aria-label="Mode Relay"
              className="w-full group-data-horizontal/tabs:h-11"
            >
              <TabsTrigger value="send">
                <ArrowUpRight /> Kirim
              </TabsTrigger>
              <TabsTrigger value="receive">
                <Hash /> Terima
              </TabsTrigger>
            </TabsList>
            <TabsContent value="send" keepMounted>
              <Send />
            </TabsContent>
            <TabsContent value="receive" keepMounted>
              <Receive />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      <p className="mt-3 flex items-start gap-2 px-1 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        Kode dapat dibuka sekali. Hindari mengirim kata sandi atau OTP.
      </p>
    </main>
  );
}
