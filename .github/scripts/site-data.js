// Writes two small files that the site reads:
//   changelog-auto.json  the latest commits (for the Changelog page)
//   photos-auto.json     every picture inside IMAGE_FOLDER (for the Photos page)
// It runs on GitHub after every push (see site-data.yml). No packages needed.

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

// The folder the Photos page watches. Keep it the same as "folder" in autoPhotos (content.js).
const IMAGE_FOLDER = "images";
const COMMITS = 300;

function listCommits() {
  const text = execFileSync("git", ["log", "-n", String(COMMITS), "--pretty=format:%cI%x1f%s"], { encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });

  return text.split("\n").filter(Boolean).map(function (line) {
    const parts = line.split("\x1f");

    return { date: parts[0], message: parts.slice(1).join("\x1f") };
  });
}

function listImages(folder) {
  const found = [];

  (function walk(dir) {
    if (!fs.existsSync(dir)) {
      return;
    }

    fs.readdirSync(dir, { withFileTypes: true }).forEach(function (entry) {
      const full = path.posix.join(dir, entry.name);

      if (entry.isDirectory()) {
        walk(full);
      } else if (/\.(jpe?g|png|gif|webp|avif)$/i.test(entry.name)) {
        found.push(full);
      }
    });
  })(folder);

  return found.sort();
}

fs.writeFileSync("changelog-auto.json", JSON.stringify(listCommits(), null, 1) + "\n");
fs.writeFileSync("photos-auto.json", JSON.stringify(listImages(IMAGE_FOLDER), null, 1) + "\n");
console.log("Saved changelog-auto.json and photos-auto.json");