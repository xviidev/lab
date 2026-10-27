/** Bundled icon fallbacks for offline canvas rendering. */
import { createElement } from "react";
import {
  Sparkles,
  Shirt,
  ShoppingBag,
  Star,
  Flower2,
  Heart,
  Leaf,
  Gem,
} from "lucide-react";
const choices = {
  sparkles: Sparkles,
  shirt: Shirt,
  bag: ShoppingBag,
  star: Star,
  flower: Flower2,
  heart: Heart,
  leaf: Leaf,
  gem: Gem,
};
export async function localIconDataUrl(name: string, color: string) {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const key = name.split(":").at(-1) as keyof typeof choices;
  const svg = renderToStaticMarkup(
    createElement(choices[key] ?? Sparkles, { color, size: 48 }),
  );
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
