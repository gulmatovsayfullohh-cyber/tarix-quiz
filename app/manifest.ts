import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Top History",
    short_name: "Top History",
    description: "Interactive history quiz and classroom league platform for school students.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAF8FF",
    theme_color: "#8B5CF6",
    icons: [
      {
        src: "/brand/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
