import assert from "node:assert/strict";
import test from "node:test";

import { arrangeProjects } from "../app/lib/project-layout.ts";
import { homeProjects, listedAndUnlistedProjects, nextProject, projects } from "../app/lib/projects.ts";

/** The rows a visitor sees: pairs share one. */
function rows(places) {
  const result = [];
  for (let index = 0; index < places.length; index += 1) {
    const { layout, place } = places[index];
    if (place === "full") result.push(layout);
    else {
      const other = places[index += 1];
      assert.deepEqual([place, other?.place].sort(), ["large", "small"], "a pair fills its row");
      result.push(`pair ${place}`);
    }
  }
  return result;
}

test("any number of projects fills every row, and no row looks like the one before", () => {
  for (let count = 0; count <= 40; count += 1) {
    const places = arrangeProjects(count);
    assert.equal(places.length, count);
    const seen = rows(places);
    for (let index = 1; index < seen.length; index += 1) assert.notEqual(seen[index], seen[index - 1], `${count} projects, row ${index + 1}`);
    assert.ok(seen.filter((row) => row === "wide").length <= 1 && (!seen.includes("wide") || seen.at(-1) === "wide"), `${count}: only the last row is a banner`);
  }
});

test("the first rows stay the same when projects are added at the end", () => {
  assert.deepEqual(rows(arrangeProjects(1)), ["feature"]);
  assert.deepEqual(rows(arrangeProjects(2)), ["feature", "wide"]);
  assert.deepEqual(rows(arrangeProjects(3)), ["feature", "pair large"]);
  assert.deepEqual(rows(arrangeProjects(8)), ["feature", "pair large", "mirrored", "pair small", "feature", "wide"]);
  for (let count = 3; count < 30; count += 1) assert.deepEqual(arrangeProjects(count + 3).slice(0, count - 2), arrangeProjects(count).slice(0, count - 2));
});

test("every project has its own address, and the next links go through the whole list", () => {
  const all = listedAndUnlistedProjects;
  assert.equal(new Set(all.map((project) => project.slug)).size, all.length);
  assert.equal(new Set(all.map((project) => project.id)).size, all.length);
  assert.equal(homeProjects.length, 3);
  let project = projects[0];
  const visited = projects.map(() => (project = nextProject(project)).id);
  assert.deepEqual([...visited].sort(), projects.map((item) => item.id).sort());
  for (const item of all) assert.ok(projects.includes(nextProject(item)));
});
