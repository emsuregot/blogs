/* ==========================================================================
   Writing format (a small, friendly Markdown)
   ========================================================================== */

function imageHtml(alt, url) {
  return '<img src="' + escapeHtml(safeUrl(url)) + '" alt="' + escapeHtml(alt) + '" loading="lazy">';
}

// Handles links, images, bold, italic, code and bare web addresses inside a line.
function renderInline(text) {
  const saved = [];

  // Finished pieces of HTML are set aside, so later steps can't mangle them.
  function keep(html) {
    saved.push(html);
    return "\u0000" + (saved.length - 1) + "\u0000";
  }

  let result = text;

  // ![caption](link)
  result = result.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (match, alt, url) {
    return keep(imageHtml(alt, url));
  });

  // [text](link)
  result = result.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (match, label, url) {
    return keep(linkHtml(label, url));
  });

  // `code`
  result = result.replace(/`([^`]+)`/g, function (match, code) {
    return keep("<code>" + escapeHtml(code) + "</code>");
  });

  // https://bare-links.com
  result = result.replace(/https?:\/\/[^\s<]*[^\s<.,;:!?)]/g, function (url) {
    return keep(linkHtml(url, url));
  });

  result = escapeHtml(result);
  result = result.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  result = result.replace(/\*(.+?)\*/g, "<em>$1</em>");

  return result.replace(/\u0000(\d+)\u0000/g, function (match, index) {
    return saved[Number(index)];
  });
}

function isImageLine(line) {
  const markdownImage = /^!\[[^\]]*\]\([^)\s]+\)$/;
  const bareImageLink = /^https?:\/\/\S+\.(jpe?g|png|gif|webp|avif|svg)(\?\S*)?$/i;

  return markdownImage.test(line) || bareImageLink.test(line);
}

function parseImageLine(line) {
  const match = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);

  if (match) {
    return { alt: match[1], url: match[2] };
  }

  return { alt: "", url: line };
}

// One image becomes a full-width picture, several become a grid.
function renderImages(lines) {
  const figures = lines.map(function (line) {
    const image = parseImageLine(line);
    const link = escapeHtml(safeUrl(image.url));
    const caption = image.alt ? "<figcaption>" + escapeHtml(image.alt) + "</figcaption>" : "";

    return (
      "<figure>" +
        '<a href="' + link + '" target="_blank" rel="noopener noreferrer">' +
          imageHtml(image.alt, image.url) +
        "</a>" +
        caption +
      "</figure>"
    );
  });

  const layout = figures.length > 1 ? "gallery" : "single";

  return '<div class="images ' + layout + '">' + figures.join("") + "</div>";
}

function renderBlock(block) {
  const lines = block
    .split("\n")
    .map(function (line) { return line.trim(); })
    .filter(Boolean);

  if (lines.length === 0) {
    return "";
  }

  const first = lines[0];

  // Divider
  if (/^(-{3,}|\*{3,})$/.test(first)) {
    return "<hr>";
  }

  // Headings. Any lines underneath are treated as their own block.
  const heading = first.match(/^(#{1,3})\s+(.+)$/);

  if (heading) {
    const level = Math.max(2, heading[1].length);
    const rest = lines.slice(1).join("\n");
    const title = "<h" + level + ">" + renderInline(heading[2]) + "</h" + level + ">";

    return rest ? title + "\n" + renderBlock(rest) : title;
  }

  // Quote
  if (lines.every(function (line) { return line.startsWith(">"); })) {
    const quote = lines.map(function (line) {
      return renderInline(line.replace(/^>\s?/, ""));
    });

    return "<blockquote><p>" + quote.join("<br>") + "</p></blockquote>";
  }

  // Bullet list
  if (lines.every(function (line) { return /^[-*]\s+/.test(line); })) {
    const items = lines.map(function (line) {
      return "<li>" + renderInline(line.replace(/^[-*]\s+/, "")) + "</li>";
    });

    return "<ul>" + items.join("") + "</ul>";
  }

  // Numbered list
  if (lines.every(function (line) { return /^\d+\.\s+/.test(line); })) {
    const items = lines.map(function (line) {
      return "<li>" + renderInline(line.replace(/^\d+\.\s+/, "")) + "</li>";
    });

    return "<ol>" + items.join("") + "</ol>";
  }

  // Images
  if (lines.every(isImageLine)) {
    return renderImages(lines);
  }

  // Normal paragraph
  return "<p>" + lines.map(renderInline).join("<br>") + "</p>";
}

function renderMarkdown(source) {
  return source
    .trim()
    .split(/\n\s*\n/)
    .map(renderBlock)
    .filter(Boolean)
    .join("\n");
}

// A short plain-text summary, used when a post has no excerpt of its own.
function makeExcerpt(body) {
  const plain = body
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/^[#>*\-\s]+/gm, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return plain.length > 140 ? plain.slice(0, 140).trim() + "…" : plain;
}

// Gives every post a web address, built from its title if none is set.
posts.forEach(function (post, index) {
  post.slug = post.slug || slugify(post.title) || "post-" + (index + 1);
});


/* ==========================================================================
   Post pages and files
   Every post becomes its own page: posts/<address>.html
   ========================================================================== */

function metaHtml(date) {
  const text = formatDate(date);

  return text ? '<span class="meta">' + text + "</span>" : "";
}

function articleHtml(post) {
  const cover = post.cover
    ? '<figure class="cover">' + imageHtml(post.title || "", post.cover) + "</figure>"
    : "";

  const inner = [
    "<h1>" + escapeHtml(post.title || "Untitled") + "</h1>",
    metaHtml(post.date),
    cover,
    renderMarkdown(post.body || "")
  ].filter(Boolean).join("\n");

  return '<article class="article">\n' + indent(inner, 2) + "\n</article>";
}

function indent(text, spaces) {
  const padding = " ".repeat(spaces);

  return text
    .split("\n")
    .map(function (line) { return padding + line; })
    .join("\n");
}

// The complete HTML file for one post.
function buildPostPage(post) {
  const title = post.title || "Untitled";
  const description = post.excerpt || makeExcerpt(post.body || "");

  const head = [
    '  <meta charset="UTF-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    "  <title>" + escapeHtml(title + " | " + siteName) + "</title>",
    '  <meta name="description" content="' + escapeHtml(description) + '">',
    '  <meta property="og:title" content="' + escapeHtml(title) + '">',
    '  <meta property="og:description" content="' + escapeHtml(description) + '">'
  ];

  if (post.cover) {
    head.push('  <meta property="og:image" content="' + escapeHtml(post.cover) + '">');
  }

  return [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "<head>",
    head.join("\n"),
    "",
    "  <!-- Sets the colour theme before the page paints, so it doesn't flash. -->",
    "  <script>",
    "    (function () {",
    "      try {",
    '        var saved = localStorage.getItem("theme");',
    '        var dark = window.matchMedia("(prefers-color-scheme: dark)").matches;',
    '        document.documentElement.setAttribute("data-theme", saved || (dark ? "dark" : "light"));',
    "      } catch (error) {}",
    "    })();",
    "  </script>",
    "",
    '  <link rel="preconnect" href="https://fonts.googleapis.com">',
    '  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    '  <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&display=swap" rel="stylesheet">',
    "",
    '  <link rel="stylesheet" href="../style.css">',
    "</head>",
    '<body data-root="../" data-page="post">',
    "",
    '  <main id="app">',
    '    <div class="view">',
    indent(articleHtml(post), 6),
    '      <a class="back-link" href="../index.html#/writing">Back to all posts</a>',
    "    </div>",
    "  </main>",
    "",
    '  <script src="../content.js"></script>',
    '  <script src="../common.js"></script>',
    "</body>",
    "</html>",
    ""
  ].join("\n");
}

function isUsed(post) {
  return Boolean(post.title.trim() || post.body.trim());
}

// Posts with no title and no text are left out of everything.
function usedPosts(list) {
  return list.filter(isUsed);
}

// Gives new posts a page address, made from the title and never repeated.
function assignSlugs(list) {
  const taken = new Set(list.map(function (post) { return post.slug; }).filter(Boolean));

  list.forEach(function (post) {
    if (post.slug || !isUsed(post)) {
      return;
    }

    const base = slugify(post.title) || "post";
    let slug = base;
    let number = 2;

    while (taken.has(slug)) {
      slug = base + "-" + number;
      number += 1;
    }

    post.slug = slug;
    taken.add(slug);
  });
}

const POSTS_FILE_HEADER = [
  "/* ==========================================================================",
  "   Your blog posts",
  "   This file is written by the editor (open index.html#/write), so it is",
  "   best not to edit it by hand. Write and publish your posts in the editor.",
  "",
  "   Inside a post's body you can use:",
  "",
  "     Leave a blank line between paragraphs.",
  "",
  "     ## A heading",
  "     > A quote",
  "     - A bullet point (start each line with \"- \")",
  "     **bold**   *italic*   `code`",
  "",
  "     [link text](https://example.com)      a hyperlink",
  "     https://example.com                   a bare link also works",
  "     ![Caption](https://site.com/pic)      an image with a caption",
  "     https://site.com/photo.jpg            an image link on its own line",
  "",
  "     Several image lines together (no blank line between) become a photo grid.",
  "   ========================================================================== */",
  "",
  ""
].join("\n");

// Makes text safe to place between backticks in posts.js.
function escapeForTemplate(text) {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${");
}

function buildPostCode(post) {
  const lines = [
    "  {",
    "    slug: " + JSON.stringify(post.slug) + ",",
    "    title: " + JSON.stringify(post.title) + ",",
    "    date: " + JSON.stringify(post.date) + ","
  ];

  if (post.cover) {
    lines.push("    cover: " + JSON.stringify(post.cover) + ",");
  }

  if (post.excerpt) {
    lines.push("    excerpt: " + JSON.stringify(post.excerpt) + ",");
  }

  lines.push("    body: `");
  lines.push(escapeForTemplate(post.body.trim()));
  lines.push("    `");
  lines.push("  }");

  return lines.join("\n");
}

function buildPostsFile(list) {
  return POSTS_FILE_HEADER + "const posts = [\n" + list.map(buildPostCode).join(",\n\n") + "\n];\n";
}


/* ==========================================================================
   Zip file (for the manual route)
   A small zip writer, so one download holds everything that changed.
   ========================================================================== */

const crcTable = (function () {
  const table = [];

  for (let n = 0; n < 256; n++) {
    let value = n;

    for (let k = 0; k < 8; k++) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }

    table.push(value >>> 0);
  }

  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;

  for (let i = 0; i < bytes.length; i++) {
    crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

// files: a list of { name, text }. Returns a Blob of the zip.
function buildZip(files) {
  const encoder = new TextEncoder();
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

  const body = [];
  const directory = [];
  let offset = 0;

  files.forEach(function (file) {
    const name = encoder.encode(file.name);
    const data = encoder.encode(file.text);
    const crc = crc32(data);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, 0, true);
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(10, 0, true);
    entry.setUint16(12, dosTime, true);
    entry.setUint16(14, dosDate, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, data.length, true);
    entry.setUint32(24, data.length, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offset, true);

    body.push(new Uint8Array(local.buffer), name, data);
    directory.push(new Uint8Array(entry.buffer), name);

    offset += 30 + name.length + data.length;
  });

  const directorySize = directory.reduce(function (total, part) {
    return total + part.length;
  }, 0);

  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);

  return new Blob(body.concat(directory, [new Uint8Array(end.buffer)]), { type: "application/zip" });
}

function downloadBlob(name, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}


/* ==========================================================================
   Publishing to GitHub (the automatic route)
   Your site's files live in a GitHub repository, and your host (GitHub Pages,
   Netlify or Cloudflare Pages) updates the site whenever the repository changes.
   ========================================================================== */

const STATE_KEY = "blog-editor-v2";
const GITHUB_KEY = "blog-github";

function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (error) {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Storage can be blocked. Downloading the zip still works.
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    // Nothing to remove.
  }
}

function loadGithub() {
  const saved = readStorage(GITHUB_KEY) || {};

  return {
    owner: saved.owner || "",
    repo: saved.repo || "",
    branch: saved.branch || "main",
    folder: saved.folder || "",
    token: saved.token || ""
  };
}

function githubReady(settings) {
  return Boolean(settings.owner && settings.repo && settings.token);
}

function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";

  bytes.forEach(function (byte) {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary);
}

function fromBase64(encoded) {
  const binary = atob(encoded.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, function (character) {
    return character.charCodeAt(0);
  });

  return new TextDecoder().decode(bytes);
}

async function githubRequest(settings, method, path, body) {
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  let url = "https://api.github.com/repos/" + settings.owner + "/" + settings.repo + "/contents/" + encodedPath;

  if (method === "GET") {
    url += "?ref=" + encodeURIComponent(settings.branch);
  }

  const headers = {
    "Accept": "application/vnd.github+json",
    "Authorization": "Bearer " + settings.token
  };

  if (body) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url, {
    method: method,
    headers: headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store"
  });

  // A missing file is normal when something is being created for the first time.
  if (response.status === 404 && method === "GET") {
    return null;
  }

  if (!response.ok) {
    let detail = "";

    try {
      detail = (await response.json()).message;
    } catch (error) {
      detail = "";
    }

    throw new Error((detail || "GitHub answered " + response.status) + " (check the username, repository, branch and token)");
  }

  return response.json();
}

// Creates or updates one file. Skips the upload when nothing has changed.
async function putFile(settings, path, text, message, knownFile) {
  const existing = knownFile === undefined ? await githubRequest(settings, "GET", path) : knownFile;

  if (existing && existing.content && fromBase64(existing.content) === text) {
    return;
  }

  await githubRequest(settings, "PUT", path, {
    message: message,
    content: toBase64(text),
    branch: settings.branch,
    sha: existing ? existing.sha : undefined
  });
}

async function removeFile(settings, path, message) {
  const existing = await githubRequest(settings, "GET", path);

  if (!existing) {
    return;
  }

  await githubRequest(settings, "DELETE", path, {
    message: message,
    sha: existing.sha,
    branch: settings.branch
  });
}

// The page addresses listed inside a posts.js file.
function slugsIn(text) {
  const found = [];

  text.replace(/^\s*slug:\s*"([^"]+)"/gm, function (match, slug) {
    found.push(slug);
    return match;
  });

  return found;
}

// Sends the changed posts, the posts list and any removals to GitHub.
async function publishToGithub(settings, state, report) {
  const used = usedPosts(state.posts);
  const folder = settings.folder.replace(/^\/+|\/+$/g, "");
  const prefix = folder ? folder + "/" : "";

  const changed = used.filter(function (post) { return post.dirty; });
  const removed = state.deleted.filter(function (slug) {
    return !used.some(function (post) { return post.slug === slug; });
  });

  report("Checking the live site…");

  const postsPath = prefix + "posts.js";
  const remote = await githubRequest(settings, "GET", postsPath);

  // Protects against publishing from an out-of-date browser and wiping posts.
  if (remote && remote.content) {
    const missing = slugsIn(fromBase64(remote.content)).filter(function (slug) {
      const known = used.some(function (post) { return post.slug === slug; });

      return !known && removed.indexOf(slug) === -1;
    });

    if (missing.length > 0) {
      const names = missing.join(", ");
      const proceed = confirm("The live site has posts that this editor doesn't have: " + names + ".\n\nPublishing will remove them. Continue?");

      if (!proceed) {
        throw new Error("Cancelled. Nothing was changed.");
      }
    }
  }

  // The posts go first, so the list never points at a page that doesn't exist.
  for (let i = 0; i < changed.length; i++) {
    const post = changed[i];

    report("Publishing " + (i + 1) + " of " + changed.length + "…");
    await putFile(settings, prefix + "posts/" + post.slug + ".html", buildPostPage(post), "Publish: " + post.title);
  }

  report("Updating the posts list…");
  await putFile(settings, postsPath, buildPostsFile(used), "Update posts list", remote);

  for (let i = 0; i < removed.length; i++) {
    report("Removing deleted posts…");
    await removeFile(settings, prefix + "posts/" + removed[i] + ".html", "Delete post: " + removed[i]);
  }
}


/* ==========================================================================
   Views
   ========================================================================== */

const app = document.getElementById("app");

// Puts a view on the page. The mode is "home", "wide" (for the editor) or empty.
function show(html, mode) {
  app.className = mode || "";
  app.innerHTML = '<div class="view">' + html + "</div>";
}

function setTitle(part) {
  document.title = part ? part + " | " + siteName : siteName;
}

function renderHome() {
  const image = homeImage
    ? '<img class="home-image" src="' + escapeHtml(safeUrl(homeImage)) + '" alt="' + escapeHtml(siteName) + '">'
    : "";

  const lines = homeLines.map(function (line) {
    return "<p>" + renderInline(line) + "</p>";
  });

  // Every page of the site, followed by your own links.
  const pageLinks = siteNav().map(function (item) {
    return { label: item.label, url: "#/" + item.route };
  });

  const links = pageLinks.concat(socialLinks).map(function (item) {
    return "<li>" + linkHtml(item.label, item.url) + "</li>";
  });

  show(`
    <div class="home-view">
      ${image}
      <div class="home-lines">${lines.join("")}</div>
      <ul class="home-links">${links.join("")}</ul>
    </div>
  `, "home");

  setTitle("");
}

function renderWriting() {
  const items = posts.map(function (post) {
    const address = "posts/" + encodeURIComponent(post.slug) + ".html";
    const excerpt = post.excerpt || makeExcerpt(post.body || "");

    const cover = post.cover
      ? '<a class="post-cover" href="' + address + '">' + imageHtml(post.title, post.cover) + "</a>"
      : "";

    return `
      <li class="post-item">
        ${cover}
        ${metaHtml(post.date)}
        <h2><a href="${address}">${escapeHtml(post.title)}</a></h2>
        ${excerpt ? "<p>" + renderInline(excerpt) + "</p>" : ""}
      </li>
    `;
  });

  const list = items.length > 0
    ? '<ul class="post-list">' + items.join("") + "</ul>"
    : '<p class="not-found">No posts yet.</p>';

  show('<h1 class="view-title">Writing</h1>' + list);

  setTitle("Writing");
}

function renderAbout() {
  show(`
    <section class="page">
      <h1>About</h1>
      ${renderMarkdown(about)}
    </section>
  `);

  setTitle("About");
}

function renderProjects() {
  const items = projects.map(function (project) {
    const name = project.url ? linkHtml(project.name, project.url) : escapeHtml(project.name);

    const image = project.image
      ? '<div class="post-cover">' + imageHtml(project.name, project.image) + "</div>"
      : "";

    const tag = project.tag ? '<span class="meta">' + escapeHtml(project.tag) + "</span>" : "";
    const description = project.description ? "<p>" + renderInline(project.description) + "</p>" : "";

    return `
      <li class="post-item">
        ${image}
        ${tag}
        <h2>${name}</h2>
        ${description}
      </li>
    `;
  });

  show('<h1 class="view-title">Projects</h1><ul class="post-list">' + items.join("") + "</ul>");

  setTitle("Projects");
}

// One of the extra pages from content.js.
function renderPage(page) {
  const updated = page.updated ? '<span class="meta">Updated ' + formatDate(page.updated) + "</span>" : "";

  show(`
    <section class="page">
      <h1>${escapeHtml(page.title)}</h1>
      ${updated}
      ${renderMarkdown(page.body || "")}
    </section>
  `);

  setTitle(page.title);
}

function renderNotFound() {
  show(`
    <p class="not-found">That page doesn't exist. <a href="#/">Go back home</a>.</p>
  `);

  setTitle("Not found");
}


/* ==========================================================================
   Editor (index.html#/write)
   Write, edit and delete posts. Then either publish straight to your site
   (needs the publishing settings) or download a zip and upload it yourself.
   ========================================================================== */

function blankPost() {
  return { slug: "", title: "", date: todayLocal(), cover: "", excerpt: "", body: "", dirty: true };
}

function freshState() {
  return {
    deleted: [],
    posts: posts.map(function (post) {
      return {
        slug: post.slug || "",
        title: post.title || "",
        date: post.date || "",
        cover: post.cover || "",
        excerpt: post.excerpt || "",
        body: (post.body || "").trim(),
        dirty: false
      };
    })
  };
}

function loadState() {
  const saved = readStorage(STATE_KEY);

  if (saved && Array.isArray(saved.posts) && saved.posts.length > 0) {
    return { posts: saved.posts, deleted: saved.deleted || [] };
  }

  return freshState();
}

function postLabel(post) {
  const name = post.title.trim() || "Untitled";

  return post.date ? name + " (" + post.date + ")" : name;
}

function insertText(textarea, text) {
  textarea.setRangeText(text, textarea.selectionStart, textarea.selectionEnd, "end");
  textarea.focus();
}

function renderEditor() {
  const github = loadGithub();

  show(`
    <section class="editor">
      <h1>Editor</h1>
      <p class="hint">Write a post, then press <strong>Publish</strong> to put it on your site, or <strong>Download zip</strong> to upload it yourself. Your work is kept in this browser as you type. Use one browser for writing.</p>

      <div class="editor-top">
        <label class="inline">Post <select id="e-select"></select></label>
        <button type="button" id="e-new">New post</button>
        <button type="button" id="e-delete">Delete post</button>
      </div>

      <div class="editor-grid">
        <div class="editor-form">
          <label>Title <input id="e-title" type="text"></label>
          <p class="slug-hint" id="e-slug"></p>
          <label>Date <input id="e-date" type="date"></label>
          <label>Cover image link (optional) <input id="e-cover" type="url" placeholder="https://"></label>
          <label>Short summary (optional) <input id="e-excerpt" type="text"></label>

          <p class="field-label">Post</p>
          <div class="toolbar" role="toolbar" aria-label="Formatting">
            <button type="button" data-action="image">Image</button>
            <button type="button" data-action="link">Link</button>
            <button type="button" data-action="heading">Heading</button>
            <button type="button" data-action="quote">Quote</button>
            <button type="button" data-action="bold">Bold</button>
          </div>
          <textarea id="e-body" rows="18" placeholder="Start writing here. Paste an image link on its own line to add a photo."></textarea>
        </div>

        <div class="editor-preview">
          <p class="field-label">Preview</p>
          <div id="e-preview" class="preview"></div>
        </div>
      </div>

      <div class="editor-footer">
        <button type="button" id="e-publish" class="primary">Publish</button>
        <button type="button" id="e-download">Download zip</button>
        <button type="button" id="e-reset">Discard changes</button>
        <span id="e-status" class="status" role="status"></span>
      </div>

      <details class="settings" id="e-settings">
        <summary>Publishing settings</summary>

        <p class="note">Needed once, for the Publish button. Your site's files must be in a GitHub repository. The token is stored only in this browser, so don't enter it on a shared computer. Use a fine-grained token limited to this one repository, with Contents set to read and write.</p>

        <div class="settings-grid">
          <label>GitHub username <input id="g-owner" type="text" autocomplete="off"></label>
          <label>Repository name <input id="g-repo" type="text" autocomplete="off"></label>
          <label>Branch <input id="g-branch" type="text" placeholder="main" autocomplete="off"></label>
          <label>Folder in the repository (empty if the site is at the top) <input id="g-folder" type="text" autocomplete="off"></label>
        </div>

        <label>Access token <input id="g-token" type="password" autocomplete="off"></label>

        <button type="button" id="g-save">Save settings</button>
        <button type="button" id="g-forget">Forget settings</button>
        <span id="g-status" class="status" role="status"></span>
      </details>
    </section>
  `, "wide");

  const select = document.getElementById("e-select");
  const title = document.getElementById("e-title");
  const slugHint = document.getElementById("e-slug");
  const date = document.getElementById("e-date");
  const cover = document.getElementById("e-cover");
  const excerpt = document.getElementById("e-excerpt");
  const body = document.getElementById("e-body");
  const preview = document.getElementById("e-preview");
  const status = document.getElementById("e-status");
  const publishButton = document.getElementById("e-publish");

  let state = loadState();
  let current = 0;

  function saveState() {
    writeStorage(STATE_KEY, state);
  }

  function fillSelect() {
    select.innerHTML = state.posts
      .map(function (post, index) {
        return '<option value="' + index + '">' + escapeHtml(postLabel(post)) + "</option>";
      })
      .join("");

    select.value = String(current);
  }

  function showPreview() {
    preview.innerHTML = articleHtml(state.posts[current]);
  }

  function showAddress() {
    const post = state.posts[current];
    const slug = post.slug || slugify(post.title) || "post";

    slugHint.textContent = "Page address: posts/" + slug + ".html";
  }

  // Puts the chosen post into the form.
  function loadFields() {
    const post = state.posts[current];

    title.value = post.title;
    date.value = post.date;
    cover.value = post.cover;
    excerpt.value = post.excerpt;
    body.value = post.body;

    showPreview();
    showAddress();
  }

  // Copies what you typed into the chosen post and saves it.
  function readFields() {
    const post = state.posts[current];

    post.title = title.value.trim();
    post.date = date.value;
    post.cover = cover.value.trim();
    post.excerpt = excerpt.value.trim();
    post.body = body.value;
    post.dirty = true;

    select.options[current].textContent = postLabel(post);

    saveState();
    showPreview();
    showAddress();

    status.textContent = "";
  }

  function runAction(action) {
    const selected = body.value.slice(body.selectionStart, body.selectionEnd);

    if (action === "image") {
      const url = prompt("Paste the image link:");

      if (!url) {
        return;
      }

      const caption = (prompt("Caption (optional):") || "").replace(/[\[\]]/g, "");

      insertText(body, "\n\n![" + caption + "](" + url.trim() + ")\n\n");
    }

    if (action === "link") {
      const url = prompt("Paste the link:");

      if (!url) {
        return;
      }

      const label = selected || prompt("Link text:") || url;

      insertText(body, "[" + label + "](" + url.trim() + ")");
    }

    if (action === "heading") {
      insertText(body, "\n\n## ");
    }

    if (action === "quote") {
      insertText(body, "\n\n> ");
    }

    if (action === "bold") {
      insertText(body, "**" + (selected || "bold text") + "**");
    }
  }

  async function publish() {
    const settings = loadGithub();

    if (!githubReady(settings)) {
      document.getElementById("e-settings").open = true;
      status.textContent = "Fill in the publishing settings below first, or use Download zip.";
      return;
    }

    publishButton.disabled = true;

    try {
      assignSlugs(state.posts);
      saveState();
      showAddress();

      await publishToGithub(settings, state, function (message) {
        status.textContent = message;
      });

      state.posts.forEach(function (post) { post.dirty = false; });
      state.deleted = [];
      saveState();

      status.textContent = "Published. Your site updates in about a minute.";
    } catch (error) {
      status.textContent = "Couldn't publish: " + error.message;
    } finally {
      publishButton.disabled = false;
    }
  }

  function downloadZip() {
    assignSlugs(state.posts);
    saveState();
    showAddress();

    const used = usedPosts(state.posts);

    const files = [{ name: "posts.js", text: buildPostsFile(used) }].concat(
      used.map(function (post) {
        return { name: "posts/" + post.slug + ".html", text: buildPostPage(post) };
      })
    );

    downloadBlob("blog-update.zip", buildZip(files));

    status.textContent = "Downloaded. Delete your old posts folder, then unzip this into your site folder and upload.";
  }

  select.addEventListener("change", function () {
    current = Number(select.value);
    loadFields();
  });

  document.getElementById("e-new").addEventListener("click", function () {
    state.posts.unshift(blankPost());
    current = 0;

    fillSelect();
    loadFields();
    saveState();

    title.focus();
  });

  document.getElementById("e-delete").addEventListener("click", function () {
    const post = state.posts[current];

    if (!confirm("Delete \"" + postLabel(post) + "\"? It is removed from your site when you publish.")) {
      return;
    }

    if (post.slug) {
      state.deleted.push(post.slug);
    }

    state.posts.splice(current, 1);

    if (state.posts.length === 0) {
      state.posts.push(blankPost());
    }

    current = Math.min(current, state.posts.length - 1);

    fillSelect();
    loadFields();
    saveState();
  });

  document.querySelector(".editor-form").addEventListener("input", readFields);

  document.querySelector(".toolbar").addEventListener("click", function (event) {
    const action = event.target.dataset.action;

    if (action) {
      runAction(action);
      readFields();
    }
  });

  publishButton.addEventListener("click", publish);
  document.getElementById("e-download").addEventListener("click", downloadZip);

  document.getElementById("e-reset").addEventListener("click", function () {
    if (!confirm("Discard the changes kept in this browser and start again from the posts on your site?")) {
      return;
    }

    removeStorage(STATE_KEY);
    state = freshState();
    current = 0;

    fillSelect();
    loadFields();

    status.textContent = "Changes discarded.";
  });

  // Publishing settings
  const owner = document.getElementById("g-owner");
  const repo = document.getElementById("g-repo");
  const branch = document.getElementById("g-branch");
  const folder = document.getElementById("g-folder");
  const token = document.getElementById("g-token");
  const settingsStatus = document.getElementById("g-status");

  owner.value = github.owner;
  repo.value = github.repo;
  branch.value = github.branch;
  folder.value = github.folder;
  token.value = github.token;

  document.getElementById("g-save").addEventListener("click", function () {
    writeStorage(GITHUB_KEY, {
      owner: owner.value.trim(),
      repo: repo.value.trim(),
      branch: branch.value.trim() || "main",
      folder: folder.value.trim(),
      token: token.value.trim()
    });

    settingsStatus.textContent = "Saved in this browser.";
  });

  document.getElementById("g-forget").addEventListener("click", function () {
    removeStorage(GITHUB_KEY);

    owner.value = "";
    repo.value = "";
    branch.value = "main";
    folder.value = "";
    token.value = "";

    settingsStatus.textContent = "Settings removed from this browser.";
  });

  fillSelect();
  loadFields();
  setTitle("Editor");
}


/* ==========================================================================
   Router
   ========================================================================== */

function customPage(slug) {
  return pages.find(function (page) {
    return page.slug === slug;
  });
}

function handleRoute() {
  const hash = window.location.hash || "#/";
  const page = hash.replace("#/", "").split("/")[0];

  closeMenu();

  // The home page has no sidebar.
  document.body.classList.toggle("is-home", page === "");

  if (page === "") {
    renderHome();
    setActiveLink("home");
  } else if (page === "writing") {
    renderWriting();
    setActiveLink("writing");
  } else if (page === "about") {
    renderAbout();
    setActiveLink("about");
  } else if (page === "write") {
    renderEditor();
    setActiveLink("write");
  } else if (page === "projects" && projects.length > 0) {
    renderProjects();
    setActiveLink("projects");
  } else if (customPage(page)) {
    renderPage(customPage(page));
    setActiveLink(page);
  } else {
    renderNotFound();
    setActiveLink("");
  }

  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", handleRoute);

handleRoute();