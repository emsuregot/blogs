/* ==========================================================================
   Helpers (used by every page)
   ========================================================================== */

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Blocks links that could run code, and allows everything else.
function safeUrl(url) {
  const cleaned = url.trim();
  const unsafe = /^(javascript|vbscript|data):/i.test(cleaned.replace(/[\u0000-\u0020]/g, ""));

  return unsafe ? "#" : cleaned;
}

// A date such as "29 November 2026". With a time like "14:32" it becomes "29 November 2026, 2:32 pm".
function formatDate(isoDate, time) {
  if (!isoDate) {
    return "";
  }

  const date = new Date(isoDate + "T00:00:00");

  if (isNaN(date.getTime())) {
    return isoDate;
  }

  const text = date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  const clock = formatTime(isoDate, time);

  return clock ? text + ", " + clock : text;
}

function formatTime(isoDate, time) {
  if (!/^\d{1,2}:\d{2}$/.test(time || "")) {
    return "";
  }

  const stamp = new Date(isoDate + "T" + time.padStart(5, "0") + ":00");

  if (isNaN(stamp.getTime())) {
    return "";
  }

  return stamp.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
}

function todayLocal() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return now.getFullYear() + "-" + month + "-" + day;
}

// Optional settings from content.js. The site still works if they are missing.
function photoList() {
  return typeof photos === "undefined" ? [] : photos;
}

function listPages() {
  const all = typeof lists === "undefined" ? [] : lists;

  // The Media page replaces a list called "books".
  return mediaSettings() ? all.filter(function (list) { return list.slug !== "books"; }) : all;
}

// Anime, movies and books (see add-media-to-content.js).
function mediaSettings() {
  if (typeof media === "undefined" || !media) {
    return null;
  }

  const items = Array.isArray(media.items) ? media.items : [];

  if (items.length === 0 && !media.anilist) {
    return null;
  }

  return {
    page: media.page || "media",
    title: media.title || "Media",
    intro: media.intro || "",
    anilist: media.anilist || "",
    items: items
  };
}

// The web address of the site, used for the RSS feed. Empty if it isn't set.
function feedUrl() {
  return typeof siteUrl === "undefined" || !siteUrl ? "" : siteUrl.replace(/\/+$/, "");
}

function feedLinks() {
  return feedUrl() ? [{ label: "RSS", url: siteRoot + "feed.xml" }] : [];
}

/* Newsletter, Contact and Art settings (see add-more-to-content.js) */

function newsletterSettings() {
  if (typeof newsletter === "undefined" || !newsletter || !newsletter.username) {
    return null;
  }

  return {
    username: newsletter.username,
    page: newsletter.page || "newsletter",
    title: newsletter.title || "Newsletter",
    text: newsletter.text || "",
    posts: newsletter.posts !== false,
    archive: newsletter.archive !== false
  };
}

function contactSettings() {
  if (typeof contact === "undefined" || !contact || !contact.endpoint) {
    return null;
  }

  return {
    endpoint: contact.endpoint,
    extra: contact.extra || {},
    page: contact.page || "contact",
    title: contact.title || "Contact"
  };
}

function artSettings() {
  if (typeof art === "undefined" || !art) {
    return null;
  }

  const items = Array.isArray(art.items) ? art.items : [];

  if (items.length === 0 && !art.behold) {
    return null;
  }

  return {
    page: art.page || "art",
    title: art.title || "Art",
    instagram: art.instagram || "",
    behold: art.behold || "",
    items: items
  };
}

// Your Buttondown sign-up form, styled to match the site.
function newsletterFormHtml(settings) {
  const action = "https://buttondown.com/api/emails/embed-subscribe/" + encodeURIComponent(settings.username);
  const referral = "https://buttondown.com/refer/" + encodeURIComponent(settings.username);

  return `
    <form class="signup" action="${escapeHtml(action)}" method="post" target="_blank" data-signup>
      <label class="signup-label" for="signup-email">Enter your email</label>

      <div class="signup-row">
        <input class="signup-input" id="signup-email" type="email" name="email" placeholder="you@example.com" autocomplete="email" required>
        <button class="signup-button" type="submit">Subscribe</button>
      </div>

      <p class="signup-note" data-signup-note>Free, and you can unsubscribe any time. <a href="${escapeHtml(referral)}" target="_blank" rel="noopener noreferrer">Powered by Buttondown</a>.</p>
    </form>
  `;
}

// The small sign-up box shown at the end of every post.
function newsletterBlockHtml(settings) {
  const text = settings.text ? '<p class="signup-text">' + escapeHtml(settings.text) + "</p>" : "";

  return '<aside class="signup-block"><h2>' + escapeHtml(settings.title) + "</h2>" + text + newsletterFormHtml(settings) + "</aside>";
}


/* Music: what you're listening to, through Last.fm (see add-music-to-content.js) */

function musicSettings() {
  if (typeof music === "undefined" || !music || !music.username || !music.apiKey) {
    return null;
  }

  return {
    username: music.username,
    apiKey: music.apiKey,
    page: music.page || "music",
    sidebar: music.sidebar !== false
  };
}

const lastfmCache = {};

// Asks Last.fm a question. Answers are kept for 20 seconds so pages don't ask twice.
async function lastfm(method, extra) {
  const settings = musicSettings();
  const query = new URLSearchParams(Object.assign({
    method: method,
    user: settings.username,
    api_key: settings.apiKey,
    format: "json"
  }, extra));

  const key = query.toString();
  const saved = lastfmCache[key];

  if (saved && Date.now() - saved.time < 20000) {
    return saved.data;
  }

  const response = await fetch("https://ws.audioscrobbler.com/2.0/?" + key);

  if (!response.ok) {
    throw new Error("Last.fm answered " + response.status);
  }

  const data = await response.json();

  if (data.error) {
    throw new Error(data.message || "Last.fm error " + data.error);
  }

  lastfmCache[key] = { time: Date.now(), data: data };

  return data;
}

function fullUrl(url) {
  return /^https?:\/\//i.test(url || "") ? url : "https://" + (url || "www.last.fm");
}

// The biggest real picture in a Last.fm image list (Last.fm's grey star means "no picture").
function lastfmImage(images) {
  const list = Array.isArray(images) ? images : [];

  for (let i = list.length - 1; i >= 0; i--) {
    const url = list[i]["#text"];

    if (url && url.indexOf("2a96cbd8b46e442fc41c2b86b821562f") === -1) {
      return url;
    }
  }

  return "";
}

function parseTrack(track) {
  const artist = track.artist || {};
  const album = track.album || {};
  const attributes = track["@attr"] || {};

  return {
    title: track.name || "",
    artist: artist["#text"] || artist.name || "",
    album: album["#text"] || "",
    url: fullUrl(track.url),
    image: lastfmImage(track.image),
    playing: attributes.nowplaying === "true",
    time: track.date ? Number(track.date.uts) * 1000 : 0
  };
}

async function recentTracks(limit) {
  const data = await lastfm("user.getrecenttracks", { limit: limit });

  return [].concat(data.recenttracks.track || []).map(parseTrack);
}

function timeAgo(time) {
  const minutes = Math.round((Date.now() - time) / 60000);

  if (minutes < 1) {
    return "just now";
  }

  if (minutes < 60) {
    return minutes + " min ago";
  }

  const hours = Math.floor(minutes / 60);

  if (hours < 24) {
    return hours + (hours === 1 ? " hour ago" : " hours ago");
  }

  const days = Math.floor(hours / 24);

  return days + (days === 1 ? " day ago" : " days ago");
}

// The pages shown in the sidebar and on the home page, in order.
function siteNav() {
  const items = [{ label: "Writing", route: "writing" }];

  if (projects.length > 0) {
    items.push({ label: "Projects", route: "projects" });
  }

  if (photoList().length > 0) {
    items.push({ label: "Photos", route: "photos" });
  }

  const library = mediaSettings();

  if (library && !pages.some(function (page) { return page.slug === library.page; })) {
    items.push({ label: library.title, route: library.page });
  }

  listPages().forEach(function (list) {
    items.push({ label: list.title, route: list.slug });
  });

  const listening = musicSettings();

  if (listening && !pages.some(function (page) { return page.slug === listening.page; })) {
    items.push({ label: "Music", route: listening.page });
  }

  [artSettings(), newsletterSettings(), contactSettings()].forEach(function (settings) {
    if (settings && !pages.some(function (page) { return page.slug === settings.page; })) {
      items.push({ label: settings.title, route: settings.page });
    }
  });

  pages.forEach(function (page) {
    items.push({ label: page.title, route: page.slug });
  });

  items.push({ label: "About", route: "about" });

  return items;
}

// The time right now, written like "14:32".
function nowTime() {
  const now = new Date();

  return String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
}

function linkHtml(label, url) {
  const href = safeUrl(url);
  const isExternal = /^https?:\/\//i.test(href);
  const attributes = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";

  return '<a href="' + escapeHtml(href) + '"' + attributes + ">" + escapeHtml(label) + "</a>";
}


/* ==========================================================================
   Chrome (sidebar, top bar and theme)
   ========================================================================== */

// Pages inside the posts folder set data-root="../" so links still find the site.
const siteRoot = document.body.dataset.root || "";

// Changes every minute. It is added to file names, so a file you update is picked up
// without anyone having to clear their cache.
const siteVersion = Math.floor(Date.now() / 60000);

function pageUrl(hash) {
  return siteRoot + "index.html" + hash;
}

function chromeHtml() {
  const links = socialLinks.concat(feedLinks()).map(function (item) {
    return "<li>" + linkHtml(item.label, item.url) + "</li>";
  });

  const linksBlock = links.length > 0
    ? `
      <div class="side-links">
        <p class="side-label">Links</p>
        <ul class="social-links">${links.join("")}</ul>
      </div>
    `
    : "";

  const navLinks = siteNav().map(function (item) {
    return '<a href="' + pageUrl("#/" + item.route) + '" data-route="' + escapeHtml(item.route) + '">' + escapeHtml(item.label) + "</a>";
  });

  const listening = musicSettings();

  const musicBlock = listening && listening.sidebar
    ? `
      <div class="side-music" id="side-music" hidden>
        <p class="side-label" id="side-music-label">Now playing</p>
        <p class="side-track" id="side-music-track"></p>
      </div>
    `
    : "";

  const editorLink = showEditorLink
    ? '<a href="' + pageUrl("#/write") + '" data-route="write">Editor</a>'
    : "";

  return `
    <header class="topbar">
      <a class="site-name" href="${pageUrl("#/")}">${escapeHtml(siteName)}</a>
      <button id="menu-toggle" type="button" aria-expanded="false" aria-controls="sidebar">Menu</button>
    </header>

    <div class="backdrop"></div>

    <aside class="sidebar" id="sidebar">
      <a class="site-name" href="${pageUrl("#/")}">${escapeHtml(siteName)}</a>

      <nav class="side-nav">
        <a href="${pageUrl("#/")}" data-route="home">Home</a>
        ${navLinks.join("\n        ")}
        ${editorLink}
      </nav>

      ${musicBlock}

      ${linksBlock}

      <div class="side-footer">
        <button id="theme-toggle" type="button" aria-label="Switch colour theme">Dark</button>
        <p>&copy; ${new Date().getFullYear()} ${escapeHtml(siteName)}</p>
      </div>
    </aside>
  `;
}

document.body.insertAdjacentHTML("afterbegin", chromeHtml());

// Styles for the newer features (music, photos, lists, newsletter and more), on every page.
["extras.css", "pages.css", "media.css"].forEach(function (name) {
  if (!document.querySelector('link[href*="' + name + '"]')) {
    document.head.insertAdjacentHTML("beforeend", '<link rel="stylesheet" href="' + siteRoot + name + "?v=" + siteVersion + '">');
  }
});

// Lets feed readers find the RSS feed.
if (feedUrl()) {
  document.head.insertAdjacentHTML(
    "beforeend",
    '<link rel="alternate" type="application/rss+xml" title="' + escapeHtml(siteName) + '" href="' + siteRoot + 'feed.xml">'
  );
}

const menuToggle = document.getElementById("menu-toggle");
const themeToggle = document.getElementById("theme-toggle");


/* Sidebar menu (small screens) */

function closeMenu() {
  document.body.classList.remove("menu-open");
  menuToggle.setAttribute("aria-expanded", "false");
}

menuToggle.addEventListener("click", function () {
  const isOpen = document.body.classList.toggle("menu-open");

  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

document.querySelector(".backdrop").addEventListener("click", closeMenu);

document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeMenu();
  }
});

function setActiveLink(route) {
  document.querySelectorAll(".side-nav a").forEach(function (link) {
    link.classList.toggle("is-active", link.dataset.route === route);
  });
}


/* Theme */

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeToggle.textContent = theme === "dark" ? "Light" : "Dark";
}

function getSavedTheme() {
  try {
    return localStorage.getItem("theme");
  } catch (error) {
    return null;
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem("theme", theme);
  } catch (error) {
    // Storage can be blocked, so the theme simply won't be remembered.
  }
}

themeToggle.addEventListener("click", function () {
  const current = document.documentElement.getAttribute("data-theme");
  const next = current === "dark" ? "light" : "dark";

  applyTheme(next);
  saveTheme(next);
});

// The site opens in light mode until you switch it.
applyTheme(getSavedTheme() || "light");


/* Now playing line in the sidebar */

async function updateSidebarMusic() {
  const box = document.getElementById("side-music");

  if (!box) {
    return;
  }

  try {
    const tracks = await recentTracks(1);
    const track = tracks[0];

    if (!track) {
      box.hidden = true;
      return;
    }

    const label = document.getElementById("side-music-label");
    const line = document.getElementById("side-music-track");

    label.innerHTML = track.playing
      ? '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>Now playing'
      : "Last played" + (track.time ? " " + timeAgo(track.time) : "");

    line.innerHTML = linkHtml(track.artist ? track.title + " – " + track.artist : track.title, track.url);
    box.hidden = false;
  } catch (error) {
    // If Last.fm can't be reached, the line simply stays hidden.
    box.hidden = true;
  }
}

if (document.getElementById("side-music")) {
  updateSidebarMusic();

  setInterval(function () {
    if (!document.hidden) {
      updateSidebarMusic();
    }
  }, 60000);
}


/* Blog post pages */

if (document.body.dataset.page === "post") {
  setActiveLink("writing");

  const signup = newsletterSettings();
  const article = document.querySelector(".article");

  if (signup && signup.posts && article) {
    article.insertAdjacentHTML("afterend", newsletterBlockHtml(signup));
  }
}


/* Newsletter sign-up: the form opens Buttondown in a new tab, so say what to do next. */

document.addEventListener("submit", function (event) {
  const form = event.target;

  if (!form.matches || !form.matches("[data-signup]")) {
    return;
  }

  const note = form.querySelector("[data-signup-note]");

  setTimeout(function () {
    form.reset();

    if (note) {
      note.textContent = "Almost there. Check your inbox to confirm your email.";
    }
  }, 300);
});