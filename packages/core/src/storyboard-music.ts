import { storyboardCatalog } from "./storyboard-catalog";

const musicFiles = import.meta.glob<string>("./assets/storyboard-music/*.flac", {
  eager: true,
  query: "?url",
  import: "default",
});

export const builtInMusic = Object.entries(storyboardCatalog).map(([id, track]) => {
  const audioId = "audioId" in track ? track.audioId : id;
  return {
    id,
    ...track,
    url: musicFiles[`./assets/storyboard-music/${audioId}.flac`],
  };
});
