import { useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowLeftRight,
  Clapperboard,
  FolderOpen,
  Layers2,
  Scan,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@evetry/ui/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@evetry/ui/components/ui/card";
import { Input } from "@evetry/ui/components/ui/input";
import { Field, FieldGroup, FieldLabel } from "@evetry/ui/components/ui/field";
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@evetry/ui/components/ui/empty";
import { Alert, AlertDescription } from "@evetry/ui/components/ui/alert";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
} from "@evetry/ui/components/ui/alert-dialog";
import {
  db,
  exportProject,
  importProject,
  type Project,
} from "@evetry/core/projects";

const routeFor: Record<Project["app"], "/forma" | "/spark" | "/reel"> = {
  forma: "/forma",
  spark: "/spark",
  reel: "/reel",
};
const appName: Record<Project["app"], string> = {
  forma: "Forma",
  spark: "Spark",
  reel: "Reel",
};
const appIcon: Record<Project["app"], typeof Layers2> = {
  forma: Layers2,
  spark: Sparkles,
  reel: Clapperboard,
};

export function Launcher() {
  const projects = useLiveQuery(() =>
    db.projects.orderBy("updatedAt").reverse().toArray(),
  );
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [pending, setPending] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const filtered = projects?.filter((project) =>
    `${project.name} ${project.app}`
      .toLocaleLowerCase("id-ID")
      .includes(query.toLocaleLowerCase("id-ID")),
  );

  async function importFile(file?: File) {
    if (!file) return;
    setPending(true);
    setMessage("");
    try {
      const project = await importProject(file);
      await navigate({
        to: routeFor[project.app],
        search: { project: project.id },
      });
    } catch {
      setMessage(
        "Proyek tidak dapat diimpor. Gunakan berkas cadangan Lab yang valid, maksimal 100 MB.",
      );
    } finally {
      setPending(false);
    }
  }
  async function deleteProject() {
    if (!deleting) return;
    setPending(true);
    try {
      await db.transaction(
        "rw",
        [
          db.projects,
          db.assets,
          db.workspaces,
          db.videos,
          db.videoAssets,
          db.reelProjects,
          db.reelAssets,
        ],
        async () => {
          const videos = await db.videos
            .where("ownerId")
            .equals(deleting.id)
            .toArray();
          for (const video of videos)
            await db.videoAssets.where("projectId").equals(video.id).delete();
          await db.videos.where("ownerId").equals(deleting.id).delete();
          await db.reelAssets.where("projectId").equals(deleting.id).delete();
          await db.reelProjects.delete(deleting.id);
          await db.workspaces.delete(deleting.id);
          await db.projects.delete(deleting.id);
          await db.assets.delete(deleting.id);
        },
      );
      setDeleting(null);
    } catch {
      setMessage("Proyek gagal dihapus. Coba lagi.");
      setDeleting(null);
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="page launcher">
      <div className="launcher-heading">
        <div>
          <h1>Evetry Lab</h1>
        </div>
        <Button
          variant="outline"
          disabled={pending}
          onClick={() => input.current?.click()}
        >
          <Upload data-icon="inline-start" />
          Impor proyek
        </Button>
        <input
          ref={input}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={(e) => {
            void importFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      <section aria-labelledby="apps-title">
        <div className="section-heading">
          <h2 id="apps-title">
            Aplikasi <span>5</span>
          </h2>
        </div>
        <div className="app-grid">
          <Card>
            <CardHeader>
              <CardTitle>
                <div className="app-identity">
                  <span className="app-symbol forma-symbol">
                    <Layers2 />
                  </span>
                  <span>Forma</span>
                </div>
              </CardTitle>
              <CardDescription>Banner</CardDescription>
            </CardHeader>

            <CardFooter className="justify-end">
              <Button
                size="sm"
                render={<Link to="/forma" />}
                nativeButton={false}
              >
                Buka Forma
                <ArrowRight data-icon="inline-end" />
              </Button>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>
                <div className="app-identity">
                  <span className="app-symbol spark-symbol">
                    <Sparkles />
                  </span>
                  <span>Spark</span>
                </div>
              </CardTitle>
              <CardDescription>Prompt foto dan video</CardDescription>
            </CardHeader>

            <CardFooter className="justify-end">
              <Button
                size="sm"
                render={<Link to="/spark" />}
                nativeButton={false}
              >
                Buka Spark
                <ArrowRight data-icon="inline-end" />
              </Button>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>
                <div className="app-identity">
                  <span className="app-symbol reel-symbol">
                    <Clapperboard />
                  </span>
                  <span>Reel</span>
                </div>
              </CardTitle>
              <CardDescription>Video</CardDescription>
            </CardHeader>
            <CardFooter className="justify-end">
              <Button
                size="sm"
                render={<Link to="/reel" />}
                nativeButton={false}
              >
                Buka Reel
                <ArrowRight data-icon="inline-end" />
              </Button>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>
                <div className="app-identity">
                  <span className="app-symbol reel-symbol">
                    <Scan />
                  </span>
                  <span>Still</span>
                </div>
              </CardTitle>
              <CardDescription>Ambil gambar dari video</CardDescription>
            </CardHeader>
            <CardFooter className="justify-end">
              <Button size="sm" render={<Link to="/still" />} nativeButton={false}>
                Buka Still
                <ArrowRight data-icon="inline-end" />
              </Button>
            </CardFooter>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>
                <div className="app-identity">
                  <span className="app-symbol reel-symbol">
                    <ArrowLeftRight />
                  </span>
                  <span>Relay</span>
                </div>
              </CardTitle>
              <CardDescription>Kirim teks antarperangkat</CardDescription>
            </CardHeader>
            <CardFooter className="justify-end">
              <Button size="sm" render={<Link to="/relay" />} nativeButton={false}>
                Buka Relay
                <ArrowRight data-icon="inline-end" />
              </Button>
            </CardFooter>
          </Card>
        </div>
      </section>

      <section className="projects-section" aria-labelledby="projects-title">
        <div className="section-heading project-section-heading">
          <div>
            <h2 id="projects-title">
              Proyek <span>{projects?.length ?? 0}</span>
            </h2>
          </div>
          <FieldGroup className="project-search">
            <Field>
              <FieldLabel htmlFor="project-search" className="sr-only">
                Cari proyek
              </FieldLabel>
              <div className="search-control">
                <Search size={16} aria-hidden="true" />
                <Input
                  id="project-search"
                  type="search"
                  placeholder="Cari proyek…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
            </Field>
          </FieldGroup>
        </div>
        {message && (
          <Alert variant="destructive">
            <AlertDescription>{message}</AlertDescription>
          </Alert>
        )}
        {filtered?.length ? (
          <div className="project-grid">
            {filtered.map((project) => (
              <Card size="sm" key={project.id}>
                <CardContent>
                  <div className="project-row">
                    <Link
                      className="project-open"
                      to={routeFor[project.app]}
                      search={{ project: project.id }}
                    >
                      <span className="project-symbol">
                        {(() => {
                          const Icon = appIcon[project.app];
                          return <Icon />;
                        })()}
                      </span>
                      <div>
                        <h3>{project.name}</h3>
                        <p>
                          {appName[project.app]}
                          <span>·</span>
                          {new Date(project.updatedAt).toLocaleDateString(
                            "id-ID",
                            { day: "numeric", month: "short" },
                          )}
                        </p>
                      </div>
                    </Link>
                    <div className="project-actions">
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Ekspor ${project.name}`}
                        onClick={() =>
                          void exportProject(project).catch((error: unknown) =>
                            setMessage(
                              error instanceof Error
                                ? error.message
                                : "Ekspor gagal. Coba lagi.",
                            ),
                          )
                        }
                      >
                        <ArrowDownToLine />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus ${project.name}`}
                        onClick={() => setDeleting(project)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                {query ? <Search /> : <FolderOpen />}
              </EmptyMedia>
              <EmptyTitle>
                {!projects
                  ? "Memuat proyek…"
                  : query
                    ? "Proyek tidak ditemukan"
                    : "Belum ada proyek"}
              </EmptyTitle>
              <EmptyDescription>
                {query
                  ? "Coba nama proyek atau nama aplikasi yang lain."
                  : "Buka Forma, Spark atau Reel untuk membuat proyek."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>

      <AlertDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open && !pending) setDeleting(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus proyek ini?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleting?.name}” beserta seluruh medianya akan dihapus dari
              perangkat ini. Tindakan ini tidak dapat dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Batal</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => void deleteProject()}
            >
              {pending ? "Menghapus…" : "Hapus proyek"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
