import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Top History",
    short_name: "Top History",
    description: "Interactive history quiz and classroom league platform for school students.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ff5a1f",
    icons: [
      {
        src: "/logo.png",
        sizes: "332x534",
        type: "image/png",
      },
    ],
  };
}
