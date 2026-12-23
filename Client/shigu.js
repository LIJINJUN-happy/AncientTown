import { mountVolumeStory } from "./volume-story-ui.js";

const slot = new URLSearchParams(location.search).get("slot") === "2" ? 2 : 1;
for (const link of document.querySelectorAll(".shigu-nav a")) {
  const href = new URL(link.getAttribute("href"), location.href);
  if (slot === 2) href.searchParams.set("slot", "2");
  if (link.textContent.includes("青岚")) href.searchParams.set("story", "1");
  link.setAttribute("href", href.pathname.split("/").pop() + href.search);
}
mountVolumeStory({ townId: "shigu", slot });
