import { sparkReturnPath } from "./features/spark/library-navigation";
import {
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  lazyRouteComponent,
  Link,
} from "@tanstack/react-router";
import { ArrowLeftRight, Grid2X2, Layers2, Clapperboard, Scan, Sparkles } from "lucide-react";
import { EvetryLogo } from "@evetry/ui/components/EvetryLogo";
import { Badge } from "@evetry/ui/components/ui/badge";
import { InstallApp } from "@evetry/ui/components/install-app";
import { sparkTools } from "./features/spark/tool-catalog";
import { Launcher } from "./features/launcher";
import { AppUpdate } from "./features/app-update";

function Shell() {
  return (
    <div className="shell">
      <aside className="rail">
        <Link to="/" className="brand" aria-label="Beranda Evetry Lab">
          <EvetryLogo
            className="h-6 w-28 fill-current"
            aria-label="Evetry"
            role="img"
          />
          <Badge variant="default">Lab</Badge>
        </Link>
        <span className="rail-label">Aplikasi</span>
        <nav aria-label="Navigasi utama">
          <Link to="/" activeOptions={{ exact: true }}>
            <Grid2X2 size={18} />
            <span>Semua aplikasi</span>
          </Link>
          <Link to="/forma">
            <Layers2 size={18} />
            <span>Forma</span>
          </Link>
          <Link to="/spark">
            <Sparkles size={18} />
            <span>Spark</span>
          </Link>
          <Link to="/reel">
            <Clapperboard size={18} />
            <span>Reel</span>
          </Link>
          <Link to="/still">
            <Scan size={18} />
            <span>Still</span>
          </Link>
          <Link to="/relay">
            <ArrowLeftRight size={18} />
            <span>Relay</span>
          </Link>
        </nav>
        <div className="rail-bottom">
          <span className="version">
            Evetry Lab <span>v0.1</span>
          </span>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <Link
            to="/"
            className="mobile-wordmark"
            aria-label="Beranda Evetry Lab"
          >
            <EvetryLogo
              className="h-5 w-24 fill-current"
              role="img"
              aria-label="Evetry"
            />
            <Badge variant="outline">Lab</Badge>
          </Link>
          <span className="breadcrumb">Evetry Lab</span>
          <div className="ml-auto flex items-center gap-1">
            <AppUpdate />
            <InstallApp name="Evetry Lab" />
          </div>
        </header>
        <Outlet />
        <footer className="footer">
          <span>Evetry Lab</span>
          <span>Data proyek disimpan di browser ini.</span>
        </footer>
      </div>
    </div>
  );
}
const root = createRootRoute({
  component: Shell,
  errorComponent: () => (
    <main className="page">
      <h1>Lab belum bisa dibuka.</h1>
      <p className="intro-copy">
        Pastikan browser mengizinkan penyimpanan situs, lalu muat ulang halaman
        ini.
      </p>
      <a className="button" href="/">
        Buka ulang Lab
      </a>
    </main>
  ),
  notFoundComponent: () => (
    <main className="page">
      <h1>Halaman tidak ditemukan.</h1>
      <Link to="/">Kembali ke Lab</Link>
    </main>
  ),
});
const home = createRoute({
  getParentRoute: () => root,
  path: "/",
  component: Launcher,
});
const relay = createRoute({
  getParentRoute: () => root,
  path: "/relay",
  component: lazyRouteComponent(() => import("@evetry/relay"), "Relay"),
});
const vault = createRoute({
  getParentRoute: () => root,
  path: "/vault",
  component: lazyRouteComponent(() => import("./features/vault"), "Vault"),
});
const still = createRoute({
  getParentRoute: () => root,
  path: "/still",
  component: lazyRouteComponent(() => import("./features/still"), "Still"),
});
const validateSearch = (
  s: Record<string, unknown>,
): { project?: string; returnTo?: string } => ({
  project: typeof s.project === "string" ? s.project : undefined,
  returnTo: sparkReturnPath(s.returnTo),
});
const forma = createRoute({
  getParentRoute: () => root,
  path: "/forma",
  validateSearch,
  component: lazyRouteComponent(() => import("./features/forma"), "Forma"),
});
const spark = createRoute({
  getParentRoute: () => root,
  path: "/spark",
  validateSearch,
  component: lazyRouteComponent(
    () => import("./features/spark/index"),
    "Spark",
  ),
});
const reel = createRoute({
  getParentRoute: () => root,
  path: "/reel",
  validateSearch,
  component: lazyRouteComponent(() => import("./features/reel"), "ReelRoute"),
});
const sparkToolRoutes = sparkTools.map((tool) =>
  createRoute({
    getParentRoute: () => spark,
    path: tool.slug,
  }),
);
const sparkLibrary = createRoute({
  getParentRoute: () => spark,
  path: "pustaka",
});
const sparkProjects = createRoute({
  getParentRoute: () => spark,
  path: "proyek",
});
const sparkNewProduct = createRoute({
  getParentRoute: () => spark,
  path: "pustaka/baru",
});
const sparkProduct = createRoute({
  getParentRoute: () => spark,
  path: "pustaka/$productId",
});
export const router = createRouter({
  routeTree: root.addChildren([
    home,
    vault,
    relay,
    forma,
    reel,
    still,
    spark.addChildren([
      ...sparkToolRoutes,
      sparkLibrary,
      sparkProjects,
      sparkNewProduct,
      sparkProduct,
    ]),
  ]),
  defaultPreload: "intent",
  defaultPendingComponent: () => (
    <main className="page">
      <p role="status">Membuka ruang kerja…</p>
    </main>
  ),
});
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
