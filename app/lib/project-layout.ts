/**
 * How the work page arranges its projects. Only the number of projects and
 * their order matter, so any list, now or from a future admin page, gets a
 * complete layout: no gaps, no lonely half rows and never the same row twice.
 */

/** "mirrored" is a feature with the picture on the right; "wide" is a banner with the text below. */
export type ProjectLayout = "feature" | "mirrored" | "stacked" | "wide";
export type ProjectPlace = { layout: ProjectLayout; place: "full" | "large" | "small" };

/**
 * One big project, then a pair, and so on. The big pictures switch sides, and
 * so does the larger half of each pair. A last project that is alone on its
 * row closes the page as a banner.
 */
export function arrangeProjects(count: number): ProjectPlace[] {
  const places: ProjectPlace[] = [];
  for (let round = 0; places.length < count; round += 1) {
    const even = round % 2 === 0;
    const left = count - places.length;
    if (left === 1 && round > 0) {
      places.push({ layout: "wide", place: "full" });
      break;
    }
    places.push({ layout: even ? "feature" : "mirrored", place: "full" });
    if (left === 2) places.push({ layout: "wide", place: "full" });
    if (left > 2) places.push({ layout: "stacked", place: even ? "large" : "small" }, { layout: "stacked", place: even ? "small" : "large" });
  }
  return places;
}
