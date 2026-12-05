/* ==========================================================================
   Private blog: encryption and a small writing format.
   Everything here runs in the browser. The posts are encrypted with your
   password before they ever reach GitHub, so the public repository only holds
   scrambled text (private.json).
   ========================================================================== */

const PRIVATE_FILE = "private.json";
const PRIVATE_ITER = 600000;
const PRIVATE_AAD = new TextEncoder().encode("jeffnet-private-v1");

function pvEsc(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function pvBytesToB64(bytes) {
  let text = "";

  for (let i = 0; i < bytes.length; i += 0x8000) {
    text += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }

  return btoa(text);
}

function pvB64ToBytes(b64) {
  const text = atob(b64);
  const bytes = new Uint8Array(text.length);

  for (let i = 0; i < text.length; i++) {
    bytes[i] = text.charCodeAt(i);
  }

  return bytes;
}

function pvCanEncrypt() {
  return Boolean(window.crypto && crypto.subtle);
}

async function pvKey(password, salt, iterations) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);

  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt, iterations: iterations, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

// Turns { posts, images } into the scrambled file that goes on GitHub.
async function pvEncrypt(data, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await pvKey(password, salt, PRIVATE_ITER);
  const scrambled = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: iv, additionalData: PRIVATE_AAD },
    key,
    new TextEncoder().encode(JSON.stringify(data))
  );

  return {
    v: 1,
    kdf: "PBKDF2-SHA256",
    iter: PRIVATE_ITER,
    salt: pvBytesToB64(salt),
    iv: pvBytesToB64(iv),
    data: pvBytesToB64(new Uint8Array(scrambled))
  };
}

// Throws Error("wrong-password") when the password is wrong (or the file was changed).
async function pvDecrypt(file, password) {
  if (!file || file.v !== 1 || !file.salt || !file.iv || !file.data) {
    throw new Error("bad-file");
  }

  const iterations = Math.min(Math.max(Number(file.iter) || PRIVATE_ITER, 100000), 5000000);
  const key = await pvKey(password, pvB64ToBytes(file.salt), iterations);
  let plain;

  try {
    plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: pvB64ToBytes(file.iv), additionalData: PRIVATE_AAD },
      key,
      pvB64ToBytes(file.data)
    );
  } catch (error) {
    throw new Error("wrong-password");
  }

  const data = JSON.parse(new TextDecoder().decode(plain));

  return {
    posts: Array.isArray(data.posts) ? data.posts : [],
    images: data.images && typeof data.images === "object" ? data.images : {}
  };
}

function pvStamp(post) {
  return String(post.date || "") + " " + (/^\d{1,2}:\d{2}$/.test(post.time || "") ? post.time.padStart(5, "0") : "00:00");
}

function pvNewestFirst(posts) {
  return posts.slice().sort(function (a, b) {
    const x = pvStamp(a);
    const y = pvStamp(b);

    return x === y ? 0 : x < y ? 1 : -1;
  });
}

function pvDate(post) {
  const date = new Date((post.date || "") + "T00:00:00");

  if (!post.date || isNaN(date.getTime())) {
    return "";
  }

  const text = date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  if (/^\d{1,2}:\d{2}$/.test(post.time || "")) {
    const clock = new Date(post.date + "T" + post.time.padStart(5, "0") + ":00");

    if (!isNaN(clock.getTime())) {
      return text + ", " + clock.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
    }
  }

  return text;
}

function pvTodayParts() {
  const now = new Date();
  const two = function (n) { return String(n).padStart(2, "0"); };

  return {
    date: now.getFullYear() + "-" + two(now.getMonth() + 1) + "-" + two(now.getDate()),
    time: two(now.getHours()) + ":" + two(now.getMinutes())
  };
}

function pvId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(6)), function (b) { return b.toString(16).padStart(2, "0"); }).join("");
}


/* ==========================================================================
   Writing format: ## headings, > quotes, - lists, **bold**, *italic*, `code`,
   [links](https://...), ![caption](img:ID) for pictures you add in the editor.
   ========================================================================== */

function pvSafeUrl(url) {
  const cleaned = String(url).trim();

  if (/^(https?:\/\/|mailto:|#|\/|\.\/|\.\.\/)/i.test(cleaned) || /^[a-z0-9_\-./]+$/i.test(cleaned)) {
    return cleaned;
  }

  return "#";
}

function pvImage(alt, url, images) {
  let source = "";

  if (/^img:/i.test(url)) {
    const found = images[url.slice(4)] || "";

    source = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(found) ? found : "";
  } else if (/^https?:\/\//i.test(url)) {
    source = url;
  }

  if (!source) {
    return pvEsc(alt || "");
  }

  return '<img src="' + pvEsc(source) + '" alt="' + pvEsc(alt) + '" loading="lazy">';
}

function pvInline(text, images) {
  const saved = [];

  function keep(html) {
    saved.push(html);
    return "\u0000" + (saved.length - 1) + "\u0000";
  }

  let result = text;

  result = result.replace(/`([^`]+)`/g, function (m, code) {
    return keep("<code>" + pvEsc(code) + "</code>");
  });

  result = result.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (m, alt, url) {
    return keep(pvImage(alt, url, images));
  });

  result = result.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, label, url) {
    const picture = label.match(/^\u0000(\d+)\u0000$/);
    const inner = picture ? saved[Number(picture[1])] : pvEsc(label);

    return keep('<a href="' + pvEsc(pvSafeUrl(url)) + '" target="_blank" rel="noopener noreferrer">' + inner + "</a>");
  });

  result = result.replace(/https?:\/\/[^\s<]*[^\s<.,;:!?)]/g, function (url) {
    return keep('<a href="' + pvEsc(url) + '" target="_blank" rel="noopener noreferrer">' + pvEsc(url) + "</a>");
  });

  result = pvEsc(result);
  result = result.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  result = result.replace(/\*(.+?)\*/g, "<em>$1</em>");

  return result.replace(/\u0000(\d+)\u0000/g, function (m, index) {
    return saved[Number(index)];
  });
}

function pvMarkdown(text, images) {
  const lines = String(text || "").replace(/\r\n?/g, "\n").split("\n");
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    if (/^```/.test(line)) {
      const code = [];

      i++;

      while (i < lines.length && !/^```/.test(lines[i])) {
        code.push(lines[i]);
        i++;
      }

      i++;
      out.push('<div class="code-block"><pre><code>' + pvEsc(code.join("\n")) + "</code></pre></div>");
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.*)$/);

    if (heading) {
      const level = Math.max(2, heading[1].length + 1);

      out.push("<h" + level + ">" + pvInline(heading[2], images) + "</h" + level + ">");
      i++;
      continue;
    }

    if (/^---+\s*$/.test(line)) {
      out.push("<hr>");
      i++;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const quote = [];

      while (i < lines.length && /^>\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^>\s?/, ""));
        i++;
      }

      out.push("<blockquote><p>" + quote.map(function (l) { return pvInline(l, images); }).join("<br>") + "</p></blockquote>");
      continue;
    }

    if (/^\s*[-*]\s+/.test(line) || /^\s*\d+[.)]\s+/.test(line)) {
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const pattern = ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-*]\s+/;
      const items = [];

      while (i < lines.length && pattern.test(lines[i])) {
        items.push("<li>" + pvInline(lines[i].replace(pattern, ""), images) + "</li>");
        i++;
      }

      out.push((ordered ? "<ol>" : "<ul>") + items.join("") + (ordered ? "</ol>" : "</ul>"));
      continue;
    }

    const paragraph = [];

    while (i < lines.length && lines[i].trim() && !/^(```|#{1,3}\s|>|---+\s*$|\s*[-*]\s+|\s*\d+[.)]\s+)/.test(lines[i])) {
      paragraph.push(lines[i]);
      i++;
    }

    out.push("<p>" + paragraph.map(function (l) { return pvInline(l, images); }).join("<br>") + "</p>");
  }

  return out.join("\n");
}


/* ==========================================================================
   GitHub (same settings as your normal editor, kept in this browser)
   ========================================================================== */

function pvGithubSettings() {
  let saved = {};

  try {
    saved = JSON.parse(localStorage.getItem("blog-github")) || {};
  } catch (error) {
    saved = {};
  }

  return {
    owner: saved.owner || "",
    repo: saved.repo || "",
    branch: saved.branch || "main",
    folder: saved.folder || "",
    token: saved.token || ""
  };
}

function pvGithubReady(settings) {
  return Boolean(settings.owner && settings.repo && settings.token);
}

function pvPath(settings) {
  const folder = settings.folder.replace(/^\/+|\/+$/g, "");

  return (folder ? folder + "/" : "") + PRIVATE_FILE;
}

async function pvGithub(settings, method, body, raw) {
  const path = pvPath(settings).split("/").map(encodeURIComponent).join("/");
  let url = "https://api.github.com/repos/" + settings.owner + "/" + settings.repo + "/contents/" + path;

  if (method === "GET") {
    url += "?ref=" + encodeURIComponent(settings.branch);
  }

  const headers = {
    "Accept": raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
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

  return raw ? response.text() : response.json();
}

// The file as it is on GitHub right now: { file, sha } or null when there is none yet.
async function pvReadFromGithub(settings) {
  const meta = await pvGithub(settings, "GET");

  if (!meta) {
    return null;
  }

  const text = await pvGithub(settings, "GET", null, true);

  return { file: JSON.parse(text), sha: meta.sha };
}

async function pvWriteToGithub(settings, text, sha) {
  const bytes = new TextEncoder().encode(text);

  return pvGithub(settings, "PUT", {
    message: "Update private posts",
    content: pvBytesToB64(bytes),
    branch: settings.branch,
    sha: sha || undefined
  });
}

// The public site's copy (what friends see).
async function pvReadFromSite() {
  const response = await fetch(PRIVATE_FILE + "?v=" + Date.now(), { cache: "no-store" });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error("The site answered " + response.status);
  }

  return { file: await response.json(), sha: "" };
}