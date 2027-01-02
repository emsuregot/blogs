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
  return nowStamp().slice(0, 10);
}

// Optional settings from content.js. The site still works if they are missing.
function photoList() {
  const own = typeof photos === "undefined" ? [] : photos;

  // Pictures found in the photos folder of the repository come first (see "autoPhotos" in content.js).
  return autoPhotoItems.concat(own);
}

/* Photos that add themselves: any picture you put in the repository's photos folder
   shows up on the Photos page. The list is read from GitHub and kept for 10 minutes. */

let autoPhotoItems = [];

function autoPhotoSettings() {
  if (typeof autoPhotos === "undefined" || !autoPhotos) {
    return null;
  }

  return {
    folder: String(autoPhotos.folder || "images").replace(/^\/+|\/+$/g, ""),
    subfolders: autoPhotos.subfolders !== false
  };
}

function autoPhotoCaption(file) {
  const name = file.replace(/\.[^.]+$/, "").replace(/^\d{4}-\d{2}-\d{2}[-_ ]*/, "").replace(/[-_]+/g, " ").trim();

  // Camera names (IMG_2041), screenshots and random upload names (image-mx9zo5jj) say nothing, so they get no caption.
  const plain = /^(img|dsc|dscn|pxl|mvimg|image|photo|wa)?\s*[\d\s]+$/i.test(name) || /^(screenshot|image|photo)\b/i.test(name) && /[\d]/.test(name);

  return plain ? "" : name;
}

// "files" are the entries of the repository tree: { path: "images/2026-12/test.jpg", type: "blob" }.
function autoPhotoFromFiles(files, settings) {
  const prefix = settings.folder + "/";

  return files
    .filter(function (file) {
      if (!file || file.type !== "blob" || file.path.indexOf(prefix) !== 0 || !/\.(jpe?g|png|gif|webp|avif)$/i.test(file.path)) {
        return false;
      }

      return settings.subfolders || file.path.slice(prefix.length).indexOf("/") === -1;
    })
    .map(function (file) {
      return { path: file.path, name: file.path.split("/").pop() };
    })
    .sort(function (a, b) {
      // Files that start with a date come first, newest day first. The rest follow, newest folder first.
      const x = /^\d{4}-\d{2}-\d{2}/.test(a.name) ? "1" + a.name : "0" + a.path.toLowerCase();
      const y = /^\d{4}-\d{2}-\d{2}/.test(b.name) ? "1" + b.name : "0" + b.path.toLowerCase();

      return x < y ? 1 : -1;
    })
    .map(function (file) {
      const day = file.name.match(/^(\d{4}-\d{2}-\d{2})/);
      const photo = {
        url: siteRoot + file.path.split("/").map(encodeURIComponent).join("/"),
        caption: autoPhotoCaption(file.name)
      };

      if (day) {
        photo.date = day[1];
      }

      return photo;
    });
}

function readAutoPhotoCache() {
  try {
    const saved = JSON.parse(localStorage.getItem("autoPhotosCache") || "null");

    return saved && Array.isArray(saved.items) ? saved : null;
  } catch (error) {
    return null;
  }
}

// Fills the list from the saved copy straight away (no waiting). Returns true if there was one.
function useAutoPhotoCache() {
  const cached = autoPhotoSettings() && readAutoPhotoCache();

  if (cached) {
    autoPhotoItems = cached.items;
  }

  return Boolean(cached);
}

// Reads photos-auto.json, the list of pictures that a small GitHub job keeps up to date
// (see .github/workflows/site-data.yml). Resolves to true if the list changed.
async function loadAutoPhotos() {
  const settings = autoPhotoSettings();

  if (!settings) {
    return false;
  }

  try {
    const response = await fetch(siteRoot + "photos-auto.json", { cache: "no-cache" });
    const files = response.ok ? await response.json() : [];
    const items = autoPhotoFromFiles(Array.isArray(files) ? files.map(function (path) { return { path: String(path), type: "blob" }; }) : [], settings);
    const changed = JSON.stringify(items) !== JSON.stringify(autoPhotoItems);

    autoPhotoItems = items;

    try {
      localStorage.setItem("autoPhotosCache", JSON.stringify({ time: Date.now(), items: items }));
    } catch (error) {}

    return changed;
  } catch (error) {
    return false;
  }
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
    tmdb: String(media.tmdb || "").trim(),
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

// The Bookmarks page (see the "bookmarks" block at the bottom of content.js).
function bookmarkSettings() {
  if (typeof bookmarks === "undefined" || !bookmarks) {
    return null;
  }

  const items = Array.isArray(bookmarks.items) ? bookmarks.items : [];

  if (items.length === 0) {
    return null;
  }

  return {
    page: bookmarks.page || "bookmarks",
    title: bookmarks.title || "Bookmarks",
    intro: bookmarks.intro || "",
    items: items
  };
}

// The Changelog page (see the "changelog" block in content.js).
function changelogSettings() {
  if (typeof changelog === "undefined" || !changelog) {
    return null;
  }

  const own = Array.isArray(changelog.entries) ? changelog.entries : [];

  // Days you wrote an entry for yourself don't also get an automatic one.
  const written = {};

  own.forEach(function (entry) {
    if (entry && entry.date) {
      written[entry.date] = true;
    }
  });

  const settings = autoChangelogSettings();
  const automatic = settings
    ? autoChangelogItems.filter(function (entry) { return !(settings.skipWrittenDays && written[entry.date]); })
    : [];

  if (own.length === 0 && automatic.length === 0) {
    return null;
  }

  return {
    page: changelog.page || "changelog",
    title: changelog.title || "Changelog",
    intro: changelog.intro || "",
    entries: newestFirst(own.concat(automatic))
  };
}

/* Changelog that writes itself: each day's commit messages in the repository become one entry.
   Switched on by "auto" inside the changelog block in content.js. The list is read from GitHub
   and kept for 10 minutes. */

let autoChangelogItems = [];

function autoChangelogSettings() {
  const auto = typeof changelog !== "undefined" && changelog ? changelog.auto : null;

  if (!auto) {
    return null;
  }

  const hidden = [/^merge\b/i, /^(publish|update (posts list|feed|sitemap|robots)|save drafts|add picture|initial commit|update site data)/i];
  const extra = Array.isArray(auto.ignore) ? auto.ignore : [];

  return {
    tag: auto.tag === undefined ? "Commits" : auto.tag,
    title: auto.title || "Updates",
    skipWrittenDays: auto.skipWrittenDays !== false,
    ignore: hidden.concat(extra.map(function (text) {
      try { return new RegExp(text, "i"); } catch (error) { return null; }
    }).filter(Boolean))
  };
}

function autoChangelogFromCommits(commits, settings) {
  const days = {};

  commits.forEach(function (item) {
    const stamp = item && item.commit && item.commit.committer ? new Date(item.commit.committer.date) : null;
    const message = item && item.commit ? String(item.commit.message || "").split("\n")[0].trim() : "";

    if (!stamp || isNaN(stamp.getTime()) || !message || settings.ignore.some(function (pattern) { return pattern.test(message); })) {
      return;
    }

    const month = String(stamp.getMonth() + 1).padStart(2, "0");
    const dayNumber = String(stamp.getDate()).padStart(2, "0");
    const day = stamp.getFullYear() + "-" + month + "-" + dayNumber;
    const time = String(stamp.getHours()).padStart(2, "0") + ":" + String(stamp.getMinutes()).padStart(2, "0");
    const line = message.charAt(0).toUpperCase() + message.slice(1);

    days[day] = days[day] || { time: time, lines: [] };

    if (time > days[day].time) {
      days[day].time = time;
    }

    if (days[day].lines.indexOf(line) === -1) {
      days[day].lines.push(line);
    }
  });

  return Object.keys(days).map(function (day) {
    // GitHub lists the newest commit first, so the oldest change of the day goes first.
    const entry = {
      date: day,
      time: days[day].time,
      id: "commits-" + day,
      title: settings.title,
      body: days[day].lines.slice().reverse().map(function (line) { return "- " + line; }).join("\n"),
      auto: true
    };

    if (settings.tag) {
      entry.tag = settings.tag;
    }

    return entry;
  });
}

function readAutoChangelogCache() {
  try {
    const saved = JSON.parse(localStorage.getItem("autoChangelogCache") || "null");

    return saved && Array.isArray(saved.items) ? saved : null;
  } catch (error) {
    return null;
  }
}

function useAutoChangelogCache() {
  const cached = autoChangelogSettings() && readAutoChangelogCache();

  if (cached) {
    autoChangelogItems = cached.items;
  }

  return Boolean(cached);
}

// Reads changelog-auto.json, the list of commits that a small GitHub job keeps up to date
// (see .github/workflows/site-data.yml). Resolves to true if the entries changed.
async function loadAutoChangelog() {
  const settings = autoChangelogSettings();

  if (!settings) {
    return false;
  }

  try {
    const response = await fetch(siteRoot + "changelog-auto.json", { cache: "no-cache" });
    const commits = response.ok ? await response.json() : [];
    const wrapped = (Array.isArray(commits) ? commits : []).map(function (item) {
      return { commit: { message: item.message, committer: { date: item.date } } };
    });
    const items = autoChangelogFromCommits(wrapped, settings);
    const changed = JSON.stringify(items) !== JSON.stringify(autoChangelogItems);

    autoChangelogItems = items;

    try {
      localStorage.setItem("autoChangelogCache", JSON.stringify({ time: Date.now(), items: items }));
    } catch (error) {}

    return changed;
  } catch (error) {
    return false;
  }
}

// The Now page, with its history of snapshots (see the "nowFeed" block in content.js).
function nowSettings() {
  const url = typeof nowSite === "string" ? nowSite.trim() : "";
  const feed = typeof nowFeed === "undefined" || !nowFeed ? {} : nowFeed;
  const entries = Array.isArray(feed.entries) ? feed.entries : [];

  // Now lives on its own site (nowSite in content.js). Without one, the old built-in page is used.
  if (!url && entries.length === 0) {
    return null;
  }

  return {
    page: feed.page || "now",
    title: feed.title || "Now",
    url: url,
    entries: newestFirst(entries)
  };
}

// A sortable "2026-12-01 14:30" for an entry. Without a time it counts as the start of the day.
function entryStamp(entry) {
  const time = /^\d{1,2}:\d{2}$/.test(entry.time || "") ? entry.time.padStart(5, "0") : "00:00";

  return String(entry.date || "") + " " + time;
}

// Format matches entryStamp, e.g. 2026-12-04 21:30.
// JEFFNET publication dates use India Standard Time, including on devices abroad.
function nowStamp() {
  return new Date(Date.now() + 330 * 60000).toISOString().slice(0, 16).replace("T", " ");
}

// A post dated in the future is "scheduled": it stays hidden until its day (and time, if it has one).
function isScheduled(post) {
  return Boolean(post && post.date) && entryStamp(post) > nowStamp();
}

// The posts a visitor can see. The editor still sees all of them.
function livePosts() {
  return typeof posts === "undefined" ? [] : posts.filter(function (post) { return !isScheduled(post); });
}

// Newest entry first, whatever order they were written in. Entries from the same moment keep their order.
function newestFirst(list) {
  return list
    .filter(Boolean)
    .map(function (entry, index) { return { entry: entry, index: index }; })
    .sort(function (a, b) {
      const first = entryStamp(a.entry);
      const second = entryStamp(b.entry);

      if (first === second) {
        return a.index - b.index;
      }

      return second < first ? -1 : 1;
    })
    .map(function (item) { return item.entry; });
}


/* Update dots: a small dot in the sidebar when a page has something new since the visitor last looked.
   What each visitor has seen is kept in their own browser (localStorage), so no server is needed. */

const seenInMemory = {};

// Which pages get a dot (the "updateBadges" list in content.js). Default: the changelog and Now.
function badgeRoutes() {
  return typeof updateBadges !== "undefined" && Array.isArray(updateBadges) ? updateBadges : ["changelog", "now"];
}

// The time of the newest update for each page that can show a dot.
function updateStamps() {
  const found = {};
  const log = changelogSettings();
  const now = nowSettings();

  // The dot only follows entries you wrote yourself, not the automatic commit ones.
  const written = log ? log.entries.filter(function (entry) { return !entry.auto; }) : [];

  if (written.length > 0) {
    found[log.page] = entryStamp(written[0]);
  }

  if (now && now.entries.length > 0) {
    found[now.page] = entryStamp(now.entries[0]);
  }

  // Any other page with an "updated" date can show a dot too.
  pages.forEach(function (page) {
    if (page.updated && !found[page.slug]) {
      found[page.slug] = page.updated + " 00:00";
    }
  });

  // The Writing page: the newest post. (Post pages don't load the post list, so it's skipped there.)
  if (livePosts().length > 0) {
    found.writing = livePosts().map(entryStamp).sort().pop();
  }

  const stamps = {};

  badgeRoutes().forEach(function (route) {
    if (found[route]) {
      stamps[route] = found[route];
    }
  });

  return stamps;
}

function readSeen() {
  let saved = {};

  try {
    saved = JSON.parse(localStorage.getItem("seenUpdates") || "{}") || {};
  } catch (error) {
    saved = {};
  }

  // What was seen in this visit counts too, in case storage is blocked.
  return Object.assign({}, saved, seenInMemory);
}

function writeSeen(route, stamp) {
  seenInMemory[route] = stamp;

  try {
    const saved = JSON.parse(localStorage.getItem("seenUpdates") || "{}") || {};

    saved[route] = stamp;
    localStorage.setItem("seenUpdates", JSON.stringify(saved));
  } catch (error) {
    // Storage can be blocked, so dots simply won't be remembered between visits.
  }
}

// A page this visitor has never been counted for starts as "seen", so a new visitor
// isn't told that everything is new. Only updates made after that show a dot.
function startUpdateDots() {
  const stamps = updateStamps();
  const seen = readSeen();

  Object.keys(stamps).forEach(function (route) {
    if (seen[route] === undefined) {
      writeSeen(route, stamps[route]);
    }
  });
}

// Opening a page marks its updates as seen.
function markSeen(route) {
  const stamps = updateStamps();

  if (stamps[route]) {
    writeSeen(route, stamps[route]);
  }
}

function syncUpdateDots() {
  const stamps = updateStamps();
  const seen = readSeen();

  document.querySelectorAll(".side-nav a[data-route]").forEach(function (link) {
    const route = link.dataset.route;
    const fresh = Boolean(stamps[route]) && seen[route] !== undefined && stamps[route] > seen[route];

    link.classList.toggle("has-update", fresh);

    if (fresh) {
      link.setAttribute("aria-label", link.textContent + " (updated)");
    } else {
      link.removeAttribute("aria-label");
    }
  });

  // A closed folder shows a dot too, if a page inside it has something new.
  document.querySelectorAll(".nav-group").forEach(function (group) {
    group.querySelector(".nav-folder").classList.toggle("has-update", Boolean(group.querySelector("a.has-update")));
  });
}

// Comments on posts, kept as GitHub Discussions (see the "comments" block in content.js).
// Nothing is shown until all four of repo, repoId, category and categoryId are filled in.
function commentSettings() {
  if (typeof comments === "undefined" || !comments) {
    return null;
  }

  if (!comments.repo || !comments.repoId || !comments.category || !comments.categoryId) {
    return null;
  }

  return {
    repo: comments.repo,
    repoId: comments.repoId,
    category: comments.category,
    categoryId: comments.categoryId,
    reactions: comments.reactions !== false,
    lang: comments.lang || "en"
  };
}

// The banner picture under a page's title. Set in the "banners" block at the bottom of content.js.
// A page with its own line there uses it (an empty "" means no banner). Every other page uses "default".
//
// To switch banners off from content.js, add one of these lines:
//   const hideBanners = true;                    // every banner off (set false to bring them back)
//   const hideBanners = ["about", "music"];      // banners off on just these pages
function bannersHidden(page) {
  if (typeof hideBanners === "undefined" || !hideBanners) {
    return false;
  }

  if (hideBanners === true) {
    return true;
  }

  const parent = String(page).split("/")[0];

  return Array.isArray(hideBanners) && (hideBanners.indexOf(page) !== -1 || hideBanners.indexOf(parent) !== -1);
}

function pageBannerUrl(page) {
  if (typeof banners === "undefined" || !banners || !page || bannersHidden(page)) {
    return "";
  }

  // The media page also answers to #/books, #/anime and #/movies.
  let key = page;

  if (typeof mediaRoute === "function" && mediaSettings() && mediaRoute(page)) {
    key = mediaSettings().page;
  }

  const has = function (name) { return Object.prototype.hasOwnProperty.call(banners, name); };

  // A category page (writing/tech) uses its own banner, or else the Writing banner.
  const parent = key.indexOf("/") === -1 ? "" : key.split("/")[0];
  const wanted = has(key) ? banners[key] : parent && has(parent) ? banners[parent] : banners.default;

  return typeof wanted === "string" ? wanted.trim() : "";
}

// Decorative, so it has no alt text. If the picture can't load, it simply disappears.
function bannerHtml(url) {
  return '<img class="view-banner" src="' + escapeHtml(safeUrl(url)) + '" alt="" decoding="async" onerror="this.remove()">';
}

// The Guestbook page: one giscus thread for the whole site. It needs the "comments" block to be filled in.
function guestbookSettings() {
  if (typeof guestbook === "undefined" || !guestbook || !commentSettings()) {
    return null;
  }

  return {
    page: guestbook.page || "guestbook",
    title: guestbook.title || "Guestbook",
    intro: guestbook.intro || "",
    term: guestbook.term || "guestbook"
  };
}

// The Friends page (see the "friends" block in content.js).
function friendsSettings() {
  if (typeof friends === "undefined" || !friends) {
    return null;
  }

  const items = Array.isArray(friends.items) ? friends.items.filter(function (item) { return item && item.name; }) : [];

  if (items.length === 0) {
    return null;
  }

  return {
    page: friends.page || "friends",
    title: friends.title || "Friends",
    intro: friends.intro || "",
    items: items
  };
}

// The Buttons page (see the "buttons" block in content.js).
function buttonsSettings() {
  if (typeof buttons === "undefined" || !buttons) {
    return null;
  }

  const items = Array.isArray(buttons.items) ? buttons.items.filter(function (item) { return item && item.url && (item.image || item.name); }) : [];
  const mine = Array.isArray(buttons.mine) ? buttons.mine.filter(function (item) { return item && item.image; }) : [];

  if (items.length === 0 && mine.length === 0) {
    return null;
  }

  return {
    page: buttons.page || "buttons",
    title: buttons.title || "Buttons",
    intro: buttons.intro || "",
    mine: mine,
    items: items
  };
}

// The table of contents at the top of long posts (see "tableOfContents" in content.js).
function tocSettings() {
  if (typeof tableOfContents !== "undefined" && tableOfContents === false) {
    return null;
  }

  const custom = typeof tableOfContents === "object" && tableOfContents ? tableOfContents : {};
  const least = Number(custom.minHeadings);

  return {
    min: least >= 1 ? least : 2,
    title: custom.title || "Contents"
  };
}

// Builds the list from the post's "##" headings. Each heading gets its own address (#the-heading).
function addTableOfContents(article) {
  const settings = tocSettings();

  if (!settings || !article || article.querySelector(".toc")) {
    return;
  }

  const headings = Array.prototype.slice.call(article.querySelectorAll("h2"));

  if (headings.length < settings.min) {
    return;
  }

  const used = {};

  const items = headings.map(function (heading) {
    const base = slugify(heading.textContent) || "section";
    let id = base;
    let number = 2;

    while (used[id] || (document.getElementById(id) && document.getElementById(id) !== heading)) {
      id = base + "-" + number;
      number += 1;
    }

    used[id] = true;
    heading.id = id;

    return '<li><a href="#' + escapeHtml(id) + '">' + escapeHtml(heading.textContent) + "</a></li>";
  });

  const html = '<nav class="toc" aria-label="' + escapeHtml(settings.title) + '">' +
    '<p class="toc-title">' + escapeHtml(settings.title) + "</p>" +
    "<ol>" + items.join("") + "</ol>" +
  "</nav>";

  // After the title, the date line and the cover picture, before the first paragraph.
  const cover = article.querySelector(".cover");
  const meta = article.querySelector(".meta");
  const anchor = cover || meta || article.querySelector("h1");

  if (anchor) {
    anchor.insertAdjacentHTML("afterend", html);
  } else {
    article.insertAdjacentHTML("afterbegin", html);
  }
}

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


/* Music: what you're listening to, through ListenBrainz (free and open source).
   Reading a public profile needs no key or password, only the username. */

function musicSettings() {
  if (typeof music === "undefined" || !music || !music.username) {
    return null;
  }

  return {
    username: String(music.username).trim(),
    page: music.page || "music",
    sidebar: music.sidebar !== false
  };
}

function listenbrainzProfile() {
  return "https://listenbrainz.org/user/" + encodeURIComponent(musicSettings().username) + "/";
}

const listenbrainzCache = {};

// Asks ListenBrainz a question. "{user}" in the path becomes your username.
// Answers are kept for 20 seconds so pages don't ask twice. Returns null when there is no answer yet
// (ListenBrainz answers "204" for statistics it hasn't worked out).
async function listenbrainz(path, params) {
  const settings = musicSettings();
  const query = new URLSearchParams(params || {}).toString();
  const url = "https://api.listenbrainz.org/1" + path.replace("{user}", encodeURIComponent(settings.username)) + (query ? "?" + query : "");
  const saved = listenbrainzCache[url];

  if (saved && Date.now() - saved.time < 20000) {
    return saved.data;
  }

  const response = await fetch(url, { headers: { "Accept": "application/json" } });

  if (response.status === 204) {
    listenbrainzCache[url] = { time: Date.now(), data: null };
    return null;
  }

  if (!response.ok) {
    throw new Error("ListenBrainz answered " + response.status);
  }

  const data = await response.json();

  listenbrainzCache[url] = { time: Date.now(), data: data };

  return data;
}

// A cover picture from the Cover Art Archive. Empty if the release isn't known.
function listenbrainzCover(info) {
  if (info.caa_id && info.caa_release_mbid) {
    return "https://archive.org/download/mbid-" + info.caa_release_mbid + "/mbid-" + info.caa_release_mbid + "-" + info.caa_id + "_thumb250.jpg";
  }

  return info.release_mbid ? "https://coverartarchive.org/release/" + info.release_mbid + "/front-250" : "";
}

function parseListen(listen) {
  const meta = listen.track_metadata || {};
  const info = meta.additional_info || {};
  const mapped = meta.mbid_mapping || {};
  const recording = mapped.recording_mbid || info.recording_mbid || "";
  const release = mapped.release_mbid || info.release_mbid || "";
  const origin = [info.origin_url, info.spotify_id].filter(function (link) { return /^https?:\/\//i.test(link || ""); })[0] || "";

  return {
    title: meta.track_name || "Unknown track",
    artist: meta.artist_name || "",
    album: meta.release_name || "",
    url: recording ? "https://musicbrainz.org/recording/" + recording : origin || listenbrainzProfile(),
    image: listenbrainzCover({ caa_id: mapped.caa_id, caa_release_mbid: mapped.caa_release_mbid, release_mbid: release }),
    playing: Boolean(listen.playing_now),
    time: listen.listened_at ? Number(listen.listened_at) * 1000 : 0
  };
}

// What is playing right now (if anything), followed by the latest listens.
async function recentTracks(limit) {
  const answers = await Promise.all([
    listenbrainz("/user/{user}/playing-now").catch(function () { return null; }),
    listenbrainz("/user/{user}/listens", { count: limit })
  ]);

  const playing = answers[0] && answers[0].payload && Array.isArray(answers[0].payload.listens) ? answers[0].payload.listens : [];
  const recent = answers[1] && answers[1].payload && Array.isArray(answers[1].payload.listens) ? answers[1].payload.listens : [];

  return playing.slice(0, 1)
    .map(function (listen) { return parseListen(Object.assign({}, listen, { playing_now: true })); })
    .concat(recent.map(parseListen));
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

// The categories inside Writing (the "writingCategories" list in content.js).
function categoryList() {
  if (typeof writingCategories === "undefined" || !Array.isArray(writingCategories)) {
    return [];
  }

  return writingCategories
    .filter(function (category) { return category && category.slug && category.title; })
    .map(function (category) {
      return { slug: slugify(String(category.slug)), title: category.title, intro: category.intro || "" };
    });
}

function categoryFor(slug) {
  let wanted = slug;

  try {
    wanted = decodeURIComponent(slug);
  } catch (error) {
    // Keep it as it is.
  }

  return categoryList().filter(function (category) { return category.slug === wanted; })[0] || null;
}

// In the sidebar, Writing becomes a folder: All, then one page for each category.
function writingNode(item) {
  const categories = categoryList();

  return {
    label: item.label,
    children: [{ label: "All", route: item.route }]
      .concat(categories.map(function (category) {
        return { label: category.title, route: item.route + "/" + category.slug };
      }))
      .concat([{ label: "Archive", route: "archive" }])
  };
}

// The pages shown in the sidebar and on the home page, in order.
function siteNav() {
  const items = [{ label: "Writing", route: "writing" }];

  if (projects.length > 0) {
    items.push({ label: "Projects", route: "projects" });
  }

  if (photoList().length > 0 || autoPhotoSettings()) {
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

  [artSettings(), newsletterSettings(), contactSettings(), bookmarkSettings(), changelogSettings(), nowSettings(), friendsSettings(), buttonsSettings(), guestbookSettings()].forEach(function (settings) {
    if (settings && !pages.some(function (page) { return page.slug === settings.page; })) {
      items.push({ label: settings.title, route: settings.page, url: settings.url || "" });
    }
  });

  pages.forEach(function (page) {
    items.push({ label: page.title, route: page.slug });
  });

  if (!(typeof graphPage !== "undefined" && graphPage === false)) {
    items.push({ label: "Graph", route: "graph" });
  }

  items.push({ label: "About", route: "about" });
  items.push({ label: "Colophon", route: "colophon" });

  return items;
}

// The sidebar as a tree. Pages that share a folder in "navGroups" (content.js) are tucked
// into it. Everything else stays a plain link. The home page still lists every page flat.
const DEFAULT_NAV_GROUPS = [
  { label: "Gallery", routes: ["art", "photos"] },
  { label: "Library", routes: ["media", "music", "bookmarks", "graph"] },
  { label: "Stuff", routes: ["wishlist", "gears"] },
  { label: "Me", routes: ["now", "changelog", "about", "friends", "guestbook", "contact", "newsletter"] }
];

function navGroupList() {
  const groups = typeof navGroups !== "undefined" && Array.isArray(navGroups) ? navGroups : DEFAULT_NAV_GROUPS;
  const placed = groups.some(function (group) { return (group.routes || []).indexOf("colophon") !== -1; });

  // The colophon sits next to "about" unless navGroups puts it somewhere else.
  return placed ? groups : groups.map(function (group) {
    return (group.routes || []).indexOf("about") === -1 ? group : Object.assign({}, group, { routes: group.routes.concat("colophon") });
  });
}

// A list of plain links and folders: { label, route } or { label, children: [...] }.
function navTree() {
  const items = siteNav();
  const groups = navGroupList();
  const byRoute = {};
  const groupOf = {};
  const placed = {};
  const tree = [];

  items.forEach(function (item) {
    byRoute[item.route] = item;
  });

  groups.forEach(function (group, index) {
    (group.routes || []).forEach(function (route) {
      if (byRoute[route] && groupOf[route] === undefined) {
        groupOf[route] = index;
      }
    });
  });

  items.forEach(function (item) {
    const index = groupOf[item.route];

    if (index === undefined) {
      tree.push(item.route === "writing" ? writingNode(item) : item);
      return;
    }

    // The folder sits where its first page used to be.
    if (placed[index]) {
      return;
    }

    placed[index] = true;

    const children = groups[index].routes
      .filter(function (route, position, all) {
        return byRoute[route] && groupOf[route] === index && all.indexOf(route) === position;
      })
      .map(function (route) { return byRoute[route]; });

    // A folder with a single page is just that page.
    tree.push(children.length === 1 ? children[0] : { label: groups[index].label, children: children });
  });

  return tree;
}

function navLinkHtml(item) {
  // A page that lives on its own site (like Now) links straight there.
  if (item.url) {
    return '<a href="' + escapeHtml(item.url) + '" data-route="' + escapeHtml(item.route) + '">' + escapeHtml(item.label) + "</a>";
  }

  return '<a href="' + pageUrl("#/" + item.route) + '" data-route="' + escapeHtml(item.route) + '">' + escapeHtml(item.label) + "</a>";
}

function navNodeHtml(node, index) {
  if (!node.children) {
    return navLinkHtml(node);
  }

  const id = "nav-group-" + index;

  return '<div class="nav-group" data-group="' + escapeHtml(node.label) + '">' +
    '<button type="button" class="nav-folder" aria-expanded="false" aria-controls="' + id + '">' +
      '<span class="nav-caret" aria-hidden="true"></span>' + escapeHtml(node.label) +
    "</button>" +
    '<div class="nav-children" id="' + id + '" hidden>' + node.children.map(navLinkHtml).join("") + "</div>" +
  "</div>";
}

// Which folders you left open, remembered between visits.
function readNavOpen() {
  try {
    const saved = JSON.parse(localStorage.getItem("navOpen") || "[]");

    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    return [];
  }
}

function rememberNavFolder(label, open) {
  const list = readNavOpen().filter(function (name) { return name !== label; });

  if (open) {
    list.push(label);
  }

  try {
    localStorage.setItem("navOpen", JSON.stringify(list));
  } catch (error) {
    // Storage can be blocked, so folders simply won't be remembered.
  }
}

function setNavFolder(group, open) {
  group.classList.toggle("is-open", open);
  group.querySelector(".nav-folder").setAttribute("aria-expanded", String(open));
  group.querySelector(".nav-children").hidden = !open;
}

// The time right now, written like "14:32".
function nowTime() {
  return nowStamp().slice(11);
}

// With "arrow" set, the link gets a small arrow after it (link-out for other sites, link-in for this one).
function linkHtml(label, url, arrow) {
  const href = safeUrl(url);
  const isExternal = /^https?:\/\//i.test(href);
  const attributes = isExternal ? ' target="_blank" rel="noopener noreferrer"' : "";
  const mark = arrow && href !== "#" ? ' class="' + (isExternal ? "link-out" : "link-in") + '"' : "";

  return '<a href="' + escapeHtml(href) + '"' + mark + attributes + ">" + escapeHtml(label) + "</a>";
}


/* ==========================================================================
   Chrome (sidebar, top bar and theme)
   ========================================================================== */

// Pages inside the posts folder set data-root="../" so links still find the site.
const siteRoot = document.body.dataset.root || "";

// Changes every minute. It is added to file names, so a file you update is picked up
// without anyone having to clear their cache.
// Changes every ten minutes, so a visitor's browser keeps its copy of the scripts and styles in between.
const siteVersion = "k14";

function pageUrl(hash) {
  return siteRoot + "index.html" + hash;
}

// Your links plus one to the notes site. Turn the notes link off with:  const notesLink = false;
function sideLinks() {
  const list = socialLinks.slice();
  const url = typeof notesSite === "string" && notesSite.trim() ? notesSite.trim() : "https://notes.jeffnet.blog/";
  const off = typeof notesLink !== "undefined" && notesLink === false;
  const has = list.some(function (item) { return /notes/i.test(item.label) || String(item.url).indexOf("notes.") !== -1; });

  if (!off && !has) { list.unshift({ label: "Notes", url: url }); }

  return list;
}

function chromeHtml() {
  const links = sideLinks().concat(feedLinks()).map(function (item) {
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

  const navLinks = navTree().map(navNodeHtml);

  const listening = musicSettings();

  const musicBlock = listening && listening.sidebar
    ? `
      <div class="side-music" id="side-music" hidden>
        <p class="side-label" id="side-music-label">Now playing</p>
        <p class="side-track" id="side-music-track"></p>
      </div>
    `
    : "";

  // The editor can have its own address (writeSite in content.js), like write.jeffnet.blog.
  const editorAddress = typeof writeSite === "string" && writeSite.trim() ? writeSite.trim() : pageUrl("#/write");
  const editorLink = showEditorLink
    ? '<a href="' + escapeHtml(editorAddress) + '" data-route="write">Editor</a>'
    : "";

  return `
    <header class="topbar">
      <a class="site-name" href="${pageUrl("#/")}">${escapeHtml(siteName)}</a>
      <button id="menu-toggle" type="button" aria-expanded="false" aria-controls="sidebar">Menu</button>
    </header>

    <div class="backdrop"></div>

    <button id="side-open" class="side-handle" type="button" aria-label="Show the sidebar" title="Show the sidebar ( [ )">&#9776;</button>

    <aside class="sidebar" id="sidebar">
      <button id="side-close" class="side-handle" type="button" aria-label="Hide the sidebar" title="Hide the sidebar ( [ )">&#8249;</button>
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

useAutoChangelogCache();

document.body.insertAdjacentHTML("afterbegin", chromeHtml());

// Fallback for older article shells.
if (!document.querySelector('link[rel~="icon"]')) {
  document.head.insertAdjacentHTML("beforeend", '<link rel="icon" type="image/png" href="' + siteRoot + 'favicon.png">');
}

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


/* Hide or show the sidebar (wide screens). It remembers your choice in this browser. */

function setSidebarHidden(hidden) {
  document.body.classList.toggle("side-collapsed", hidden);

  try {
    localStorage.setItem("sidebar-hidden", hidden ? "1" : "0");
  } catch (error) {}
}

try {
  if (localStorage.getItem("sidebar-hidden") === "1") {
    document.body.classList.add("side-collapsed");
  }
} catch (error) {}

document.getElementById("side-close").addEventListener("click", function () {
  setSidebarHidden(true);
});

document.getElementById("side-open").addEventListener("click", function () {
  setSidebarHidden(false);
});

// Press [ to hide or show the sidebar (not while typing, and not on small screens).
document.addEventListener("keydown", function (event) {
  const target = event.target;
  const typing = target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable);

  if (event.key !== "[" || event.ctrlKey || event.metaKey || event.altKey || typing) {
    return;
  }

  if (window.innerWidth <= 860 || document.body.classList.contains("is-home")) {
    return;
  }

  setSidebarHidden(!document.body.classList.contains("side-collapsed"));
});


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

// Folders open the way you left them.
document.querySelectorAll(".nav-group").forEach(function (group) {
  setNavFolder(group, readNavOpen().indexOf(group.dataset.group) !== -1);
});

document.querySelector(".side-nav").addEventListener("click", function (event) {
  const button = event.target.closest(".nav-folder");

  if (!button) {
    return;
  }

  const group = button.parentElement;
  const open = button.getAttribute("aria-expanded") !== "true";

  setNavFolder(group, open);
  rememberNavFolder(group.dataset.group, open);
});

function setActiveLink(route) {
  markSeen(route);

  document.querySelectorAll(".side-nav a").forEach(function (link) {
    link.classList.toggle("is-active", link.dataset.route === route);
  });

  // The folder that holds the current page opens by itself.
  document.querySelectorAll(".nav-group").forEach(function (group) {
    const holdsPage = Boolean(group.querySelector("a.is-active"));

    group.classList.toggle("has-active", holdsPage);

    // Open if it holds this page or you left it open. Other folders close again.
    setNavFolder(group, holdsPage || readNavOpen().indexOf(group.dataset.group) !== -1);
  });

  syncUpdateDots();
}

startUpdateDots();
syncUpdateDots();


/* Site theme (chosen in the editor, published as theme.json) */

const SITE_THEMES = {
  default: { name: "Classic", light: {}, dark: {} },
  paper: {
    name: "Paper",
    light: { bg: "#f6f1e7", text: "#2b2620", muted: "#7a6f60", border: "#ddd2bd" },
    dark: { bg: "#1c1915", text: "#e9e1d2", muted: "#a09684", border: "#37322a" }
  },
  ink: {
    name: "Ink",
    light: { bg: "#f4f6fa", text: "#1b2333", muted: "#667089", border: "#d9deea" },
    dark: { bg: "#0f1420", text: "#dfe6f5", muted: "#8f9bb8", border: "#232b40" }
  },
  forest: {
    name: "Forest",
    light: { bg: "#f2f5ee", text: "#1f2a1f", muted: "#66765f", border: "#d6dfcf" },
    dark: { bg: "#121a14", text: "#dbe8d9", muted: "#8fa48c", border: "#26352a" }
  },
  rose: {
    name: "Rose",
    light: { bg: "#fbf3f4", text: "#3a2327", muted: "#8a6b70", border: "#ecd6d9" },
    dark: { bg: "#1d1416", text: "#f0dcdf", muted: "#b2959a", border: "#3a2a2d" }
  },
  raybear: {
    name: "Black and green",
    light: { bg: "#fbfbf9", text: "#1f2421", muted: "#6f7a72", border: "#dfe4df" },
    dark: { bg: "#000000", text: "#dedfdd", muted: "#adb5b0", border: "#303a34" }
  },
  mono: {
    name: "Black and white",
    light: { bg: "#ffffff", text: "#000000", muted: "#5c5c5c", border: "#d0d0d0" },
    dark: { bg: "#000000", text: "#ffffff", muted: "#a0a0a0", border: "#2e2e2e" }
  },
  terminal: {
    name: "Terminal",
    font: "mono",
    light: { bg: "#f1f3ef", text: "#14281a", muted: "#4d6a54", border: "#c8d4c9" },
    dark: { bg: "#080b09", text: "#7dffa0", muted: "#4fb86c", border: "#1b3523" }
  }
};

const SITE_FONTS = {
  serif: "",
  sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  mono: "'Fira Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  georgia: 'Georgia, "Times New Roman", serif',
  special: '"Special Elite", "Courier New", Courier, monospace'
};

// Headings can have their own font. These are rough, ink-bled sans faces from Google Fonts.
const SITE_HEADINGS = {
  distressed: { name: "Rubik Distressed (ink-bled)", family: '"Rubik Distressed", "Rubik", sans-serif' },
  dirt: { name: "Rubik Dirt (rough)", family: '"Rubik Dirt", "Rubik", sans-serif' },
  wet: { name: "Rubik Wet Paint (dripping)", family: '"Rubik Wet Paint", "Rubik", sans-serif' },
  plain: { name: "Rubik (clean sans)", family: '"Rubik", sans-serif' }
};

const SITE_FONT_FILES = {
  special: "Special+Elite",
  distressed: "Rubik+Distressed",
  dirt: "Rubik+Dirt",
  wet: "Rubik+Wet+Paint",
  plain: "Rubik:wght@500;700"
};

function mixHex(a, b, amount) {
  function parts(hex) {
    const h = String(hex).replace("#", "");

    return [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16) || 0; });
  }

  const x = parts(a);
  const y = parts(b);

  return "#" + x.map(function (v, i) {
    return Math.round(v + (y[i] - v) * amount).toString(16).padStart(2, "0");
  }).join("");
}

function customColors(page, text) {
  return { bg: page, text: text, muted: mixHex(page, text, 0.55), border: mixHex(page, text, 0.14) };
}


// "Project page" layout: a big tight title, a monospace contents bar, accent headings, code chips,
// plain tables and accordions, and a small picture beside the intro. Chosen per post in the theme panel.
function docLayoutCss(area) {
  const A = area;
  const MONO = "var(--font-mono, 'Fira Code', ui-monospace, Menlo, Consolas, monospace)";

  return [
    A + " h1{letter-spacing:-.055em;font-size:clamp(2.2rem,6vw,3.6rem);line-height:1.07;margin:6px 0 16px}",
    A + " h2{color:var(--accent);font-size:1.6rem;letter-spacing:-.025em;line-height:1.25;margin:50px 0 14px}",
    A + " h3{letter-spacing:-.02em}",
    A + " strong{color:var(--text)}",
    A + " .meta{font:14px/1.65 " + MONO + ";color:var(--muted);padding:0 0 12px;border-bottom:1px solid var(--border);margin-bottom:6px}",
    A + " .cover{float:right;width:26%;margin:26px 0 12px 16px}",
    A + " .cover img{width:100%;display:block;border-radius:0}",
    A + " .toc{clear:both;border:0;border-block:1px solid var(--border);border-radius:0;padding:14px 0;margin:28px 0 8px;background:none}",
    A + " .toc-title{display:none}",
    A + " .toc ol{display:flex;flex-wrap:wrap;gap:8px 22px;margin:0;padding:0;list-style:none}",
    A + " .toc li{margin:0}",
    A + " .toc a{font:14px/1.65 " + MONO + ";text-decoration:none}",
    A + " code{font:.88em/1.6 " + MONO + ";color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent);padding:2px 5px;border-radius:4px;overflow-wrap:anywhere}",
    A + " pre{border:1px solid var(--border);background:color-mix(in srgb,var(--accent) 7%,transparent);border-radius:10px;padding:16px;overflow:auto}",
    A + " pre code{background:none;padding:0;color:inherit}",
    A + " table{width:100%;border-collapse:collapse;font-size:.93rem;table-layout:fixed}",
    A + " th,td{padding:12px 7px;text-align:left;vertical-align:top;border-bottom:1px solid var(--border);overflow-wrap:anywhere}",
    A + " th{font:13px " + MONO + ";color:var(--muted);font-weight:400}",
    A + " details{border-top:1px solid var(--border)}",
    A + " details:last-of-type{border-bottom:1px solid var(--border)}",
    A + " summary{font:15px " + MONO + ";color:var(--accent);cursor:pointer;padding:15px 0}",
    A + " summary:hover{color:var(--text)}",
    "@media(max-width:570px){" + A + " .cover{float:none;width:140px;margin:24px auto 10px}" + A + " td," + A + " th{padding:10px 3px}}"
  ].join("\n");
}

function siteThemeCss(theme, scope) {
  let preset = SITE_THEMES[theme && theme.preset] || SITE_THEMES.default;

  if (theme && theme.preset === "custom" && theme.colors) {
    const k = theme.colors;

    preset = { light: customColors(k.lightBg, k.lightText), dark: customColors(k.darkBg, k.darkText) };
  }

  const fontKey = theme && theme.font && theme.font !== "auto" ? theme.font : preset.font || "serif";
  const font = SITE_FONTS[fontKey] || "";
  const target = scope || ":root";
  const darkTarget = scope ? ':root[data-theme="dark"] ' + scope : ':root[data-theme="dark"]';
  const paint = scope ? "background:var(--bg);color:var(--text);" : "";

  function block(selector, colors) {
    const rules = Object.keys(colors).map(function (key) { return "--" + key + ":" + colors[key] + ";"; }).join("");

    return rules ? selector + "{" + rules + paint + "}" : "";
  }

  const head = SITE_HEADINGS[theme && theme.heading];
  const headScope = scope || "main, article, .view";
  const headRule = head
    ? headScope.split(",").map(function (part) {
      return ["h1", "h2", "h3", "h4"].map(function (tag) { return part.trim() + " " + tag; }).join(",");
    }).join(",") + "{font-family:" + head.family + ";font-weight:400;letter-spacing:.01em;}"
    : "";

  const doc = theme && theme.layout === "doc" ? docLayoutCss(scope || "main") : "";

  return block(target, preset.light) + block(darkTarget, preset.dark) + doc +
    (font ? target + "{--font-serif:" + font + ";" + (scope ? "font-family:" + font + ";" : "") + "}" : "") + headRule;
}

// The Google Fonts address for the fonts a theme uses ("" if it uses none).
function themeFontHref(theme) {
  const preset = SITE_THEMES[theme && theme.preset];
  const bodyKey = theme && theme.font && theme.font !== "auto" ? theme.font : preset && preset.font;
  const wanted = [bodyKey, theme && theme.heading].filter(function (key) { return key && SITE_FONT_FILES[key]; });

  return wanted.length ? "https://fonts.googleapis.com/css2?" + wanted.map(function (key) { return "family=" + SITE_FONT_FILES[key]; }).join("&") + "&display=swap" : "";
}

// Loads the Google fonts a theme asks for (used by the editor's preview).
function loadThemeFonts(theme) {
  const href = themeFontHref(theme);
  const id = "site-theme-fonts";
  const old = document.getElementById(id);

  if (!href) {
    if (old) { old.remove(); }

    return;
  }

  if (old && old.href === href) { return; }

  if (old) { old.remove(); }

  const link = document.createElement("link");

  link.id = id;
  link.rel = "stylesheet";
  link.href = href;
  document.head.appendChild(link);
}

// The theme belongs to blog posts only. On a post page it covers the page; in the editor it covers the preview.
function applySiteTheme(theme, scope) {
  let tag = document.getElementById("site-theme");

  if (!tag) {
    tag = document.createElement("style");
    tag.id = "site-theme";
    document.head.appendChild(tag);
  }

  tag.textContent = siteThemeCss(theme, scope);
  loadThemeFonts(theme);
}




/* Theme */

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  themeToggle.textContent = theme === "dark" ? "Light" : "Dark";
  syncCommentsTheme(theme);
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


/* Visit counts (GoatCounter: free, no cookies, no tracking of people).
   Turned on by "analytics" in content.js. Nothing loads until you fill in your code. */

function analyticsCode() {
  const code = typeof analytics !== "undefined" && analytics ? String(analytics.goatcounter || "").trim() : "";

  return /^[a-z0-9-]+$/i.test(code) ? code : "";
}

let analyticsLoaded = false;
let analyticsPending = "";

// Opening your site once with ?nocount at the end stops this browser from counting your own visits.
function startAnalytics() {
  const code = analyticsCode();

  if (!code) {
    return;
  }

  try {
    if (/[?&]nocount\b/.test(window.location.search)) {
      localStorage.setItem("skipgc", "t");
    }
  } catch (error) {
    // Storage can be blocked. Counting then simply carries on.
  }

  // Post pages are real pages, so they are counted when they load. The rest of the site is
  // one page that changes, so the router tells the counter about each page by hand.
  window.goatcounter = { no_onload: document.body.dataset.page !== "post" };

  const script = document.createElement("script");

  script.async = true;
  script.src = "https://gc.zgo.at/count.js";
  script.setAttribute("data-goatcounter", "https://" + code + ".goatcounter.com/count");

  script.addEventListener("load", function () {
    analyticsLoaded = true;

    if (analyticsPending) {
      trackPage(analyticsPending);
    }
  });

  document.head.appendChild(script);
}

function trackPage(path) {
  if (!analyticsCode()) {
    return;
  }

  if (!analyticsLoaded || !window.goatcounter || typeof window.goatcounter.count !== "function") {
    analyticsPending = path;
    return;
  }

  analyticsPending = "";
  window.goatcounter.count({ path: path, title: document.title });
}

startAnalytics();


/* "Page not found": the doodle and the words. Used by the 404 page and by unknown addresses inside the site. */

function notFoundHtml() {
  return '<section class="page notfound">' +
    "<h1>Page not found</h1>" +
    '<svg class="notfound-art" role="img" aria-label="A confused doodle person with a magnifying glass, looking for a page that is not there" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 300" width="900" height="300"><defs><filter id="nfw" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="2" seed="14" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="8"/></filter></defs><g filter="url(#nfw)" fill="none" stroke="#7d7d7d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><circle cx="250" cy="112" r="26"/><circle cx="241" cy="112" r="7" stroke-width="3"/><circle cx="261" cy="113" r="7" stroke-width="3"/><path d="M248,112 L254,113" stroke-width="3"/><path d="M240,130 Q250,122 262,131" stroke-width="3"/><path d="M224,106 L228,80 L240,92 L246,76 L256,91 L266,78 L276,108" stroke-width="3.5"/><path d="M250,138 L246,214 M247,158 L306,182 M247,160 L212,196 M246,214 L222,280 M246,214 L280,280"/><path d="M222,280 L204,282 M280,280 L300,282"/><circle cx="356" cy="146" r="36" fill="#e6333f" fill-opacity=".22"/><circle cx="356" cy="146" r="36"/><path d="M306,182 L330,170" stroke-width="7"/><path d="M340,128 Q350,118 364,122" stroke-width="3"/><path d="M196,52 Q210,36 226,46 Q236,56 224,64 Q214,68 212,58" stroke-width="3.5"/><path d="M286,60 L300,44 M296,72 L316,62" stroke-width="3.5"/><path d="M540,58 L672,54 L712,96 L710,262 L542,268Z" stroke-dasharray="3 12" stroke-width="5"/><path d="M672,54 L674,98 L712,96" stroke-dasharray="3 10" stroke-width="4"/><path d="M590,122 Q588,92 622,94 Q656,96 650,126 Q646,144 624,154 Q620,162 622,174" stroke="#e6333f" stroke-width="8"/><circle cx="622" cy="206" r="7" fill="#e6333f" stroke="#e6333f"/><path d="M572,236 L600,235 M616,236 L660,234" stroke-dasharray="2 9" stroke-width="4"/><path d="M426,268 Q412,252 426,240 Q442,230 456,242 Q468,256 452,270 Q440,276 426,268Z M430,252 L444,258 M440,242 L448,252"/><path d="M770,226 Q750,218 752,240 Q756,258 776,252 L792,246" /><path d="M826,262 L842,256 Q864,252 862,232 Q858,214 836,222" /><path d="M800,230 L808,222 M812,246 L822,252 M806,238 L818,236" stroke="#e6333f" stroke-width="4"/><path d="M760,60 L772,48 M776,80 L796,76 M752,86 L764,100" stroke-width="3.5"/></g></svg>' +
    "<p>That page doesn't exist, or it has moved. Try the " + '<a href="' + pageUrl("#/") + '">home page</a>' + " or the " + '<a href="' + pageUrl("#/writing") + '">writing</a>' + ".</p>" +
  "</section>";
}


/* Copy text to the clipboard. Returns true if it worked. */

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    // Fall back to a hidden text box.
  }

  const area = document.createElement("textarea");
  let ok = false;

  area.value = text;
  area.setAttribute("readonly", "");
  area.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
  document.body.appendChild(area);
  area.select();

  try {
    ok = document.execCommand("copy");
  } catch (error) {
    ok = false;
  }

  area.remove();

  return ok;
}


/* Post pages: share buttons and a reading progress bar */

function shareUrl() {
  const base = feedUrl();

  return base ? base + window.location.pathname : window.location.href.split("#")[0].split("?")[0];
}

function shareHtml(title) {
  const url = shareUrl();
  const x = "https://x.com/intent/post?text=" + encodeURIComponent(title) + "&url=" + encodeURIComponent(url);
  const whatsapp = "https://wa.me/?text=" + encodeURIComponent(title + " " + url);
  const more = navigator.share ? '<button type="button" class="share-more">More…</button>' : "";

  return '<div class="share" role="group" aria-label="Share this post">' +
    '<span class="share-label">Share</span>' +
    '<button type="button" class="share-copy">Copy link</button>' +
    '<a href="' + escapeHtml(x) + '" target="_blank" rel="noopener noreferrer">X</a>' +
    '<a href="' + escapeHtml(whatsapp) + '" target="_blank" rel="noopener noreferrer">WhatsApp</a>' +
    more +
  "</div>";
}

document.addEventListener("click", async function (event) {
  const target = event.target.closest ? event.target.closest(".share-copy, .share-more") : null;

  if (!target) {
    return;
  }

  const heading = document.querySelector(".article h1");
  const title = heading ? heading.textContent : document.title;

  if (target.classList.contains("share-more")) {
    try {
      await navigator.share({ title: title, url: shareUrl() });
    } catch (error) {
      // The visitor closed the share sheet.
    }

    return;
  }

  const ok = await copyToClipboard(shareUrl());

  target.textContent = ok ? "Link copied" : "Press Ctrl+C";

  setTimeout(function () {
    target.textContent = "Copy link";
  }, 1800);
});

// A thin line at the top of the screen that fills as you read down the post.
function startReadProgress(article) {
  const bar = document.createElement("div");

  bar.className = "read-progress";
  bar.setAttribute("aria-hidden", "true");
  bar.innerHTML = "<i></i>";
  document.body.appendChild(bar);

  const fill = bar.firstChild;
  let waiting = false;

  function update() {
    waiting = false;

    const box = article.getBoundingClientRect();
    const length = box.height - window.innerHeight;
    const done = length > 0 ? Math.min(1, Math.max(0, -box.top / length)) : 0;

    fill.style.transform = "scaleX(" + done + ")";
  }

  function ask() {
    if (!waiting) {
      waiting = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", ask);
  window.addEventListener("load", ask);
  update();
}


/* The "Copy" button on code blocks (posts and pages) */

document.addEventListener("click", function (event) {
  const button = event.target.closest ? event.target.closest(".code-copy") : null;

  if (!button) {
    return;
  }

  const code = button.parentElement.querySelector("code");
  const text = code ? code.textContent : "";

  function done(ok) {
    button.textContent = ok ? "Copied" : "Press Ctrl+C";

    setTimeout(function () {
      button.textContent = "Copy";
    }, 1600);
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
    return;
  }

  const area = document.createElement("textarea");

  area.value = text;
  area.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
  document.body.appendChild(area);
  area.select();

  let ok = false;

  try {
    ok = document.execCommand("copy");
  } catch (error) {
    ok = false;
  }

  area.remove();
  done(ok);
});


/* A drawing of dots and lines that you can drag, zoom and click. Used by the editor's Graph tab
   and by the Connections box at the end of a post. */

function createGraph(options) {
  const canvas = options.canvas;
  const ctx = canvas.getContext("2d");
  let nodes = [];
  let edges = [];
  let shown = [];
  let shownEdges = [];
  let view = { x: 0, y: 0, k: 1 };
  let hover = null;
  let drag = null;
  let pan = null;
  let heat = 1;
  let fitted = false;
  let width = 0;
  let height = 0;
  // Forces can be changed while it runs: graph.physics.repulsion / distance / pull / gravity.
  const phys = Object.assign({ repulsion: 1400, distance: 80, pull: 0.02, gravity: 0.004 }, options.physics || {});

  function radius(node) {
    return node.size || 5 + 2.2 * Math.sqrt(node.degree);
  }

  function query() {
    return options.search ? options.search.value.trim().toLowerCase() : "";
  }

  function refilter() {
    const keepLoose = options.loose ? options.loose.checked : true;

    shown = nodes.filter(function (node) { return keepLoose || node.degree > 0; });

    const keys = {};

    shown.forEach(function (node) { keys[node.key] = true; });
    shownEdges = edges.filter(function (edge) { return keys[edge.a.key] && keys[edge.b.key]; });
    heat = Math.max(heat, 0.5);
    wake();

    const loose = nodes.filter(function (node) { return node.degree === 0; }).length;

    if (options.info) options.info.textContent = shown.length + " shown, " + shownEdges.length + (shownEdges.length === 1 ? " link" : " links") + (keepLoose || !loose ? "" : ", " + loose + " with no links hidden");
  }

  function setData(data) {
    const old = {};

    nodes.forEach(function (node) { old[node.key] = node; });

    nodes = data.nodes.map(function (node, index) {
      const before = old[node.key];
      const angle = index * 2.399963;
      const spread = 40 + 18 * Math.sqrt(index);

      node.x = before ? before.x : Math.cos(angle) * spread;
      node.y = before ? before.y : Math.sin(angle) * spread;
      node.vx = 0;
      node.vy = 0;
      return node;
    });

    edges = data.edges;
    hover = drag = pan = null;
    canvas.removeAttribute("title");
    fitted = Boolean(Object.keys(old).length);
    heat = 1;
    refilter();
  }

  function tick() {
    if (heat < 0.01 && !drag) {
      return;
    }

    function push(a, b) {
      let dx = a.x - b.x;
      let dy = a.y - b.y;
      let d2 = dx * dx + dy * dy;

      if (d2 < 1) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d2 = 1; }
      if (d2 > 90000) { return; }

      const force = phys.repulsion / d2;
      const d = Math.sqrt(d2);

      a.vx += dx / d * force; a.vy += dy / d * force;
      b.vx -= dx / d * force; b.vy -= dy / d * force;
    }

    if (shown.length > 250) {
      // Big graphs: only compare dots in neighbouring cells instead of every pair.
      const grid = {};

      shown.forEach(function (node, i) {
        node.gi = i;
        const key = Math.floor(node.x / 300) + "," + Math.floor(node.y / 300);

        (grid[key] = grid[key] || []).push(node);
      });

      shown.forEach(function (a) {
        const cx = Math.floor(a.x / 300);
        const cy = Math.floor(a.y / 300);

        for (let gx = cx - 1; gx <= cx + 1; gx++) {
          for (let gy = cy - 1; gy <= cy + 1; gy++) {
            const cell = grid[gx + "," + gy];

            if (cell) { cell.forEach(function (b) { if (b.gi > a.gi) { push(a, b); } }); }
          }
        }
      });
    } else {
      for (let i = 0; i < shown.length; i++) {
        for (let j = i + 1; j < shown.length; j++) { push(shown[i], shown[j]); }
      }
    }

    shownEdges.forEach(function (edge) {
      const dx = edge.b.x - edge.a.x;
      const dy = edge.b.y - edge.a.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const pull = (d - phys.distance) * phys.pull * (edge.w ? Math.min(2.5, 0.6 + edge.w) : 1);

      edge.a.vx += dx / d * pull; edge.a.vy += dy / d * pull;
      edge.b.vx -= dx / d * pull; edge.b.vy -= dy / d * pull;
    });

    shown.forEach(function (node) {
      node.vx -= node.x * phys.gravity;
      node.vy -= node.y * phys.gravity;

      if (drag && drag.node === node) {
        node.vx = 0; node.vy = 0;
        return;
      }

      node.x += node.vx * heat;
      node.y += node.vy * heat;
      node.vx *= 0.8;
      node.vy *= 0.8;
    });

    heat *= 0.992;
  }

  function fit() {
    if (!shown.length || !width) {
      return;
    }

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

    shown.forEach(function (node) {
      minX = Math.min(minX, node.x); maxX = Math.max(maxX, node.x);
      minY = Math.min(minY, node.y); maxY = Math.max(maxY, node.y);
    });

    const k = Math.min(1.6, Math.max(0.2, Math.min((width - 120) / Math.max(1, maxX - minX), (height - 120) / Math.max(1, maxY - minY))));

    view = { k: k, x: width / 2 - (minX + maxX) / 2 * k, y: height / 2 - (minY + maxY) / 2 * k };
  }

  function colors() {
    const css = getComputedStyle(canvas);
    const dark = document.documentElement.getAttribute("data-theme")==="dark" || (!document.documentElement.hasAttribute("data-theme") && systemTheme.matches);

    return {
      text: css.getPropertyValue("--text").trim() || "#222",
      muted: css.getPropertyValue("--muted").trim() || "#777",
      line: css.getPropertyValue("--border").trim() || "#ddd",
      bg: css.getPropertyValue("--bg").trim() || "#fff",
      note: css.getPropertyValue("--accent").trim() || (dark ? "#8fa58b" : "#526d50"),
      pointer: css.getPropertyValue("--p1-focus").trim() || (dark ? "#e3b56d" : "#b98434"),
      post: css.getPropertyValue("--text").trim() || "#222"
    };
  }

  function neighbours(node) {
    const set = {};

    set[node.key] = true;
    shownEdges.forEach(function (edge) {
      if (edge.a === node) { set[edge.b.key] = true; }
      if (edge.b === node) { set[edge.a.key] = true; }
    });

    return set;
  }

  function draw() {
    const ratio = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;

    if (!w || !h) {
      return;
    }

    if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }

    width = w;
    height = h;

    if (!fitted && shown.length) {
      for (let i = 0; i < 120; i++) { tick(); }
      fit();
      fitted = true;
    }

    const c = colors();
    const q = query();
    const focus = hover ? neighbours(hover) : null;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.translate(view.x, view.y);
    ctx.scale(view.k, view.k);

    shownEdges.forEach(function (edge) {
      const lit = focus && focus[edge.a.key] && focus[edge.b.key] && (edge.a === hover || edge.b === hover);

      ctx.globalAlpha = focus ? (lit ? 0.94 : 0.08) : 0.36;
      ctx.strokeStyle = lit ? c.note : c.muted;
      ctx.lineWidth = (lit ? 1.6 : 1) * (edge.w ? Math.min(3, 0.6 + edge.w) : 1) / view.k;
      ctx.setLineDash(edge.dashed ? [4 / view.k, 4 / view.k] : []);
      ctx.beginPath();
      ctx.moveTo(edge.a.x, edge.a.y);
      ctx.lineTo(edge.b.x, edge.b.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Optional arrowhead at the end an edge points to (edge.dir = "ab" or "ba", or "both").
      if (options.arrows && edge.dir) {
        const heads = edge.dir === "both" ? [[edge.a, edge.b], [edge.b, edge.a]] : edge.dir === "ba" ? [[edge.b, edge.a]] : [[edge.a, edge.b]];

        heads.forEach(function (pair) {
          const from = pair[0];
          const to = pair[1];
          const ang = Math.atan2(to.y - from.y, to.x - from.x);
          const tipX = to.x - Math.cos(ang) * (radius(to) + 2);
          const tipY = to.y - Math.sin(ang) * (radius(to) + 2);
          const s = 5 / Math.sqrt(view.k);

          ctx.fillStyle = lit ? c.note : c.muted;
          ctx.beginPath();
          ctx.moveTo(tipX, tipY);
          ctx.lineTo(tipX - Math.cos(ang - 0.45) * s * 1.6, tipY - Math.sin(ang - 0.45) * s * 1.6);
          ctx.lineTo(tipX - Math.cos(ang + 0.45) * s * 1.6, tipY - Math.sin(ang + 0.45) * s * 1.6);
          ctx.closePath();
          ctx.fill();
        });
      }
    });

    const labels=[];
    ctx.textAlign = "center";

    shown.forEach(function (node) {
      const match = q && node.label.toLowerCase().indexOf(q) !== -1;
      const dim = (focus && !focus[node.key]) || (q && !match);
      const r = radius(node);

      ctx.globalAlpha = dim ? 0.15 : (node.dist > 1 ? (node.dist > 2 ? 0.5 : 0.75) : 1);
      ctx.fillStyle = node.color || (node.kind === "post" ? c.post : node.kind === "here" ? c.text : c.note);
      ctx.beginPath();

      if (node.kind === "post") {
        ctx.rect(node.x - r, node.y - r, r * 2, r * 2);
      } else {
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      }

      ctx.fill();

      if (node.current || node.kind==="here" || node===hover) {
        ctx.strokeStyle = c.pointer;
        ctx.lineWidth = 1.5 / view.k;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }

      if(match || node===hover || node.current || node.kind==="here" || (focus && focus[node.key]) ||
          (view.k>(shown.length>300?1.6:0.7) && !dim)){
        const priority=node===hover?0:match?1:(node.current||node.kind==="here")?2:3;
        labels.push({node,r,priority,alpha:ctx.globalAlpha});
      }
    });

    // Place the hovered label first, then reserve ink for the current page.
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.font='12px Inter, system-ui, sans-serif';
    const used=[];
    const maxLabels=Math.min(110,Math.ceil(w*h/1400));
    const blocks=shown.length<=160?shown.map(n=>({x:n.x*view.k+view.x,y:n.y*view.k+view.y,r:radius(n)*view.k+2})):[];
    for(const {node,r,priority,alpha} of labels.sort((a,b)=>a.priority-b.priority)){
      if(used.length>=maxLabels)break;
      const x=node.x*view.k+view.x,y=node.y*view.k+view.y;
      if(x<0||x>w||y<0||y>h)continue;
      let text=String(node.label||'').slice(0,60);
      const limit=Math.max(20,Math.min(w-20,priority===0?310:170));
      while(text.length>1&&ctx.measureText(text+'…').width>limit)text=text.slice(0,-1);
      if(text!==node.label)text+='…';
      const half=ctx.measureText(text).width/2+3;
      const cx=Math.max(half+3,Math.min(x,w-half-3));
      const delta=r*view.k+13+(node.current?4:0);
      for(const cy of [y+delta,y-delta]){
        if(cy<9||cy>h-9)continue;
        if(used.some(b=>Math.abs(cx-b.x)<half+b.half+3&&Math.abs(cy-b.y)<17))continue;
        if(priority>0&&blocks.some(b=>Math.abs(cx-b.x)<half+b.r&&Math.abs(cy-b.y)<7+b.r))continue;
        ctx.globalAlpha=alpha;
        ctx.lineJoin='round';ctx.strokeStyle=c.bg;ctx.lineWidth=3;
        ctx.strokeText(text,cx,cy+4);ctx.fillStyle=c.text;ctx.fillText(text,cx,cy+4);
        used.push({x:cx,y:cy,half});break;
      }
    }
    ctx.globalAlpha = 1;

  }

  function point(event) {
    const box = canvas.getBoundingClientRect();

    return { x: event.clientX - box.left, y: event.clientY - box.top };
  }

  function nodeAt(p) {
    const x = (p.x - view.x) / view.k;
    const y = (p.y - view.y) / view.k;
    let best = null;

    shown.forEach(function (node) {
      const r = radius(node) + 4 / view.k;

      if ((node.x - x) * (node.x - x) + (node.y - y) * (node.y - y) <= r * r) {
        best = node;
      }
    });

    return best;
  }

  canvas.addEventListener("pointerdown", function (event) {
    const p = point(event);
    const node = nodeAt(p);

    canvas.setPointerCapture(event.pointerId);

    if (node) {
      drag = { node: node, moved: 0, start: p };
    } else {
      pan = { x: p.x, y: p.y, vx: view.x, vy: view.y };
    }
  });

  canvas.addEventListener("pointermove", function (event) {
    const p = point(event);

    if (drag) {
      drag.moved = Math.max(drag.moved, Math.abs(p.x - drag.start.x) + Math.abs(p.y - drag.start.y));
      drag.node.x = (p.x - view.x) / view.k;
      drag.node.y = (p.y - view.y) / view.k;
      heat = Math.max(heat, 0.4);
    } else if (pan) {
      view.x = pan.vx + p.x - pan.x;
      view.y = pan.vy + p.y - pan.y;
    } else {
      hover = nodeAt(p);
      canvas.title = hover ? hover.label : "";
      canvas.style.cursor = hover ? "pointer" : "grab";
    }
  });

  canvas.addEventListener("pointerup", function () {
    if (drag && drag.moved < 5) {
      options.open(drag.node);
    }

    drag = null;
    pan = null;
  });

  canvas.addEventListener("pointerleave", function () { hover = null; canvas.removeAttribute("title"); });

  // A finger that starts scrolling the page takes the pointer away: let go of whatever was held.
  canvas.addEventListener("pointercancel", function () { drag = null; pan = null; hover = null; });

  canvas.addEventListener("wheel", function (event) {
    // On a post page the wheel keeps scrolling the page. Hold Ctrl (or ⌘) to zoom.
    if (options.zoomWithKey && !(event.ctrlKey || event.metaKey)) {
      return;
    }

    event.preventDefault();

    const p = point(event);
    const next = Math.min(4, Math.max(0.15, view.k * (event.deltaY < 0 ? 1.12 : 1 / 1.12)));

    view.x = p.x - (p.x - view.x) * next / view.k;
    view.y = p.y - (p.y - view.y) * next / view.k;
    view.k = next;
  }, { passive: false });

  if (options.search) options.search.addEventListener("input", function () { heat = Math.max(heat, 0.1); wake(); });
  if (options.loose) options.loose.addEventListener("change", function () { refilter(); });
  if (options.fit) options.fit.addEventListener("click", function () { fit(); wake(); });

  // A sleeping graph resumes when its data, geometry, input or theme changes.
  let pending = 0, dead = false, visible = !('IntersectionObserver' in window);
  const life = new AbortController();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const watch = (node,type,fn) => node?.addEventListener(type,fn,{signal:life.signal});
  function wake(){
    if(!pending && visible && !document.hidden && !dead) pending=requestAnimationFrame(frame);
  }
  function stop(){
    if(pending) cancelAnimationFrame(pending);
    pending=0;
  }
  function observerChange(){
    if(!canvas.isConnected) dispose();
    else wake();
  }
  const intersection = visible ? null : new IntersectionObserver(entries=>{
    visible=entries[entries.length-1].isIntersecting;
    if(visible) observerChange(); else stop();
  });
  intersection?.observe(canvas);
  const sizing = new ResizeObserver(()=>{
    if(canvas.clientWidth && canvas.clientHeight && (canvas.clientWidth!==width || canvas.clientHeight!==height)) fitted=false;
    observerChange();
  });
  sizing.observe(canvas);
  const changes = new MutationObserver(records=>{
    if(!canvas.isConnected){dispose();return}
    if(records.some(r=>r.type==='attributes'))wake();
  });
  changes.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class','style']});
  changes.observe(document.body,{attributes:true,attributeFilter:['class','style']});
  const host=canvas.closest('#app')||canvas.parentElement;
  if(host)changes.observe(host,{childList:true,subtree:true});
  function dispose(){
    dead=true;stop();life.abort();intersection?.disconnect();sizing.disconnect();changes.disconnect();
  }
  for(const event of ['pointerdown','pointermove','pointerup','pointercancel','pointerleave','wheel'])watch(canvas,event,wake);
  watch(window,'resize',wake);
  watch(document,'visibilitychange',()=>{if(document.hidden)stop();else observerChange()});
  watch(document.fonts,'loadingdone',wake);
  watch(reduced,'change',wake);watch(systemTheme,'change',wake);
  function frame(){
    pending=0;
    if(!canvas.isConnected){dispose();return}
    if(!visible||document.hidden||!canvas.clientWidth||!canvas.clientHeight)return;
    if(!reduced.matches)tick();
    draw();
    if(!reduced.matches && heat>=0.01 && shown.length)wake();
  }
  wake();

  return { setData: setData, physics: phys, dispose: dispose, reheat: function () { heat = Math.max(heat, 0.8); wake(); }, refit: function () { fitted = false; wake(); }, fit: function(){ fit(); wake(); }, zoom: function (f) { wake(); view.x = width / 2 - (width / 2 - view.x) * Math.min(4, Math.max(0.15, view.k * f)) / view.k; view.y = height / 2 - (height / 2 - view.y) * Math.min(4, Math.max(0.15, view.k * f)) / view.k; view.k = Math.min(4, Math.max(0.15, view.k * f)); } };
}


/* The small graph at the end of a post: the notes and posts it connects to. */

function ensurePostSide(article) {
  let side = article.querySelector(".post-side");

  if (!side) {
    side = document.createElement("aside");
    side.className = "post-side";
    article.appendChild(side);

    const top = article.querySelector(".cover") || article.querySelector(".meta") || article.querySelector("h1");

    if (top) {
      side.style.setProperty("--links-top", top.offsetTop + top.offsetHeight + 24 + "px");
    }
  }

  return side;
}

/* ==========================================================================
   Post page as an app (wide screens): the page itself stays still, only the writing scrolls.
   Left: neighbourhood graph and a contents timeline. Right: sources and an explore list of all posts.
   ========================================================================== */

function postAppColumn(side) {
  return document.body.classList.contains("post-app") ? document.querySelector(".pa-" + side) : null;
}

function startPostApp(article) {
  const wide = window.matchMedia("(min-width: 1100px)");
  const app = document.getElementById("app");
  const view = app ? app.querySelector(".view") : null;

  if (!wide.matches || !view || document.body.classList.contains("post-app")) {
    return;
  }

  document.body.classList.add("post-app", "side-collapsed");

  const left = document.createElement("aside");
  const right = document.createElement("aside");

  left.className = "pa-left";
  right.className = "pa-right";
  app.insertBefore(left, view);
  app.appendChild(right);

  wide.addEventListener("change", function () { location.reload(); });

  const heading = article.querySelector("h1");
  const home = siteRoot + "index.html";

  view.insertAdjacentHTML("afterbegin", paCrumbsHtml([
    { label: "Home", href: home }, { label: "Writing", href: home + "#/writing" }, { label: heading ? heading.textContent : document.title }
  ]));
  paTheme();
}

// The breadcrumb bar at the top of the card: the trail on the left, the light/dark button on the right.
function paCrumbsHtml(trail) {
  return '<nav class="pa-crumbs" aria-label="Breadcrumb"><span class="pa-trail">' + trail.map(function (part) {
    return part.href ? '<a href="' + escapeHtml(part.href) + '">' + escapeHtml(part.label) + "</a><i>&#8250;</i>" : "<span>" + escapeHtml(part.label) + "</span>";
  }).join("") + '</span><span class="pa-tools"><button type="button" id="pa-theme" title="Light or dark">&#9680;</button></span></nav>';
}

function paTheme() {
  const button = document.getElementById("pa-theme");

  if (button) {
    button.addEventListener("click", function () { if (themeToggle) { themeToggle.click(); } });
  }
}

// A timeline of the headings: a tick for each, and the one you are reading shows its name.
function paTimeline(scope, left, view) {
  const heads = Array.prototype.slice.call(scope.querySelectorAll("h2, h3")).filter(function (heading) {
    return !heading.classList.contains("w-label") && !heading.classList.contains("side-label") && !heading.closest(".pa-crumbs, .w-side, .post-graph, .post-links, .comments, .newsletter");
  });
  const used = {};

  Array.prototype.forEach.call(left ? left.querySelectorAll(".pa-tl") : [], function (old) { old.remove(); });

  if (heads.length < 2 || !left) {
    return;
  }

  const items = heads.map(function (heading) {
    if (!heading.id) {
      const base = slugify(heading.textContent) || "section";
      let id = base;
      let number = 2;

      while (used[id] || document.getElementById(id)) { id = base + "-" + number; number += 1; }

      heading.id = id;
    }

    used[heading.id] = true;

    return '<li class="lv-' + heading.tagName.toLowerCase() + '"><a href="#' + escapeHtml(heading.id) + '"><i></i><span>' + escapeHtml(heading.textContent) + "</span></a></li>";
  });

  left.insertAdjacentHTML("beforeend", '<nav class="pa-tl" aria-label="Contents"><h2 class="side-label">contents</h2><ol>' + items.join("") + "</ol></nav>");

  const ticks = Array.prototype.slice.call(left.querySelectorAll(".pa-tl li"));
  const spy = function () {
    let current = 0;
    const line = view.getBoundingClientRect().top + 90;

    heads.forEach(function (heading, index) {
      if (heading.getBoundingClientRect().top <= line) { current = index; }
    });

    ticks.forEach(function (tick, index) { tick.classList.toggle("is-active", index === current); });
  };

  if (view.__paSpy) { view.removeEventListener("scroll", view.__paSpy); }

  view.__paSpy = spy;
  view.addEventListener("scroll", spy, { passive: true });
  spy();

  // On other pages the links are hash routes, so scroll the card ourselves.
  ticks.forEach(function (tick, index) {
    tick.querySelector("a").addEventListener("click", function (event) {
      event.preventDefault();
      heads[index].scrollIntoView({ block: "start", behavior: "smooth" });
    });
  });
}

function finishPostApp(article) {
  if (!document.body.classList.contains("post-app")) {
    return;
  }

  const view = article.closest(".view");
  const left = document.querySelector(".pa-left");
  const right = document.querySelector(".pa-right");
  paTimeline(article, left, view);

  // All posts, grouped by category, with this one marked.
  if (right) {
    const here = location.pathname.split("/").pop();

    getPosts().then(function (list) {
      try{jwPost(article,list)}catch(err){console.warn(err)} const groups = {};
      const order = [];
      const slug = here.replace(/\.html$/, "");
      const me = list.filter(function (post) { return post.slug === slug; })[0];

      // The date line becomes a ruled strip: date | reading time | category.
      const meta = article.querySelector(".meta");

      if (meta && !meta.classList.contains("jh-meta") && !meta.querySelector(".pa-seg")) {
        const parts = meta.textContent.split("\u00b7").map(function (part) { return part.trim(); }).filter(Boolean);

        if (me && me.type && typeInfo(me.type)) { parts.push("\u0001" + typeInfo(me.type).one); }
        if (me && me.maturity && maturityInfo(me.maturity)) { parts.push("\u0002" + maturityInfo(me.maturity).label); }
        if (me && me.category) { parts.push("\u0000" + me.category); }

        meta.innerHTML = parts.map(function (part) {
          const mark = part.charAt(0);

          if (mark === "\u0000") { return '<span class="pa-seg pa-cat">' + escapeHtml(part.slice(1)) + "</span>"; }
          if (mark === "\u0001") { return '<span class="pa-seg pa-type">' + escapeHtml(part.slice(1)) + "</span>"; }
          if (mark === "\u0002") { return '<span class="pa-seg pa-mat">' + escapeHtml(maturityInfo(me.maturity).glyph + " " + part.slice(1)) + "</span>"; }

          return '<span class="pa-seg">' + escapeHtml(part) + "</span>";
        }).join("");
      }

      const tagsOf = function (post) {
        return (Array.isArray(post.tags) ? post.tags : String(post.tags || "").split(",")).map(function (tag) { return String(tag).trim().toLowerCase(); }).filter(Boolean);
      };

      // A post without links still gets a neighbourhood: the posts that share its category or tags.
      if (left && me && !left.querySelector(".post-graph")) {
        const mine = tagsOf(me);
        let near = list.filter(function (post) {
          return post.slug && post.slug !== slug && ((me.category && post.category === me.category) || tagsOf(post).some(function (tag) { return mine.indexOf(tag) !== -1; }));
        }).slice(0, 10);

        if (!near.length) { near = list.filter(function (post) { return post.slug && post.slug !== slug; }).slice(0, 6); }

        if (near.length) {
          left.insertAdjacentHTML("afterbegin", '<section class="post-graph" aria-label="Neighbourhood"><h2 class="side-label">neighbourhood</h2><canvas id="pa-canvas" class="pg-canvas"></canvas></section>');

          const nodes = [{ key: "here", kind: "here", label: String(me.title || slug), url: "", degree: near.length }];
          const edges = [];

          near.forEach(function (post, index) {
            const node = { key: "n" + index, kind: "post", label: String(post.title || post.slug), url: siteRoot + "posts/" + post.slug + ".html", degree: 1 };

            nodes.push(node);
            edges.push({ a: nodes[0], b: node });
          });

          createGraph({ canvas: document.getElementById("pa-canvas"), zoomWithKey: true, open: function (node) { if (node.url) { window.location.href = node.url; } } }).setData({ nodes: nodes, edges: edges });
        }
      }

      // Cited in: the posts that link to this one.
      const citing = list.filter(function (post) {
        return post.slug && post.slug !== slug && ((post.body || "").indexOf("posts/" + slug + ".html") !== -1 || (post.body || "").indexOf("[[post:" + slug) !== -1);
      });

      // At the end of the post: where it is linked from (with the sentence), similar posts that are not linked, and its numbers.
      const library = libraryLoad(list);

      library.then(function (items) {
        j41PostLinks(article,items); if (article.querySelector(".see-also")) { return; }

        const block = relationsHtml(items, slug);

        if (!block) { return; }

        const anchor = article.querySelector(".share, .comments, .newsletter");

        if (anchor) { anchor.insertAdjacentHTML("beforebegin", block); } else { article.insertAdjacentHTML("beforeend", block); }
      });

      if (citing.length) {
        right.insertAdjacentHTML("afterbegin", '<nav class="pa-cited" aria-label="Cited in"><h2 class="side-label">cited in</h2><ul>' + citing.map(function (post) {
          return '<li><a href="' + siteRoot + "posts/" + escapeHtml(post.slug) + '.html">' + escapeHtml(post.title || post.slug) + "</a></li>";
        }).join("") + "</ul></nav>");
      }

      list.slice().sort(function (a, b) { return String(b.date + (b.time || "")).localeCompare(String(a.date + (a.time || ""))); }).forEach(function (post) {
        if (!post.slug) { return; }

        const name = post.category ? String(post.category) : "Posts";

        if (!groups[name]) { groups[name] = []; order.push(name); }

        groups[name].push(post);
      });

      library.then(function (items) {
        // The local graph replaces the small star in the left column when the post has links.
        if (localGraphMount(right, items, "p:" + slug) && left) {
          Array.prototype.forEach.call(left.querySelectorAll(".post-graph"), function (node) { node.remove(); });
        }

        right.insertAdjacentHTML("beforeend", libraryTypesHtml(items) + libraryExploreHtml(libraryTree(items), "posts/" + here, []));

        const current = right.querySelector(".is-current");

        if (current) { current.scrollIntoView({ block: "center" }); }
      });
    }).catch(function () {});
  }
}

function showPostGraph(article) {
  const holder = document.getElementById("post-graph");
  let data = null;

  try {
    data = holder ? JSON.parse(holder.textContent) : null;
  } catch (error) {
    data = null;
  }

  if (!data || !Array.isArray(data.nodes) || data.nodes.length === 0) {
    return;
  }

  (postAppColumn("left") || ensurePostSide(article)).insertAdjacentHTML("beforeend",
    '<section class="post-graph" aria-label="Connections"><h2 class="side-label">neighbourhood</h2>' +
    '<canvas id="pg-canvas" class="pg-canvas"></canvas></section>');

  const nodes = [{ key: "here", kind: "here", label: String(data.title || "This post"), url: "", degree: data.nodes.length }];
  const edges = [];

  data.nodes.forEach(function (item, index) {
    const node = { key: "x" + index, kind: item.kind === "post" ? "post" : "note", label: String(item.label || ""), url: String(item.url || ""), degree: 1 };

    nodes.push(node);
    edges.push({ a: nodes[0], b: node });
  });

  const graph = createGraph({
    canvas: document.getElementById("pg-canvas"),
    zoomWithKey: true,
    open: function (node) {
      if (!node.url) {
        return;
      }

      if (/^https?:/i.test(node.url)) {
        window.open(safeUrl(node.url), "_blank", "noopener");
      } else {
        window.location.href = node.url;
      }
    }
  });

  graph.setData({ nodes: nodes, edges: edges });
}



// A small list of the links used in a post. On wide screens it sits beside the writing; on phones and
// narrow windows it comes after the writing. Turn it off with:  const postLinks = false;
function addPostLinks(article) {
  if (typeof postLinks !== "undefined" && postLinks === false) { return; }
  if (!article || article.querySelector(".post-links")) { return; }

  const seen = {};
  const items = [];

  article.querySelectorAll("a[href]").forEach(function (link) {
    if (link.closest(".toc, .meta, h1, .post-links, .cover, .images")) { return; }

    const href = link.getAttribute("href") || "";

    if (!href || href.charAt(0) === "#" || /^javascript:/i.test(href) || seen[href]) { return; }

    seen[href] = true;

    let host = "";

    try { host = new URL(link.href, location.href).hostname.replace(/^www\./, ""); } catch (error) { host = ""; }

    if (host === location.hostname) { host = ""; }

    const label = (link.textContent || "").trim() || host || href;

    items.push('<li><a href="' + escapeHtml(href) + '"' + (link.target ? ' target="' + escapeHtml(link.target) + '" rel="noopener"' : "") + ">" + escapeHtml(label) + "</a>" +
      (host ? "<span>" + escapeHtml(host) + "</span>" : "") + "</li>");
  });

  if (items.length === 0) { return; }

  const box = document.createElement("aside");

  box.className = "post-links";
  box.setAttribute("aria-label", "Links in this post");
  box.innerHTML = '<h2 class="side-label">sources</h2><ol>' + items.join("") + "</ol>";
  const column = postAppColumn("right") || ensurePostSide(article);

  column.insertBefore(box, column.firstChild);
}

/* Blog post pages */

if (document.body.dataset.page === "post") {
  setActiveLink("writing");

  const signup = newsletterSettings();
  const article = document.querySelector(".article");

  // A post that is scheduled for later says so, until its time comes.
  const publishAt = document.body.dataset.publish || "";
  const notYet = Boolean(publishAt) && publishAt > nowStamp();

  if (notYet && article) {
    article.innerHTML = "<h1>Not published yet</h1>" +
      '<span class="meta">This post is scheduled for ' + escapeHtml(formatDate(publishAt.slice(0, 10), publishAt.slice(11))) + ".</span>" +
      "<p>Come back then.</p>";
    document.title = "Not published yet | " + siteName;
  }

  if (signup && signup.posts && article && !notYet) {
    article.insertAdjacentHTML("afterend", newsletterBlockHtml(signup));
  }

  if (article && !notYet) {
    const heading = article.querySelector("h1");

    article.insertAdjacentHTML("afterend", shareHtml(heading ? heading.textContent : document.title));
    startReadProgress(article);
  }

  if (article && !notYet) {
    startPostApp(article);
    showPostGraph(article);
  }

  if (!notYet) {
    addTableOfContents(article);
    addPostLinks(article);
  }

  if (article && !notYet) {
    finishPostApp(article); if(!document.body.classList.contains('post-app'))getPosts().then(rows=>jwPost(article,rows)).catch(console.warn);
  }

  // Posts have their own cover picture, so a banner is only added if "post" is set in "banners".
  const postBanner = !bannersHidden("post") && typeof banners !== "undefined" && banners && typeof banners.post === "string" ? banners.post.trim() : "";

  if (postBanner && article && !notYet) {
    const title = article.querySelector("h1");
    const after = title && title.nextElementSibling && title.nextElementSibling.classList.contains("meta")
      ? title.nextElementSibling
      : title;

    if (after) {
      after.insertAdjacentHTML("afterend", bannerHtml(postBanner));
    }
  }

  // Comments go under the post (and its sign-up form), above "Back to all posts".
  const commentConfig = commentSettings();

  if (commentConfig && article && !notYet) {
    const backLink = document.querySelector(".back-link");
    const commentsHtml =
      '<section class="comments" id="comments">' +
        '<h2 class="comments-title">Comments</h2>' +
        '<p class="comments-note">You can comment with a GitHub account.</p>' +
        '<div id="comments-box"></div>' +
      "</section>";

    if (backLink) {
      backLink.insertAdjacentHTML("beforebegin", commentsHtml);
    } else {
      article.insertAdjacentHTML("afterend", commentsHtml);
    }

    loadComments(commentConfig);
  }
}

// The comment box follows the site's light and dark theme.
function commentsThemeName(theme) {
  return theme === "dark" ? "noborder_dark" : "noborder_light";
}

function syncCommentsTheme(theme) {
  const frame = document.querySelector("iframe.giscus-frame");

  if (frame && frame.contentWindow) {
    frame.contentWindow.postMessage({ giscus: { setConfig: { theme: commentsThemeName(theme) } } }, "https://giscus.app");
  }
}

// Every post gets its own discussion, named after the post's address (posts/<this part>.html).
// The Guestbook passes its own name instead ("term"), so it has one discussion of its own.
function loadComments(settings, term) {
  let slug = term || (window.location.pathname.split("/").pop() || "").replace(/\.html?$/i, "");

  if (!term) {
    try {
      slug = decodeURIComponent(slug);
    } catch (error) {
      // Keep the address as it is.
    }
  }

  const box = document.getElementById("comments-box");

  if (!slug || !box) {
    return;
  }

  const attributes = {
    "data-repo": settings.repo,
    "data-repo-id": settings.repoId,
    "data-category": settings.category,
    "data-category-id": settings.categoryId,
    "data-mapping": "specific",
    "data-term": slug,
    "data-strict": "0",
    "data-reactions-enabled": settings.reactions ? "1" : "0",
    "data-emit-metadata": "0",
    "data-input-position": "top",
    "data-theme": commentsThemeName(document.documentElement.getAttribute("data-theme")),
    "data-lang": settings.lang,
    "data-loading": "lazy"
  };

  const script = document.createElement("script");

  script.src = "https://giscus.app/client.js";
  script.async = true;
  script.crossOrigin = "anonymous";

  Object.keys(attributes).forEach(function (name) {
    script.setAttribute(name, attributes[name]);
  });

  box.appendChild(script);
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

/* The little pond: fish that swim behind the page and eat the bubbles you click. Turn it off with
   const pond = false;  in content.js, or change the number of fish with  const pond = { fish: 3 }; */

if (!document.querySelector('script[src*="pond.js"]') && (typeof pond === "undefined" || pond !== false)) {
  window.pondOptions = typeof pond === "object" && pond ? pond : {};

  const pondScript = document.createElement("script");

  pondScript.src = siteRoot + "pond.js?v=" + siteVersion;
  pondScript.defer = true;
  document.head.appendChild(pondScript);
}

// The sidebar's scrollbar only shows while it is being scrolled.
(function () {
  const side = document.querySelector(".sidebar");
  let timer = 0;

  if (!side) { return; }

  side.addEventListener("scroll", function () {
    side.classList.add("is-scrolling");
    clearTimeout(timer);
    timer = setTimeout(function () { side.classList.remove("is-scrolling"); }, 700);
  }, { passive: true });
})();


/* ==========================================================================
   Picture viewer for pictures inside writing: click one to see it large.
   Esc, the cross or a click outside closes it; the arrow keys step through a grid.
   ========================================================================== */
(function () {
  let box = null;
  let group = [];
  let index = 0;

  function build() {
    if (box) { return box; }

    document.body.insertAdjacentHTML("beforeend",
      '<div class="imgview" id="imgview" role="dialog" aria-modal="true" aria-label="Picture" hidden>' +
        '<button type="button" class="imgview-close" aria-label="Close">&times;</button>' +
        '<button type="button" class="imgview-step prev" aria-label="Previous picture">&lsaquo;</button>' +
        '<figure><img alt=""><figcaption></figcaption></figure>' +
        '<button type="button" class="imgview-step next" aria-label="Next picture">&rsaquo;</button>' +
      "</div>");
    box = document.getElementById("imgview");

    box.addEventListener("click", function (event) {
      const t = event.target;

      if (t === box || t.closest(".imgview-close")) { close(); }
      else if (t.closest(".imgview-step.prev")) { step(-1); }
      else if (t.closest(".imgview-step.next")) { step(1); }
    });

    return box;
  }

  function paint() {
    const img = group[index];
    const view = build();
    const big = view.querySelector("img");

    big.src = img.src || img.currentSrc;
    big.alt = img.alt || "";
    view.querySelector("figcaption").textContent = img.alt || "";
    view.classList.toggle("single", group.length < 2);
  }

  function open(images, at) {
    group = images;
    index = at;
    build().hidden = false;
    document.body.classList.add("imgview-open");
    paint();
    box.querySelector(".imgview-close").focus();
  }

  function close() {
    if (box) { box.hidden = true; }
    document.body.classList.remove("imgview-open");
  }

  function step(by) {
    if (group.length < 2) { return; }
    index = (index + by + group.length) % group.length;
    paint();
  }

  document.addEventListener("click", function (event) {
    const img = event.target.closest && event.target.closest(".images img, .article img:not(.web-button):not(.view-banner)");

    if (!img || img.classList.contains("web-button") || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) { return; }

    event.preventDefault();

    const holder = img.closest(".images");
    const list = holder ? Array.prototype.slice.call(holder.querySelectorAll("img")) : [img];

    open(list, Math.max(0, list.indexOf(img)));
  });

  document.addEventListener("keydown", function (event) {
    if (!box || box.hidden) { return; }

    if (event.key === "Escape") { event.stopPropagation(); close(); }
    else if (event.key === "ArrowLeft") { step(-1); }
    else if (event.key === "ArrowRight") { step(1); }
  }, true);

  window.addEventListener("hashchange", close);
})();


/* ==========================================================================
   Link previews: hover a link to one of your other posts or notes and a small card fades in
   with its title, a picture if it has one and the first lines. Works on touch-free screens only.
   ========================================================================== */
(function () {
  const canHover = !!(window.matchMedia && window.matchMedia("(hover: hover)").matches);
  const cache = {};
  let card = null;
  let showTimer = 0;
  let hideTimer = 0;
  let current = null;

  function esc(text) {
    return String(text).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }

  // What a link points to: {kind, url, key} or null
  function target(a) {
    const raw = a.getAttribute("href") || "";

    if (a.classList.contains("fn-ref")) {
      const li = document.getElementById(raw.slice(1));

      return li ? { kind: "fn", key: "fn:" + a.id, li: li, n: a.textContent } : null;
    }

    if (!raw || raw.charAt(0) === "#" || /^(mailto|tel|javascript):/i.test(raw) || a.classList.contains("no-peek") || a.closest(".imgview, .images, nav.hp-nav, .pa-crumbs")) { return null; }

    let url;

    try { url = new URL(a.href, location.href); } catch (error) { return null; }

    if (url.origin === location.origin && /\/posts\/[^/]+\.html$/.test(url.pathname) && url.pathname !== location.pathname) {
      return { kind: "post", url: url.href.split("#")[0], key: url.pathname, id: url.pathname.replace(/^.*\/|\.html$/g, ""), heading: decodeURIComponent(url.hash.slice(1)) };
    }

    let notes = "";

    try { notes = typeof notesSite === "string" && notesSite ? new URL(notesSite).origin : "https://notes.jeffnet.blog"; } catch (error) { notes = "https://notes.jeffnet.blog"; }

    const id = url.origin === notes ? url.pathname.replace(/^\/+|\/+$/g, "").replace(/\.html$/, "") : "";

    if (id && /^[A-Za-z0-9_-]+$/.test(id) && id !== "index") {
      return { kind: "note", url: notes + "/n/" + id + ".md", key: notes + "/" + id, id: id, heading: decodeURIComponent(url.hash.slice(1)) };
    }

    return null;
  }

  function clip(text, n) {
    text = String(text).replace(/\s+/g, " ").trim();

    return text.length > n ? text.slice(0, n).replace(/\s+\S*$/, "") + "…" : text;
  }

  function fromPost(html, base) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const art = doc.querySelector(".article, article") || doc.body;
    const title = (art.querySelector("h1") || doc.querySelector("title") || {}).textContent || "";
    const meta = (art.querySelector(".meta") || {}).textContent || "";
    const paras = Array.prototype.slice.call(art.querySelectorAll("p")).filter(function (p) { return !p.closest(".meta, .post-links, .comments, .newsletter, .share, .toc") && p.textContent.trim().length > 30; });
    const img = Array.prototype.slice.call(art.querySelectorAll("img")).filter(function (i) { return !i.classList.contains("web-button") && !i.closest(".share"); })[0];
    let src = img ? img.getAttribute("src") : "";

    if (src) { try { src = new URL(src, base).href; } catch (error) { src = ""; } }

    return { label: "post", title: title.trim(), meta: clip(meta.replace(/·.*$/, ""), 40), image: src, text: clip(paras.slice(0, 3).map(function (p) { return p.textContent; }).join(" "), 420) };
  }

  function fromNote(md, id) {
    let body = String(md).replace(/\r\n?/g, "\n");
    const fm = body.match(/^---\n([\s\S]*?)\n---\n?/);
    const meta = {};

    if (fm) {
      fm[1].split("\n").forEach(function (line) { const kv = line.match(/^(\w+):\s*(.*)$/); if (kv) { meta[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1"); } });
      body = body.slice(fm[0].length);
    }

    const image = (body.match(/!\[[^\]]*\]\(([^)\s]+)/) || [])[1] || "";
    const text = body
      .replace(/```[\s\S]*?```/g, " ").replace(/!\[[^\]]*\]\([^)]*\)/g, " ").replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, "$2")
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^#{1,6}\s*/gm, "").replace(/^>\s?/gm, "").replace(/[*_`=~]+/g, "").replace(/^\s*[-+]\s+/gm, "");

    return { label: "note" + (meta.folder ? " · " + meta.folder : ""), title: meta.title || "Untitled", meta: meta.date || "", image: /^https?:|^\//.test(image) ? (image.charAt(0) === "/" ? new URL(id.key).origin + image : image) : "", text: clip(text, 420) };
  }

  // The text under one heading of a markdown body (up to the next heading of the same or a higher level).
  function sectionOf(body, slug) {
    const lines = String(body || "").replace(/\r\n?/g, "\n").split("\n");
    let level = 0;
    let title = "";
    const out = [];
    let fence = false;

    for (let i = 0; i < lines.length; i += 1) {
      const line = lines[i];

      if (/^\s*```/.test(line)) { fence = !fence; if (level) { continue; } }

      const h = !fence && line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);

      if (!level) {
        if (h && slugify(relPlain(h[2])) === slug) { level = h[1].length; title = relPlain(h[2]); }
      } else if (h && h[1].length <= level) {
        break;
      } else if (!fence) {
        out.push(line);
      }
    }

    return level ? { title: title, text: out.join("\n") } : null;
  }

  function firstImage(body, cover, base) {
    let src = cover || (String(body || "").match(/!\[[^\]]*\]\(([^)\s]+)/) || [])[1] || "";

    if (!src) { return ""; }

    try { src = new URL(src, base).href; } catch (error) { return ""; }

    return /^https?:/.test(src) ? src : "";
  }

  // A card built from the library (posts and notes.json), so it needs no extra request.
  function fromItem(item, t) {
    const info = item.kind === "post" ? typeInfo(item.type) : null;
    const stage = item.kind === "post" ? maturityInfo(item.maturity) : null;
    const words = item.words || relPlain(item.body || "").split(/\s+/).filter(Boolean).length;
    const part = [];
    let text = "";
    let heading = "";

    if (t.heading) {
      const sec = sectionOf(item.body, slugify(t.heading));

      if (sec) { heading = sec.title; text = relPlain(sec.text); }
    }

    if (!text) { text = item.excerpt && item.excerpt.length > 40 ? item.excerpt : relPlain(item.body || ""); }

    if (stage) { part.push(stage.label.toLowerCase()); }
    if (item.date) { part.push(String(item.date).slice(0, 10)); }
    if (words >= 30) { part.push(Math.max(1, Math.round(words / 200)) + " min read"); } if(item.updated && item.updated!==item.date)part.push("Updated "+item.updated); if(words)part.push(words+" words");

    return {
      label: item.kind === "note" ? "note" + (item.path && item.path.length ? " \u00b7 " + item.path.join(" / ") : "") : (info ? info.one || info.label : "post"),
      title: item.title,
      meta: part.join(" \u00b7 "),
      heading: heading,
      tags: (item.tags || []).slice(0, 4),
      image: firstImage(item.body, item.cover, item.url),
      text: clip(text, heading ? 360 : 420)
    };
  }

  function load(t) {
    if (t.kind === "fn") {
      return Promise.resolve({ label: "note " + t.n, title: "", meta: "", image: "", text: clip(t.li.textContent.replace(/\u21a9/g, ""), 700) });
    }

    const ck = t.key + "#" + (t.heading || "");

    if (cache[ck]) { return cache[ck]; }

    const fallback = function () {
      return fetch(t.url).then(function (r) { if (!r.ok) { throw new Error("missing"); } return r.text(); })
        .then(function (text) { return t.kind === "post" ? fromPost(text, t.url) : fromNote(text, t); });
    };

    cache[ck] = (typeof libraryLoad === "function" ? libraryLoad() : Promise.resolve([]))
      .then(function (items) {
        const hit = (items || []).filter(function (item) { return item.kind === t.kind && item.id === t.id; })[0];

        return hit ? fromItem(hit, t) : fallback();
      })
      .catch(function () { return fallback(); })
      .catch(function () { delete cache[ck]; return null; });

    return cache[ck];
  }

  function ensure() {
    if (card) { return card; }

    document.body.insertAdjacentHTML("beforeend", '<div class="linkpeek" role="tooltip" aria-hidden="true"></div>');
    card = document.querySelector(".linkpeek");
    card.addEventListener("mouseenter", function () { clearTimeout(hideTimer); });
    card.addEventListener("mouseleave", hide);

    return card;
  }

  function place(a) {
    const box = a.getBoundingClientRect();
    const w = card.offsetWidth;
    const h = card.offsetHeight;
    let left = Math.max(12, Math.min(box.left, window.innerWidth - w - 12));
    let top = box.bottom + 10;

    if (top + h > window.innerHeight - 10 && box.top - h - 10 > 10) { top = box.top - h - 10; }

    top = Math.max(10, Math.min(top, window.innerHeight - h - 10));

    card.style.left = left + window.scrollX + "px";
    card.style.top = top + window.scrollY + "px";
  }

  function show(a, t) {
    load(t).then(function (data) {
      if (!data || current !== a) { return; }
      const owner=a.closest('.article,.note-main');
      if(owner?.jdHint&&t.id)data={...data,meta:[data.meta,owner.jdHint(t.kind,t.id)].filter(Boolean).join(' · ')};

      ensure().innerHTML =
        (data.image ? '<div class="linkpeek-img" style="background-image:url(\'' + esc(data.image).replace(/'/g, "%27") + '\')"></div>' : "") +
        '<div class="linkpeek-body"><div class="linkpeek-label">' + esc(data.label) + (data.meta ? " · " + esc(data.meta) : "") + "</div>" +
        (data.title ? '<div class="linkpeek-title">' + esc(data.title) + "</div>" : "") +
        (data.heading ? '<div class="linkpeek-section">\u00a7 ' + esc(data.heading) + "</div>" : "") +
        (data.text ? '<p class="linkpeek-text">' + esc(data.text) + "</p>" : "") +
        (data.tags && data.tags.length ? '<div class="linkpeek-tags">' + data.tags.map(function (tag) { return "<span>#" + esc(tag) + "</span>"; }).join("") + "</div>" : "") + "</div>";

      card.style.visibility = "hidden";
      card.classList.add("is-on");
      place(a);
      card.style.visibility = "";
      card.setAttribute("aria-hidden", "false");
    });
  }

  function hide() {
    clearTimeout(showTimer);
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      current = null;

      if (card) { card.classList.remove("is-on"); card.setAttribute("aria-hidden", "true"); }
    }, 160);
  }

  function begin(a, delay) {
    const t = target(a);

    if (!t) { return false; }

    if (a === current && card && card.classList.contains("is-on")) { clearTimeout(hideTimer); return false; }

    clearTimeout(hideTimer);
    clearTimeout(showTimer);
    current = a;
    showTimer = setTimeout(function () { show(a, t); }, delay);

    return true;
  }

  function close() {
    clearTimeout(showTimer);
    current = null;

    if (card) { card.classList.remove("is-on"); card.setAttribute("aria-hidden", "true"); }
  }

  if (canHover) {
    document.addEventListener("mouseover", function (event) {
      const a = event.target.closest && event.target.closest("a[href]");

      if (a) { begin(a, 320); }
    });

    document.addEventListener("mouseout", function (event) {
      const a = event.target.closest && event.target.closest("a[href]");

      if (a && a === current) { hide(); }
    });
  }

  // Keyboard: tabbing to a link shows the card, Escape closes it.
  document.addEventListener("focusin", function (event) {
    const a = event.target.closest && event.target.closest("a[href]");

    if (a && a.matches(":focus-visible")) { begin(a, 250); }
  });
  document.addEventListener("focusout", function (event) {
    const a = event.target.closest && event.target.closest("a[href]");

    if (a && a === current) { hide(); }
  });
  document.addEventListener("keydown", function (event) { if (event.key === "Escape") { close(); } });

  // Touch: press and hold a link to see the card; the tap that follows does not open the link.
  let holdTimer = 0;
  let held = null;

  document.addEventListener("touchstart", function (event) {
    const a = event.target.closest && event.target.closest("a[href]");

    clearTimeout(holdTimer);

    if (!a || !target(a)) { if (!(card && card.contains(event.target))) { close(); } return; }

    holdTimer = setTimeout(function () { held = a; begin(a, 0); }, 480);
  }, { passive: true });
  document.addEventListener("touchmove", function () { clearTimeout(holdTimer); }, { passive: true });
  document.addEventListener("touchend", function () { clearTimeout(holdTimer); }, { passive: true });
  document.addEventListener("contextmenu", function (event) {
    const a = event.target.closest && event.target.closest("a[href]");

    if (a && held === a) { event.preventDefault(); }
  });
  document.addEventListener("click", function (event) {
    const a = event.target.closest && event.target.closest("a[href]");

    if (held && a === held) { event.preventDefault(); event.stopPropagation(); held = null; }
  }, true);

  document.addEventListener("click", function (event) {
    const jump = event.target.closest && event.target.closest("a.fn-ref, a.fn-back");

    if (jump) {
      const to = document.getElementById((jump.getAttribute("href") || "").slice(1));

      if (to) {
        event.preventDefault();
        to.scrollIntoView({ block: "center", behavior: "smooth" });
        to.classList.add("fn-flash");
        setTimeout(function () { to.classList.remove("fn-flash"); }, 1600);
      }
    }
  });

  document.addEventListener("click", function () { close(); });
  window.addEventListener("hashchange", function () { current = null; if (card) { card.classList.remove("is-on"); } });
})();


/* ==========================================================================
   Local graph: the current article in the middle and what it links to / is linked from, 1 to 3 steps out.
   ========================================================================== */
function libLinkMap(items) {
  const byKey = {};
  const names = {};
  const out = {};
  const inn = {};

  items.forEach(function (item) {
    byKey[item.key] = item;
    [item.title].concat(item.aliases || []).concat(item.path && item.path.length ? [item.path.join("/") + "/" + item.title] : []).forEach(function (name) {
      const k = String(name).trim().toLowerCase();

      if (k && !names[k]) { names[k] = item.key; }
    });
    if (item.kind === "note") { names[item.id.toLowerCase()] = item.key; }
  });

  function link(from, to) {
    if (!to || to === from || !byKey[to]) { return; }

    (out[from] = out[from] || {})[to] = true;
    (inn[to] = inn[to] || {})[from] = true;
  }

  items.forEach(function (item) {
    if (item.kind === "note" && !item.scanBody) {
      (item.links || []).forEach(function (id) { link(item.key, "n:" + id); });
      (item.posts || []).forEach(function (slug) { link(item.key, "p:" + slug); });

      return;
    }

    const text = item.body || "";
    const wiki = /!?\[\[((?:(?!\[\[)[^\]\n])+)\]\]/g;
    let match;

    while ((match = wiki.exec(text))) {
      const target = match[1].split("|")[0].split("#")[0].trim();

      if (!target) { continue; }

      const kind=target.match(/^(post|note):/i)?.[1].toLowerCase(), hit=j41Find(items,target.replace(/^(post|note):/i,"").trim(),kind); if(hit)link(item.key,hit.key);
    }

    const pages = /posts\/([a-z0-9-]+)\.html/gi;

    while ((match = pages.exec(text))) { link(item.key, "p:" + match[1]); }

    const notes = /notes\.jeffnet\.blog\/(?:n\/)?([A-Za-z0-9_-]+)/g;

    while ((match = notes.exec(text))) { link(item.key, "n:" + match[1]); }
  });

  return { byKey: byKey, out: out, inn: inn };
}

// Everything within "depth" steps of "key" (links followed in both directions).
function localGraphData(model, key, depth, cap) {
  const dist = {};
  let ring = [key];

  dist[key] = 0;

  for (let d = 1; d <= depth; d += 1) {
    const next = [];

    ring.forEach(function (from) {
      Object.keys(model.out[from] || {}).concat(Object.keys(model.inn[from] || {})).forEach(function (to) {
        if (dist[to] === undefined && Object.keys(dist).length < cap) { dist[to] = d; next.push(to); }
      });
    });

    ring = next;
  }

  const nodes = [];
  const byKey = {};

  Object.keys(dist).forEach(function (k) {
    const item = model.byKey[k];
    const node = { key: k, kind: item.kind === "post" ? "post" : "note", label: item.title, url: item.url, degree: 0, dist: dist[k], current: k === key };

    nodes.push(node);
    byKey[k] = node;
  });

  const edges = [];

  Object.keys(dist).forEach(function (from) {
    Object.keys(model.out[from] || {}).forEach(function (to) {
      if (!byKey[to]) { return; }

      const back = model.out[to] && model.out[to][from];

      if (back && from > to) { return; }

      edges.push({ a: byKey[from], b: byKey[to], dir: back ? "both" : "ab" });
      byKey[from].degree += 1;
      byKey[to].degree += 1;
    });
  });

  return { nodes: nodes, edges: edges, counts: [0, 1, 2, 3].map(function (d) { return nodes.filter(function (n) { return n.dist === d; }).length; }) };
}

function localGraphPrefs(change) {
  let prefs = { depth: 1, collapsed: false };

  try { prefs = Object.assign(prefs, JSON.parse(localStorage.getItem("local-graph") || "{}")); } catch (error) { /* private mode */ }

  if (change) {
    Object.assign(prefs, change);

    try { localStorage.setItem("local-graph", JSON.stringify(prefs)); } catch (error) { /* ignore */ }
  }

  return prefs;
}

// Puts the local graph at the top of "column" for the library item "key". Returns false when it has no links to show.
function localGraphMount(column, items, key) {
  if (!column || column.querySelector(".local-graph")) { return false; }

  if (!items._linkMap) { items._linkMap = libLinkMap(items); }

  const model = items._linkMap;

  if (!model.byKey[key] || !localGraphData(model, key, 1, 80).edges.length) { return false; }

  const prefs = localGraphPrefs();
  const section = document.createElement("section");

  section.className = "local-graph" + (prefs.collapsed ? " is-collapsed" : "");
  section.setAttribute("aria-label", "Local graph");
  section.innerHTML =
    '<div class="lg-head"><h2 class="side-label">local graph</h2><div class="lg-tools">' +
    [1, 2, 3].map(function (d) { return '<button type="button" class="lg-depth' + (d === prefs.depth ? " is-on" : "") + '" data-depth="' + d + '" aria-label="Show links ' + d + (d === 1 ? " step" : " steps") + ' away" title="' + d + (d === 1 ? " step" : " steps") + '">' + d + "</button>"; }).join("") +
    '<button type="button" class="lg-btn lg-fit" aria-label="Reset view" title="Reset view">\u21ba</button>' +
    '<button type="button" class="lg-btn lg-full" aria-label="Fullscreen" title="Fullscreen">\u2922</button>' +
    '<button type="button" class="lg-btn lg-fold" aria-label="Collapse" aria-expanded="' + (prefs.collapsed ? "false" : "true") + '" title="Collapse">' + (prefs.collapsed ? "+" : "\u2013") + "</button></div></div>" +
    '<div class="lg-body"><canvas class="pg-canvas lg-canvas"></canvas><p class="lg-info"></p>' +
    '<p class="lg-key"><span><i class="lg-sq"></i>post</span><span><i class="lg-dot"></i>note</span><span>\u2192 links to</span></p></div>';

  column.insertAdjacentElement("afterbegin", section);

  const canvas = section.querySelector(".lg-canvas");
  const info = section.querySelector(".lg-info");
  const graph = createGraph({
    canvas: canvas,
    zoomWithKey: true,
    arrows: true,
    open: function (node) { if (node.url && !node.current) { window.location.href = node.url; } }
  });

  function render() {
    const depth = localGraphPrefs().depth;
    const data = localGraphData(model, key, depth, 80);

    graph.setData(data);
    graph.refit();
    info.textContent = (data.nodes.length - 1) + (data.nodes.length === 2 ? " connection" : " connections") + " within " + depth + (depth === 1 ? " step" : " steps");
  }

  function setFull(on) {
    section.classList.toggle("is-full", on);
    document.body.classList.toggle("lg-open", on);
    section.querySelector(".lg-full").setAttribute("aria-label", on ? "Exit fullscreen" : "Fullscreen");
    graph.refit();
  }

  section.addEventListener("click", function (event) {
    const button = event.target.closest && event.target.closest("button");

    if (!button) { return; }

    if (button.classList.contains("lg-depth")) {
      localGraphPrefs({ depth: Number(button.dataset.depth) });
      Array.prototype.forEach.call(section.querySelectorAll(".lg-depth"), function (b) { b.classList.toggle("is-on", b === button); });
      render();
    } else if (button.classList.contains("lg-fit")) {
      graph.refit();
    } else if (button.classList.contains("lg-full")) {
      setFull(!section.classList.contains("is-full"));
    } else if (button.classList.contains("lg-fold")) {
      const folded = !section.classList.contains("is-collapsed");

      section.classList.toggle("is-collapsed", folded);
      button.textContent = folded ? "+" : "\u2013";
      button.setAttribute("aria-expanded", folded ? "false" : "true");
      localGraphPrefs({ collapsed: folded });
      if (!folded) { graph.refit(); }
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && section.classList.contains("is-full")) { setFull(false); }
  });

  render();

  return true;
}


/* ==========================================================================
   Library: one tree of folders for posts and notes.
   A post's folder is its "folder" (a path such as "Tech/Setup"), else its category.
   A note's folder is the folder you gave it on the notes site (notes.json). A "/" makes a sub-folder.
   ========================================================================== */

function libParts(value) {
  return String(value || "").split("/").map(function (part) { return part.trim(); }).filter(Boolean);
}

function libNotesBase() {
  try {
    if (typeof notesSite === "string" && notesSite.trim()) { return notesSite.trim().replace(/\/*$/, "/"); }
  } catch (error) { /* not set */ }

  return "https://notes.jeffnet.blog/";
}

function libPostPath(post) {
  if (post.folder) { return libParts(post.folder); }

  if (post.category) {
    const found = typeof categoryFor === "function" ? categoryFor(post.category) : null;

    return [found && found.title ? found.title : String(post.category)];
  }

  return [];
}

// The pages inside the single-page site use #/folder/..., pages of single posts go through index.html.
function libHref(parts) {
  const base = document.body.dataset.page === "post" ? siteRoot + "index.html" : "";

  return base + "#/folder" + (parts.length ? "/" + parts.map(encodeURIComponent).join("/") : "");
}

let libraryCache = null;
let libNotesFetch = null;

function libraryLoad(list) {
  if (libraryCache && !list) { return libraryCache; }

  const done = function (posts) {
    if (!libNotesFetch) {
      libNotesFetch = fetch(libNotesBase() + "notes.json", { cache: "no-cache" })
        .then(function (response) { return response.ok ? response.json() : { notes: [] }; })
        .catch(function () { return { notes: [] }; });
    }

    return libNotesFetch
      .then(function (data) {
        const notes = publicRows(Array.isArray(data.notes) ? data.notes : [], "id");
        const items = [];

        publicRows(posts,"slug").forEach(function (post) {
          // Drafts and posts waiting for their date never reach the library.
          if (!post.slug || post.draft || isScheduled(post)) { return; }

          items.push({
            kind: "post", key: "p:" + post.slug, id: post.slug, title: String(post.title || "").trim() || "Untitled",
            url: siteRoot + "posts/" + post.slug + ".html", date: post.date || "", path: libPostPath(post),
            tags: (Array.isArray(post.tags) ? post.tags : String(post.tags || "").split(",")).map(function (tag) { return String(tag).trim(); }).filter(Boolean),
            type: post.type || typeFromCategory(post.category), maturity: post.maturity || "", updated: post.updated || post.date || "",
            template: post.template || "", props: post.props || {},
            aliases: (Array.isArray(post.aliases) ? post.aliases : String(post.aliases || "").split(",")).map(function (a) { return String(a).trim(); }).filter(Boolean),
            body: post.body || "", excerpt: post.excerpt || "", cover: post.cover || ""
          });
        });

        notes.forEach(function (note) {
          items.push({
            kind: "note", key: "n:" + note.id, id: note.id, title: String(note.title || "").trim() || "Untitled",
            url: note.url || libNotesBase() + note.id, date: note.date || "", path: libParts(note.folder),
            tags: (note.tags || []).map(function (tag) { return String(tag).trim(); }).filter(Boolean), aliases: note.aliases || [],
            type: "note", template: note.template || "", props: note.props || {}, maturity: note.maturity || "", cover: note.cover || "", updated: note.updated || note.date || "", body: note.text || "", excerpt: note.excerpt || "",
            headings: note.headings || [], words: note.words || 0, quotes: note.quotes || {},
            links: note.links || [], posts: note.posts || []
          });
        });

        return items;
      });
  };

  const source = list ? Promise.resolve(list) : Promise.resolve(typeof livePosts === "function" ? livePosts() : []);
  const promise = source.then(done);

  if (!list) { libraryCache = promise; }

  return promise;
}

function libraryTree(items) {
  const root = { name: "", path: [], folders: [], items: [], count: 0 };

  function open(parts) {
    let node = root;

    parts.forEach(function (name, index) {
      let next = node.folders.filter(function (folder) { return folder.name.toLowerCase() === name.toLowerCase(); })[0];

      if (!next) {
        next = { name: name, path: parts.slice(0, index + 1), folders: [], items: [], count: 0 };
        node.folders.push(next);
      }

      node = next;
    });

    return node;
  }

  items.forEach(function (item) {
    const parts = item.path.length ? item.path : [];
    const at = open(parts);

    at.items.push(item);

    // Every folder up the chain counts the item.
    let node = root;

    node.count += 1;
    parts.forEach(function (name) {
      node = node.folders.filter(function (folder) { return folder.name.toLowerCase() === name.toLowerCase(); })[0];
      node.count += 1;
    });
  });

  const order = function (node) {
    node.folders.sort(function (a, b) { return a.name.localeCompare(b.name); });
    node.items.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)) || a.title.localeCompare(b.title); });
    node.folders.forEach(order);
  };

  order(root);

  return root;
}

function libraryFind(root, parts) {
  let node = root;

  for (let i = 0; i < parts.length; i += 1) {
    node = node.folders.filter(function (folder) { return folder.name.toLowerCase() === parts[i].toLowerCase(); })[0];

    if (!node) { return null; }
  }

  return node;
}

// The nested "explore" list: folders open and close, the page you are on is marked.
function libraryExploreHtml(root, currentUrl, currentPath) {
  const here = (currentPath || []).join("/").toLowerCase();
  const holds = function (node) {
    return node.items.some(function (item) { return currentUrl && item.url.replace(/^.*\/posts\//, "posts/") === currentUrl; }) ||
      node.folders.some(holds) || (here && node.path.join("/").toLowerCase() === here);
  };
  const draw = function (node, depth) {
    const folders = node.folders.map(function (folder) {
      const open = holds(folder) || (here && here.indexOf(folder.path.join("/").toLowerCase()) === 0);

      return '<li class="pa-f"><details' + (open || node.folders.length<=5 ? ' open' : '') + '><summary><a href="' + escapeHtml(libHref(folder.path)) + '">' + escapeHtml(folder.name) + "</a></summary>" + draw(folder, depth + 1) + "</details></li>";
    }).join("");
    const items = node.items.map(function (item) {
      const on = currentUrl && item.url.replace(/^.*\/posts\//, "posts/") === currentUrl;
      const out = item.kind === "note";

      return "<li" + (on ? ' class="is-current"' : "") + '><a href="' + escapeHtml(item.url) + '"' + (out ? ' class="is-note"' : "") + ">" + escapeHtml(item.title) + "</a></li>";
    }).join("");

    return "<ul>" + folders + items + "</ul>";
  };

  return '<nav class="pa-explore pa-library" aria-label="Library"><h2 class="side-label">library</h2>' + draw(root, 0) + "</nav>";
}

// A graph of folders, posts and notes for the home page.
function libraryGraph(canvas, root, items) {
  const nodes = [];
  const edges = [];
  const byKey = {};
  const limit = 140;
  const add = function (node) { nodes.push(node); byKey[node.key] = node; return node; };
  const join = function (a, b) {
    if (a && b && a !== b) { edges.push({ a: a, b: b }); a.degree += 1; b.degree += 1; }
  };
  const hub = add({ key: "root", kind: "here", label: "Library", url: libHref([]), degree: 0 });

  (function walk(node, parent) {
    node.folders.forEach(function (folder) {
      const made = add({ key: "f:" + folder.path.join("/"), kind: "here", label: folder.name, url: libHref(folder.path), degree: 0 });

      join(parent, made);
      walk(folder, made);
    });
  })(root, hub);

  items.slice(0, limit).forEach(function (item) {
    const node = add({ key: item.key, kind: item.kind, label: item.title, url: item.url, degree: 0 });
    const folder = byKey["f:" + item.path.join("/")];

    join(folder || hub, node);
  });

  const seen = {};

  items.forEach(function (item) {
    const from = byKey[item.key];

    if (!from) { return; }

    const to = [];

    if (item.kind === "note") {
      (item.links || []).forEach(function (id) { to.push("n:" + id); });
      (item.posts || []).forEach(function (slug) { to.push("p:" + slug); });
    } else {
      const text = item.body || "";
      const wiki = /\[\[([^\]|\n]+)(?:\|[^\]\n]*)?\]\]/g;
      let match;

      while ((match = wiki.exec(text))) {
        const target = match[1].trim();

        to.push(/^post:/i.test(target) ? "p:" + target.slice(5) : "n:" + target);
      }

      const pages = /posts\/([a-z0-9-]+)\.html/gi;

      while ((match = pages.exec(text))) { to.push("p:" + match[1]); }
    }

    to.forEach(function (key) {
      const id = from.key < key ? from.key + "|" + key : key + "|" + from.key;

      if (byKey[key] && !seen[id]) { seen[id] = true; join(from, byKey[key]); }
    });
  });

  createGraph({
    canvas: canvas,
    zoomWithKey: true,
    open: function (node) {
      if (!node.url) { return; }

      if (/^https?:/i.test(node.url) && node.url.indexOf(location.origin) !== 0) { window.open(node.url, "_blank", "noopener"); } else { window.location.href = node.url; }
    }
  }).setData({ nodes: nodes, edges: edges });
}


// The lists on the right stay open: a click on a folder name goes to it, it never folds the list.
document.addEventListener("click", function (event) {
  const summary = event.target.closest ? event.target.closest(".pa-right summary") : null;

  if (summary && !event.target.closest("a")) { event.preventDefault(); }
});


/* ==========================================================================
   Content types, maturity and nested tags.
   A type says what kind of writing something is (blog, writing, thought, note, project, library, photography).
   Maturity says how finished it is. Tags say what it is about: "technology/linux" sits inside "technology".
   Posts with no type simply stay "unsorted" until you choose one: nothing is decided for you.
   ========================================================================== */

const CONTENT_TYPES = [
  { key: "blog", label: "Blogs", one: "Blog", desc: "Personal experiences, life updates, events, memories and chronological entries." },
  { key: "review", label: "Reviews", one: "Review", desc: "Opinions on films, books, gear and other things I have tried." },
  { key: "article", label: "Articles", one: "Article", desc: "Explanations and longer pieces on one subject." },
  { key: "writing", label: "Writings", one: "Writing", desc: "Long-form essays, philosophy, literature, poetry, reflections and opinions." },
  { key: "thought", label: "Thoughts", one: "Thought", desc: "Short observations, single ideas, questions and unfinished concepts." },
  { key: "note", label: "Notes", one: "Note", desc: "Structured knowledge and self-learning: mathematics, physics, programming and more." },
  { key: "project", label: "Projects", one: "Project", desc: "Development logs, software and film projects, experiments and ongoing work." },
  { key: "library", label: "Library", one: "Library", desc: "Books, films, papers, articles, videos and music I want to document." },
  { key: "photography", label: "Photography", one: "Photography", desc: "Photo collections, visual diaries and camera experiments." }
];

const MATURITY_STAGES = [
  { key: "seedling", label: "seedling", glyph: "\u25e6", desc: "A newly discovered or unfinished idea." },
  { key: "budding", label: "budding", glyph: "\u25d0", desc: "An idea currently being developed." },
  { key: "evergreen", label: "evergreen", glyph: "\u25cf", desc: "A mature and well-developed piece." },
  { key: "archived", label: "archived", glyph: "\u25cb", desc: "No longer actively maintained." }
];

// "typeIntros" in content.js can reword a description:  const typeIntros = { thought: "..." };
function contentTypeList() {
  const own = typeof typeIntros === "object" && typeIntros ? typeIntros : {};

  return CONTENT_TYPES.map(function (type) {
    return { key: type.key, label: type.label, one: type.one, desc: own[type.key] || type.desc };
  });
}

// Older posts have a category (blogs, review, articles) and no type: they are that type.
function typeFromCategory(category) {
  const key = String(category || "").replace(/s$/, "");

  return ["blog", "review", "article"].indexOf(key) !== -1 ? key : "";
}

function typeInfo(key) {
  return contentTypeList().filter(function (type) { return type.key === key; })[0] || null;
}

function maturityInfo(key) {
  return MATURITY_STAGES.filter(function (stage) { return stage.key === key; })[0] || null;
}

function libTypeHref(key) {
  return (document.body.dataset.page === "post" ? siteRoot + "index.html" : "") + "#/type/" + encodeURIComponent(key);
}

function libTagsHref(parts) {
  const base = document.body.dataset.page === "post" ? siteRoot + "index.html" : "";

  return base + (parts && parts.length ? "#/tag/" + parts.map(function (path) { return String(path).split("/").map(encodeURIComponent).join("/"); }).join("+") : "#/tags");
}

function tagParts(tag) {
  return String(tag).replace(/^#/, "").split("/").map(function (part) { return part.trim(); }).filter(Boolean);
}

function tagKey(tag) {
  return tagParts(tag).join("/").toLowerCase();
}

// Does a tag sit on the wanted tag or inside it ("technology/linux" is inside "technology")?
function tagWithin(tag, wanted) {
  const key = tagKey(tag);
  const want = tagKey(wanted);

  return key === want || key.indexOf(want + "/") === 0;
}

// Every tag as a tree. A parent counts each article once, even if several of its sub-tags are on it.
function tagTree(items) {
  const root = { name: "", path: [], children: [], count: 0 };

  function child(node, name) {
    let found = node.children.filter(function (entry) { return entry.name.toLowerCase() === name.toLowerCase(); })[0];

    if (!found) {
      found = { name: name, path: node.path.concat(name), children: [], count: 0 };
      node.children.push(found);
    }

    return found;
  }

  items.forEach(function (item) {
    const touched = [];

    (item.tags || []).forEach(function (tag) {
      let node = root;

      tagParts(tag).forEach(function (name) {
        node = child(node, name);

        if (touched.indexOf(node) === -1) { touched.push(node); }
      });
    });

    touched.forEach(function (node) { node.count += 1; });
  });

  const order = function (node) {
    node.children.sort(function (a, b) { return b.count - a.count || a.name.localeCompare(b.name); });
    node.children.forEach(order);
  };

  order(root);

  return root;
}

// The "types" list on the right: how many pieces of each kind, and a link to the tags.
function libraryTypesHtml(items) {
  const counts = {};
  let unsorted = 0;

  items.forEach(function (item) {
    if (item.type) { counts[item.type] = (counts[item.type] || 0) + 1; } else { unsorted += 1; }
  });

  const rows = contentTypeList().filter(function (type) { return counts[type.key]; }).map(function (type) {
    return '<li><a href="' + escapeHtml(libTypeHref(type.key)) + '">' + escapeHtml(type.label) + " <i>" + counts[type.key] + "</i></a></li>";
  });

  if (unsorted && rows.length) { rows.push('<li><a href="' + escapeHtml(libTypeHref("unsorted")) + '">Unsorted <i>' + unsorted + "</i></a></li>"); }

  rows.push('<li><a href="' + escapeHtml(libTagsHref()) + '">All tags</a></li>');
  rows.push('<li><a href="' + escapeHtml((document.body.dataset.page === "post" ? siteRoot + "index.html" : "") + "#/garden") + '">Garden</a></li>');

  return '<nav class="pa-explore pa-types" aria-label="Types"><h2 class="side-label">types</h2><ul>' + rows.join("") + "</ul></nav>";
}


/* ==========================================================================
   Relations: backlinks with the sentence that links, similar posts that are not linked, and a few numbers.
   Everything is computed from the published posts (and the notes index), never from drafts.
   ========================================================================== */

function relEscapeRegex(text) { return String(text).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

// Regexes that find a link to a post inside markdown: [[post:slug|Label]] and [Label](.../posts/slug.html).
function relLinkPatterns(slug) {
  const safe = relEscapeRegex(slug);

  return [
    { re: new RegExp("\\[\\[post:" + safe + "(?:#[^\\]|]*)?(?:\\|([^\\]]*))?\\]\\]", "g"), label: 1 },
    { re: new RegExp("\\[([^\\]]+)\\]\\([^)\\s]*posts/" + safe + "\\.html[^)\\s]*\\)", "g"), label: 1 }
  ];
}

function relLinksTo(body, slug) {
  return relLinkPatterns(slug).some(function (pattern) { return new RegExp(pattern.re.source).test(body || ""); });
}

function relPlain(text) {
  return String(text)
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\[\^[^\]]+\]/g, "")
    .replace(/^\s{0,3}(?:#{1,6}|>|[-*+]|\d+\.)\s+/gm, "")
    .replace(/(\*\*|__|==|~~|`|\*|_)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// The sentences of "body" that link to the post, as safe HTML with the link text marked.
function relQuotes(body, slug) {
  return relQuotesRaw(body, slug).map(relQuoteHtml);
}

function relQuoteHtml(plain) {
  return escapeHtml(plain).replace(/[\u0001\u27e6]/g, "<mark>").replace(/[\u0002\u27e7]/g, "</mark>");
}

// The sentences that link to a post, as plain text with the link text between \u27e6 and \u27e7.
function relQuotesRaw(body, slug) {
  const quotes = [];
  const marked = String(body || "").replace(/\r/g, "");

  marked.split(/\n\s*\n/).forEach(function (paragraph) {
    let text = paragraph;
    let hit = false;

    relLinkPatterns(slug).forEach(function (pattern) {
      text = text.replace(pattern.re, function (all, label) { hit = true; return "\u0001" + (label || slug) + "\u0002"; });
    });

    if (!hit) { return; }

    // Split into sentences; keep the ones holding a marked link. Links never contain spaces, so URLs stay whole.
    const sentences = text.split(/(?<=[.!?\u2026])\s+(?=[A-Z"\u201c(\u0001\[])/);

    sentences.forEach(function (sentence) {
      if (sentence.indexOf("\u0001") === -1) { return; }

      let plain = relPlain(sentence);

      if (plain.length > 240) {
        const at = plain.indexOf("\u0001");
        const from = Math.max(0, at - 110);

        plain = (from > 0 ? "\u2026" : "") + plain.slice(from, from + 230) + (from + 230 < plain.length ? "\u2026" : "");
      }

      quotes.push(plain.replace(/\u0001/g, "\u27e6").replace(/\u0002/g, "\u27e7"));
    });
  });

  return quotes.slice(0, 2);
}

const REL_STOP = new Set(("the and for that with this from have has had was were are but not you your they them their there then than what when which who how why can could would should will just about into over also very more most some such only other its our out one two all any been being his her she him its get got like make made use used using really much many even still too own same each both few those these here where while after before because through between during again further once off per via").split(" "));

function relTokens(item) {
  const text = (String(item.title) + " ").repeat(3) + (item.tags || []).join(" ").repeat(1).concat(" ").repeat(3) + " " + relPlain(item.body || "");
  const words = text.toLowerCase().match(/[\p{L}][\p{L}\p{N}'-]{2,}/gu) || [];
  const counts = {};

  words.forEach(function (word) {
    word = word.replace(/'s$/, "");

    if (word.length > 4 && /s$/.test(word) && !/ss$/.test(word)) { word = word.slice(0, -1); }
    if (REL_STOP.has(word) || word.length < 3) { return; }

    counts[word] = (counts[word] || 0) + 1;
  });

  return counts;
}

// TF-IDF vectors for the posts, and cosine similarity between two of them.
function relModel(posts) {
  const docs = posts.map(function (item) { return { item: item, tf: relTokens(item) }; });
  const df = {};

  docs.forEach(function (doc) { Object.keys(doc.tf).forEach(function (term) { df[term] = (df[term] || 0) + 1; }); });

  docs.forEach(function (doc) {
    let norm = 0;

    doc.vec = {};

    Object.keys(doc.tf).forEach(function (term) {
      const weight = (1 + Math.log(doc.tf[term])) * (Math.log((docs.length + 1) / (df[term] + 1)) + 1);

      doc.vec[term] = weight;
      norm += weight * weight;
    });

    doc.norm = Math.sqrt(norm) || 1;
  });

  return docs;
}

function relCompare(a, b) {
  let dot = 0;
  const shared = [];

  Object.keys(a.vec).forEach(function (term) {
    if (b.vec[term]) { dot += a.vec[term] * b.vec[term]; shared.push({ term: term, weight: a.vec[term] * b.vec[term] }); }
  });

  shared.sort(function (x, y) { return y.weight - x.weight; });

  return { score: dot / (a.norm * b.norm), terms: shared.slice(0, 3).map(function (entry) { return entry.term; }) };
}

// How central each post is in the web of links between posts (PageRank).
function relRanks(posts, linked) {
  const n = posts.length;
  const rank = {};
  const out = {};

  posts.forEach(function (post) { rank[post.id] = 1 / n; out[post.id] = posts.filter(function (other) { return other !== post && linked(post, other); }); });

  for (let round = 0; round < 25; round += 1) {
    const next = {};

    posts.forEach(function (post) { next[post.id] = 0.15 / n; });
    posts.forEach(function (post) {
      const targets = out[post.id];

      if (!targets.length) { posts.forEach(function (other) { next[other.id] += 0.85 * rank[post.id] / n; }); return; }

      targets.forEach(function (other) { next[other.id] += 0.85 * rank[post.id] / targets.length; });
    });
    Object.assign(rank, next);
  }

  return rank;
}

function relOrdinal(n) { const v = n % 100; return n + (["th", "st", "nd", "rd"][(v - 20) % 10] || ["th", "st", "nd", "rd"][v] || "th"); }

function relationsHtml(items, slug) {
  const posts = items.filter(function (item) { return item.kind === "post"; });
  const me = posts.filter(function (item) { return item.id === slug; })[0];

  if (!me) { return ""; }

  if (!items._linkMap) { items._linkMap = libLinkMap(items); }

  const links = items._linkMap;
  const href = function (item) { return escapeHtml(item.url); };
  const tagFor = function (item) { return item.kind === "note" ? ' <span class="rel-tag">note</span>' : ""; };
  const keysOf = function (map) { return Object.keys(map || {}).map(function (key) { return links.byKey[key]; }).filter(Boolean); };
  const seen = {};

  seen[me.key] = true;

  // Directly connected: who links here (with the sentence) and what this links to.
  const incoming = keysOf(links.inn[me.key]);
  const outgoing = keysOf(links.out[me.key]);

  incoming.concat(outgoing).forEach(function (item) { seen[item.key] = true; });

  // Wording match, but not linked either way. Notes with published text take part too.
  const docsAll = items.filter(function (item) { return item.kind === "post" || (item.kind === "note" && item.body); });
  if (!items._relModel) { items._relModel = relModel(docsAll); }

  const model = items._relModel;
  const mine = model.filter(function (doc) { return doc.item === me; })[0];
  const similar = model.filter(function (doc) { return !seen[doc.item.key]; }).map(function (doc) {
    const result = relCompare(mine, doc);
    const sharedTags = doc.item.tags.filter(function (tag) { return me.tags.some(function (own) { return tagKey(own) === tagKey(tag); }); }).length;

    return { item: doc.item, score: result.score + sharedTags * 0.03, terms: result.terms, pure: result.score };
  }).filter(function (entry) { return entry.pure >= 0.07; }).sort(function (a, b) { return b.score - a.score; }).slice(0, 4);

  similar.forEach(function (entry) { seen[entry.item.key] = true; });

  // Two steps away: reached through one of the direct connections, with the one it goes through.
  const twoSteps = [];

  incoming.concat(outgoing).forEach(function (mid) {
    keysOf(links.out[mid.key]).concat(keysOf(links.inn[mid.key])).forEach(function (far) {
      if (!seen[far.key]) {
        seen[far.key] = true;
        twoSteps.push({ item: far, via: mid });
      }
    });
  });

  // Nearby: same folder (or category), closest in date first.
  const place = (me.path || []).join("/");
  const stamp = function (item) { return Date.parse(item.date || "") || 0; };
  const near = items.filter(function (item) { return !seen[item.key] && place && (item.path || []).join("/") === place; })
    .sort(function (a, b) { return Math.abs(stamp(a) - stamp(me)) - Math.abs(stamp(b) - stamp(me)); }).slice(0, 4);

  // Shared topics: this post's tags, folder and type, with how many others share them.
  const topics = [];

  (me.tags || []).forEach(function (tag) {
    const count = items.filter(function (item) { return item !== me && (item.tags || []).some(function (other) { return tagWithin(other, tag); }); }).length;

    if (count) { topics.push('<a href="' + escapeHtml(libTagsHref([tag])) + '">#' + escapeHtml(tag) + "</a> <span class=\"rel-count\">" + count + "</span>"); }
  });

  if (me.type && typeInfo(me.type)) {
    const count = posts.filter(function (item) { return item !== me && item.type === me.type; }).length;

    if (count) { topics.push('<a href="' + escapeHtml(libTypeHref(me.type)) + '">' + escapeHtml(typeInfo(me.type).label.toLowerCase()) + "</a> <span class=\"rel-count\">" + count + "</span>"); }
  }

  // The numbers.
  const ranks = relRanks(posts, function (a, b) { return links.out[a.key] && links.out[a.key][b.key]; });
  const order = posts.slice().sort(function (a, b) { return ranks[b.id] - ranks[a.id]; });
  const rank = order.indexOf(me) + 1;
  const words = relPlain(me.body).split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / 200));
  const day = function (value) { const d = new Date(value + "T00:00:00"); return isNaN(d.getTime()) ? value : d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }); };
  const facts = [
    words.toLocaleString("en-US") + " words",
    minutes + " min read",
    me.date ? "created " + day(me.date) : "",
    me.updated && me.updated !== me.date ? "revised " + day(me.updated) : "",
    outgoing.length + (outgoing.length === 1 ? " link out" : " links out"),
    "linked from " + incoming.length,
    incoming.length + outgoing.length > 0 && posts.length > 2 ? "importance " + relOrdinal(rank) + " of " + posts.length : ""
  ].filter(Boolean);

  const citing = incoming.map(function (item) {
    const quotes = item.kind === "post" ? relQuotes(item.body, slug) : ((item.quotes && item.quotes[slug]) || []).slice(0, 2).map(relQuoteHtml);

    return '<li><a' + (item.kind === "note" ? ' class="is-note"' : "") + ' href="' + href(item) + '">' + escapeHtml(item.title) + "</a>" + tagFor(item) + (links.out[me.key] && links.out[me.key][item.key] ? ' <span class="rel-tag">\u2194 both ways</span>' : "") + quotes.map(function (quote) { return '<blockquote class="rel-quote">' + quote + "</blockquote>"; }).join("") + "</li>";
  });
  const list = function (title, rows, cls) { return rows.length ? '<section' + (cls ? ' class="' + cls + '"' : "") + '><h2 class="w-label">' + title + '</h2><ul class="rel-list">' + rows.join("") + "</ul></section>" : ""; };
  const plain = function (item) { return '<li><a' + (item.kind === "note" ? ' class="is-note"' : "") + ' href="' + href(item) + '">' + escapeHtml(item.title) + "</a>" + tagFor(item) + "</li>"; };

  return '<aside class="see-also">' +
    list("linked from", citing, "rel-from") +
    list("links to", outgoing.filter(function (item) { return !(links.inn[me.key] && links.inn[me.key][item.key]); }).map(plain)) +
    list("similar, not linked", similar.map(function (entry) {
      return '<li><a' + (entry.item.kind === "note" ? ' class="is-note"' : "") + ' href="' + href(entry.item) + '">' + escapeHtml(entry.item.title) + "</a>" + tagFor(entry.item) + ' <span class="rel-pct">' + Math.round(entry.pure * 100) + "%</span>" + (entry.terms.length ? '<span class="rel-terms">' + escapeHtml(entry.terms.join(", ")) + "</span>" : "") + "</li>";
    })) +
    list("two steps away", twoSteps.slice(0, 5).map(function (entry) { return '<li><a' + (entry.item.kind === "note" ? ' class="is-note"' : "") + ' href="' + href(entry.item) + '">' + escapeHtml(entry.item.title) + "</a>" + tagFor(entry.item) + '<span class="rel-terms">via ' + escapeHtml(entry.via.title) + "</span></li>"; })) +
    list("nearby" + (place ? " in " + escapeHtml(place) : ""), near.map(plain)) +
    (topics.length ? '<section class="rel-topics"><h2 class="w-label">shared topics</h2><p>' + topics.join(" \u00b7 ") + "</p></section>" : "") +
    '<section class="rel-meta"><h2 class="w-label">about this post</h2><p>' + facts.map(escapeHtml).join(" \u00b7 ") + "</p></section></aside>";
}


/* ==========================================================================
   Operators:  tag:linux  folder:setup  type:thought  maturity:seedling  kind:note  in:title
               before:2026-06-01  after:2026-01-01  "exact phrase"  -word
   ========================================================================== */

// A template property as searchable text ("yes"/"no" for checkboxes).
function kbarProp(value) {
  if (value === true) { return "yes true"; }
  if (value === false) { return "no false"; }

  return (Array.isArray(value) ? value.join(" ") : String(value)).toLowerCase();
}

function kbarParse(text) {
  const query = { terms: [], not: [], filters: [] };
  const re = /(-?)(?:([a-z][a-z0-9_]*):)?(?:"([^"]*)"|(\S+))/gi;
  let m;

  while ((m = re.exec(text))) {
    const negative = m[1] === "-";
    const field = (m[2] || "").toLowerCase();
    const value = (m[3] !== undefined ? m[3] : m[4] || "").toLowerCase();

    if (!value) { continue; }

    if (field && ["tag", "folder", "type", "maturity", "kind", "in", "before", "after", "template"].indexOf(field) !== -1) {
      query.filters.push({ field: field, value: value, negative: negative });
    } else if (field && !/^(https?|mailto)$/.test(field) && !/^\/\//.test(value)) {
      // Any other "name:value" looks at the template property of that name.
      query.filters.push({ field: "prop", key: field, value: value, negative: negative });
    } else {
      const word = field ? field + ":" + value : value;

      (negative ? query.not : query.terms).push(word);
    }
  }

  return query;
}

function kbarPlain(item) {
  if (item._plain === undefined) { item._plain = relPlain(item.body || "") ; }

  return item._plain;
}

function kbarRun(items, text) {
  const q = kbarParse(text);
  const titleOnly = q.filters.some(function (f) { return f.field === "in" && f.value === "title"; });

  if (!q.terms.length && !q.not.length && !q.filters.length) { return null; }

  const out = [];

  items.forEach(function (item) {
    const title = (item.title + " " + (item.aliases || []).join(" ")).toLowerCase();
    const tags = (item.tags || []).join(" ").toLowerCase();
    const path = (item.path || []).join("/").toLowerCase();
    const body = titleOnly ? "" : kbarPlain(item).toLowerCase();
    const extra = titleOnly ? "" : Object.keys(item.props || {}).map(function (k) { return kbarProp(item.props[k]); }).join(" \n");
    const hay = title + " \n" + tags + " \n" + path + " \n" + body + " \n" + extra;

    for (let i = 0; i < q.filters.length; i += 1) {
      const f = q.filters[i];
      let ok = true;

      if (f.field === "tag") { ok = (item.tags || []).some(function (tag) { return tagWithin(tag, f.value); }); }
      else if (f.field === "folder") { ok = path.indexOf(f.value) !== -1; }
      else if (f.field === "type") { ok = f.value === "unsorted" ? !item.type : item.type === f.value; }
      else if (f.field === "maturity") { ok = item.maturity === f.value; }
      else if (f.field === "kind") { ok = item.kind === f.value; }
      else if (f.field === "template") { ok = item.template === f.value; }
      else if (f.field === "prop") {
        const props = item.props || {};
        const name = Object.keys(props).filter(function (k) { return k.toLowerCase() === f.key; })[0];

        // With no such property anywhere on this item, "name:value" still matches as plain words.
        ok = name ? (typeof props[name] === "number" ? String(props[name]) === f.value : kbarProp(props[name]).indexOf(f.value) !== -1) : hay.indexOf(f.key + ":" + f.value) !== -1;
      }
      else if (f.field === "before") { ok = !!item.date && String(item.date) < f.value; }
      else if (f.field === "after") { ok = !!item.date && String(item.date) > f.value; }

      if (f.field !== "in" && ok === f.negative) { return; }
    }

    if (q.not.some(function (word) { return hay.indexOf(word) !== -1; })) { return; }

    let score = 1;

    for (let i = 0; i < q.terms.length; i += 1) {
      const term = q.terms[i];

      if (hay.indexOf(term) === -1) { return; }

      if (title.indexOf(term) !== -1) { score += title.indexOf(term) === 0 ? 15 : 10; }
      if (tags.indexOf(term) !== -1) { score += 6; }
      if (path.indexOf(term) !== -1) { score += 3; }

      if (body) { score += Math.min(5, body.split(term).length - 1); }
    }

    out.push({ item: item, score: score });
  });

  out.sort(function (a, b) { return b.score - a.score || String(b.item.date).localeCompare(String(a.item.date)); });

  return { results: out, terms: q.terms };
}


function publicRows(rows,key){
 const invalid=new Set(),unique=new Map();
 for(const row of rows){
  if(!row||typeof row[key]!=='string')continue;
  const id=row[key];
  if(!/^[\w-]+$/.test(id)&&!(key==='slug'&&/^[\p{L}\p{N}_.-]+$/u.test(id)))continue;
  const blocked=o=>o&&(['draft','private','unlisted','hidden','disabled'].some(k=>/^(1|true|yes)$/i.test(String(o[k]).trim()))||
   ['published','publish','public','enabled'].some(k=>/^(0|false|no)$/i.test(String(o[k]).trim()))||
   /^(private|draft|unlisted|hidden|scheduled|disabled)$/i.test(String(o.status||o.visibility).trim()));
  const path=String(row.folder||'').split('/');
  if(blocked(row)||blocked(row.props)||isScheduled(row)||path.some(x=>/^private$/i.test(x.trim()))||
    (key==='id'&&(typeof row.folder!=='string'||row.folder.length>400||path.length>12||path.some(x=>!x.trim()||/^\.{1,2}$/.test(x.trim())||/[\\\x00-\x1f\x7f]/.test(x)))))invalid.add(id);
  else if(!unique.has(id))unique.set(id,row);
 }
 return [...unique.values()].filter(row=>!invalid.has(row[key]));
}

var j6PublicPosts;
async function getPosts(){
 if(typeof posts!=='undefined')return posts;
 if(!j6PublicPosts)j6PublicPosts=fetch(siteRoot+'public-posts.json',{cache:'no-cache'}).then(async r=>{
  if(!r.ok)throw Error('Index unavailable');
  const data=await r.json();
  if(data.version!==1||!Array.isArray(data.posts))throw Error('Index unavailable');
  return publicRows(data.posts,'slug');
 }).catch(async()=>{
 await new Promise((ok,fail)=>{
 const script=document.createElement('script');
 script.src=siteRoot+'posts.js';script.onload=ok;script.onerror=fail;document.head.append(script);
 });
 return posts;
 }).catch(err=>{j6PublicPosts=null;throw err});
 return j6PublicPosts;
}
// JEFFNET navigation. Kept inside the existing page bundles for standalone post compatibility.
(function navigation(){
const onNotes = typeof BLOG !== 'undefined' && typeof getIndex === 'function';
const blog = onNotes ? BLOG : (/^https?:$/.test(location.protocol) ? new URL(siteRoot || './',location.href).href.split('#')[0] : 'https://jeffnet.blog/');
const notes = onNotes ? location.origin+'/' : libNotesBase();
const dialog=document.createElement('dialog');
dialog.id='jn-find';
dialog.setAttribute('aria-label','Search JEFFNET and run commands');
dialog.innerHTML=`<header><input type="search" role="combobox" aria-autocomplete="list" aria-controls="jn-hits" aria-expanded="true" aria-label="Search writings and notes" placeholder="Search JEFFNET or type a dot for commands" autocomplete="off" spellcheck="false"><button aria-label="Close search">Esc</button></header>
<div class="jn-scopes"></div><div id="jn-hits" role="listbox" aria-label="Results"></div><footer role="status"></footer>`;
const style=document.createElement('style');
style.textContent=`
#jn-find{font:14px/1.45 Inter,system-ui,sans-serif;letter-spacing:normal;color:var(--text);background:var(--bg);border:1px solid #8886}
#jn-find small,#jn-find footer{font:12px/1.5 ui-monospace,monospace;color:var(--muted);letter-spacing:0}
body:has(#jn-find[open]){overflow:hidden}
#jn-find{box-sizing:border-box;width:min(625px,94vw);max-width:none;max-height:80dvh;margin:10dvh auto auto;padding:0;border-radius:12px;box-shadow:0 22px 80px #0003;overflow:hidden}
#jn-find[open]{display:flex;flex-direction:column}
#jn-find::backdrop{background:#12151066}
#jn-find header,#jn-find .jn-scopes{display:flex;align-items:center;gap:6px;padding:10px 14px;position:static;border:0;background:none;flex-wrap:wrap}
#jn-find input{flex:1;min-width:0;padding:6px 0;font:16px/1.5 Inter,system-ui,sans-serif;background:none;border:0;outline:none;color:inherit}
#jn-find header:focus-within{box-shadow:inset 0 -2px #87b094}
#jn-find button{font:inherit;cursor:pointer;background:none;color:inherit;border:1px solid #8885;border-radius:5px;padding:4px 8px}
#jn-find button:hover,#jn-find button[aria-pressed=true],#jn-find [aria-selected=true]{background:#87b09430}
#jn-hits{overflow:auto;overscroll-behavior:contain;padding:0 8px}
#jn-hits [role=option]{cursor:pointer;padding:10px;border-radius:6px;overflow-wrap:anywhere}
#jn-hits [aria-selected=true]{box-shadow:inset 3px 0 #87b094}
#jn-hits small,#jn-hits span{display:block;margin-top:3px}
#jn-hits span{font-size:13px;opacity:.88}
#jn-find footer{padding:10px 16px;border-top:1px solid #8884;text-align:left;margin:6px 0 0}
@media(max-width:580px){#jn-find{margin-top:3dvh;max-height:90dvh}#jn-find button{min-height:38px}#jn-find .jn-scopes{font-size:12px;padding:7px}}
`;
document.head.append(style);
document.body.append(dialog);
const input=dialog.querySelector('input'),list=dialog.querySelector('#jn-hits'),status=dialog.querySelector('footer'),scopes=dialog.querySelector('.jn-scopes');
let items=[],active=0,actions=[],pending=false,loaded=false,warning='';
function setQuery(q){ input.value=q;input.focus();draw(); }
for(const [label,q] of [['All',''],['Writings','kind:post '],['Notes','kind:note '],['Commands','.'],['Help','.help']]){
 const b=document.createElement('button');b.textContent=label;b.dataset.q=q;
 b.onclick=()=>setQuery(q.startsWith('.')?q:q+(input.value.startsWith('.')?'':input.value.replace(/^kind:(post|note)\s*/i,'')));
 scopes.append(b);
}
const templates=document.createElement('select');
templates.setAttribute('aria-label','Search by template');
templates.hidden=true;
templates.style.cssText='max-width:140px;font:inherit;color:inherit;background:var(--bg);border:1px solid #8885;padding:5px';
templates.onchange=()=>setQuery((input.value.startsWith('.')?'':input.value.replace(/(^|\s)template:\S+/gi,'').trim())+(templates.value?' template:'+templates.value+' ':''));
scopes.append(templates);
function go(url){dialog.close();location.assign(url)}
function theme(){dialog.close();document.querySelector('#theme-toggle,.theme-toggle')?.click()}
function random(){
 const pool=items.filter(i=>i.kind==='note'&&new URL(i.url).pathname!==location.pathname);
 if(pool.length)go(pool[Math.floor(Math.random()*pool.length)].url);
 else status.textContent=pending?'Still loading notes…':'No other public notes available.';
}
const commands=[
 ['.w','Search writings',()=>setQuery('kind:post ')],['.n','Search notes',()=>setQuery('kind:note ')],
 ['.theme','Switch light or dark theme',theme],['.random','Read a random note',random],
 ['.home','Home',()=>go(blog)],['.writing','Writing directory',()=>go(blog+'#/writing')],
 ['.notes','Notes directory',()=>go(notes)],['.projects','Projects',()=>go(blog+'#/projects')],
 ['.archive','Archive',()=>go(blog+'#/archive')],['.help','Keyboard shortcuts and filters',()=>setQuery('.help')]
];
function select(index){
 active=index;
 Array.from(list.children).forEach((row,i)=>row.setAttribute('aria-selected',String(i===index)));
 const row=list.children[index];
 if(row){input.setAttribute('aria-activedescendant',row.id);row.scrollIntoView({block:'nearest'})}
 else input.removeAttribute('aria-activedescendant');
}
function add(title,detail,run,snippet){
 const row=document.createElement('div'),i=actions.length;actions.push(run);
 row.id='jn-hit-'+i;row.setAttribute('role','option');
 for(const [tag,value] of [['strong',title],['small',detail],['span',snippet]]){
  if(value){const el=document.createElement(tag);el.textContent=value;row.append(el)}
 }
 row.onclick=run;row.onpointermove=e=>{if(e.pointerType==='mouse'&&active!==i)select(i)};list.append(row);
}
function draw(){
 list.replaceChildren();actions=[];
 const raw=input.value.trim(),q=raw.toLowerCase();
 templates.value=raw.match(/(?:^|\s)template:(\S+)/i)?.[1]||'';
 for(const b of scopes.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.q===(q==='.help'?'.help':q.startsWith('.')?'.':input.value.match(/^kind:(?:post|note) /)?.[0]||'')));
 let count=0;
 if(q==='.help'){
  add('Navigation','↑ ↓ select · Enter open · Esc close',()=>setQuery(''));
  add('D · theme   /   ? · shortcuts','Type a dot to browse commands',()=>setQuery('.'));
  for(const f of ['tag:','folder:','in:title ','template:','before:','after:'])add(f,'Insert filter',()=>setQuery(f));
 }else{
  if(!q||q.startsWith('.')){
   const matches=commands.filter(([key,label])=>!q||key.startsWith(q)||label.toLowerCase().includes(q.slice(1)));
   for(const [key,label,fn] of matches.slice(0,q?Infinity:2))add(label,key,fn);
  }
  if(!q.startsWith('.')){
   const found=kbarRun(items,raw.replace(/(^|\s)path:/gi,'$1folder:'));
   const rows=found?found.results:items.map(item=>({item}));
   count=rows.length;
   for(const {item} of rows.slice(0,q?50:6)){
    const body=kbarPlain(item)||item.excerpt||'';
    const pos=Math.max(0,body.toLowerCase().indexOf(found?.terms[0]||'')-38);
    add(item.title,[item.kind,...item.path,item.date].filter(Boolean).join(' / '),()=>go(item.url),q?(pos?'…':'')+body.slice(pos,pos+135):'');
   }
  }
 }
 status.textContent=[pending?'Loading…':warning,!actions.length?'No matches':count>50?'First 50 of '+count:count?count+' results':'','↑ ↓ move · Enter open · ? help'].filter(Boolean).join('   ');
 select(0);
}
async function load(){
 if(pending||loaded)return;
 pending=true;warning='';draw();
 const results=await Promise.allSettled([getPosts(),fetch(notes+'notes.json',{cache:'no-cache'}).then(async r=>{
  if(!r.ok)throw Error();return (await r.json()).notes;
 })]);
 items=[];
 results.forEach((result,i)=>{
  if(result.status!=='fulfilled'||!Array.isArray(result.value)){warning+=(i?'Notes':'Writings')+' unavailable. ';return}
  const kind=i?'note':'post';
  for(const row of publicRows(result.value,i?'id':'slug')){
   const id=i?row.id:row.slug;
   const array=v=>Array.isArray(v)?v:String(v||'').split(',').filter(Boolean);
   items.push({kind,title:String(row.title||id),aliases:array(row.aliases),tags:array(row.tags),path:String(row.folder||row.category||'').split('/').filter(Boolean),date:row.date||'',type:row.type||(i?'note':'post'),maturity:row.maturity,props:row.props,template:row.template,body:row.text||row.body||row.excerpt||'',url:i?notes+id:blog+'posts/'+encodeURIComponent(id)+'.html'});
  }
 });
 items.sort((a,b)=>String(b.date).localeCompare(String(a.date)));
 const names=[...new Set(items.map(i=>i.template).filter(t=>t&&/^[\w-]+$/.test(t)))].sort();
 templates.replaceChildren(new Option('Any template',''),...names.map(t=>new Option(t,t)));templates.hidden=!names.length;
 pending=false;loaded=!warning;if(dialog.open)draw();
}
function open(q=''){if(!dialog.open)dialog.showModal();setQuery(q);load()}
dialog.querySelector('header button').onclick=()=>dialog.close();
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}};
input.oninput=draw;
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||e.altKey||document.body.classList.contains('is-editor')||/^#\/(write|edit)/.test(location.hash))return;
 const k=e.key.toLowerCase(),mod=e.metaKey||e.ctrlKey;
 if(!dialog.open&&(e.target.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)||document.querySelector('dialog[open]')))return;
 if(mod&&!e.shiftKey&&k==='k'){dialog.open?dialog.close():open()}
 else if(mod)return;
 else if(!dialog.open&&k==='d'){theme()}
 else if(dialog.open&&k==='escape')dialog.close();
 else if(dialog.open&&e.target===input){
  if(k==='enter')actions[active]?.();
  else if(k==='?'&&!input.value)setQuery('.help');
  else if(actions.length&&['arrowdown','arrowup'].includes(k))select((active+(k==='arrowdown'?1:-1)+actions.length)%actions.length);
  else return;
 }else return;
 e.preventDefault();e.stopImmediatePropagation();
},true);
})();
/* [[#Heading]] jumps inside the page without touching the address (the site's pages are #/routes). */
document.addEventListener("click", function (event) {
  const link = event.target.closest ? event.target.closest("a[data-jump]") : null;

  if (!link) { return; }

  const scope = link.closest(".article, .preview, .view, main") || document;
  const id = link.getAttribute("data-jump");
  const target = (scope.querySelector ? scope.querySelector('[id="' + id.replace(/"/g, "") + '"]') : null) || document.getElementById(id);

  if (target) {
    event.preventDefault();
    target.scrollIntoView({ block: "start", behavior: "smooth" });
  }
});

/* When a page is opened at an address with a heading (posts/x.html#heading), scroll to it once the page is drawn. */
window.addEventListener("load", function () {
  const hash = decodeURIComponent((window.location.hash || "").replace(/^#/, ""));

  if (hash && !hash.startsWith("/")) {
    setTimeout(function () { const el = document.getElementById(hash); if (el) { el.scrollIntoView({ block: "start" }); } }, 400);
  }
});

/* While a picture or a YouTube video is still on its way, show that something is coming. */
(function () {
  if (typeof MutationObserver === "undefined") { return; }

  function done(box, timer) {
    clearTimeout(timer);
    box.classList.remove("is-loading");
  }

  function picture(img) {
    if (img.dataset.watched || img.complete || img.hasAttribute("width") || img.classList.contains("web-button") || !img.getAttribute("src") || !img.closest("main, .preview, .article")) { return; }

    img.dataset.watched = "1";
    img.classList.add("is-loading");

    const end = function () { done(img); };

    img.addEventListener("load", end, { once: true });
    img.addEventListener("error", end, { once: true });
  }

  function video(frame) {
    const holder = frame.parentElement;
    const id = (frame.getAttribute("src") || "").match(/\/embed\/([A-Za-z0-9_-]{11})/);

    if (frame.dataset.watched || !holder) { return; }

    frame.dataset.watched = "1";

    // The video's own thumbnail stands in until the player has arrived.
    if (id) { holder.style.backgroundImage = 'url("https://i.ytimg.com/vi/' + id[1] + '/hqdefault.jpg")'; }

    holder.classList.add("is-loading");

    const timer = setTimeout(function () { done(holder); }, 15000);

    frame.addEventListener("load", function () { done(holder, timer); }, { once: true });
  }

  function look(node) {
    if (node.nodeType !== 1) { return; }
    if (node.matches("img")) { picture(node); }
    if (node.matches(".video-frame iframe")) { video(node); }

    Array.prototype.forEach.call(node.querySelectorAll("img"), picture);
    Array.prototype.forEach.call(node.querySelectorAll(".video-frame iframe"), video);
  }

  new MutationObserver(function (changes) {
    changes.forEach(function (change) { Array.prototype.forEach.call(change.addedNodes, look); });
  }).observe(document.documentElement, { childList: true, subtree: true });

  look(document.documentElement);
})();

/* "##" headings in a post get a link button while the pointer is on them. Clicking copies that section's address. */
(function () {
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/></svg>';
  const HEADS = ".article h2, .article h3";
  const SKIP = ".comments, .newsletter, .post-links, .post-graph, .w-side, .pa-crumbs, .toc, .embed, .card";

  function wanted(heading) {
    return document.body.dataset.page === "post" && heading && !heading.classList.contains("w-label") && !heading.classList.contains("side-label") && !heading.closest(SKIP);
  }

  // The same addresses the contents list uses, also for a post with a single heading.
  function ensureIds() {
    Array.prototype.forEach.call(document.querySelectorAll(HEADS), function (heading) {
      if (heading.id || !wanted(heading)) { return; }

      const base = slugify(heading.textContent) || "section";
      let id = base;
      let number = 2;

      while (document.getElementById(id)) { id = base + "-" + number; number += 1; }

      heading.id = id;
    });
  }

  function addButton(event) {
    const heading = event.target.closest ? event.target.closest(HEADS) : null;

    if (!wanted(heading) || heading.querySelector(".h-link")) { return; }

    heading.insertAdjacentHTML("beforeend", '<button type="button" class="h-link" aria-label="Copy link to this section" title="Copy link to this section">' + ICON + "</button>");
  }

  document.addEventListener("mouseover", addButton);

  document.addEventListener("click", async function (event) {
    const button = event.target.closest ? event.target.closest(".article .h-link") : null;

    if (!button) { return; }

    ensureIds();

    const address = shareUrl() + "#" + encodeURIComponent(button.parentElement.id);
    const ok = await copyToClipboard(address);

    if (ok) {
      button.classList.add("is-done");
      setTimeout(function () { button.classList.remove("is-done"); }, 1600);
    } else {
      prompt("Copy this link:", address);
    }
  });

  // Opened at posts/x.html#heading: give the headings their addresses, then go there.
  window.addEventListener("load", function () {
    const hash = decodeURIComponent((window.location.hash || "").replace(/^#/, ""));

    if (!hash || hash.startsWith("/")) { return; }

    setTimeout(function () {
      ensureIds();

      const target = document.getElementById(hash);

      if (target) { target.scrollIntoView({ block: "start" }); }
    }, 600);
  });
})();


/* Page icons and Greek names (icons.js). */
(function () {
  const script = document.createElement("script");

  script.src = (document.body.dataset.root || "/") + "icons.js?v=k14";
  document.head.appendChild(script);
})();

function jwWriting(article,item,source,url,related=[]){
 if(!article?.isConnected||article.dataset.jw)return;
 const el=(tag,text='',cls='')=>{const e=document.createElement(tag);e.textContent=text;e.className=cls;return e};
 function btn(label,run){const b=el('button',label,'jw-button');b.type='button';b.onclick=run;return b}
 const p=item.props||{},title=item.title||'Untitled',author=String(p.byline||'Juman Deep Bharati');
 const layout=String(p.layout||item.type||'').toLowerCase();
 article.dataset.jw=['essay','poetry','academic','photography','technical'].includes(layout)?layout:'default';
 if(!document.getElementById('jw-styles')){
  const styles=el('style',jwCSS());styles.id='jw-styles';document.head.append(styles);
 }
 for(const field of article.querySelectorAll(':scope > .props > div')){
  if(['layout','signature','byline','dropcap','trail','trail order','trail_order','revisions'].includes(field.querySelector('dt')?.textContent.trim().toLowerCase()))field.hidden=true;
 }
 for(const box of article.querySelectorAll(':scope > .props'))if(!box.querySelector('div:not([hidden])'))box.hidden=true;
 const prose=[...article.querySelectorAll(':scope > p:not(.meta,.crumbs,.aside)')];
 const first=prose.find(x=>x.textContent.trim()&&!x.querySelector('img,iframe,video'));
 if(first&&(p.dropcap===true||String(p.dropcap)==='true'||(layout==='essay'&&p.dropcap==null)))first.classList.add('jw-initial');
 const walker=document.createTreeWalker(article,NodeFilter.SHOW_TEXT);
 const parts=[];let node;
 while((node=walker.nextNode()))if(node.data.includes('{{')&&!node.parentElement.closest('pre,code,a,button,math,.embed,.comments,.jb,.share,.props,.see-also'))parts.push(node);
 for(const part of parts){
  const frag=document.createDocumentFragment();let at=0;
  for(const m of part.data.matchAll(/\{\{([^{}|\n]+)\|([^{}\n]+)\}\}/g)){
   frag.append(part.data.slice(at,m.index));
   const b=btn(m[1],()=>{const open=b.getAttribute('aria-expanded')!=='true';b.textContent=m[open?2:1];b.setAttribute('aria-expanded',String(open))});
   b.classList.add('jw-expand');b.setAttribute('aria-expanded','false');frag.append(b);at=m.index+m[0].length;
  }
  if(at){frag.append(part.data.slice(at));part.replaceWith(frag)}
 }
 const end=el('div','','jw-end jr-end');
 if(p.signature&&p.signature!=='false')end.append(el('div',String(p.signature)==='true'?author:String(p.signature),'jw-sign'));
 if(related.length){
  const row=el('nav','','jw-related');row.setAttribute('aria-label','Related notes');row.append(el('strong','Related notes'));
  for(const n of related){const link=el('a',n.title);link.href='/'+encodeURIComponent(n.id);row.append(link)}
  end.append(row);
 }
 const last=article.querySelector(':scope > .footnotes,:scope > .share,:scope > .comments,:scope > .see-also');
 if(last)last.before(end);else article.append(end);
 const words=jwCount(source),date=item.date||'',updated=item.updated||'';
 article.jhItem={...item,words};
 const meta=article.querySelector(':scope > .meta');
 const summary=[!meta&&date?'Published '+date:'',updated&&updated!==date?'Updated '+updated:'',words.toLocaleString()+' words',meta?.textContent.includes('min read')?'':Math.max(1,Math.ceil(words/210))+' min read'].filter(Boolean).join(' · ');
 const tools=el('div','','jw-tools');
 tools.append(el('span',summary,'jw-info'));
 let selection='';
 function capture(e){
  if(e&&tools.contains(e.target))return;
  const sel=window.getSelection();
  if(sel&&!sel.isCollapsed&&article.contains(sel.anchorNode)&&article.contains(sel.focusNode))selection=sel.toString().trim().slice(0,1500);
  else if(!sel||sel.isCollapsed)selection='';
 }
 article.addEventListener('mouseup',capture);article.addEventListener('keyup',capture);article.addEventListener('touchend',e=>setTimeout(()=>capture(e),60));
 const open=(mode)=>jwDialog({title,author,source,url,date,selection,mode});
 tools.append(btn('Source',()=>open('source')),btn('Cite',()=>open('cite')),btn('Press',()=>open('press')));
 if(meta)meta.after(tools);
 else article.prepend(tools);
 article.dispatchEvent(new Event('jw-ready'));
}
function jwCount(s){
 const clean=String(s).replace(/```[\s\S]*?```/g,' ').replace(/!?\[([^\]]*)\]\([^)]+\)/g,'$1').replace(/\{\{([^{}|]+)\|[^{}]+\}\}/g,'$1').replace(/\[\^.*?\]/g,'');
 return (clean.match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}’'-]*/gu)||[]).length;
}
function jwCite(info,format){
 const {author,title,url,date}=info;
 const clean=s=>String(s).replace(/[{}\\\r\n]/g,' ').replace(/([%&#_$])/g,'\\$1');
 if(format==='Markdown')return '['+title.replace(/[\[\]\\]/g,'\\$&')+']('+url+')';
 if(format==='BibTeX')return '@misc{jeffnet'+url.split('/').pop().replace(/[^a-zA-Z0-9]/g,'')+',\n  author = {'+clean(author)+'},\n  title = {'+clean(title)+'},\n'+(date?'  year = {'+clean(date.slice(0,4))+'},\n':'')+'  url = {'+clean(url)+'}\n}';
 return author+'. “'+title+'.” JEFFNET'+(date?', '+date:'')+'. '+url;
}
function jwCSS(){return `
.jw-tools,.jw-related{display:flex;align-items:center;flex-wrap:wrap;gap:5px 14px;font:13px/1.6 Inter,system-ui,sans-serif;color:var(--muted);letter-spacing:normal;margin:12px 0}
.jw-info{flex:1 1 245px;font:12px/1.7 ui-monospace,monospace}
[data-jw] .props[hidden],[data-jw] .props>div[hidden]{display:none!important}
[data-jw] .jw-button,.jw-dialog button{background:transparent;border:0;color:inherit;font:inherit;cursor:pointer;padding:4px 0}
[data-jw] .jw-button:hover,.jw-dialog button:hover{color:var(--text);text-decoration:underline;text-underline-offset:4px}
[data-jw] .jw-expand{display:inline;border-bottom:1px dotted currentColor;color:var(--accent,#739577);padding:0;line-height:inherit;text-align:left}
[data-jw=essay]>p:not(.meta,.crumbs),[data-jw=poetry]>p:not(.meta,.crumbs){font-family:Georgia,'Noto Serif',serif;letter-spacing:normal;line-height:1.8}
[data-jw=poetry]>p:not(.meta,.crumbs){max-width:46ch;margin:1.8em auto;white-space:pre-wrap}
[data-jw=academic] :is(h2,h3){border-bottom:1px solid #8884;padding-bottom:7px}
[data-jw=technical] :is(h2,h3,code){font-family:ui-monospace,monospace;letter-spacing:-.025em}
[data-jw=technical] pre{overflow:auto;tab-size:2}
[data-jw=photography] figure{margin:2em 0}
[data-jw=photography] figure img{display:block;width:100%;height:auto;max-height:85vh;object-fit:contain}
[data-jw=photography] figcaption{font:12px/1.6 ui-monospace,monospace;margin-top:10px;color:var(--muted)}
.jw-initial:first-letter{float:left;font:4em/.84 Georgia,serif;color:var(--accent,#739577);padding:.08em .1em 0 0}
.jw-sign{font:italic 1.4rem Georgia,serif;color:var(--accent,#739577);text-align:right;margin:2em 0}
.jw-related{align-items:start;flex-direction:column;border-top:1px solid #8885;padding-top:16px}
[data-jw] math[display=block]{display:block;overflow-x:auto;margin:1.5em 0;text-align:center;font-size:1.25em}
.jw-dialog{color:var(--text,#eee);background:var(--bg,#191916);padding:20px;border:1px solid #8886;border-radius:8px;max-width:min(94vw,800px);width:100%;max-height:90dvh;font:14px/1.5 Inter,system-ui,sans-serif;letter-spacing:normal;overflow:auto}
.jw-dialog::backdrop{background:#10120fd0}
.jw-dialog,.jw-dialog *{box-sizing:border-box}
.jw-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0}
.jw-row strong{margin-right:auto;font:1.4rem Georgia,serif}
.jw-dialog :is(input,textarea,select,button){font:inherit;border-radius:4px;border:1px solid #8886;color:inherit;background:var(--bg,#191916);padding:7px;max-width:100%;min-width:0}
.jw-dialog textarea{width:100%;resize:vertical;line-height:1.55}
.jw-dialog textarea[readonly]{font:13px/1.6 ui-monospace,monospace}
.jw-dialog label{display:flex;flex-direction:column;gap:4px;flex:1 1 100px;font-size:13px}
.jw-dialog input[type=color]{width:100%;height:35px;padding:2px}
.jw-dialog .jw-main{background:#a3bda5;color:#18231a;font-weight:600}
.jw-editor{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px}
.jw-stage{display:grid;place-items:center;background:repeating-conic-gradient(#8882 0% 25%,#8881 0% 50%) 50% / 18px 18px;padding:14px;min-height:200px}
.jw-dialog canvas{display:block;max-width:100%;max-height:64vh;width:auto;height:auto;object-fit:contain}
.jw-dialog output{font-size:12px}
@media(max-width:640px){.jw-editor{grid-template-columns:1fr}.jw-dialog canvas{max-height:32vh}.jw-dialog{padding:12px}}
@media print{.jw-button,.jw-dialog{display:none!important}}
`}

function jwFit(ctx,text,w,h,font,start){
 for(let size=start;size>=24;size-=2){
  ctx.font=size+'px '+font;
  const lines=[];
  for(const para of text.split('\n')){
   let line='';
   for(const word of para.trim().split(/\s+/)){
    const next=line?line+' '+word:word;
    if(ctx.measureText(next).width<=w){line=next;continue}
    if(line)lines.push(line);
    line='';
    for(const c of word){
     if(ctx.measureText(line+c).width>w){lines.push(line);line=''}
     line+=c;
    }
   }
   lines.push(line);
  }
  if(lines.length*size*1.24<=h)return {lines,size};
 }
 return null;
}
function jwDialog(info){
 const d=document.createElement('dialog');d.className='jw-dialog';
 function add(parent,tag,text='',cls=''){
  const e=document.createElement(tag);e.textContent=text;e.className=cls;parent.append(e);return e;
 }
 const row=p=>add(p,'div','','jw-row');
 function button(p,label,click,cls=''){const b=add(p,'button',label,cls);b.type='button';b.onclick=click;return b}
 const top=row(d),main=add(d,'div'),actions=row(d),status=add(d,'output');
 status.setAttribute('aria-live','polite');
 const title=({press:'JEFFNET Press',cite:'Cite this page',source:'Published Markdown'})[info.mode];
 d.setAttribute('aria-label',title);add(top,'strong',title);button(top,'Close',()=>d.close());
 let picture=null,revision=0;
 d.onclose=()=>{revision++;picture?.close();d.remove()};
 function field(p,label,type,value){
  const e=add(add(p,'label',label),Array.isArray(type)?'select':type==='textarea'?'textarea':'input');
  if(Array.isArray(type))for(const v of type)e.add(new Option(v,v));
  else if(type!=='textarea')e.type=type;
  if(value!=null)e.value=value;
  return e;
 }
 if(info.mode!=='press'){
  const format=info.mode==='cite'?field(main,'Format',['Plain text','Markdown','BibTeX']):null;
  const area=field(main,'','textarea',format?jwCite(info,format.value):info.source);
  area.setAttribute('aria-label',title);area.readOnly=true;area.rows=format?8:18;
  if(format)format.onchange=()=>{area.value=jwCite(info,format.value);status.textContent=''};
  button(actions,'Copy',async()=>{
   try{await navigator.clipboard.writeText(area.value);status.textContent='Copied'}
   catch{area.focus();area.select();status.textContent='Text selected. Use your browser’s Copy command.'}
  },'jw-main');
 }else{
  main.className='jw-editor';
  const pane=add(main,'div'),canvas=add(add(main,'div','','jw-stage'),'canvas');
  const ctx=canvas.getContext('2d');
  const sizes={'4:5':[1080,1350],'9:16':[1080,1920],'1:1':[1080,1080],'1.91:1':[1200,628]};
  const themes={Paper:['#f4f1e9','#28271f'],Hestia:['#1b1917','#eeeae0'],Sage:['#c4d2c1','#1d3025']};
  const body=field(pane,'Card text','textarea',info.selection||info.title);body.rows=4;body.maxLength=1500;
  const reset=row(pane);
  button(reset,'Use title',()=>{body.value=info.title;draw()});
  if(info.selection)button(reset,'Use selection',()=>{body.value=info.selection;draw()});
  const author=field(pane,'Credit','text',info.author),brand=field(pane,'Brand','text','JEFFNET  /  '+new URL(info.url).hostname);
  const a=row(pane),ratio=field(a,'Format',Object.keys(sizes)),font=field(a,'Typeface',['Georgia','Times New Roman','Arial','monospace','system-ui']);
  const custom=field(pane,'Custom font installed on this device','text','');
  const b=row(pane),theme=field(b,'Palette',Object.keys(themes)),bg=field(b,'Paper','color','#f4f1e9'),ink=field(b,'Ink','color','#28271f');
  const c=row(pane),clear=field(c,'Transparent','checkbox'),upload=field(pane,'Background image','file');upload.accept='image/png,image/jpeg,image/webp';
  button(c,'Remove image',()=>{revision++;picture?.close();picture=null;upload.value='';draw()});
  upload.onchange=async()=>{
   const f=upload.files[0];if(!f)return;
   const version=++revision;
   try{
    const img=await createImageBitmap(f);
    if(version!==revision){img.close();return}
    picture?.close();picture=img;clear.checked=false;draw();
   }catch{status.textContent='Unable to load this image.'}
  };
  const png=()=>new Promise((ok,fail)=>canvas.toBlob(blob=>blob?ok(blob):fail(),'image/png'));
  const save=button(actions,'Save PNG',async()=>{
   try{const link=add(d,'a');link.href=URL.createObjectURL(await png());link.download='jeffnet-'+canvas.width+'x'+canvas.height+'.png';link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),30000)}
   catch{status.textContent='PNG export failed. Try a smaller background.'}
  },'jw-main');
  const copy=button(actions,'Copy image',async()=>{
   try{await navigator.clipboard.write([new ClipboardItem({'image/png':png()})]);status.textContent='Image copied'}
   catch{status.textContent='Image copying is unavailable here. Use Save PNG.'}
  });
  function draw(){
   const [w,h]=sizes[ratio.value];canvas.width=w;canvas.height=h;
   const pad=Math.round(w*.083),width=w-2*pad;
   if(!clear.checked){
    ctx.fillStyle=bg.value;ctx.fillRect(0,0,w,h);
    if(picture){
     const scale=Math.max(w/picture.width,h/picture.height),x=picture.width*scale,y=picture.height*scale;
     ctx.drawImage(picture,(w-x)/2,(h-y)/2,x,y);ctx.globalAlpha=.46;ctx.fillRect(0,0,w,h);ctx.globalAlpha=1;
    }
   }
   ctx.fillStyle=ink.value;ctx.textBaseline='middle';
   ctx.font='25px monospace';ctx.fillText(brand.value,pad,68,width);ctx.fillRect(pad,108,width,2);
   ctx.font='italic 34px Georgia';ctx.fillText(author.value,pad,h-74,width);
   const family=custom.value.trim()?JSON.stringify(custom.value.trim())+', '+font.value:font.value;
   const fit=jwFit(ctx,body.value.trim(),width,h-290,family,h<800?72:100);
   save.disabled=copy.disabled=!fit||!body.value.trim();
   status.textContent=save.disabled?'Enter a shorter, nonempty passage to export.':w+' × '+h+' px';
   if(fit)fit.lines.forEach((line,i)=>ctx.fillText(line,pad,h/2+10+(i-(fit.lines.length-1)/2)*fit.size*1.24,width));
  }
  pane.oninput=e=>{
   if(e.target===theme)[bg.value,ink.value]=themes[theme.value];
   if(e.target!==upload)draw();
  };
  draw();
 }
 document.body.append(d);d.showModal();
}

function jwPost(article,rows){
 const slug=decodeURIComponent(location.pathname.split('/').pop().replace(/\.html$/,''));
 const allowed=publicRows(rows,'slug'),post=allowed.find(n=>n.slug===slug);
 if(!post)return;
 jwWriting(article,post,post.body||'', 'https://jeffnet.blog/posts/'+encodeURIComponent(slug)+'.html');
 if(!document.body.classList.contains('post-app'))return libraryLoad(allowed).then(items=>{
  j41PostLinks(article,items);
  if(!article.querySelector('.see-also'))article.insertAdjacentHTML('beforeend',relationsHtml(items,slug));
 });
}
function j41PostLinks(article,items){
 const id=decodeURIComponent(location.pathname.split('/').pop().replace(/\.html$/,''));
 jdOffer(article,'p:'+id,items);
 j41Links(article,items);
 if(document.body.dataset.page==='post'){
  const existing=document.querySelector('.post-links');
  if(existing)existing.remove();
  addPostLinks(article);
 }
}
;(function jeffnetBoards(){
'use strict';
function boardValue(n,k){
 const meta={'file.name':n.title,'file.folder':n.folder,'file.tags':n.tags,'file.ext':'md','file.path':n.folder+'/'+n.title+'.md','file.mtime':n.updated,'file.ctime':n.date};
 if(Object.hasOwn(meta,k))return meta[k];
 if(['title','date','folder','tags','type','updated','maturity','category','template','cover'].includes(k))return n[k];
 if(Object.hasOwn(n.props||{},k))return n.props[k];
}
function boardMatch(n,rule){
 const [op,...args]=rule;
 if(op==='all')return true;
 if(op==='and')return args.every(r=>boardMatch(n,r));
 if(op==='or')return args.some(r=>boardMatch(n,r));
 if(op==='not')return !args.some(r=>boardMatch(n,r));
 const [a,b,c]=args;
 if(op==='tag')return (n.tags||[]).some(t=>t===a||t.startsWith(a+'/'));
 if(op==='folder')return n.folder===a||n.folder.startsWith(a+'/');
 const v=boardValue(n,a);
 if(op==='contains')return (typeof v==='string'||Array.isArray(v))&&v.includes(b);
 if(op!=='cmp')return false;
 if(b==='==')return (v??null)===c;
 if(b==='!=')return (v??null)!==c;
 if(v==null)return false;
 return b==='>'?v>c:b==='<'?v<c:b==='>='?v>=c:b==='<='&&v<=c;
}

const origin='https://notes.jeffnet.blog/';
const make=(tag,cls='',text='')=>{const x=document.createElement(tag);x.className=cls;x.textContent=text;return x};
const button=(title,run)=>{const b=make('button','',title);b.type='button';b.onclick=run;return b};
function select(title,values,initial,change){
 const s=make('select');s.setAttribute('aria-label',title);
 for(const [key,name] of values)s.add(new Option(name,key));
 s.value=initial;s.onchange=()=>change(s.value);return s;
}
const text=x=>Array.isArray(x)?x.join(', '):x==null?'':String(x);
const cmp=(a,b)=>text(a).localeCompare(text(b),undefined,{numeric:true,sensitivity:'base'});
function noteLink(n,anchor=''){
 const a=make('a','',n.title||'Untitled');a.href=origin+encodeURIComponent(n.id)+anchor;return a;
}
function arrange(rows,v,search,sort,group,tag){
 const terms=search.trim().toLowerCase().split(/\s+/);
 const out=rows.filter(n=>boardMatch(n,v.filter)&&(!tag||n.tags?.includes(tag))&&terms.every(q=>[n.title,n.folder,n.tags,...v.fields.map(k=>boardValue(n,k))].map(text).join(' ').toLowerCase().includes(q)));
 out.sort((a,b)=>{
  for(const [k,d] of sort){const order=cmp(boardValue(a,k),boardValue(b,k));if(order)return order*d}
  return cmp(a.title,b.title);
 });
 const groups=new Map();
 for(const n of out.slice(0,v.limit||out.length)){
  const k=group?(text(boardValue(n,group))||'Unassigned'):'';
  if(!groups.has(k))groups.set(k,[]);
  groups.get(k).push(n);
 }
 return [...groups].sort(([a],[b])=>cmp(a,b)*(v.desc?-1:1));
}
function collection(box,data,rows){
 const toolbar=make('div','jb-tools'),views=make('div','jb-tools'),results=make('div','jb-results'),count=make('output');
 box.append(views,toolbar,count,results);
 const search=make('input');search.type='search';search.placeholder='Filter collection';search.setAttribute('aria-label','Filter collection');
 let v,layout,sort,group,tag;
 function draw(){
  results.replaceChildren();results.className='jb-results jb-'+layout;
  const by=group||(layout==='kanban'?'folder':'');
  const groups=arrange(rows,v,search.value,sort,by,tag);
  const size=groups.reduce((s,g)=>s+g[1].length,0);count.textContent=size?size+' '+(size===1?'entry':'entries'):'No matching entries';
  for(const [label,items] of groups){
   const section=make('section');results.append(section);
   if(label)section.append(make('strong','jb-title',label+' · '+items.length));
   const keys=v.fields.filter(k=>!['file.name','title'].includes(k));
   const name=k=>v.labels[v.fields.indexOf(k)]||k;
   if(layout==='table'){
    const t=make('table'),head=t.createTHead().insertRow();
    for(const k of ['file.name',...keys]){
     const th=make('th');th.scope='col';th.textContent=k==='file.name'?'Title':name(k);head.append(th);
    }
    const tb=t.createTBody();
    for(const n of items){
     const tr=tb.insertRow();tr.insertCell().append(noteLink(n));
     for(const k of keys)tr.insertCell().textContent=text(boardValue(n,k))||'—';
    }
    section.append(t);continue;
   }
   const cards=make('div','jb-cards');section.append(cards);
   for(const n of items){
    const item=make('div','jb-item');cards.append(item);
    const cover=boardValue(n,v.image)||n.cover;
    if(cover&&layout!=='list'){
     try{
      const url=new URL(cover,origin);
      if(['https://notes.jeffnet.blog','https://jeffnet.blog'].includes(url.origin)&&/^\/(img|images)\//.test(url.pathname)){
       const image=make('img');image.alt='';image.loading='lazy';image.src=url.href;image.onerror=()=>image.remove();item.append(image);
      }
     }catch{}
    }
    item.append(noteLink(n));
    for(const k of keys){
     const val=text(boardValue(n,k));if(val&&k!==v.image)item.append(make('small','',name(k)+' · '+val));
    }
   }
  }
 }
 function switchView(i){
  v=data.views[i];layout=v.layout;sort=v.sort.slice();group=v.group;tag='';search.value='';
  [...views.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
  const keys=[...new Set(['file.name','folder','date','updated','tags',...v.fields,...v.sort.map(s=>s[0]),v.group].filter(Boolean))];
  const options=keys.map(k=>[k,v.labels[v.fields.indexOf(k)]||k.replace('file.','')]);
  const tags=[...new Set(rows.filter(n=>boardMatch(n,v.filter)).flatMap(n=>n.tags||[]))].sort(cmp);
  const groupSelect=select('Group by',[['','No grouping'],...options],group,x=>{group=x;draw()});
  const dir=button(sort[0]?.[1]===-1?'↓':'↑',()=>{if(!sort.length)sort=[['file.name',1]];sort[0]=[sort[0][0],-sort[0][1]];dir.textContent=sort[0][1]===1?'↑':'↓';draw()});
  dir.setAttribute('aria-label','Reverse sort');
  toolbar.replaceChildren(search,select('Layout',[['table','Table'],['list','List'],['gallery','Gallery'],['kanban','Kanban']],layout,x=>{layout=x;draw()}),
   select('Sort by',options,sort[0]?.[0]||'file.name',x=>{sort=[[x,dir.textContent==='↓'?-1:1]];draw()}),dir,groupSelect);
  if(tags.length)toolbar.append(select('Tag',[['','All tags'],...tags.map(t=>[t,'#'+t])],'',x=>{tag=x;draw()}));
  draw();
 }
 search.oninput=draw;
 data.views.forEach((view,i)=>views.append(button(view.name,()=>switchView(i))));
 switchView(0);
}
function bounds(nodes){
 const x=Math.min(...nodes.map(n=>n.x)),y=Math.min(...nodes.map(n=>n.y));
 return {x,y,w:Math.max(...nodes.map(n=>n.x+n.w))-x,h:Math.max(...nodes.map(n=>n.y+n.h))-y};
}
function port(n,side){
 return [n.x+(side==='left'?0:side==='right'?n.w:n.w/2),n.y+(side==='top'?0:side==='bottom'?n.h:n.h/2)];
}
async function board(box,data,rows){
 const controls=make('div','jb-tools'),viewport=make('div','jb-viewport'),plane=make('div','jb-plane');
 viewport.tabIndex=0;viewport.setAttribute('aria-label','Pan with arrows, zoom with plus and minus, reset with 0');
 box.append(controls,viewport);viewport.append(plane);
 let rect;
 if(data.kind==='drawing'){
  const img=make('img');img.alt='Excalidraw drawing';img.draggable=false;img.src='data:image/png;base64,'+data.png;
  await img.decode();rect={x:0,y:0,w:img.naturalWidth,h:img.naturalHeight};plane.append(img);
 }else{
  const notes=new Map(rows.map(n=>[n.id,n])),nodes=data.nodes;
  rect=bounds(nodes);
  const svg=(tag,attrs)=>{
   const e=document.createElementNS('http://www.w3.org/2000/svg',tag);
   for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;
  };
  const lines=svg('svg',{width:1,height:1,overflow:'visible'});plane.append(lines);
  const colors=['','#c76b62','#ca8c51','#b69c4d','#7ca583','#63a7b7','#a187bb'];
  for(const node of nodes){
   const card=make('div',node.type==='group'?'jb-group':'jb-node');
   Object.assign(card.style,{left:node.x+'px',top:node.y+'px',width:node.w+'px',height:node.h+'px',borderColor:colors[node.color]||node.color||''});
   if(node.type==='file'){
    const n=notes.get(node.note);
    if(n)card.append(noteLink(n,/^#[\w-]+$/.test(node.anchor)?node.anchor:''),make('small','',n.excerpt||n.folder));
    else card.textContent='Note unavailable';
   }else if(node.type==='text'){
    for(const part of node.parts){
     if(typeof part==='string'){card.append(document.createTextNode(part));continue}
     const n=notes.get(part.note);
     if(n){const link=noteLink(n,/^#[\w-]+$/.test(part.anchor)?part.anchor:'');if(part.label)link.textContent=part.label;card.append(link)}
     else card.append(document.createTextNode('Note unavailable'));
    }
   }else if(node.type==='link'&&/^https?:\/\//i.test(node.url)){
    const a=make('a','',node.url);a.href=node.url;a.target='_blank';a.rel='noopener noreferrer';card.append(a);
   }else card.textContent=node.text||'';
   plane.append(card);
  }
  for(const e of data.edges){
   const a=nodes[e.a],b=nodes[e.b],right=a.x<b.x;
   const [x,y]=port(a,e.from||(right?'right':'left')),[u,v]=port(b,e.to||(right?'left':'right'));
   const line=svg('line',{x1:x,y1:y,x2:u,y2:v,stroke:'currentColor','stroke-width':2});lines.append(line);
   function arrow(x,y,u,v){lines.append(svg('path',{d:'M0 0L-13 -6L-13 6Z',fill:'currentColor',transform:'translate('+u+' '+v+') rotate('+Math.atan2(v-y,u-x)*180/Math.PI+')'}))}
   if(e.arrow)arrow(x,y,u,v);if(e.back)arrow(u,v,x,y);
   if(e.label){const l=svg('text',{x:(x+u)/2,y:(y+v)/2-6,'text-anchor':'middle',fill:'currentColor'});l.textContent=e.label;lines.append(l)}
  }
 }
 let x=0,y=0,z=1,fitScale=1;
 const percent=make('output');
 function paint(){plane.style.transform='translate('+x+'px,'+y+'px) scale('+z+')';percent.textContent=Math.round(z*100)+'%'}
 function fit(){
  const w=viewport.clientWidth,h=viewport.clientHeight;if(!w||!h)return;
  z=fitScale=Math.min((w-32)/rect.w,(h-32)/rect.h,1.5);
  x=w/2-(rect.x+rect.w/2)*z;y=h/2-(rect.y+rect.h/2)*z;paint();
 }
 function zoom(f,cx=viewport.clientWidth/2,cy=viewport.clientHeight/2){
  const next=Math.min(8,Math.max(fitScale/4,z*f));x=cx-(cx-x)*next/z;y=cy-(cy-y)*next/z;z=next;paint();
 }
 const full=button('Fullscreen',async()=>{
  if(document.fullscreenElement===box)await document.exitFullscreen();
  else if(box.classList.contains('jb-full'))box.classList.remove('jb-full');
  else try{await box.requestFullscreen()}catch{box.classList.add('jb-full')}
  full.textContent=box.classList.contains('jb-full')||document.fullscreenElement===box?'Exit':'Fullscreen';
 });
 box.onfullscreenchange=()=>full.textContent=document.fullscreenElement===box?'Exit':'Fullscreen';
 controls.append(button('−',()=>zoom(.8)),percent,button('+',()=>zoom(1.25)),button('Fit',fit),full);
 const observer=new ResizeObserver(fit);observer.observe(viewport);fit();
 viewport.onwheel=e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();const r=viewport.getBoundingClientRect();zoom(e.deltaY<0?1.15:1/1.15,e.clientX-r.left,e.clientY-r.top)};
 viewport.onkeydown=e=>{
  if(e.target!==viewport)return;
  const keys={ArrowUp:()=>y+=40,ArrowDown:()=>y-=40,ArrowLeft:()=>x+=40,ArrowRight:()=>x-=40,'+':()=>zoom(1.2),'=':()=>zoom(1.2),'-':()=>zoom(.8),'0':fit};
  if(Object.hasOwn(keys,e.key)){e.preventDefault();keys[e.key]();paint()}
 };
 const pointers=new Map();
 viewport.onpointerdown=e=>{if(e.button!==0||e.target.closest('a'))return;viewport.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e)};
 viewport.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  const other=[...pointers.values()].find(p=>p.pointerId!==e.pointerId);
  if(other){
   const dist=p=>Math.hypot(p.clientX-other.clientX,p.clientY-other.clientY);
   const r=viewport.getBoundingClientRect();zoom(dist(e)/Math.max(1,dist(prev)),other.clientX-r.left,other.clientY-r.top);
  }else{x+=e.clientX-prev.clientX;y+=e.clientY-prev.clientY;paint()}
  pointers.set(e.pointerId,e);
 };
 viewport.onlostpointercapture=viewport.onpointerup=viewport.onpointercancel=e=>pointers.delete(e.pointerId);
}
const css=make('style');
css.textContent=`
.jb{display:block;clear:both;box-sizing:border-box;background:var(--bg);color:var(--text);border:1px solid #8885;margin:22px 0;padding:12px;font:14px/1.55 Inter,system-ui,sans-serif;letter-spacing:normal;min-width:0;overflow:hidden}
.jb *{box-sizing:border-box}.jb .jb-tools{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:0 0 8px}
.jb :is(button,select,input){font:inherit;font-size:13px;letter-spacing:normal;padding:6px 9px;color:inherit;background:var(--bg);border:1px solid #8885;border-radius:4px;max-width:100%;min-height:34px;cursor:pointer}
.jb input{flex:1 1 150px;min-width:0;cursor:text}.jb :is(button:hover,button[aria-pressed=true]){background:#87b09430;border-color:#87b094}
.jb :is(small,output){display:block;color:var(--muted);font:12px/1.6 ui-monospace,monospace}
.jb-results{overflow:auto;max-height:68vh}.jb-results section{margin:8px 0;padding:0;border:0}.jb-title{display:block;margin:8px 0}
.jb .jb-results table{display:table;width:100%;font:inherit;border-collapse:collapse;margin:0}.jb .jb-results :is(td,th){min-width:100px;text-align:left;padding:9px;border-bottom:1px solid #8884}
.jb-gallery .jb-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(180px,100%),1fr));gap:10px}
.jb-kanban{display:flex;gap:10px}.jb-kanban section{flex:0 0 min(220px,85%)}.jb-item{border:1px solid #8884;padding:10px;margin-bottom:8px;overflow-wrap:anywhere}
.jb-list .jb-item{border-width:0 0 1px}.jb-list small{display:inline;margin-left:12px}
.jb .jb-item img{width:100%;height:135px;object-fit:cover;margin:0 0 6px}
.jb-viewport{position:relative;overflow:hidden;touch-action:none;cursor:grab;user-select:none;height:clamp(300px,52vh,540px);background:radial-gradient(#8884 .8px,transparent 1px) 0 0/16px 16px}
.jb-viewport:active{cursor:grabbing}.jb-plane{position:absolute;inset:0 auto auto 0;transform-origin:0 0}
.jb .jb-plane>img{display:block;max-width:none!important;width:auto!important;height:auto!important;margin:0!important}
.jb-plane>svg{position:absolute;overflow:visible!important;z-index:1;pointer-events:none}
.jb-node,.jb-group{position:absolute;white-space:pre-wrap;overflow-wrap:anywhere;padding:14px;border:2px solid #87b094;border-radius:7px;overflow:auto;background:var(--bg);z-index:2;font-size:16px}
.jb-group{background:#87b09412;z-index:0;padding:5px 10px}.jb-node a{cursor:pointer}
.jb:fullscreen,.jb.jb-full{position:fixed;inset:0;z-index:11000;max-width:none!important;width:100%!important;height:100dvh;margin:0;display:flex;flex-direction:column}
.jb:is(:fullscreen,.jb-full) .jb-viewport{flex:1;min-height:0}
`;
let publicIndex;
async function json(url){
 const r=await fetch(url,{cache:'no-cache'});if(!r.ok)throw Error('Unavailable');return r.json();
}
async function mount(a){
 const box=make('div','jb','Loading…');
 const host=a.parentElement.tagName==='P'&&a.parentElement.textContent.trim()===a.textContent.trim()?a.parentElement:a;
 host.replaceWith(box);
 async function render(){
  box.textContent='Loading…';
  try{
   const data=await json(a.href);
   if(data.version!==1||!['canvas','base','drawing'].includes(data.kind))throw Error('Format');
   let rows=[];
   if(data.kind==='base'||data.nodes?.some(x=>x.type==='file'||x.parts?.some(p=>p.note))){
    publicIndex??=json(origin+'notes.json').then(d=>publicRows(d.notes,'id')).catch(err=>{publicIndex=null;throw err});
    rows=await publicIndex;
   }
   box.replaceChildren();
   if(data.kind==='base')collection(box,data,rows);else await board(box,data,rows);
  }catch{box.replaceChildren(make('span','','Unable to load this view. '),button('Retry',render))}
 }
 await render();
}
function scan(node){
 if(!node.querySelectorAll)return;
 for(const a of node.querySelectorAll('a[href$=".board.json"]')){
  if(!a.isConnected||!a.closest('article.article,.note-main')||a.closest('.jb,.comments,.preview')||!/^https:\/\/jeffnet\.blog\/attachments\/[a-f0-9]{64}\.board\.json$/.test(a.href))continue;
  if(!css.isConnected)document.head.append(css);
  mount(a);
 }
}
const root=document.getElementById('app');
if(root){
 scan(root);
 new MutationObserver(events=>{for(const e of events)for(const n of e.addedNodes)if(n.nodeType===1&&!n.closest('.jb'))scan(n)}).observe(root,{childList:true,subtree:true});
}
})();


/* JEFFNET Kosmos · transparent homepage artwork */
;(() => {
 if(typeof document==='undefined'||!document.getElementById||typeof MutationObserver==='undefined')return;
 const app=document.getElementById('app');
 if(!app||!window.matchMedia)return;
 const names=['Flow Field','Celestial Atlas','Living Garden','Topography','Strange Attractor','Kosmos'];
 const {sin,cos,PI,exp,sqrt,abs}=Math,T=PI*2;
const light=['#f1ebda','#372211','#626b47','#a7793d','#98291f','#8b9068'];
const night=['#18221f','#e0e9da','#a4c2a3','#dca960','#f08e63','#719988'];
function random(seed){let n=seed>>>0;return ()=>{n=(Math.imul(1664525,n)+1013904223)>>>0;return n/4294967296}}
function daily(){const d=new Date;return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()}
function art(c,m,t,seed,dark,mx=0,my=0){
 const [,ink,sage,gold,rust,pale]=dark?night:light;
 const r=random(seed),phase=r()*T,slope=r()-.5,variant=r(),u=t*.19+phase;
 c.lineJoin='round';c.lineCap='round';c.globalAlpha=1;c.clearRect(0,0,1080,360);
 function stroke(col,w=1,a=1){c.strokeStyle=col;c.lineWidth=w;c.globalAlpha=a;c.stroke()}
 function fill(col,a=1){c.fillStyle=col;c.globalAlpha=a;c.fill()}
 function path(x,y){c.beginPath();c.moveTo(x,y)}
 function line(x,y,X,Y,col,w,a){path(x,y);c.lineTo(X,Y);stroke(col,w,a)}
 function dot(x,y,b,col,a=1){c.beginPath();c.arc(x,y,b,0,T);fill(col,a)}
 function circle(x,y,b,col,w,a){c.beginPath();c.arc(x,y,b,0,T);stroke(col,w,a)}
 function star(x,y,b,col){
  path(x,y-b);for(let i=0;i<8;i++){let q=i%2?b*.2:b;c.lineTo(x+q*sin(i*PI/4),y-q*cos(i*PI/4))}fill(col)
 }
 function field(hybrid){
  for(let band=0;band<(hybrid?3:4);band++){
   const count=hybrid?35:48;
   for(let j=0;j<count;j++){
    const k=j/count,offset=band*.97+k*.83;
    c.beginPath();
    for(let x=-6;x<=1086;x+=6){
     let a=x/1080,angle=a*(7.7+variant)+phase+offset+sin(u)*.49;
     let y=(hybrid?186+band*54:77+band*65)+k*(hybrid?58:97)
       +(hybrid?40:75)*sin(angle)+27*cos(1.9*angle-offset*2.2+u*.52)
       +16*sin(a*16-offset+u*.67)+slope*69*(a-.5)
       +my*30*exp(-((a-.5-mx*.34)**2)*22);
     if(x<0)c.moveTo(x,y);else c.lineTo(x,y)
    }
    stroke(j===0?gold:[sage,ink,sage,gold][band],j===0?1.2:.75,j===0?.86:.39+.22*cos(k*5+band))
   }
  }
 }
 function cut(x,y,size){
  c.globalCompositeOperation='destination-out';dot(x,y,size,ink);c.globalCompositeOperation='source-over'
 }
 function atlas(hybrid){
  const X=(hybrid?650:540)+slope*220+mx*20,Y=(hybrid?106:180)+my*11,rad=hybrid?31:49;
  for(let i=0;i<175;i++){
   let x=r()*1080,y=r()*(hybrid?213:360),v=r();
   if(v>.952)star(x,y,3+r()*4,i%2?gold:ink);else dot(x,y,.4+v*.85,i%4?ink:gold,.45+.27*sin(u*3+i))
  }
  for(let i=0;i<3;i++){
   const a=i*T/3+phase,x=X+cos(a)*390,y=Y+sin(a)*92;
   let xx=x,yy=y;
   for(let j=0;j<5;j++){const nx=xx+r()*53-8,ny=yy+r()*70-35;line(xx,yy,nx,ny,sage,.7,.5);dot(nx,ny,1.7,ink);xx=nx;yy=ny}
  }
  const R=hybrid?83:142;
  circle(X,Y,R,gold,.8,.77);circle(X,Y,R+5,sage,.65,.6);
  for(let i=0;i<120;i++){let a=i*T/120,b=R+(i%10?4:11);line(X+R*cos(a),Y+R*sin(a),X+b*cos(a),Y+b*sin(a),ink,.8,.55)}
  for(let i=0;i<7;i++){
   const a=(hybrid?66:92)+i*(hybrid?53:68),b=a*(.18+r()*.13),rot=slope*.32-.16+i*.045+mx*.045;
   let p=t*(.17-i*.016)+r()*T;
   c.beginPath();c.ellipse(X,Y,a,b,rot,0,T);stroke(i%3?sage:gold,.9,.72);
   let x=X+a*cos(p)*cos(rot)-b*sin(p)*sin(rot),y=Y+b*sin(p)*cos(rot)+a*cos(p)*sin(rot);
   let size=3+r()*6;cut(x,y,size+1.6);dot(x,y,size,[ink,rust,sage,gold][i%4]);
   if(i===3)circle(x,y,size+4,ink,.8,.75)
  }
  cut(X,Y,rad);circle(X,Y,rad+4,rust,1,.9);
  for(let h=-rad+1;h<rad;h+=2.2){let w=sqrt(rad*rad-h*h);line(X-w,Y+h,X+w,Y+h,rust,1.55,.98)}
  for(let i=0;i<45;i++){let a=i*T/45+u*.12,b=rad+7,d=b+(i%3?4:10);line(X+b*cos(a),Y+b*sin(a),X+d*cos(a),Y+d*sin(a),gold,.85,.85)}
 }
 function garden(){
  function leaf(x,y,a,b,w,col,alpha){
   let X=x+b*cos(a),Y=y+b*sin(a),cx=x+(X-x)*.45,cy=y+(Y-y)*.45;
   path(x,y);c.quadraticCurveTo(cx-w*sin(a),cy+w*cos(a),X,Y);c.quadraticCurveTo(cx+w*sin(a),cy-w*cos(a),x,y);fill(col,alpha);
   if(w>7){c.globalCompositeOperation="destination-out";line(x,y,X,Y,ink,.55,.54);c.globalCompositeOperation="source-over"}
  }
  for(let j=0;j<41;j++){
   const x=(j*403%1100)+r()*24,h=88+r()*231,lean=(r()-.5)*176+mx*23+sin(t*.54+x)*11,
   bend=r()*41,col=j<18?pale:j%3?ink:sage,alpha=j<18?.48:.87;
   const stem=f=>[x+lean*f*f+sin(f*PI)*bend,368-h*f];
   path(x,368);for(let i=1;i<=24;i++)c.lineTo(...stem(i/24));stroke(col,1.15,alpha);
   let fern=j%3===0,n=fern?23:6;
   for(let i=1;i<n;i++){
    let f=i/n*(fern?.97:.74)+.02,[X,Y]=stem(f);
    const length=(fern?35:58)*sin(f*PI)**.7;
    for(let side of [-1,1]){
     let angle=-PI/2+side*(fern?1.12:.75)+lean*f/h;
     leaf(X,Y,angle,length*(1+.15*side),fern?5:11,col,alpha)
    }
   }
   if(fern)continue;
   const [X,Y]=stem(1),size=7+r()*14;
   if(j%4===1){
    for(let k=-5;k<=5;k++){let a=-PI/2+k*.235+lean/h,b=size*(1+r()*.6);
     let xx=X+cos(a)*b,yy=Y+sin(a)*b;line(X,Y,xx,yy,col,.75,alpha);dot(xx,yy,2,gold)}
   }else{
    for(let k=0;k<10;k++)leaf(X,Y,k*T/10+phase,size,5,j%2?rust:gold,alpha);
    dot(X,Y,3.6,ink)
   }
  }
 }
 function terrain(){
  const step=7,w=156,h=53,values=new Float32Array(w*h);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const x=i*.051+phase,y=j*.057+variant,v=x+sin(y*2+u)*.42+mx*.22;
   values[j*w+i]=sin(v*1.58+u*.42)+cos(y*2.6+my*.4)+.55*sin(3*x+1.8*y+sin(u))+.48*cos(4*y-1.8*v)+.21*sin(6*v-2*y+u)
  }
  for(let level=-29;level<=29;level++){
   let z=level*.115;c.beginPath();
   for(let j=0;j<h-1;j++)for(let i=0;i<w-1;i++){
    let n=j*w+i,a=values[n],b=values[n+1],d=values[n+w],e=values[n+w+1];
    let x=i*step,y=j*step,first=true;
    if((a>z)!==(b>z)){c.moveTo(x+step*(z-a)/(b-a),y);first=false}
    if((b>z)!==(e>z)){let yy=y+step*(z-b)/(e-b);if(first)c.moveTo(x+step,yy);else c.lineTo(x+step,yy);first=!first}
    if((d>z)!==(e>z)){let xx=x+step*(z-d)/(e-d);if(first)c.moveTo(xx,y+step);else c.lineTo(xx,y+step)}
    if((a>z)!==(d>z))c.lineTo(x,y+step*(z-a)/(d-a))
   }
   stroke(level===0?rust:level%5?sage:ink,level%5?.72:1.35,level%5?.72:.92)
  }
 }
 function chaos(){
  const sparks=[];let x=.35+variant,y=.1,z=18,angle=.26*sin(u)+mx*.3;
  const ca=cos(angle),sa=sin(angle);
  for(let i=-900;i<18000;i++){
   const X=x+.005*10*(y-x),Y=y+.005*(x*(28-z)-y);z+=.005*(x*y-8*z/3);x=X;y=Y;
   if(i<0)continue;
   const a=540+22*(x*ca+y*sa),b=180-(z-25)*6.8+my*10+sin(u)*x*1.7;
   if(i%180===0)path(a,b);else c.lineTo(a,b);
   if(i%180===179)stroke(i%900===179?gold:x>0?sage:ink,.7,.43);
   if((i+Math.floor(t*165))%1451===0)sparks.push([a,b])
  }
  for(const p of sparks)dot(...p,2.4,rust)
 }

 if(m===0)field(false);
 if(m===1)atlas(false);
 if(m===2)garden();
 if(m===3)terrain();
 if(m===4)chaos();
 if(m===5){field(true);atlas(true)}
 c.globalAlpha=1
}

 const theme=matchMedia('(prefers-color-scheme: dark)');
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const isDark=()=>document.documentElement.getAttribute('data-theme')?
   document.documentElement.getAttribute('data-theme')==='dark':theme.matches;
 let instance=null,chosen=5;
 function mount(title){
  const banner=document.createElement('button');
  banner.type='button';
  banner.className='jn-kosmos';
  banner.style.cssText='display:block;position:relative;width:100%;height:auto;aspect-ratio:3/1;min-height:0;overflow:hidden;padding:0;margin:0 0 12px;background:transparent;border:0;border-radius:0;box-shadow:none;cursor:pointer;touch-action:manipulation;isolation:isolate;-webkit-tap-highlight-color:transparent;outline-offset:4px';
  const planes=[0,1].map(()=>{
   const canvas=document.createElement('canvas');
   canvas.width=1080;canvas.height=360;canvas.setAttribute('aria-hidden','true');
   canvas.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;padding:0;margin:0;background:transparent;pointer-events:none;opacity:0';
   banner.append(canvas);return canvas
  });
  const ctx=planes.map(el=>el.getContext('2d',{alpha:true}));
  if(!ctx.every(Boolean))return null;
  let active=0,seed=daily(),dark=isDark(),visible=true,dead=false,frame=0,last=0,time=0;
  let px=0,py=0,dx=0,dy=0,slow=0,limited=navigator.hardwareConcurrency<=2;
  function draw(){
   const context=ctx[active],scale=planes[active].width/1080;
   context.setTransform(scale,0,0,scale,0,0);
   art(context,chosen,time,seed,dark,px,py);
  }
  function label(){
   banner.setAttribute('aria-label',names[chosen]+', '+(chosen+1)+' of 6. Show next artwork, '+names[(chosen+1)%6]);
  }
  function sync(){
   cancelAnimationFrame(frame);frame=0;last=0;
   if(!dead&&visible&&!document.hidden&&!motion.matches&&!limited)frame=requestAnimationFrame(step);
  }
  function step(now){
   if(dead||!banner.isConnected||!visible||document.hidden)return;
   if(now-last>=(chosen===3?62:40)){
    time+=Math.min(now-last,90)*.001;last=now;
    px+=(dx-px)*.09;py+=(dy-py)*.09;
    const start=performance.now();draw();
    slow=performance.now()-start>65?slow+1:0;
    if(slow>=6){limited=true;return}
   }
   frame=requestAnimationFrame(step);
  }
  function change(){
   const old=active;
   active=1-active;chosen=(chosen+1)%names.length;
   seed=daily();time=px=py=dx=dy=0;
   draw();label();
   for(const p of planes)p.style.transition=motion.matches?'none':'opacity 260ms ease';
   planes[old].style.opacity='0';planes[active].style.opacity='1';
  }
  function refresh(){
   if(dead)return;
   dark=isDark();seed=daily();
   for(const p of planes)p.style.transition='none';
   planes[1-active].style.opacity='0';planes[active].style.opacity='1';
   draw();sync()
  }
  function size(){
   if(dead||!banner.clientWidth)return;
   const w=3*Math.round(Math.min(1620,Math.max(720,banner.clientWidth*(window.devicePixelRatio||1)))/3);
   if(planes[active].width===w)return;
   for(const p of planes){p.width=w;p.height=w/3}
   refresh();
  }
  banner.addEventListener('click',change);
  banner.addEventListener('pointermove',e=>{
   if(motion.matches||limited||e.pointerType!=='mouse')return;
   const box=banner.getBoundingClientRect();
   dx=2*(e.clientX-box.left)/box.width-1;dy=2*(e.clientY-box.top)/box.height-1;
  });
  banner.addEventListener('pointerleave',()=>{dx=dy=0});
  label();draw();planes[0].style.opacity='1';
  const original=title.parentElement.querySelector('img.ah-banner');
  const display=original?.style.display;
  title.before(banner);
  if(original)original.style.display='none';
  const appearance=new MutationObserver(refresh);
  appearance.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
  const resize=window.ResizeObserver?new ResizeObserver(size):null;
  const observer=window.IntersectionObserver?new IntersectionObserver(entries=>{
    visible=entries[entries.length-1].isIntersecting;sync();
  }):null;
  observer?.observe(banner);resize?.observe(banner);
  theme.addEventListener('change',refresh);motion.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  size();sync();
  return {banner,title,dispose(){
    dead=true;cancelAnimationFrame(frame);
    observer?.disconnect();resize?.disconnect();appearance.disconnect();
    theme.removeEventListener('change',refresh);motion.removeEventListener('change',refresh);
    document.removeEventListener('visibilitychange',refresh);
    banner.remove();if(original)original.style.display=display;
  }};
 }
 function route(){
  const title=app.querySelector('.ah-title, .hp-main > .hp-title');
  if(instance&&instance.title===title&&instance.banner.isConnected)return;
  instance?.dispose();instance=null;
  if(title)instance=mount(title);
 }
 new MutationObserver(route).observe(app,{childList:true});
 route();
})();

/* JEFFNET Dendron · public Garden only */
;(() => {
'use strict';
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[x]);
const {sin,cos,PI,hypot}=Math;
const fmt=n=>Math.round(n*10)/10;
const iso=s=>String(s||'').slice(0,10);
function model(rows,today){
 const seen=new Set,branches=[],byName=new Map,items=[];
 const recent=s=>{const age=Date.parse(today)-Date.parse(iso(s));return age>=0&&age<14*86400000};
 for(const r of rows.slice().sort((a,b)=>String(a.date||'9999').localeCompare(String(b.date||'9999'))||a.key.localeCompare(b.key))){
  if(seen.has(r.key)||!['note','post'].includes(r.kind))continue;
  let url;
  try{url=new URL(r.url,'https://jeffnet.blog/')}catch{continue}
  if(url.protocol!=='https:'||!['jeffnet.blog','www.jeffnet.blog','notes.jeffnet.blog'].includes(url.hostname)||url.username||url.password||url.port)continue;
  const name=String(r.path?.[0]||r.tags?.[0]||'Unsorted'),key=name.toLowerCase();
  if(!byName.has(key)){const b={name,id:branches.length,items:[]};byName.set(key,b);branches.push(b)}
  const b=byName.get(key);
  const item={id:items.length,key:r.key,title:r.title,url:url.href,kind:r.kind,date:iso(r.date),updated:iso(r.updated),branch:b.id,
    excerpt:String(r.excerpt||r.body||'').replace(/!\[\[[^\]]*\]\]|!\[[^\]]*\]\([^)]+\)/g,'').replace(/[#*_~`\[\]]/g,'').replace(/\s+/g,' ').trim().slice(0,144),
    fresh:recent(r.date),edited:r.updated>r.date&&recent(r.updated)};
  items.push(item);b.items.push(item.id);seen.add(r.key)
 }
 return {items,branches}
}
function illustration({items,branches}){
 const wood='var(--wood)',fine='var(--fine)',gold='var(--amber)';
 let n=1329;
 const rand=()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);
 const line=(d,width,col=wood,opacity=1)=>'<path d="'+d+'" stroke="'+col+'" stroke-width="'+width+'" fill="none" opacity="'+opacity+'"/>';
 const blob=(d,col,opacity=1)=>'<path d="'+d+'" fill="'+col+'" opacity="'+opacity+'"/>';
 const pairs=(a,b)=>fmt(a)+' '+fmt(b);
 const bez=(s,a,b,e,t)=>s*(1-t)**3+3*a*t*(1-t)**2+3*b*t*t*(1-t)+e*t**3;
 function limb([x,y,a,b,d,e,X,Y],width){
  let l='',r='',lines='';
  for(let i=0;i<=32;i++){
   const t=i/32,u=bez(x,a,d,X,t),v=bez(y,b,e,Y,t);
   const ang=Math.atan2(bez(y,b,e,Y,t+.001)-v,bez(x,a,d,X,t+.001)-u);
   const w=width*(1-t)**1.32+.57;
   l+=(i?'L':'M')+pairs(u-sin(ang)*w,v+cos(ang)*w);
   r='L'+pairs(u+sin(ang)*w,v-cos(ang)*w)+r;
  }
  for(let j=0;j<width*.55;j++){
   const o=(j-width*.25)*2;
   lines+=line('M'+pairs(x+o,y)+'C'+pairs(a+o,b)+' '+pairs(d,e)+' '+pairs(X,Y),.6,'var(--grainInk)',.32)
  }
  return blob(l+r+'Z',wood)+lines
 }
 let trunk='',root='',bough='',twigs='',leaves='',under='';
 // The engraved trunk and exposed roots share a single silhouette.
 for(let i=0;i<200;i++){
  let x=500+(rand()-.5)*425,y=774+rand()*18-((x-500)/210)**2*4;
  under+=line('M'+pairs(x,y)+'l'+pairs(rand()*19,rand()-1),.5+rand(),fine,.35)
 }
 for(let j=0;j<15;j++){
  const s=j%2?1:-1,x=500+s*(35+rand()*178),y=764+rand()*40;
  root+=limb([502+s*rand()*19,714+rand()*35,490+s*45,782,500+(x-500)*.66,751+rand()*40,x,y],3+rand()*8);
 }
 trunk+=blob('M414 779 C490 762 468 699 482 646 C503 566 463 559 487 471 C498 427 510 364 495 314 Q529 384 512 471 C503 561 541 586 519 664 C507 733 537 748 590 781 Q526 763 519 786 L502 767 Q476 781 464 777Z',wood);
 for(let i=0;i<26;i++){
  const x=i*1.38-17;
  trunk+=line('M'+pairs(499+3.4*x,773-rand()*13)+'C'+pairs(500+x,748)+' '+pairs(488+x,709)+' '+pairs(504+x,641)+'S'+pairs(481+x,534)+' '+pairs(499+x*.5,457)+'Q'+pairs(514+x*.4,390)+' 499 337',.55+rand()*.8,'var(--grainInk)',.22+rand()*.44)
 }
 const anchors=[[188,372],[804,364],[303,211],[684,193],[493,108],[330,457],[657,469],[115,495],[879,485],[458,285],[581,330],[155,255],[830,239],[358,102],[618,95],[245,539],[744,551],[396,360],[569,191],[254,311],[732,304]];
 const assigned=[],used=[];
 function place(it){
  const k=it.branch;
  if(!assigned[k]){
   const a=anchors[k]||[500+325*cos(k*2.4),314+165*sin(k*2.4)];
   assigned[k]={x:a[0],y:a[1],pts:[]}
  }
  const g=assigned[k],idx=g.pts.length;
  let best,score=-Infinity;
  for(let i=0;i<(used.length>75?1150:700);i++){
   const angle=(i+k*.62)*2.39996,dist=idx===0&&i===0?0:26+Math.sqrt(i)*(used.length>75?25:16);
   const x=g.x+cos(angle)*dist,y=g.y+sin(angle)*dist*.82;
   if(x<47||x>953||y<52||y>599||Math.abs(x-500)<56&&y>408||((x-500)/488)**2+((y-340)/319)**2>1)continue;
   let gap=80;
   for(const p of used){gap=Math.min(gap,hypot(p.x-x,p.y-y));if(gap<10)break}
   const value=gap-dist*(used.length>75?.012:.075);
   if(value>score){best={x,y};score=value}
   if(gap>=Math.max(30,73-(used.length>75?39:0)))break
  }
  const p={...(best||{x:g.x,y:g.y}),it};g.pts.push(p);used.push(p)
 }
 items.forEach(place);
 for(const [k,g] of assigned.entries()){
  n=231+k*389;
  const side=g.x<500?-1:1,base=Math.min(646,Math.max(359,g.y+176)),X=base>584?504:base>465?495:506;
  const baseX=g.x+(500-g.x)*.19,baseY=g.y+62;
  const curve=[X,base,X+side*(26+Math.abs(g.x-X)*.12),base-112,baseX-side*38,baseY+74,baseX,baseY];
  for(let z=0;z<4;z++){
   let t=.35+.13*z;
   const a=bez(X,curve[2],curve[4],baseX,t),b=bez(base,curve[3],curve[5],baseY,t);
   const ang=-PI/2+side*(rand()*1.4-.45),len=42+rand()*83;
   const ex=a+len*cos(ang),ey=b+len*sin(ang);
   twigs+=line('M'+pairs(a,b)+'Q'+pairs(a+(ex-a)*.65,b-14)+' '+pairs(ex,ey),1.2,fine);
   for(let i=0;i<11;i++){
    const f=.24+i*.074,xx=a+(ex-a)*(1.3*f-.3*f*f),yy=b+(ey-b)*f*f-28*f*(1-f);
    twigs+='<g transform="translate('+pairs(xx,yy)+') rotate('+fmt(ang*180/PI+(i%2?47:-48))+') scale('+fmt(.45+rand()*.6)+')">'+blob('M0 0 Q10 -6 21 -2 Q9 5 0 0',i%2?'var(--sprig)':'var(--mist)',.74)+'</g>'
   }
  }
  const d='M'+pairs(X,base)+'C'+pairs(curve[2],curve[3])+' '+pairs(curve[4],curve[5])+' '+pairs(baseX,baseY);
  bough+='<g data-branch="'+k+'" role="button" tabindex="0" aria-label="Explore '+esc(branches[k].name)+'">'+limb(curve,Math.min(13,5+g.pts.length*1.35))+line(d,22,'transparent')+'</g>';
  // Short paired sprigs are decoration. Each large terminal leaf is one public entry.
  for(let q=0;q<g.pts.length;q++){
   n=567+k*713+q*13;
   const {x,y,it}=g.pts[q],s=x<baseX?-1:1;
   const a=baseX+s*(rand()*34),b=baseY-38-rand()*20;
   const d=x-s*(11+rand()*23),e=y+28;
   const jx=bez(X,curve[2],curve[4],baseX,.76),jy=bez(base,curve[3],curve[5],baseY,.76);
   twigs+=limb([jx,jy,a,b,d,e,x,y],1.8);
   for(let j=0;j<(items.length>120?0:items.length>65?1:4);j++){
    const t=.13+j*.19,u=bez(jx,a,d,x,t),v=bez(jy,b,e,y,t);
    const sign=j%2?s:-s,ang=-1.57+sign*(.56+rand()*.95);
    const length=33+rand()*55;
    const X=u+length*cos(ang),Y=v+length*sin(ang);
    twigs+=line('M'+pairs(u,v)+'Q'+pairs((u+X)/2,(v+Y)/2+10)+' '+pairs(X,Y),1.13,fine);
    for(let z=1;z<=7;z++){
     const f=z/7,xx=u+(X-u)*f,yy=v+(Y-v)*f+20*f*(1-f);
     const scale=.37+.45*rand(),rotation=ang*180/PI+(z===7?0:z%2?48:-48);
     twigs+='<g transform="translate('+pairs(xx,yy)+') rotate('+fmt(rotation)+') scale('+fmt(scale)+')">'+blob('M0 0 Q8 -7 22 -1 Q12 7 0 0',z%2?'var(--sprig)':'var(--mist)',.81)+'</g>'
    }
   }
   const angle=fmt(-90+s*(27+rand()*43)),shade=it.edited?gold:'var(--leaf'+(it.id%4)+')';
   const size=fmt(Math.min(1.12,10/Math.sqrt(items.length)));
   let veins=line('M-24 0 Q-3 1 24 -2',1.1,'var(--vein)',.9);
   for(let j=0;j<5;j++){
    const f=-16+j*6;
    veins+=line('M'+f+' 0l8 -8M'+f+' 0l8 7',.66,'var(--vein)',.68)
   }
   leaves+='<a href="'+esc(it.url)+'" data-leaf="'+it.id+'" class="dn-leaf no-peek" aria-label="'+esc(it.title)+'"><g transform="translate('+pairs(x,y)+') rotate('+angle+') scale('+size+')"><circle r="30" fill="transparent"/><g class="dn-blade">'+blob('M-23 0 C-15 -17 5 -16 26 -3 C12 13 -10 20 -23 0Z',shade)+veins+(it.fresh?blob('M-20 2Q-31 -9 -25 -17Q-14 -11 -20 2',gold):'')+'</g></g></a>'
  }
 }
 let roots='';
 items.slice(0,3).forEach((it,i)=>{
  const x=[354,501,645][i],y=[774,792,775][i];
  roots+=line('M500 755Q'+pairs(x+(500-x)*.6,y-13)+' '+pairs(x,y),1.5,wood);
  roots+='<a class="dn-root no-peek" data-leaf="'+it.id+'" href="'+esc(it.url)+'" aria-label="Early writing · '+esc(it.title)+'"><circle cx="'+x+'" cy="'+y+'" r="17" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="4" fill="'+gold+'"/></a>'
 });
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 850" aria-label="Garden of writings" stroke-linecap="round" stroke-linejoin="round"><g class="dn-pan">'+under+root+trunk+bough+'<g pointer-events="none">'+twigs+'</g>'+leaves+roots+'</g></svg>'
}
// ASTERIA · The four quarters of the Garden
const heavens=[
 ['Athena','Philosophy',307,305],['Hephaestus','Technology',693,305],
 ['Apollo','Arts',307,690],['Hermes','Personal',693,690]
];
function quarter(r){
 const terms=[...r.path||[],...r.tags||[],r.title].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/philosoph|skepseis|meaning|ethics|introspection|learning|why do we|reflection/.test(terms))return 0;
 if(/camera|cinema|photograph|photos|theatron|painting|drawing|artwork|music|video|literature|poetry/.test(terms))return 2;
 if(/tech|project|programming|guide|software|computer|code|hestia|firefox|yasb|raybear|linux|hardware|blogging/.test(terms))return 1;
 return 3
}
function astral(items,rows,out){
 const data=new Map(rows.map(r=>[r.key,r])),nodes=[],edges=[],byKey=new Map(),pairs=new Set();
 for(const item of items){
  const group=quarter(data.get(item.key)),[, ,cx,cy]=heavens[group];
  let seed=2166136261;
  for(const ch of item.key)seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  let best=-1,x=cx,y=cy;
  for(let attempt=0;attempt<130;attempt++){
   const a=rand()*PI*2,r=Math.sqrt(rand())*173,X=fmt(cx+r*cos(a)),Y=fmt(cy+.88*r*sin(a));
   if(Math.abs(Y-(group<2?132:869))<31||hypot(X-500,Y-500)<89)continue;
   let gap=89;
   for(const n of nodes){gap=Math.min(gap,hypot(n.x-X,n.y-Y));if(gap<best)break}
   if(gap>best){x=X;y=Y;best=gap}
   if(best>85)break
  }
  const node={...item,x,y,group,degree:0};
  nodes.push(node);byKey.set(item.key,node)
 }
 for(const a of nodes)for(const key of Object.keys(out[a.key]||{})){
  const b=byKey.get(key);if(!b||a===b)continue;
  const pair=[a.id,b.id].sort((x,y)=>x-y).join('-');if(pairs.has(pair))continue;
  pairs.add(pair);edges.push([a.id,b.id]);a.degree++;b.degree++
 }
 return {nodes,edges}
}
function astPlate({nodes,edges},pic){
 const point=(a,r)=>fmt(500+r*cos(a))+' '+fmt(500+r*sin(a));
 const path=(d,w=1,o=1)=>'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+w+'" opacity="'+o+'"/>';
 const txt=(x,y,t,size=14,style='')=>'<text x="'+x+'" y="'+y+'" font-family="Georgia,serif" text-anchor="middle" font-size="'+size+'" fill="currentColor" '+style+'>'+t+'</text>';
 function flare(size,count=8){
  let d='';
  for(let i=0;i<2*count;i++){
   const a=i*PI/count,r=size*(i%2?.22:i%4?.66:1);
   d+=(i?'L':'M')+fmt(r*cos(a))+' '+fmt(r*sin(a))
  }
  return d+'Z'
 }
 let border='',grid='',dust='',labels='',routes='',stars='',s=58129;
 const rand=()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
 const roman=['XII','XI','X','IX','VIII','VII','VI','V','IV','III','II','I'];
 for(const i of [10,15,43,48,60,64]){
  border+='<rect x="'+i+'" y="'+i+'" width="'+(1000-2*i)+'" height="'+(1000-2*i)+'" stroke="currentColor" stroke-width="'+(i===43||i===10?1.65:.72)+'" fill="none"/>'
 }
 for(let j=0;j<4;j++){
  let bars='';
  for(let i=0;i<360;i++){
   const x=fmt(64+872*i/360);
   bars+='M'+x+' 60v-'+(i%10===0?12:i%5===0?8:4)
  }
  border+='<g transform="rotate('+90*j+' 500 500)">'+path(bars,.92,.94);
  for(let i=0;i<12;i++){
   const x=fmt(64+872*(i+.5)/12);
   border+=txt(x,36,j%2===0?roman[i]:String((i*15+90)%180)+'°',17,'font-style="italic"')
  }
  border+='<g transform="translate(31 31)"><circle r="10" fill="none" stroke="currentColor"/><path d="'+flare(13)+'" fill="currentColor"/></g></g>'
 }
 for(let i=-5;i<=5;i++){
  const u=500+i*75;
  grid+=path('M'+u+' 64Q'+(u+i*28)+' 500 '+u+' 936',.85,.34);
  grid+=path('M64 '+u+'Q500 '+(u+i*6)+' 936 '+u,.8,.36);
 }
 for(const r of [420,423,271,130])grid+='<circle cx="500" cy="500" r="'+r+'" opacity=".37" stroke-width=".9" stroke="currentColor" fill="none"/>';
 for(let i=0;i<144;i++)grid+=path('M'+point(i*PI/72,420)+'L'+point(i*PI/72,i%6?416:407),.9,.58);
 grid+=path('M30 625Q500 422 970 439 M30 629Q500 426 970 443',1.1,.7);
 for(let i=0;i<1500;i++){
  const x=fmt(rand()*870+65),y=fmt(rand()*870+65),r=rand();
  dust+=r>.944?'<path d="'+flare(2.6+rand()*4,6)+'" transform="translate('+x+' '+y+')" fill="currentColor" opacity=".69"/>':'<circle cx="'+x+'" cy="'+y+'" r="'+fmt(.36+r*1.18)+'" fill="currentColor" opacity="'+fmt(.19+rand()*.55)+'"/>'
 }
 for(const [i,[name,,cx]] of heavens.entries()){
  const y=i<2?135:877;
  labels+='<g tabindex="0" role="button" class="as-sign" data-sign="'+i+'" aria-pressed="false" aria-label="Isolate '+esc(name)+'"><rect x="'+(cx-128)+'" y="'+(y-32)+'" width="256" height="48" fill="transparent"/>'+txt(cx,y,name,35,'font-style="italic" letter-spacing="1"')+'</g>'
 }
 for(const [a,b] of edges)routes+='<path data-route-pair="'+a+','+b+'" d="M'+nodes[a].x+' '+nodes[a].y+'L'+nodes[b].x+' '+nodes[b].y+'" stroke="currentColor" stroke-width="1.65" opacity=".84"/>';
 for(const n of nodes){
  stars+='<a href="'+esc(n.url)+'" class="as-star no-peek" data-star="'+n.id+'" transform="translate('+n.x+' '+n.y+')" aria-label="'+esc(n.title)+'"><circle r="22" fill="transparent"/><g class="as-glyph"><circle class="as-ring" r="15" fill="none" stroke="currentColor" stroke-width=".95"/><path d="'+flare(16)+'" fill="currentColor" stroke="var(--as-bg)" stroke-width=".95"/><circle r="2.3" fill="var(--as-bg)" stroke="currentColor" stroke-width="1.4"/></g></a>'
 }
 let scale='';
 for(let i=0;i<=64;i++){const a=PI*(.18+.64*i/64);scale+=path('M'+point(a,420)+'L'+point(a,i%8?427:432),1,.75)}
 const dial='<g class="as-dial" aria-hidden="true">'+scale+path('M'+point(PI*.18,425)+'A425 425 0 0 1 '+point(PI*.82,425),1.1,.76)+
 '<path stroke="transparent" stroke-width="37" fill="none" d="M'+point(PI*.18,425)+'A425 425 0 0 1 '+point(PI*.82,425)+'"/><g class="as-hand"><path d="M500 896L509 924L500 939L491 924Z" stroke="currentColor" stroke-width="1.7" fill="var(--as-bg)"/><circle cx="500" cy="924" r="4" fill="currentColor"/></g></g>';
 return '<svg class="as-plate" viewBox="0 0 1000 1000" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" aria-label="Asteria, celestial chart of public writings">'+
 '<defs><clipPath id="as-clip"><rect x="64" y="64" width="872" height="872"/></clipPath><filter id="as-etch" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 .96 0 0 0 0 .78 0 0 0 0 .5 .65 .28 .07 0 0"/></filter><filter id="as-sepia" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0 0 0 0 .23 0 0 0 0 .14 0 0 0 0 .04 .65 .28 .07 0 0"/></filter></defs>'+
 '<g clip-path="url(#as-clip)"><g class="as-world"><g pointer-events="none">'+grid+dust+
 '<image x="84" y="84" width="832" height="832" class="as-myth" filter="url(#as-etch)" opacity=".57" xlink:href="'+esc(pic)+'"/>'+
 '<g transform="translate(500 500)"><circle r="39" fill="none" stroke="currentColor"/><path d="'+flare(51)+'" fill="none" stroke="currentColor"/><circle r="8" fill="currentColor"/></g>'+routes+'</g>'+labels+stars+'</g></g>'+dial+'<g pointer-events="none">'+border+'</g></svg>'
}
// ATLAS UI
const atlasCSS=`
.as-stage[hidden],.dn-sky[hidden],.as-info[hidden],.dn-book[hidden],.as-stage [hidden]{display:none!important}
.as-stage{--as-bg:#181412;--as-ink:#dec18b;--as-lamp:#fff3cd;--as-new:#ffbf60;--as-frame:#c6a365;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;z-index:5100;isolation:isolate;width:100%;height:100vh;height:100dvh;box-sizing:border-box;padding:8px 0;background:radial-gradient(ellipse at center,#241e17 0%,var(--as-bg) 61%,#110f0e 100%);color:var(--as-ink);overflow:hidden}
.as-stage.as-day{--as-bg:#f1ebda;--as-frame:#85643c;--as-lamp:#372211;--as-new:#a14e18;--as-ink:#604527;background:radial-gradient(ellipse,#faf6ec 5%,var(--as-bg) 70%,#e4dbc7)}
.as-stage::after{content:"";position:absolute;inset:0;pointer-events:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 160' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.79' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='.075'/%3E%3C/svg%3E");opacity:.67}
.as-stage svg.as-plate{color:var(--as-frame);display:block;width:min(98vw,calc(100vh - 98px));width:min(98vw,calc(100dvh - 98px));height:auto;aspect-ratio:1;flex:none;user-select:none;touch-action:pan-y pinch-zoom;overflow:hidden}
.as-stage .as-plate text{font-family:"Baskerville","Palatino Linotype",Georgia,serif}
.as-stage .as-dial{cursor:ew-resize;color:var(--as-ink);touch-action:none}.as-stage .as-star,.as-stage .as-sign{cursor:pointer;outline:none;text-decoration:none!important;color:var(--as-lamp);transition:opacity .2s}
.as-stage .as-star.is-new{color:var(--as-new)}
.as-stage .as-sign{color:var(--as-ink)}
.as-stage .as-sign:is(:focus-visible,:hover,[aria-pressed=true]) text{fill:var(--as-lamp);text-decoration:underline}
.as-stage .as-star .as-ring{opacity:.4}
.as-stage .as-star:is(:focus-visible,:hover,.as-focus) .as-ring{stroke-width:2.7;opacity:1}
.as-stage .as-star:is(:focus-visible,:hover,.as-focus){color:var(--as-new)}
.as-stage .as-star:is(:focus-visible,:hover,.as-focus) .as-glyph{filter:drop-shadow(0 0 4px currentColor)}
.as-stage .as-star.is-faint{opacity:.09;pointer-events:none}
.as-stage .as-plate .as-muted{opacity:.25}
.as-stage .as-world{transform-origin:0 0}
.as-stage .as-world.as-travel{transition:transform .62s cubic-bezier(.22,.72,.24,1)}
.as-stage .as-controls,.as-stage .as-dates{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;gap:clamp(5px,1.3vw,18px);font:16px/1.2 Georgia,serif;letter-spacing:.025em}
.as-stage .as-dates{width:min(90%,660px);font:13px/1.4 ui-monospace,monospace}
.as-stage input[type=range]{flex:1;min-width:26px;margin:0;appearance:none;height:24px;cursor:ew-resize;background:linear-gradient(var(--as-frame),var(--as-frame)) center/100% 1px no-repeat;border:0;padding:0;accent-color:var(--as-ink)}
.as-dates input::-webkit-slider-thumb{appearance:none;background:var(--as-ink);border:1px solid var(--as-bg);width:11px;height:11px;transform:rotate(45deg)}
.as-dates input::-moz-range-thumb{background:var(--as-ink);border:1px solid var(--as-bg);width:10px;height:10px;transform:rotate(45deg);border-radius:0}
.as-stage button,.as-stage .as-controls a{display:inline-flex;justify-content:center;align-items:center;min-width:25px;min-height:30px;background:none;padding:2px;border:none;box-shadow:none;border-radius:0;font:inherit;color:inherit;cursor:pointer;text-decoration:none;white-space:nowrap}
.as-stage button:hover,.as-stage .as-controls a:hover,.as-stage button[aria-pressed=true]{color:var(--as-lamp);text-decoration:underline;text-underline-offset:4px}
.as-stage .as-controls [data-act="home"]{font-style:italic;font-size:1.18em}
.as-stage .as-hint{position:fixed;z-index:6;pointer-events:none;width:min(280px,80vw);padding:13px 16px;background:var(--as-bg);color:var(--as-lamp);border:1px solid var(--as-frame);font:19px/1.25 Georgia,serif;letter-spacing:0;overflow-wrap:anywhere}
.as-stage .as-hint small{display:block;color:var(--as-ink);font:12px/1.5 monospace}
.as-stage .as-hint span{display:block;margin-top:5px;font:14px/1.45 Inter,Arial,sans-serif}
.as-info select{display:block;width:100%;max-width:100%;background:transparent;border:1px solid var(--border);font:inherit;color:inherit;padding:.4em}
.as-info option{background:var(--bg);color:var(--text)}
.as-stage.as-zoom .as-plate{touch-action:none}
.as-stage.as-zoom .as-world{cursor:grab}
.as-stage.as-drag .as-world{cursor:grabbing}
@media(max-width:540px){.as-stage .as-controls{font-size:14px;gap:6px}.as-stage .as-dates{font-size:11px;gap:6px}.as-stage .as-plate .as-sign text{font-size:40px}.as-stage .as-controls button{min-height:36px}}
@media(max-height:420px){.as-stage{gap:1px;padding:0}.as-stage svg.as-plate{width:min(98vw,calc(100dvh - 68px))}}
@media(prefers-reduced-motion:no-preference){.as-stage .as-revised .as-ring{animation:as-pulse 3.8s ease-in-out infinite}.as-stage.as-away .as-ring{animation-play-state:paused}@keyframes as-pulse{0%,100%{opacity:.22;transform:scale(.8)}50%{opacity:.95;transform:scale(1.24)}}}
@media(prefers-reduced-motion:reduce){.as-stage .as-world.as-travel,.as-stage .as-star{transition:none}}
@media print{.as-stage{display:none!important}}
`;
function atlasUI({stage,book,rows,items,el,on,motion,life,scroll,top,grow,hide}){
 const chart=astral(items,rows,libLinkMap(rows).out),{nodes,edges}=chart;
 const atlas=el('section','as-stage'),info=el('section','dn-book as-info');
 const today=todayLocal(),days=[...new Set(nodes.map(i=>i.date).filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))))].sort();
 if(!days.includes(today))days.push(today);
 const maximum=days.length-1;
 atlas.setAttribute('aria-label','Asteria, a celestial atlas of writings');
 const graph=typeof graphPage==='undefined'||graphPage!==false?'<a href="#/graph">Graph</a>':'';
 atlas.innerHTML=astPlate(chart,'asteria.png')+
 '<div class="as-dates"><button type="button" data-act="play">Play</button><input type="range" min="0" max="'+maximum+'" step="1" value="'+maximum+'" aria-label="History by publication date"><output></output><button type="button" data-act="now">Now</button></div>'+
 '<div class="as-controls"><button data-act="tree">Dendron</button><button data-act="home" aria-label="Reset Asteria">Asteria</button>'+graph+'<button data-act="minus" aria-label="Zoom out">−</button><button data-act="plus" aria-label="Zoom in">+</button><button data-act="light" aria-label="Switch ink and parchment">◐</button></div><div class="as-hint" hidden></div>';
 info.innerHTML='<small>ASTERIA &nbsp; / &nbsp; <span data-count></span></small><p class="dn-key">Select a name on the plate to isolate a constellation. Each large star opens one writing. Lines mark links, gold marks new work and pulsing rings mark revisions within 14 days.</p>'+
 '<div class="dn-actions"><button type="button" data-act="up">Return to atlas</button><button type="button" data-act="tree">Dendron</button></div>'+
 '<h2>Find a star</h2><select aria-label="Travel to a writing"><option value="">Choose a writing</option>'+nodes.slice().sort((a,b)=>a.title.localeCompare(b.title)).map(n=>'<option value="'+n.id+'">'+esc(n.title)+' · '+n.kind+'</option>').join('')+'</select>'+
 '<h2>Constellations</h2><div class="dn-actions">'+heavens.map(([name,topic],i)=>'<button data-filter="'+i+'" aria-pressed="false">'+name+' · '+topic+'</button>').join('')+'</div><div data-list></div>'+
 '<p class="dn-key">Drag the lower arc or move the date slider to step through publication days. History uses publication dates from the current public collection. A line appears when both writings are visible, using links recorded today. Deleted entries and older text versions are unavailable. The fine stars, grid and figures are decorative.</p>';
 const sw=el('button','');sw.type='button';sw.textContent='Asteria';book.querySelector('.dn-actions').prepend(sw);
 const $=s=>atlas.querySelector(s),all=s=>Array.from(atlas.querySelectorAll(s));
 const plate=$('.as-plate'),world=$('.as-world'),tip=$('.as-hint'),slider=$('input'),output=$('output'),select=info.querySelector('select');
 const stars=all('[data-star]'),lines=all('[data-route-pair]'),signs=all('[data-sign]'),filters=Array.from(info.querySelectorAll('[data-filter]'));
 let dialing=null,timer=0,group=-1,z=1,x=0,y=0,drag=null,blocked=false,focus=-1,override=null;
 function skin(){
  const day=override??!stage.classList.contains('dn-dark');
  atlas.classList.toggle('as-day',day);
  $('.as-myth').setAttribute('filter',day?'url(#as-sepia)':'url(#as-etch)');
  info.classList.toggle('dn-dark',stage.classList.contains('dn-dark'));
 }
 const observer=new MutationObserver(skin);observer.observe(stage,{attributes:true,attributeFilter:['class']});skin();
 function stop(){clearInterval(timer);timer=0;$('[data-act="play"]').textContent='Play'}
 function clearTip(){tip.hidden=true}
 function showTip(n,X,Y){
  if(tip.hidden||tip.dataset.key!==n.key){
   tip.dataset.key=n.key;
   tip.innerHTML='<small>'+heavens[n.group][0]+' · '+esc(n.date||n.kind)+'</small>'+esc(n.title)+(n.excerpt?'<span>'+esc(n.excerpt)+'</span>':'')
  }
  tip.hidden=false;tip.style.left=Math.max(6,Math.min(innerWidth-tip.offsetWidth-8,X+16))+'px';
  tip.style.top=Math.max(6,Math.min(innerHeight-tip.offsetHeight-8,Y+17))+'px'
 }
 function move(zoom,tx,ty,smooth=true){
  const limit=(zoom-1)*436;
  z=zoom;x=Math.min(limit,Math.max(-limit,tx));y=Math.min(limit,Math.max(-limit,ty));
  world.classList.toggle('as-travel',smooth&&!motion.matches);
  world.style.transform='translate('+(500*(1-z)+x)+'px,'+(500*(1-z)+y)+'px) scale('+z+')';
  atlas.classList.toggle('as-zoom',z>1);clearTip()
 }
 function zoom(scale){const next=Math.min(6,Math.max(1,z*scale));move(next,x*next/z,y*next/z)}
 function update(){
  clearTip();
  const date=days[Number(slider.value)],time=Date.parse(date);
  const now=Number(slider.value)===maximum;
  $('.as-hand').setAttribute('transform','rotate('+(57.6-115.2*(maximum?Number(slider.value)/maximum:1))+' 500 500)');
  const shown=nodes.map(n=>(!n.date?now:n.date<=date)),inGroup=n=>group<0||group===n.group;
  const active=nodes.filter(n=>shown[n.id]&&inGroup(n)),degree=nodes.map(()=>0);
  let count=0;
  edges.forEach(([a,b],i)=>{
   const yes=shown[a]&&shown[b]&&inGroup(nodes[a])&&inGroup(nodes[b]);
   lines[i].style.display=yes?'':'none';if(yes){count++;degree[a]++;degree[b]++}
  });
  const fresh=d=>Number.isFinite(Date.parse(d))&&d<=date&&time-Date.parse(d)<14*86400000;
  nodes.forEach((n,i)=>{
   const star=stars[i],ok=shown[i]&&inGroup(n);
   star.style.display=shown[i]?'':'none';star.classList.toggle('is-faint',!inGroup(n));star.setAttribute('tabindex',ok?'0':'-1');
   star.setAttribute('aria-hidden',String(!ok));star.classList.toggle('is-new',fresh(n.date));
   star.classList.toggle('as-revised',n.updated>n.date&&fresh(n.updated));star.classList.toggle('as-focus',focus===i);
   star.querySelector('.as-glyph').setAttribute('transform','scale('+(1+Math.min(4,degree[i])*.12+(focus===i?.6:0))+')')
  });
  signs.forEach((el,i)=>{el.classList.toggle('as-muted',group>=0&&group!==i);for(const button of [el,filters[i]])button.setAttribute('aria-pressed',String(group===i))});
  output.textContent=new Date(time).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
  slider.setAttribute('aria-valuetext',output.textContent);
  info.querySelector('[data-count]').textContent=active.length+' stars · '+count+' links · '+output.textContent;
  info.querySelector('[data-list]').innerHTML=active.reverse().map(n=>'<div class="dn-row"><a href="'+esc(n.url)+'">'+esc(n.title)+'</a><small>'+heavens[n.group][0]+' · '+esc(n.date||n.kind)+'</small></div>').join('')||'<p>No writings in this quarter yet.</p>'
 }
 function resetFocus(){focus=-1;select.value=''}
 function isolate(i){
  stop();resetFocus();group=group===i?-1:i;
  if(group<0)move(1,0,0);else{const [, ,a,b]=heavens[i];move(1.76,(500-a)*1.76,(500-b)*1.76)}
  update()
 }
 function switchView(tree){
  stop();clearTip();hide();atlas.hidden=info.hidden=tree;stage.hidden=book.hidden=!tree;
  if(tree)grow();top();scroll(tree?stage:atlas)
 }
 function action(act){
  if(act==='tree')switchView(true);
  if(act==='up')scroll(atlas);
  if(act==='plus')zoom(1.4);
  if(act==='minus')zoom(1/1.4);
  if(act==='light'){override=!atlas.classList.contains('as-day');skin()}
  if(act==='home'||act==='now'){
   stop();resetFocus();slider.value=maximum;
   if(act==='home'){group=-1;move(1,0,0)}
   update()
  }
  if(act==='play'){
   if(timer){stop();return}
   if(!maximum)return;
   resetFocus();if(+slider.value===maximum)slider.value=0;update();
   $('[data-act="play"]').textContent='Pause';
   timer=setInterval(()=>{slider.value=Number(slider.value)+1;update();if(+slider.value===maximum)stop()},Math.max(260,Math.min(1050,24000/maximum)))
  }
 }
 on(slider,'input',()=>{stop();resetFocus();update()});
 on(sw,'click',()=>switchView(false));
 on(info,'click',e=>{
  const a=e.target.closest('[data-act],[data-filter]');if(!a)return;
  if(a.dataset.act)action(a.dataset.act);else {isolate(+a.dataset.filter);scroll(atlas)}
 });
 on(select,'change',()=>{
  if(select.value==='')return;
  stop();group=-1;slider.value=maximum;focus=+select.value;const n=nodes[focus];update();
  scroll(atlas);move(2.65,(500-n.x)*2.65,(500-n.y)*2.65);
  stars[focus].focus({preventScroll:true})
 });
 on(atlas,'click',e=>{
  if(blocked&&e.detail){e.preventDefault();blocked=false;return}
  const a=e.target.closest('[data-act],[data-sign]');
  if(!a)return;
  if(a.dataset.act)action(a.dataset.act);else isolate(+a.dataset.sign)
 });
 on(atlas,'keydown',e=>{
  if(e.key==='Escape'){action('home');return}
  if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-sign]')){e.preventDefault();isolate(+e.target.dataset.sign)}
 });
 function dial(e){
  const b=plate.getBoundingClientRect(),xx=e.clientX-b.left-b.width/2,yy=Math.max(0,e.clientY-b.top-b.height/2);
  const part=Math.min(1,Math.max(0,(.82-Math.atan2(yy,xx)/PI)/.64));
  const next=Math.round(part*maximum);
  if(next!==+slider.value){slider.value=next;update()}
 }
 on(plate,'pointerdown',e=>{
  if(e.target.closest('.as-dial')){
   stop();resetFocus();dialing=e.pointerId;plate.setPointerCapture(e.pointerId);dial(e);return
  }
  blocked=false;if(e.button!==0||z===1)return;
  drag={id:e.pointerId,X:e.clientX,Y:e.clientY,x,y}
 });
 on(plate,'pointermove',e=>{
  if(dialing===e.pointerId){dial(e);return}
  if(drag&&drag.id===e.pointerId){
   const dx=e.clientX-drag.X,dy=e.clientY-drag.Y;
   if(!blocked&&hypot(dx,dy)<5)return;
   if(!blocked){blocked=true;plate.setPointerCapture(e.pointerId)}
   const scale=plate.getBoundingClientRect().width/1000;
   move(z,drag.x+dx/scale,drag.y+dy/scale,false);return
  }
  const a=e.target.closest('[data-star]');
  if(!a||e.pointerType==='touch')return clearTip();
  showTip(nodes[+a.dataset.star],e.clientX,e.clientY)
 });
 on(plate,'focusin',e=>{
  const a=e.target.closest('[data-star]');if(!a||!a.matches(':focus-visible'))return;
  const n=nodes[+a.dataset.star];if(z>1)move(z,(500-n.x)*z,(500-n.y)*z,false);
  const r=a.getBoundingClientRect();showTip(n,r.right,r.top)
 });
 on(plate,'pointerleave',clearTip);on(plate,'focusout',clearTip);
 on(window,'pointerup',()=>{dialing=null;drag=null;if(blocked)setTimeout(()=>{blocked=false},0)});
 on(window,'pointercancel',()=>{dialing=null;drag=null;blocked=false});
 on(window,'scroll',clearTip,{passive:true});
 on(document,'visibilitychange',()=>{if(document.hidden)stop()});
 const io=window.IntersectionObserver?new IntersectionObserver(es=>{const away=!es[es.length-1].isIntersecting;atlas.classList.toggle('as-away',away);if(away)stop()}):null;
 life.signal.addEventListener('abort',()=>{stop();observer.disconnect();io?.disconnect();info.remove();atlas.remove()},{once:true});
 update();stage.before(atlas);book.before(info);stage.hidden=book.hidden=true;io?.observe(atlas);
 return atlas
}

// GARDEN UI
const css=`
body.dn-open{overflow:auto!important;margin:0!important;padding-top:0!important}
body.dn-open #app{height:auto!important;overflow:visible!important}
body.dn-open.post-app #app>.view{height:auto!important;overflow:visible!important;min-height:95vh}
body.dn-open.post-app #app>:is(.pa-left,.pa-right){position:sticky;top:0;align-self:start}
body.dn-top :is(.sidebar,.side-handle,.mobile-bar,.theme-toggle,#menu-toggle,.pa-tools,.home-mode,.topbar,.sidebar-toggle,.site-header,.now-playing){visibility:hidden!important}
.dn-sky,.dn-book{--wood:#534636;--fine:#71624b;--grainInk:#eadbc2;--leaf0:#47603c;--leaf1:#768b48;--leaf2:#38543d;--leaf3:#657847;--sprig:#92a079;--mist:#7e905e;--amber:#b28035;--vein:#f5efdb}
.dn-dark{--wood:#ac9272;--fine:#bdab8d;--grainInk:#433529;--leaf0:#7eab87;--leaf1:#a2b981;--leaf2:#83a77d;--leaf3:#bfcb91;--sprig:#718c68;--mist:#687e5f;--amber:#edb764;--vein:#263425}
.dn-sky{position:relative;z-index:5100;width:100%;height:100vh;height:100dvh;display:grid;place-items:center;overflow:hidden;background:var(--bg,#f5f1eb);isolation:isolate;touch-action:pan-y pinch-zoom;user-select:none;box-sizing:border-box}
.dn-sky>svg{display:block;width:min(98%,111vh);width:min(98%,111dvh);height:96%;max-width:none;overflow:visible;touch-action:pan-y pinch-zoom}
.dn-sky :is(a,[data-branch]){cursor:pointer;outline:none}
.dn-sky a{opacity:1!important;background:none!important}
.dn-sky .dn-blade{transition:transform .2s ease;transform-origin:0 0}
.dn-sky a:is(:hover,:focus-visible) .dn-blade{transform:scale(1.35)}
.dn-sky a:is(:hover,:focus-visible) .dn-blade path:first-child,.dn-sky .dn-root:is(:hover,:focus-visible) circle:last-child{fill:#d37e42}
.dn-sky [data-branch]:is(:hover,:focus-visible) path:first-child{fill:var(--amber)}
.dn-sky .dn-root:focus-visible circle:first-child{stroke:var(--amber)}
.dn-card{position:fixed;pointer-events:none;box-sizing:border-box;width:min(275px,85vw);padding:13px 16px;background:var(--bg);border:1px solid var(--border,#aaa);border-top:2px solid var(--amber);box-shadow:0 5px 27px #0001;color:var(--text);font:18px/1.24 Georgia,serif;overflow-wrap:anywhere;z-index:5}
.dn-card small,.dn-book small{display:block;font:12px/1.55 var(--font-mono,monospace);color:var(--muted,#706e66)}
.dn-card span{display:block;margin-top:6px;font:14px/1.45 Inter,Arial,sans-serif}
.dn-book{margin:1.5rem 0 2.6rem;scroll-margin-top:60px}
.dn-book h2{font:400 1.7rem/1.3 Georgia,serif;margin:26px 0 10px}
.dn-book summary{cursor:pointer;padding:9px 0;display:list-item;color:var(--text);font:19px/1.4 Georgia,serif}
.dn-book summary small{float:right}
.dn-book details{border-top:1px solid var(--border);scroll-margin-top:60px}
.dn-book details:last-of-type{border-bottom:1px solid var(--border)}
.dn-book a{color:var(--accent,var(--leaf2));text-underline-offset:3px}
.dn-book .dn-row{display:flex;align-items:baseline;justify-content:space-between;gap:1rem;padding:6px 0;font:16px/1.45 Inter,Arial,sans-serif}
.dn-book .dn-row small{flex:none;text-align:right}
.dn-book .dn-row a{overflow-wrap:anywhere}
.dn-book .dn-actions{display:flex;gap:18px;flex-wrap:wrap;margin:14px 0}
.dn-actions button{font:inherit;background:none;color:inherit;border:none;padding:0;cursor:pointer;text-decoration:underline;text-underline-offset:4px;text-decoration-color:var(--amber)}
.dn-book .dn-key{font:15px/1.6 Inter,Arial,sans-serif;margin:.65rem 0}
@media(prefers-reduced-motion:no-preference){
 .dn-grow [data-branch]{animation:dn-reveal .75s ease both}
 .dn-grow .dn-blade{animation:dn-unfold .6s cubic-bezier(.22,.72,.22,1) backwards;animation-delay:var(--delay,.3s)}
 @keyframes dn-reveal{from{opacity:.15}to{opacity:1}}
 @keyframes dn-unfold{from{transform:rotate(-35deg) scale(.04);opacity:.04}to{transform:rotate(0) scale(1);opacity:1}}
}
@media(prefers-reduced-motion:reduce){.dn-sky .dn-blade{transition:none}}
@media print{.dn-sky,.dn-actions{display:none!important}}
`;
function mount(app,holder,load){
 const body=document.body,root=document.documentElement;
 const el=(tag,cls)=>{const e=document.createElement(tag);e.className=cls;return e};
 const stage=el('section','dn-sky'),book=el('section','dn-book'),style=el('style','dn-style');
 const motion=matchMedia('(prefers-reduced-motion: reduce)'),dark=matchMedia('(prefers-color-scheme: dark)');
 const life=new AbortController();
 const on=(e,name,f,opts={})=>e.addEventListener(name,f,{...opts,signal:life.signal});
 style.textContent=css+atlasCSS;document.head.append(style);
 stage.setAttribute('aria-label','Dendron. Explore the tree or scroll for the directory.');
 body.classList.add('dn-open','dn-top');
 body.prepend(stage);holder.before(book);
 let sky;
 const top=()=>body.classList.toggle('dn-top',(stage.hidden&&sky?sky:stage).getBoundingClientRect().bottom>60);
 on(window,'scroll',top,{passive:true});on(window,'resize',top);
 function theme(){
  const d=root.getAttribute('data-theme'),night=d?d==='dark':dark.matches;
  for(const node of [stage,book])node.classList.toggle('dn-dark',night)
 }
 const watch=new MutationObserver(theme);watch.observe(root,{attributes:true,attributeFilter:['data-theme']});on(dark,'change',theme);theme();
 const stop=()=>{life.abort();watch.disconnect();stage.remove();book.remove();style.remove();body.classList.remove('dn-open','dn-top')};
 Promise.resolve().then(load).then(rows=>{
  if(life.signal.aborted)return;
  const {items,branches}=model(rows,typeof todayLocal==='function'?todayLocal():new Date().toISOString().slice(0,10));
  if(!items.length){stop();return}
  stage.innerHTML=illustration({items,branches});
  const svg=stage.querySelector('svg'),pan=stage.querySelector('.dn-pan'),tip=el('div','dn-card');
  tip.hidden=true;stage.append(tip);
  const row=i=>'<div class="dn-row"><a href="'+esc(i.url)+'">'+esc(i.title)+'</a><small>'+i.kind+' · '+esc(i.date||'undated')+'</small></div>';
  const latest=items.slice().reverse().sort((a,b)=>(b.updated||b.date).localeCompare(a.updated||a.date));
  book.innerHTML='<small>DENDRON &nbsp; / &nbsp; '+items.length+' writings · '+branches.length+' branches · '+items.filter(i=>i.fresh).length+' new in 14 days</small>'+
    '<p class="dn-key">Each large leaf opens a writing. Buds mark new work and gold leaves mark revisions from the past two weeks. The three seeds at the roots open the earliest entries.</p>'+
    '<div class="dn-actions"><button type="button" data-back>Return to tree</button><button type="button" data-replay>Replay growth</button></div>'+
    '<h2>Recent growth</h2>'+latest.slice(0,4).map(row).join('')+
    '<h2>Explore branches</h2>'+branches.map(b=>'<details data-topic="'+b.id+'"><summary>'+esc(b.name)+'<small>'+b.items.length+'</small></summary>'+b.items.slice().reverse().map(id=>row(items[id])).join('')+'</details>').join('')+
    '<details><summary>Growth timeline<small>'+items.length+'</small></summary>'+items.map(row).join('')+'</details>';
  const scroll=node=>node.scrollIntoView({behavior:motion.matches?'instant':'smooth',block:'start'});
  const links=Array.from(svg.querySelectorAll('.dn-leaf')).sort((a,b)=>Number(a.dataset.leaf)-Number(b.dataset.leaf));
  links.forEach((a,i)=>a.style.setProperty('--delay',(.08+1.45*i/items.length)+'s'));
  function grow(){stage.classList.remove('dn-grow');void stage.offsetWidth;stage.classList.add('dn-grow')}
  grow();
  let ox=0,oy=0,drag=null,moved=false;
  function shift(){pan.setAttribute('transform','translate('+ox+' '+oy+')')}
  function back(){ox=oy=0;shift();scroll(stage)}
  on(book.querySelector('[data-back]'),'click',back);
  on(book.querySelector('[data-replay]'),'click',()=>{back();grow()});
  function hide(){tip.hidden=true}
  function preview(t,x,y){
   const a=t.closest('[data-leaf],[data-branch]');
   if(!a||drag){hide();return}
   const i=items[a.dataset.leaf],b=branches[i?i.branch:a.dataset.branch];
   if(!b)return;
   if(!tip.hidden&&tip._item===a){position(x,y);return}
   tip._item=a;
   const detail=i?i.excerpt:b.items.slice(0,3).map(n=>items[n].title).join(' · ');
   const markup='<small>'+esc(i?b.name+' · '+(i.date||i.kind):b.items.length+' writings')+'</small>'+esc(i?i.title:b.name)+(detail?'<span>'+esc(detail)+(detail.length>=144?'…':'')+'</span>':'');
   if(tip._text!==markup){tip.innerHTML=markup;tip._text=markup}
   tip.hidden=false;position(x,y)
  }
  function position(x,y){
   tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-10,x+18))+'px';
   tip.style.top=Math.max(8,Math.min(innerHeight-tip.offsetHeight-10,y+18))+'px';
  }
  on(stage,'pointerdown',e=>{
   moved=false;
   if(e.button!==0||e.pointerType==='touch')return;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,ox,oy};moved=false
  });
  on(stage,'pointermove',e=>{
   if(!drag){if(e.pointerType!=='touch')preview(e.target,e.clientX,e.clientY);return}
   if(drag.id!==e.pointerId)return;
   const x=e.clientX-drag.x,y=e.clientY-drag.y;
   if(!moved&&hypot(x,y)<6)return;
   if(!moved){stage.setPointerCapture(e.pointerId);moved=true;hide()}
   const scale=svg.getScreenCTM().a;
   ox=Math.max(-290,Math.min(290,drag.ox+x/scale));oy=Math.max(-230,Math.min(230,drag.oy+y/scale));shift()
  });
  on(stage,'pointerleave',hide);on(window,'scroll',hide,{passive:true});
  on(window,'pointerup',()=>{drag=null});on(window,'pointercancel',()=>{drag=null;moved=false});
  on(stage,'focusin',e=>{if(e.target.matches(':focus-visible')){const r=e.target.getBoundingClientRect();preview(e.target,r.right,r.top)}});
  on(stage,'focusout',hide);
  on(stage,'click',e=>{
   if(moved&&e.detail){moved=false;e.preventDefault();return}
   const a=e.target.closest('[data-branch]');
   if(a){
    const dest=book.querySelector('[data-topic="'+a.dataset.branch+'"]');dest.open=true;hide();scroll(dest);dest.querySelector('summary').focus({preventScroll:true})
   }else if(!e.target.closest('[data-leaf]')){ox=oy=0;shift()}
  });
  on(stage,'keydown',e=>{
   if(e.key==='Escape'){hide();ox=oy=0;shift()}
   if((e.key==='Enter'||e.key===' ')&&e.target.matches('[data-branch]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
  });
 try{sky=atlasUI({stage,book,rows,items,el,on,motion,life,scroll,top,grow,hide});top()}catch(error){console.warn('Asteria unavailable',error)}
 }).catch(err=>{if(!life.signal.aborted){stop();console.warn('Dendron unavailable',err)}});
 return stop
}
if(typeof document==='undefined'||!document.getElementById||typeof MutationObserver==='undefined')return;
const app=document.getElementById('app');
if(!app)return;
let current,cleanup;
function route(){
 const holder=/^#\/?garden\/?$/.test(location.hash)?app.querySelector('#fl-body'):null;
 if(current===holder)return;
 cleanup?.();current=holder;cleanup=holder?mount(app,holder,()=>libraryLoad()):null
}
new MutationObserver(route).observe(app,{childList:true});
route();
})();
/* JEFFNET Pergamon · shared light palette */
;(() => {
 if(typeof document==='undefined'||!document.head||typeof window==='undefined'||!window.matchMedia||typeof MutationObserver==='undefined') return;
 if(document.getElementById('jn-pergamon'))return;
 const root=document.documentElement,body=document.body,system=window.matchMedia('(prefers-color-scheme: dark)');
 const sheet=document.createElement('style');
 sheet.id='jn-pergamon';
 sheet.textContent="/* Pergamon · light only. The reader and site retain their type and layout. */\n@media screen {\nhtml:root,html:root body,html:root body #app,html:root body #app :is(.view,.article,.note-main){\n --bg:#F1EBDA!important;--text:#372211!important;--muted:#694E34!important;--border:#BDA785!important;\n --accent:#98291F!important;--pg-ink:#372211;--pg-sepia:#604527;--pg-bronze:#85643C;\n --pg-red:#98291F;--pg-flame:#954317;--pg-green:#535D36;--pg-gold:#B28A52;\n --pg-ivory:#FAF6EC;--pg-bone:#E4DBC7;--pg-edge:#85643C80;--pg-rule:#85643C57;\n --gold:#B28A52;--rust:#98291F;--p1-focus:#98291F;--p1-rust:#98291F;\n --p2-ink:#372211;--p2-link:#535D36;--p2-rule:#85643C57;--p2-hover:#98291F10;--p2-paper:#FAF6EC;\n --card-tint:#faf6ec!important;--grain:url(\"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMTUiIGhlaWdodD0iMjE1IiB2aWV3Qm94PSIwIDAgMjE1IDIxNSI+PGZpbHRlciBpZD0ibiI+PGZlVHVyYnVsZW5jZSB0eXBlPSJmcmFjdGFsTm9pc2UiIGJhc2VGcmVxdWVuY3k9Ii44IiBudW1PY3RhdmVzPSIzIiBzdGl0Y2hUaWxlcz0ic3RpdGNoIiBzZWVkPSIxNyIvPjxmZUNvbG9yTWF0cml4IHR5cGU9InNhdHVyYXRlIiB2YWx1ZXM9IjAiLz48L2ZpbHRlcj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWx0ZXI9InVybCgjbikiIG9wYWNpdHk9Ii4wODIiLz48L3N2Zz4=\")!important;--pg-fibres:url(\"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0NzMiIGhlaWdodD0iMzk3IiB2aWV3Qm94PSIwIDAgNDczIDM5NyI+PHBhdGggZD0iTTExIDYycTEgMSA5IC0xTTIgMzA4cTQgMyAyIC00TTM1NSAyOTRxNSAzIDYgMU0zNzggMTQzcTQgMiAyIDJNNDYzIDM1N3ExIDEgMyAtM00yNzAgMTQ2cTUgMSA2IC00TTIyNyAyNzNxMyAwIDkgLTFNMjA5IDIzOXE1IC0zIDMgLTJNNDM2IDgycTMgLTEgMiAtMk0xOTkgMjM3cTQgLTEgOCAtM000NTAgNzBxNSAtMiAyIDNNNDYwIDMycTIgLTMgMyAzTTI5OCAyODJxMiAwIDIgLTNNMTcgMjc3cTEgLTMgOSAyTTMxIDI0OXEzIC0yIDQgME0xNzMgMjM1cTQgMSA4IC00TTE2MiAyMTBxMSAtMyA0IC0yTTQzIDIxMnExIC0yIDQgLTJNOTcgMzg1cTMgLTIgNyAyTTMzMyAyMzNxNSAzIDggLTJNMTkzIDIzNHE0IC0yIDYgLTFNMjg1IDIyNXEzIDMgNCAtNE0yMTAgMjY5cTIgMCA3IC00TTE0MyAxNTZxNCAzIDggMU00NTIgMTg2cTIgLTMgMyAtMk0zNTcgMzM2cTIgLTIgNSAzTTIxMiAzODVxNCAxIDcgMk0zNzAgNTBxMiAwIDIgMU0xMzEgMTEzcTMgMyA0IDFNMTQwIDM4N3EzIC0zIDMgLTNNNDAxIDE2M3E1IDMgMiAtMk0xMDcgMTFxNCAzIDMgLTJNNDM2IDE1N3E1IDEgNCAtM00xMTYgMjRxMSAtMSA4IC0zTTI2NiAyNzdxMSAtMyA2IDJNMzcwIDMwNnEzIC0zIDkgME0xMTYgMzczcTUgLTEgNyAwTTM2MyAyNjJxMyAtMiA1IDBNMzE4IDQzcTIgMCAyIC0xTTI1MSAyOTVxNSAxIDggLTRNMTE4IDE5M3EyIDMgMiAyTTIzNCAzODRxNSAwIDkgLTNNMjE3IDQ1cTEgMSAyIC0xTTk3IDdxMSAtMyA0IDFNMzUyIDM4NXEzIC0yIDkgLTJNNDQwIDEwNXE0IC0zIDIgLTFNMTQ3IDExNHE1IDIgNCAtMk0yMDUgNDdxNCAxIDQgM00zODUgMzEwcTMgLTIgMiAwTTM3OCAzODJxNCAtMyAzIC0zTTMwOSAxMjVxNCAtMiA4IC0xTTIyOSAyNzdxNCAyIDcgM000NDIgMjQ0cTIgLTEgNyAtNE0zNDkgMTZxMyAxIDIgMk00NjIgMTg4cTIgLTMgOSAyTTQyNSA2N3EzIC0zIDUgLTNNMTEwIDExM3E1IC0xIDIgME0yMjYgMzE3cTMgLTEgNCAwTTEyMiAyMTFxMyAtMSA3IDNNMTUxIDM1NnE0IC0yIDcgLTFNODYgMjM3cTUgMSAyIC0yTTExMiAzNTVxMiAtMiA1IDNNMjEzIDE1MHExIC0yIDIgLTRNNDUwIDE2MHExIDAgMyAyTTI4NiAyNTJxMyAzIDUgLTNNODEgMTQxcTUgLTIgOCAtMU00NTAgMTk3cTQgMyAyIDBNNjcgMjc2cTIgLTMgOCAtMk0yMzIgNTNxMyAyIDggLTNNNDA0IDg2cTMgLTMgNiAzTTIyNyAxMXE0IDEgNyAzTTI3MSAyNjVxMSAtMiA4IDFNMjYgMTAxcTEgMSA1IC0yTTg3IDM0OXE0IC0zIDcgLTNNMzExIDM1MnE0IC0yIDUgLTNNNzEgMzUycTIgLTEgNiAzTTI1MCA0NHE0IDAgMiAzTTc0IDEzOHE0IDMgNSAxTTMyOCAxOTNxNCAtMyAzIDNNMzQxIDMxNnExIDEgOCAxTTMzMiAxMzVxMiAyIDggLTJNOTMgMTEwcTEgLTIgOSAzTTIxOSAzMXExIDEgMiAtMk0xNjcgNjlxMyAwIDcgLTFNMjM1IDE1N3ExIDAgNyAtNE0zNTcgMzhxMiAzIDQgLTFNNTEgMzczcTIgLTEgNiAzTTE5NiAzMTlxMSAxIDcgM00yNyAzNzhxMSAxIDQgLTJNMzg0IDE0OXExIDIgNCAzTTI5NSAxNzFxNCAyIDcgLTRNMzcxIDE4cTUgMCAzIC0xTTQwMCAxOHEyIDEgNSAtMk0zNDkgMzhxMiAtMyA1IC0xTTU5IDY5cTMgMyA2IC00TTI1IDM4NnE1IC0yIDkgLTJNNjMgMjk2cTIgMCA2IC0yTTI1MyA5MXE0IC0zIDUgLTRNMjcwIDE2NXEzIDIgOSAzTTQ1IDgycTUgMiAyIDFNMTY3IDE1MnE0IDAgOCAtNE02MiAyODBxMSAtMiA4IDJNMzc5IDI2N3ExIC0zIDIgMk00NiAyOHE0IDIgOCAtM00yOTUgMzc2cTMgMSAyIC00TTM4IDE5cTEgMyA2IDFNMTU2IDI5OXE0IDEgOCAzTTEwNSAxNzBxMyAwIDMgLTFNMTg1IDI1NHEzIC0xIDMgLTFNMTM2IDIxN3EyIC0yIDcgLTRNMjM2IDE0NHE0IC0xIDUgMU0xNDkgMTY0cTMgLTMgMyAtMk0yMjIgMzgycTUgLTMgNyAtMk00MDcgMzI5cTMgMSA0IDBNMTg1IDM2OXEyIC0yIDQgM00xNTkgMjBxMiAzIDcgLTRNNDkgMzA1cTQgMCAzIC00TTQyMCAyNDZxNCAwIDMgLTNNNzggMjE1cTMgLTEgNCAwTTk1IDI5cTUgLTIgOCAtNCIgc3Ryb2tlPSIjNzA0MjE2IiBzdHJva2Utd2lkdGg9IjAuNiIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC4xMTUiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0xNzIgNjBoLjE1TTQyNCA5MGguMTVNMTMxIDI3NmguMTVNMTg2IDMxOWguMTVNMTUxIDI1M2guMTVNMjIgMzdoLjE1TTM4IDMwMmguMTVNMTYzIDM0M2guMTVNMzEwIDI0OWguMTVNNDQwIDI1M2guMTVNMTA5IDc3aC4xNU0xOTIgMzUzaC4xNU02MyA3MWguMTVNMjA2IDM1NWguMTVNNDIzIDM5MWguMTVNMTM1IDMyOGguMTVNNDU1IDc2aC4xNU0zMDkgMjc0aC4xNU0xODEgMzMwaC4xNU0yODMgMzg2aC4xNU0zNTQgNTNoLjE1TTE5NyAxN2guMTVNMjI4IDRoLjE1TTM5OSAzMjRoLjE1TTIzMyAzMmguMTVNNDQ5IDExNGguMTVNMTQ0IDI3M2guMTVNNzAgMjA3aC4xNU05NCA1OGguMTVNNDcwIDE0MGguMTVNMzcwIDEwMGguMTVNMTAxIDExN2guMTVNMTY3IDMzNGguMTVNNDAyIDIyNWguMTVNMzU0IDE2MGguMTVNMjU3IDE4MGguMTVNNjEgMTk3aC4xNU0zOTkgNjdoLjE1TTIxMyAzNjBoLjE1TTE0NSAzNzdoLjE1TTQ2MCAyODVoLjE1TTQxOCAyOTloLjE1TTk5IDIyaC4xNU0xNDQgMzY5aC4xNU0zNjYgMjQyaC4xNU0xMDcgMzUzaC4xNU0xMjUgNzFoLjE1TTQ0NyAxNzZoLjE1TTEyIDI0M2guMTVNMTgxIDE2NmguMTVNMjA2IDMzN2guMTVNODYgMTM2aC4xNU0yMDEgNDloLjE1TTIzMCA4NGguMTVNMzkzIDEyNWguMTVNNDU5IDEwMGguMTVNMTI1IDMzNmguMTVNNjcgNzhoLjE1TTU4IDI3aC4xNU0yOTMgMjEyaC4xNU0zODggMTM2aC4xNU0zNzkgMzY1aC4xNU0yNDkgMjcwaC4xNU00MjUgMTE0aC4xNU0xNTkgMTgwaC4xNU00MDMgODhoLjE1TTQ5IDIyM2guMTVNMTc0IDhoLjE1TTEwNyAxMzBoLjE1TTEyMSAyMTZoLjE1TTE2NSA4MGguMTVNNDQ0IDM3OWguMTVNNDM3IDE3N2guMTVNMTU4IDExM2guMTVNMjEzIDE4OWguMTVNMTg5IDI5aC4xNU0yMiAzNDhoLjE1TTQyNiAyNDNoLjE1TTQzMyAyMDJoLjE1TTM4MyAyMzRoLjE1TTY4IDM0NmguMTVNNjAgNWguMTVNOTAgMjM3aC4xNU0yMzYgMjY0aC4xNU00MzIgNTBoLjE1TTM1OSAxOWguMTVNMzE2IDI5aC4xNU0zMzYgMjQ3aC4xNU0yNjYgMzA3aC4xNU0xMDYgMjExaC4xNU0xOTUgMjg1aC4xNU04OSAzNzBoLjE1TTk4IDUyaC4xNU0zMDMgMTg0aC4xNU00MzIgMjBoLjE1TTQ2NCAzNTdoLjE1TTI1NiAxNTNoLjE1TTY5IDI5NWguMTVNMzI1IDIxNWguMTVNMjIgMjdoLjE1TTk1IDI1MGguMTVNNDQ1IDloLjE1TTQ0MCAxNTdoLjE1TTMzMiAxNTRoLjE1TTMzMyAxOGguMTVNMTY1IDEyM2guMTVNMjE0IDM1MWguMTVNMzkgMjA4aC4xNU05NSAxMjloLjE1TTMzNiAyNzNoLjE1TTQ0NiAyNDZoLjE1TTIwNSA5NmguMTVNMzQ0IDE0aC4xNU00NTIgNGguMTVNMjg2IDE3OWguMTVNOTEgMTg5aC4xNU00MTkgMTM4aC4xNU01MCA3N2guMTVNMzc0IDczaC4xNU0yOSAzOTBoLjE1TTIyNSA5NGguMTVNMTk2IDM3OGguMTVNMTU1IDIxNGguMTVNMzQ1IDEyOGguMTVNMTQ3IDEzMmguMTVNMTU2IDM4NWguMTVNOTUgNDVoLjE1TTEzOCAxNzdoLjE1TTM3NiAyOTBoLjE1TTIxMiAyMTJoLjE1TTE2OSAyMDdoLjE1TTM1NSAyNzdoLjE1TTIwMyAxNDhoLjE1TTM3NCAzNTRoLjE1TTE5MiAzMzBoLjE1TTE4OSAzMjFoLjE1TTQzMiAzMzFoLjE1TTUgODRoLjE1TTQ2MyAzMTVoLjE1TTE0OSAyODJoLjE1TTE3MyA2MGguMTVNMiAzOTBoLjE1TTU2IDExNmguMTVNMTYxIDEyMWguMTVNMzc1IDIxMmguMTVNMjg0IDE5NGguMTVNNDcgODdoLjE1TTM5MiAxNzJoLjE1TTQxNSAxNzZoLjE1TTE2NCAxNTloLjE1TTIxOCAxMDVoLjE1TTU2IDMzNmguMTVNNDQ2IDE0OWguMTVNMjY1IDYzaC4xNU00MDEgNjZoLjE1TTM2MCAzMjFoLjE1TTI5MyAzNTZoLjE1TTE3NCAxNzVoLjE1TTQyOCAxODFoLjE1TTEwNSAzMjJoLjE1TTI1MCAyNjRoLjE1TTM5MCAzMDhoLjE1TTEgMTQ0aC4xNU03MCAxNTNoLjE1TTI5MyAyMDRoLjE1TTQzMiAzMTZoLjE1TTQ1MiAyMTZoLjE1TTEwMiAzODloLjE1TTM5OSAzNDJoLjE1TTM2NyAxMDBoLjE1TTg3IDExaC4xNU0yMjcgMTNoLjE1TTEzNSA4OWguMTVNMTE5IDM0NWguMTVNMTY0IDEyMGguMTVNMTkwIDE4OGguMTVNMjM3IDM4NGguMTVNNDIzIDMwOGguMTVNMTc4IDMzMmguMTVNMjU2IDYxaC4xNU0zNDQgMTA4aC4xNU0zNjMgMjc5aC4xNU0xNTYgNjVoLjE1TTEzNSAxOTRoLjE1TTQ2NiAxMjVoLjE1TTQxMSAyNTFoLjE1TTEyMiAzNzNoLjE1TTE4MiAyNjRoLjE1TTI3NyAyNDZoLjE1TTMwOCAxMDNoLjE1TTIxMCAxNWguMTVNNDMxIDM1OWguMTVNMTIyIDE5OWguMTVNMTQ0IDM1NmguMTVNNTYgMjc5aC4xNU00NDYgMzA2aC4xNU0zNzIgMzYwaC4xNU0zNTEgMjkyaC4xNU0yMjQgMjk4aC4xNU0zODIgMTY4aC4xNU0yNzQgMTc5aC4xNU00MTkgMTA3aC4xNU0xNzYgNzZoLjE1TTE4MSAyMzFoLjE1TTE0NSAzNzRoLjE1TTYzIDgxaC4xNU0xNDMgMTk0aC4xNU00IDI4N2guMTVNMzk2IDI3MGguMTVNMTMxIDM0MGguMTUiIHN0cm9rZT0iIzZjNDExZSIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuMTQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvc3ZnPg==\");\n --pg-corner:url(\"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIzMiIgaGVpZ2h0PSIzMiIgdmlld0JveD0iMCAwIDMyIDMyIj48Y2lyY2xlIGN4PSIxNiIgY3k9IjE2IiByPSIxMiIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMjUiIGZpbGw9Im5vbmUiLz48cGF0aCBkPSJNMzEuMDAgMTYuMDBMMTkuMTkgMTcuMzJMMjIuODkgMjIuODlMMTcuMzIgMTkuMTlMMTYuMDAgMzEuMDBMMTQuNjggMTkuMTlMOS4xMSAyMi44OUwxMi44MSAxNy4zMkwxLjAwIDE2LjAwTDEyLjgxIDE0LjY4TDkuMTEgOS4xMUwxNC42OCAxMi44MUwxNi4wMCAxLjAwTDE3LjMyIDEyLjgxTDIyLjg5IDkuMTFMMTkuMTkgMTQuNjhaIiBzdHJva2U9IiM5NDUyMjgiIHN0cm9rZS13aWR0aD0iMC41IiBmaWxsPSIjOTQ1MjI4IiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48Y2lyY2xlIGN4PSIxNiIgY3k9IjE2IiByPSIyIiBzdHJva2U9IiNmMWViZGEiIHN0cm9rZS13aWR0aD0iMSIgZmlsbD0iIzk4MjkxZiIvPjwvc3ZnPg==\");--pg-mark:url(\"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDAiIGhlaWdodD0iMTAwIiB2aWV3Qm94PSIwIDAgMTAwIDEwMCI+PGNpcmNsZSBjeD0iNTAiIGN5PSI1MCIgcj0iNDciIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIxLjgiIGZpbGw9Im5vbmUiLz48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI0MyIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAuOCIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9IjUwIiBjeT0iNTAiIHI9IjM1IiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMS4yNSIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9Ijg5LjAiIGN5PSI1MC4wIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9Ijg4Ljc1IiBjeT0iNTQuMzciIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iODguMDIiIGN5PSI1OC42OCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI4Ni44MSIgY3k9IjYyLjg4IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9Ijg1LjE0IiBjeT0iNjYuOTIiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iODMuMDIiIGN5PSI3MC43NSIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI4MC40OSIgY3k9Ijc0LjMyIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9Ijc3LjU4IiBjeT0iNzcuNTgiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNzQuMzIiIGN5PSI4MC40OSIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI3MC43NSIgY3k9IjgzLjAyIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjY2LjkyIiBjeT0iODUuMTQiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNjIuODgiIGN5PSI4Ni44MSIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI1OC42OCIgY3k9Ijg4LjAyIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjU0LjM3IiBjeT0iODguNzUiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNTAuMCIgY3k9Ijg5LjAiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNDUuNjMiIGN5PSI4OC43NSIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI0MS4zMiIgY3k9Ijg4LjAyIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjM3LjEyIiBjeT0iODYuODEiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMzMuMDgiIGN5PSI4NS4xNCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIyOS4yNSIgY3k9IjgzLjAyIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjI1LjY4IiBjeT0iODAuNDkiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMjIuNDIiIGN5PSI3Ny41OCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIxOS41MSIgY3k9Ijc0LjMyIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjE2Ljk4IiBjeT0iNzAuNzUiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMTQuODYiIGN5PSI2Ni45MiIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIxMy4xOSIgY3k9IjYyLjg4IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjExLjk4IiBjeT0iNTguNjgiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMTEuMjUiIGN5PSI1NC4zNyIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIxMS4wIiBjeT0iNTAuMCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIxMS4yNSIgY3k9IjQ1LjYzIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjExLjk4IiBjeT0iNDEuMzIiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMTMuMTkiIGN5PSIzNy4xMiIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIxNC44NiIgY3k9IjMzLjA4IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjE2Ljk4IiBjeT0iMjkuMjUiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMTkuNTEiIGN5PSIyNS42OCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIyMi40MiIgY3k9IjIyLjQyIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjI1LjY4IiBjeT0iMTkuNTEiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMjkuMjUiIGN5PSIxNi45OCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIzMy4wOCIgY3k9IjE0Ljg2IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjM3LjEyIiBjeT0iMTMuMTkiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNDEuMzIiIGN5PSIxMS45OCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI0NS42MyIgY3k9IjExLjI1IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjUwLjAiIGN5PSIxMS4wIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjU0LjM3IiBjeT0iMTEuMjUiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNTguNjgiIGN5PSIxMS45OCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI2Mi44OCIgY3k9IjEzLjE5IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjY2LjkyIiBjeT0iMTQuODYiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNzAuNzUiIGN5PSIxNi45OCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI3NC4zMiIgY3k9IjE5LjUxIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9Ijc3LjU4IiBjeT0iMjIuNDIiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iODAuNDkiIGN5PSIyNS42OCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI4My4wMiIgY3k9IjI5LjI1IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9Ijg1LjE0IiBjeT0iMzMuMDgiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iODYuODEiIGN5PSIzNy4xMiIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI4OC4wMiIgY3k9IjQxLjMyIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9Ijg4Ljc1IiBjeT0iNDUuNjMiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PHBhdGggZD0iTTM1IDM0SDYyTTQ5IDM0VjYyUTQ5IDc1IDM3IDcwUTMxIDY4IDM0IDYyTTQwIDU3VjQwTDYyIDY2VjM2TTU3IDM1SDY3TTY2IDY1SDU4IiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMy40IiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNTYuMDAgMjQuMDBMNTEuMjcgMjQuNTNMNTIuNzYgMjYuNzZMNTAuNTMgMjUuMjdMNTAuMDAgMzAuMDBMNDkuNDcgMjUuMjdMNDcuMjQgMjYuNzZMNDguNzMgMjQuNTNMNDQuMDAgMjQuMDBMNDguNzMgMjMuNDdMNDcuMjQgMjEuMjRMNDkuNDcgMjIuNzNMNTAuMDAgMTguMDBMNTAuNTMgMjIuNzNMNTIuNzYgMjEuMjRMNTEuMjcgMjMuNDdaIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMC41IiBmaWxsPSIjOTgyOTFmIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNjguMDAgNzQuMDBMNjQuODUgNzQuMzVMNjUuODQgNzUuODRMNjQuMzUgNzQuODVMNjQuMDAgNzguMDBMNjMuNjUgNzQuODVMNjIuMTYgNzUuODRMNjMuMTUgNzQuMzVMNjAuMDAgNzQuMDBMNjMuMTUgNzMuNjVMNjIuMTYgNzIuMTZMNjMuNjUgNzMuMTVMNjQuMDAgNzAuMDBMNjQuMzUgNzMuMTVMNjUuODQgNzIuMTZMNjQuODUgNzMuNjVaIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMC41IiBmaWxsPSIjOTgyOTFmIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L3N2Zz4=\");\n --pg-paper:var(--pg-fibres) 0 0/473px 397px repeat,var(--grain) 0 0/215px 215px repeat,radial-gradient(ellipse at 50% 42%,#FAF6EC 12%,#F1EBDA 66%,#E4DBC7 109%) #F1EBDA;\n --pg-leaf:var(--pg-corner) left 8px top 8px/14px 14px no-repeat,var(--pg-corner) right 8px top 8px/14px 14px no-repeat,var(--pg-corner) left 8px bottom 8px/14px 14px no-repeat,var(--pg-corner) right 8px bottom 8px/14px 14px no-repeat,var(--pg-fibres) 67px 23px/473px 397px repeat,var(--grain) 0 0/215px 215px repeat,radial-gradient(ellipse at 50% 40%,#fdf9ef 0%,#FAF6EC 55%,#f2ead6 100%) #FAF6EC;\n}\nhtml:root{background:#F1EBDA;accent-color:var(--pg-red);color-scheme:light}\nhtml:root body:not(.home-video,.home-photo,.home-color){color:var(--text);background:var(--pg-paper)!important;background-attachment:fixed!important;min-height:100vh}\nhtml:root body *:not(.as-stage,.as-stage *)::selection,html:root body.jr-reading .jh-page ::selection{color:#372211;background:#e9ca8e}\nhtml:root,html:root body :is(main,.view,.sidebar,.pa-left,.pa-right,.note-left,.note-side,.jr-context,.linkpeek,pre,dialog){scrollbar-color:#987249 transparent}\nhtml:root body :is(a,button,summary,input,textarea,select,[tabindex]):focus-visible{outline-color:var(--pg-red)!important}\nhtml:root body :is(.sidebar,.topbar,.note-left,.note-side,.pa-left,.pa-right,.pa-library,.side-library,.post-graph,.note-graph,.hp-side):not(.is-full){border-color:var(--pg-rule);box-shadow:none}\nhtml:root body :is(.sidebar,.topbar){background:var(--pg-paper)}\nhtml:root body :is(.pa-left,.pa-right,.note-left,.note-side,.hp-side,.note-layout,.pa-library,.side-library,.pa-tl,.pa-explore,.local-graph:not(.is-full)){background:transparent!important}\nhtml:root body :is(.view,.note-main,.article,.page,.hp-main,.note-layout,.note-side,.sidebar,.pa-left,.pa-right){color:var(--pg-ink)}\nhtml:root body:not(.home-video,.home-photo,.home-color) #app>.view:not(:has(.jh-page)),html:root body:not(.jr-reading) main:not(.editor) {background:transparent!important}\nhtml:root body.jr-reading .note-layout>.note-main.jh-page,\nhtml:root body.jr-reading[data-page=post] main#app>.view:has(.article.jh-page){\n background:var(--pg-leaf)!important;border-color:#a88b60!important;border-radius:0!important;\n box-shadow:inset 0 0 0 3px #f8f1e1,inset 0 0 0 4px #ae8c587d,inset 0 0 34px #92622612,0 5px 19px #603b1712!important\n}\nhtml:root body.jr-reading main#app>.view>.article.jh-page,html:root body.jr-reading main:has(.note-layout>.jh-page){background:transparent!important}\nhtml:root body:not(.jr-reading) main#app>.view:not(:has(.jh-page)){border-color:transparent!important;box-shadow:none!important}\nhtml:root body :is(.jh-page,.article,.note-main,.page,.ah-text,.colo,.hp-main) :is(h1,h2,h3,h4,h5,h6,math,.katex){color:var(--pg-ink)}\nhtml:root body.jr-reading .jh-page>:is(p:not(.meta,.crumbs,.aside,.linkrow),ul,ol,blockquote){color:var(--pg-ink)}\nhtml:root body :is(.jh-page,.page,.ah-text,.colo,.hp-main,.note-main,.article,.fl-intro,.dn-book) :is(p,li,td,dd,blockquote) a:not(.tag,.fn-ref,.fn-back,.h-link,.jh-icon,.hp-post){\n color:var(--pg-green)!important;text-decoration-color:#65704396!important\n}\nhtml:root body :is(.jh-page,.page,.ah-text,.colo,.hp-main,.note-main,.article,.fl-intro,.dn-book) :is(p,li,td,dd,blockquote) a:not(.tag,.fn-ref,.fn-back,.h-link,.jh-icon,.hp-post):is(:hover,:focus-visible){color:var(--pg-red)!important;text-decoration-color:currentColor!important}\nhtml:root body :is(.jh-page,.article,.note-main) :is(.fn-ref,.fn-back,.fn a,.h-link,.j6-section.active,.jn-anchor:target,.tag,.jh-tags a),\nhtml:root body :is(.site-name,.hp-title,.ah-title,.jh-maturity,.jw-sign,.pg-icon,.pg-greek,.article .pg-icon,.pa-crumbs a:last-child){color:var(--pg-red)!important}\nhtml:root body :is(.hp-nav,.topbar,.sidebar,.pa-left,.pa-right,.note-left,.note-side,.pa-crumbs,.crumbs,.jh-trail,.jh-bar,.jh-meta,.jw-tools,.jr-controls,.lg-tools,.hp-small,.pa-tools) :is(a,button,summary){color:var(--pg-sepia)}\nhtml:root body :is(.hp-nav,.sidebar,.pa-left,.pa-right,.note-left,.note-side,.jh-page,.page,.ah-text,.hp-main,.topbar,.p1-calendar,.jr-controls,.jw-tools,.jd5,.dn-book,.pa-tools,.colo) :is(a,button,summary):is(:hover,:focus-visible,[aria-current=\"page\"],[aria-pressed=true],.active,.is-current,.is-on),\nhtml:root body :is(.pa-left,.pa-right,.note-left,.note-side,.sidebar) :is(.is-current,.active,.is-active) a{color:var(--pg-red)!important;text-decoration-color:var(--pg-flame)!important}\nhtml:root body :is(.side-label,.hp-h,.note-contents h2,.pa-left h2,.pa-right h2,.note-left h2,.note-side h2,.pa-library h2,.side-library h2,.w-label,.comments-title){color:var(--pg-sepia)!important;border-color:var(--pg-edge)!important}\nhtml:root body :is(.pa-tl,.pa-site,.sidebar,.note-side,.note-left,.side-library,.pa-library) :is(.is-current,.active,.is-active,[aria-current=page]){border-color:var(--pg-red)!important;color:var(--pg-red)!important}\nhtml:root body :is(.meta,.aside,.jh-meta,.jh-detail,.jh-trail,.jw-info,.footnotes,.jn-sidenote,figcaption,.hp-post-excerpt,.hp-post-date,.hp-clock,.linkpeek-label,.linkpeek-text,.gd-note){color:var(--muted)}\nhtml:root body.jr-reading .jh-page>.jh-meta{background:#d4b27617;border-color:var(--pg-bronze)!important}\nhtml:root body.jr-reading .jh-bar,html:root body :is(.pa-crumbs,.hp-rule,.jh-more,.jh-tags,.jw-related,.jw-end,.footnotes){border-color:var(--pg-edge)!important}\nhtml:root body .jh-page .jh-meta>*+*{border-color:var(--pg-rule)!important}\nhtml:root body .jh-page .jh-bar .jh-icon:is([aria-expanded=true],:hover),html:root body .jr-meter,\nhtml:root body :is(.pa-tl,.note-contents) .j6-section::before{color:var(--pg-red)!important}\nhtml:root body .jr-meter,html:root body :is(.pa-tl,.note-contents) .j6-section::before{background:var(--pg-red)!important}\nhtml:root body .jh-page .jw-initial::first-letter{color:var(--pg-red)!important}\nhtml:root body :is(.jh-page,.ah-text,.colo,.page) blockquote{color:var(--pg-sepia);border-inline-start-color:var(--pg-bronze)!important;background-color:#a0763010;box-shadow:inset 2px 0 var(--pg-bronze)}\nhtml:root body :is(.jh-page,.page,.note-main,.article,.ah-text,.colo) hr{--border:var(--pg-edge)}\nhtml:root body :is(.jh-page,.page,.note-main,.article,.ah-text,.colo) hr::after{background-color:var(--pg-red)!important;opacity:.83}\nhtml:root body h1 .pg-icon{opacity:.92}\nhtml:root body .pg-icon svg[fill=\"#000\"]{fill:var(--pg-red)}\nhtml:root body :is(.page,.article,.note-main,.view,.jh-page) :is(.images img,.photo img,figure>img):not(.emoji,.icon,.view-banner){outline:1px solid var(--pg-edge);outline-offset:2px;box-shadow:0 4px 9px #52280c14}\nhtml:root body :is(.imgview,.lightbox){background:rgba(38,22,13,.94)!important;color:#faf6ec!important}\nhtml:root body :is(.imgview,.lightbox) figcaption{color:#e7d9c1!important}\nhtml:root body :is(.imgview,.lightbox) button{background:#382214;color:#faf6ec;border-color:#b28a52}\nhtml:root body :is(.jh-page,.note-main,.article,.page,.colo) :is(pre,code,kbd,samp){color:#502715;background-color:#eae0c9!important;border-color:var(--pg-rule)}\nhtml:root body :is(.jh-page,.note-main,.article,.page,.colo) pre code{background-color:transparent!important}\nhtml:root body pre :is(.token.keyword,.hljs-keyword,.hljs-title,.token.function){color:#83281e}\nhtml:root body pre :is(.token.string,.hljs-string,.token.attr-value){color:#425125}\nhtml:root body pre :is(.token.comment,.hljs-comment){color:#695339}\nhtml:root body :is(.jh-page,.note-main,.article,.page,.colo) :is(table,tr,td,th){border-color:var(--pg-rule)}\nhtml:root body :is(.jh-page,.note-main,.article,.page,.colo) th{background:#dfccaa61;color:#563017}\nhtml:root body :is(.jh-page,.note-main,.article,.page,.colo) tbody tr:nth-child(even){background:#ae7f3910}\nhtml:root body.jr-reading .jh-page .jn-callout{border-color:var(--pg-rule)!important;border-inline-start-color:var(--pg-bronze)!important;background-color:#ad803308!important}\nhtml:root body.jr-reading .jh-page :is(.jn-tip,.jn-success,.jn-note){border-inline-start-color:var(--pg-green)!important}\nhtml:root body.jr-reading .jh-page :is(.jn-danger,.jn-error,.jn-warning,.jn-caution,.jn-bug){border-inline-start-color:#913e32!important;background-color:#98291f08!important}\nhtml:root body.jr-reading .jh-page .jn-caption{color:var(--pg-sepia)}\nhtml:root body.jr-reading .jh-page :is(.jn-danger,.jn-error,.jn-warning,.jn-caution) .jn-caption{color:#913e32}\nhtml:root body :is(.tag,.tag-chip,.tag-chips a,.jh-tags a){background-color:transparent;border-color:var(--pg-rule);color:var(--pg-red)}\nhtml:root body :is(.linkpeek,.jr-settings,.jr-outline,.jr-stack,.jw-dialog,.jd5,.p1-card,.jh-meta .p1-drawer,.jn-pop,.fn-pop,#jn-find,.dn-card,.local-graph.is-full){\n color:var(--pg-ink)!important;background:var(--pg-paper)!important;border-color:var(--pg-bronze)!important;box-shadow:0 7px 22px #42230a20\n}\nhtml:root body :is(.linkpeek-title,.p1-card a,.jd5 button,.jr-settings button,.jr-outline a,.jw-dialog button,#jn-find input){color:var(--pg-ink)}\nhtml:root body :is(#jn-find,.jd5,.jw-dialog,.jr-settings) :is(input,select,textarea){accent-color:var(--pg-red);background-color:var(--pg-ivory);color:var(--pg-ink);border-color:var(--pg-edge);caret-color:var(--pg-red)}\nhtml:root body #jn-find :is(button:hover,button[aria-pressed=true],[aria-selected=true]),html:root body :is(.jd5,.jw-dialog,.jr-outline) button:hover{background:#98291f15!important;color:var(--pg-red)!important}\nhtml:root body :is(.jd5,#jn-find,.jw-dialog)::backdrop{background:#37221166}\nhtml:root body.jr-reading .p1-drop{--gold:var(--pg-red);--rust:var(--pg-flame);--gray:var(--pg-bronze);--darkgray:var(--pg-sepia);--hair:var(--pg-rule)}\nhtml:root body .p1-calendar .p1-d[data-a]>.p1-n{background-color:var(--pg-red)}\nhtml:root body .p1-calendar .p1-cursor{background-color:#98291f42}\nhtml:root body .p1-calendar :is(.p1-k,.p1-card a:hover){color:var(--pg-red)}\nhtml:root body #jn-hybrid{color:#98291f!important}\nhtml:root body #jn-hybrid .jn-orbit{color:#79542a}\nhtml:root body canvas.pg-canvas{--text:#412817;--muted:#6a4b2c;--bg:#f8f2e3;--accent:#98291f;--border:#9b7847;--p1-focus:#954317}\nhtml:root body :is(.lg-dot,.pg-note-dot){background-color:var(--pg-red);fill:var(--pg-red)}\nhtml:root body :is(.dn-sky,.dn-book){--wood:#5b381c;--fine:#77512d;--grainInk:#f1d7a6;--leaf0:#4a582f;--leaf1:#717944;--leaf2:#435334;--leaf3:#676839;--sprig:#868b52;--mist:#998f5d;--amber:#ad661a;--vein:#f9eed2}\nhtml:root body .dn-sky,html:root body .as-stage.as-day{background:var(--pg-paper)}\nhtml:root body .as-stage.as-day .as-star:is(:hover,:focus-visible,.as-focus),html:root body .as-stage.as-day button:hover{color:var(--pg-red)}\nhtml:root body .as-stage:not(.as-day) :focus-visible{outline-color:#dec18b!important}\nhtml:root body .as-stage:not(.as-day) .as-controls a{color:inherit}\nhtml:root body .dn-book .dn-actions button{color:var(--pg-red)}\nhtml:root body :is(.jd5,.jh-page,.page,.view,.note-main,.sidebar,.pa-right,.pa-left,.note-side,.note-left) :is(button,a,summary):hover{border-color:var(--pg-edge)}\nhtml:root body :is(.ah-title,.hp-title,.colo,.jw-end,.notfound,.empty){--pg-seal:url(\"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI1MjAiIGhlaWdodD0iMjA0IiB2aWV3Qm94PSIwIDAgNTIwIDIwNCI+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMjA0IDApIHNjYWxlKDEuMTIpIj48Y2lyY2xlIGN4PSI1MCIgY3k9IjUwIiByPSI0NyIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjEuOCIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9IjUwIiBjeT0iNTAiIHI9IjQzIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMC44IiBmaWxsPSJub25lIi8+PGNpcmNsZSBjeD0iNTAiIGN5PSI1MCIgcj0iMzUiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIxLjI1IiBmaWxsPSJub25lIi8+PGNpcmNsZSBjeD0iODkuMCIgY3k9IjUwLjAiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iODguNzUiIGN5PSI1NC4zNyIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI4OC4wMiIgY3k9IjU4LjY4IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9Ijg2LjgxIiBjeT0iNjIuODgiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iODUuMTQiIGN5PSI2Ni45MiIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI4My4wMiIgY3k9IjcwLjc1IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjgwLjQ5IiBjeT0iNzQuMzIiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNzcuNTgiIGN5PSI3Ny41OCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI3NC4zMiIgY3k9IjgwLjQ5IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjcwLjc1IiBjeT0iODMuMDIiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNjYuOTIiIGN5PSI4NS4xNCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI2Mi44OCIgY3k9Ijg2LjgxIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjU4LjY4IiBjeT0iODguMDIiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNTQuMzciIGN5PSI4OC43NSIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI1MC4wIiBjeT0iODkuMCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI0NS42MyIgY3k9Ijg4Ljc1IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjQxLjMyIiBjeT0iODguMDIiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMzcuMTIiIGN5PSI4Ni44MSIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIzMy4wOCIgY3k9Ijg1LjE0IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjI5LjI1IiBjeT0iODMuMDIiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMjUuNjgiIGN5PSI4MC40OSIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIyMi40MiIgY3k9Ijc3LjU4IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjE5LjUxIiBjeT0iNzQuMzIiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMTYuOTgiIGN5PSI3MC43NSIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIxNC44NiIgY3k9IjY2LjkyIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjEzLjE5IiBjeT0iNjIuODgiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMTEuOTgiIGN5PSI1OC42OCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIxMS4yNSIgY3k9IjU0LjM3IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjExLjAiIGN5PSI1MC4wIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjExLjI1IiBjeT0iNDUuNjMiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMTEuOTgiIGN5PSI0MS4zMiIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIxMy4xOSIgY3k9IjM3LjEyIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjE0Ljg2IiBjeT0iMzMuMDgiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMTYuOTgiIGN5PSIyOS4yNSIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIxOS41MSIgY3k9IjI1LjY4IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjIyLjQyIiBjeT0iMjIuNDIiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMjUuNjgiIGN5PSIxOS41MSIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSIyOS4yNSIgY3k9IjE2Ljk4IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjMzLjA4IiBjeT0iMTQuODYiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iMzcuMTIiIGN5PSIxMy4xOSIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI0MS4zMiIgY3k9IjExLjk4IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjQ1LjYzIiBjeT0iMTEuMjUiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNTAuMCIgY3k9IjExLjAiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNTQuMzciIGN5PSIxMS4yNSIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI1OC42OCIgY3k9IjExLjk4IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjYyLjg4IiBjeT0iMTMuMTkiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNjYuOTIiIGN5PSIxNC44NiIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI3MC43NSIgY3k9IjE2Ljk4IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9Ijc0LjMyIiBjeT0iMTkuNTEiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iNzcuNTgiIGN5PSIyMi40MiIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI4MC40OSIgY3k9IjI1LjY4IiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9IjgzLjAyIiBjeT0iMjkuMjUiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iODUuMTQiIGN5PSIzMy4wOCIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48Y2lyY2xlIGN4PSI4Ni44MSIgY3k9IjM3LjEyIiByPSIxLjEyIiBzdHJva2U9IiM5ODI5MWYiIHN0cm9rZS13aWR0aD0iMCIgZmlsbD0iIzk4MjkxZiIvPjxjaXJjbGUgY3g9Ijg4LjAyIiBjeT0iNDEuMzIiIHI9IjEuMTIiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwIiBmaWxsPSIjOTgyOTFmIi8+PGNpcmNsZSBjeD0iODguNzUiIGN5PSI0NS42MyIgcj0iMS4xMiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjAiIGZpbGw9IiM5ODI5MWYiLz48cGF0aCBkPSJNMzUgMzRINjJNNDkgMzRWNjJRNDkgNzUgMzcgNzBRMzEgNjggMzQgNjJNNDAgNTdWNDBMNjIgNjZWMzZNNTcgMzVINjdNNjYgNjVINTgiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIzLjQiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik01Ni4wMCAyNC4wMEw1MS4yNyAyNC41M0w1Mi43NiAyNi43Nkw1MC41MyAyNS4yN0w1MC4wMCAzMC4wMEw0OS40NyAyNS4yN0w0Ny4yNCAyNi43Nkw0OC43MyAyNC41M0w0NC4wMCAyNC4wMEw0OC43MyAyMy40N0w0Ny4yNCAyMS4yNEw0OS40NyAyMi43M0w1MC4wMCAxOC4wMEw1MC41MyAyMi43M0w1Mi43NiAyMS4yNEw1MS4yNyAyMy40N1oiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwLjUiIGZpbGw9IiM5ODI5MWYiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik02OC4wMCA3NC4wMEw2NC44NSA3NC4zNUw2NS44NCA3NS44NEw2NC4zNSA3NC44NUw2NC4wMCA3OC4wMEw2My42NSA3NC44NUw2Mi4xNiA3NS44NEw2My4xNSA3NC4zNUw2MC4wMCA3NC4wMEw2My4xNSA3My42NUw2Mi4xNiA3Mi4xNkw2My42NSA3My4xNUw2NC4wMCA3MC4wMEw2NC4zNSA3My4xNUw2NS44NCA3Mi4xNkw2NC44NSA3My42NVoiIHN0cm9rZT0iIzk4MjkxZiIgc3Ryb2tlLXdpZHRoPSIwLjUiIGZpbGw9IiM5ODI5MWYiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48cGF0aCBkPSJNMjAgODRRMTE0IDEwOCAxODMgNTAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjYiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDM1LjQ5IDg3LjQzKSByb3RhdGUoLTUzLjI1KSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDM1LjQ5IDg3LjQzKSByb3RhdGUoNDguNzUpIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNTAuNjQgODkuNzIpIHJvdGF0ZSgtNTUuNTApIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNTAuNjQgODkuNzIpIHJvdGF0ZSg0Ni41MCkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg2NS40NCA5MC44OCkgcm90YXRlKC01Ny43NSkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg2NS40NCA5MC44OCkgcm90YXRlKDQ0LjI1KSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDc5Ljg5IDkwLjg5KSByb3RhdGUoLTYwLjAwKSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDc5Ljg5IDkwLjg5KSByb3RhdGUoNDIuMDApIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoOTMuOTkgODkuNzYpIHJvdGF0ZSgtNjIuMjUpIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoOTMuOTkgODkuNzYpIHJvdGF0ZSgzOS43NSkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxMDcuNzUgODcuNTApIHJvdGF0ZSgtNjQuNTApIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTA3Ljc1IDg3LjUwKSByb3RhdGUoMzcuNTApIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTIxLjE2IDg0LjEwKSByb3RhdGUoLTY2Ljc1KSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEyMS4xNiA4NC4xMCkgcm90YXRlKDM1LjI1KSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEzNC4yMiA3OS41Nikgcm90YXRlKC02OS4wMCkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxMzQuMjIgNzkuNTYpIHJvdGF0ZSgzMy4wMCkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxNDYuOTQgNzMuODgpIHJvdGF0ZSgtNzEuMjUpIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTQ2Ljk0IDczLjg4KSByb3RhdGUoMzAuNzUpIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTU5LjMxIDY3LjA2KSByb3RhdGUoLTczLjUwKSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDE1OS4zMSA2Ny4wNikgcm90YXRlKDI4LjUwKSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDE3MS4zMyA1OS4xMCkgcm90YXRlKC03NS43NSkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxNzEuMzMgNTkuMTApIHJvdGF0ZSgyNi4yNSkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1MjAgMCkgc2NhbGUoLTEgMSkiPjxwYXRoIGQ9Ik0yMCA4NFExMTQgMTA4IDE4MyA1MCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuNiIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMzUuNDkgODcuNDMpIHJvdGF0ZSgtNTMuMjUpIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMzUuNDkgODcuNDMpIHJvdGF0ZSg0OC43NSkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1MC42NCA4OS43Mikgcm90YXRlKC01NS41MCkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1MC42NCA4OS43Mikgcm90YXRlKDQ2LjUwKSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDY1LjQ0IDkwLjg4KSByb3RhdGUoLTU3Ljc1KSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDY1LjQ0IDkwLjg4KSByb3RhdGUoNDQuMjUpIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNzkuODkgOTAuODkpIHJvdGF0ZSgtNjAuMDApIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNzkuODkgOTAuODkpIHJvdGF0ZSg0Mi4wMCkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg5My45OSA4OS43Nikgcm90YXRlKC02Mi4yNSkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSg5My45OSA4OS43Nikgcm90YXRlKDM5Ljc1KSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEwNy43NSA4Ny41MCkgcm90YXRlKC02NC41MCkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxMDcuNzUgODcuNTApIHJvdGF0ZSgzNy41MCkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxMjEuMTYgODQuMTApIHJvdGF0ZSgtNjYuNzUpIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTIxLjE2IDg0LjEwKSByb3RhdGUoMzUuMjUpIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTM0LjIyIDc5LjU2KSByb3RhdGUoLTY5LjAwKSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDEzNC4yMiA3OS41Nikgcm90YXRlKDMzLjAwKSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDE0Ni45NCA3My44OCkgcm90YXRlKC03MS4yNSkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxNDYuOTQgNzMuODgpIHJvdGF0ZSgzMC43NSkiPjxwYXRoIGQ9Ik0wIDBROSAtOCAyMyAtM1ExNCA1IDAgME0wIDBMMjAgLTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjEiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxNTkuMzEgNjcuMDYpIHJvdGF0ZSgtNzMuNTApIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTU5LjMxIDY3LjA2KSByb3RhdGUoMjguNTApIj48cGF0aCBkPSJNMCAwUTkgLTggMjMgLTNRMTQgNSAwIDBNMCAwTDIwIC0zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xIiBmaWxsPSJub25lIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48L2c+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTcxLjMzIDU5LjEwKSByb3RhdGUoLTc1Ljc1KSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDE3MS4zMyA1OS4xMCkgcm90YXRlKDI2LjI1KSI+PHBhdGggZD0iTTAgMFE5IC04IDIzIC0zUTE0IDUgMCAwTTAgMEwyMCAtMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjwvZz48dGV4dCB4PSIyNjAiIHk9IjE0NSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNlcmlmIiBmb250LXNpemU9IjIyIiBmaWxsPSIjNjA0NTI3Ij5FIFggICBMIEkgQiBSIEkgUzwvdGV4dD48dGV4dCB4PSIyNjAiIHk9IjE4MyIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1mYW1pbHk9InNlcmlmIiBmb250LXNpemU9IjI5IiBmaWxsPSIjNjA0NTI3Ij5KdW1hbiBEZWVwIEJoYXJhdGk8L3RleHQ+PC9zdmc+\")}\nhtml:root body :is(.ah-title,.hp-title)::after{content:\"\";display:inline-block;vertical-align:middle;width:.86em;height:.86em;margin-left:.34em;background:var(--pg-mark) center/contain no-repeat}\nhtml:root body .colo::before,html:root body [data-jw=essay] .jw-end::after{content:\"\";display:block;width:min(100%,260px);height:102px;margin:22px auto;background:var(--pg-seal) center/contain no-repeat}\nhtml:root body .colo .props>div,html:root body .colo-swatches{border-color:var(--pg-edge)}\nhtml:root body :is(.notfound,.pg-lost)::before{content:\"\";display:block;width:100%;aspect-ratio:3/1;background:url(\"data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI5MDAiIGhlaWdodD0iMzAwIiB2aWV3Qm94PSIwIDAgOTAwIDMwMCI+PHBhdGggZD0iTTIyIDIxMEg4NzhNNDUwIDEyVjI2N00xMjIgODVINzc4TTEyMiAxNTRINzc4IiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC43IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjQ1IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNMTc3LjAwIDU3LjAwTDE3MS40OSA1Ny42MkwxNzMuMjIgNjAuMjJMMTcwLjYyIDU4LjQ5TDE3MC4wMCA2NC4wMEwxNjkuMzggNTguNDlMMTY2Ljc4IDYwLjIyTDE2OC41MSA1Ny42MkwxNjMuMDAgNTcuMDBMMTY4LjUxIDU2LjM4TDE2Ni43OCA1My43OEwxNjkuMzggNTUuNTFMMTcwLjAwIDUwLjAwTDE3MC42MiA1NS41MUwxNzMuMjIgNTMuNzhMMTcxLjQ5IDU2LjM4WiIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuNSIgZmlsbD0iIzg1NjQzYyIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTcyNC4wMCAxMTAuMDBMNzIxLjY0IDExMC4yNkw3MjIuMzggMTExLjM4TDcyMS4yNiAxMTAuNjRMNzIxLjAwIDExMy4wMEw3MjAuNzQgMTEwLjY0TDcxOS42MiAxMTEuMzhMNzIwLjM2IDExMC4yNkw3MTguMDAgMTEwLjAwTDcyMC4zNiAxMDkuNzRMNzE5LjYyIDEwOC42Mkw3MjAuNzQgMTA5LjM2TDcyMS4wMCAxMDcuMDBMNzIxLjI2IDEwOS4zNkw3MjIuMzggMTA4LjYyTDcyMS42NCAxMDkuNzRaIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC41IiBmaWxsPSIjODU2NDNjIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNMzY4LjAwIDQ4LjAwTDM2NS42NCA0OC4yNkwzNjYuMzggNDkuMzhMMzY1LjI2IDQ4LjY0TDM2NS4wMCA1MS4wMEwzNjQuNzQgNDguNjRMMzYzLjYyIDQ5LjM4TDM2NC4zNiA0OC4yNkwzNjIuMDAgNDguMDBMMzY0LjM2IDQ3Ljc0TDM2My42MiA0Ni42MkwzNjQuNzQgNDcuMzZMMzY1LjAwIDQ1LjAwTDM2NS4yNiA0Ny4zNkwzNjYuMzggNDYuNjJMMzY1LjY0IDQ3Ljc0WiIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuNSIgZmlsbD0iIzg1NjQzYyIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTUzNC4wMCA3MS4wMEw1MjguNDkgNzEuNjJMNTMwLjIyIDc0LjIyTDUyNy42MiA3Mi40OUw1MjcuMDAgNzguMDBMNTI2LjM4IDcyLjQ5TDUyMy43OCA3NC4yMkw1MjUuNTEgNzEuNjJMNTIwLjAwIDcxLjAwTDUyNS41MSA3MC4zOEw1MjMuNzggNjcuNzhMNTI2LjM4IDY5LjUxTDUyNy4wMCA2NC4wMEw1MjcuNjIgNjkuNTFMNTMwLjIyIDY3Ljc4TDUyOC40OSA3MC4zOFoiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjUiIGZpbGw9IiM4NTY0M2MiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik02MjMuMDAgMjAuMDBMNjIwLjY0IDIwLjI2TDYyMS4zOCAyMS4zOEw2MjAuMjYgMjAuNjRMNjIwLjAwIDIzLjAwTDYxOS43NCAyMC42NEw2MTguNjIgMjEuMzhMNjE5LjM2IDIwLjI2TDYxNy4wMCAyMC4wMEw2MTkuMzYgMTkuNzRMNjE4LjYyIDE4LjYyTDYxOS43NCAxOS4zNkw2MjAuMDAgMTcuMDBMNjIwLjI2IDE5LjM2TDYyMS4zOCAxOC42Mkw2MjAuNjQgMTkuNzRaIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC41IiBmaWxsPSIjODU2NDNjIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNMjAxLjAwIDE0MC4wMEwxOTcuODUgMTQwLjM1TDE5OC44NCAxNDEuODRMMTk3LjM1IDE0MC44NUwxOTcuMDAgMTQ0LjAwTDE5Ni42NSAxNDAuODVMMTk1LjE2IDE0MS44NEwxOTYuMTUgMTQwLjM1TDE5My4wMCAxNDAuMDBMMTk2LjE1IDEzOS42NUwxOTUuMTYgMTM4LjE2TDE5Ni42NSAxMzkuMTVMMTk3LjAwIDEzNi4wMEwxOTcuMzUgMTM5LjE1TDE5OC44NCAxMzguMTZMMTk3Ljg1IDEzOS42NVoiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjUiIGZpbGw9IiM4NTY0M2MiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik02NTUuMDAgMTMxLjAwTDY1MC4yNyAxMzEuNTNMNjUxLjc2IDEzMy43Nkw2NDkuNTMgMTMyLjI3TDY0OS4wMCAxMzcuMDBMNjQ4LjQ3IDEzMi4yN0w2NDYuMjQgMTMzLjc2TDY0Ny43MyAxMzEuNTNMNjQzLjAwIDEzMS4wMEw2NDcuNzMgMTMwLjQ3TDY0Ni4yNCAxMjguMjRMNjQ4LjQ3IDEyOS43M0w2NDkuMDAgMTI1LjAwTDY0OS41MyAxMjkuNzNMNjUxLjc2IDEyOC4yNEw2NTAuMjcgMTMwLjQ3WiIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuNSIgZmlsbD0iIzg1NjQzYyIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTc3Ni4wMCA2My4wMEw3NzEuMjcgNjMuNTNMNzcyLjc2IDY1Ljc2TDc3MC41MyA2NC4yN0w3NzAuMDAgNjkuMDBMNzY5LjQ3IDY0LjI3TDc2Ny4yNCA2NS43Nkw3NjguNzMgNjMuNTNMNzY0LjAwIDYzLjAwTDc2OC43MyA2Mi40N0w3NjcuMjQgNjAuMjRMNzY5LjQ3IDYxLjczTDc3MC4wMCA1Ny4wMEw3NzAuNTMgNjEuNzNMNzcyLjc2IDYwLjI0TDc3MS4yNyA2Mi40N1oiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjUiIGZpbGw9IiM4NTY0M2MiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxjaXJjbGUgY3g9IjY4OCIgY3k9IjgzIiByPSI0MiIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOSIgZmlsbD0ibm9uZSIvPjxjaXJjbGUgY3g9IjY4OCIgY3k9IjgzIiByPSIzOCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuNyIgZmlsbD0ibm9uZSIvPjxwYXRoIGQ9Ik03NDQuMDAgODMuMDBMNjk5LjkwIDg3LjkzTDcxMy43NCAxMDguNzRMNjkyLjkzIDk0LjkwTDY4OC4wMCAxMzkuMDBMNjgzLjA3IDk0LjkwTDY2Mi4yNiAxMDguNzRMNjc2LjEwIDg3LjkzTDYzMi4wMCA4My4wMEw2NzYuMTAgNzguMDdMNjYyLjI2IDU3LjI2TDY4My4wNyA3MS4xMEw2ODguMDAgMjcuMDBMNjkyLjkzIDcxLjEwTDcxMy43NCA1Ny4yNkw2OTkuOTAgNzguMDdaIiBzdHJva2U9IiM5YTc1NDEiIHN0cm9rZS13aWR0aD0iMC41IiBmaWxsPSIjOWE3NTQxIiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48Y2lyY2xlIGN4PSI2ODgiIGN5PSI4MyIgcj0iNyIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjEiIGZpbGw9IiM5ODI5MWYiLz48cGF0aCBzdHJva2UtZGFzaGFycmF5PSI0IDciIGQ9Ik04NiAyMTVDLTIgNzEgMjQ5IDQyIDIxOSAxNjBTNDUzIDI4MCA1NjMgMTQwUzg4MCA1OSA4NDYgMjE2IiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4zIiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0zMTIgMTk4TDU5OCAxODRMNTYwIDIyMFE0NDIgMjQyIDM1MyAyMjJaTTM2MiAyMDNMNTY0IDE5NE0zODEgMjExTDU1NiAyMDNNNDIxIDE5OVYzOE01MDMgMTkyVjc0TTQyMSA0MkwzNDQgMTkzTDUwMyA3OUw1OTIgMTg5TDY1MiAxNjNNNDIyIDYyTDUwNyA5NE00MzggNDRMNTMwIDE5MSIgc3Ryb2tlPSIjNTYzODIwIiBzdHJva2Utd2lkdGg9IjIuMyIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMSIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PGcgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoNDE5IDYwKSBzY2FsZSgxKSI+PHBhdGggZD0iTTAgMFEtNzYgODUgLTE1IDEyMVEtNDggMTA5IC0xMDQgMTIwUS0xMTYgNzYgLTc2IDEyWiIgc3Ryb2tlPSIjNjg0NjIxIiBzdHJva2Utd2lkdGg9IjIiIGZpbGw9IiNmNGVjZDgiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tNSAwLjhRLTc2IDg1IC0yMS42IDExOS45MyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tMTAgMS42US03OCA4NSAtMjcuMiAxMTkuODYiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTE1IDIuNDAwMDAwMDAwMDAwMDAwNFEtODAgODUgLTMyLjggMTE5Ljc5IiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTS0yMCAzLjJRLTgyIDg1IC0zOC40IDExOS43MiIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tMjUgNC4wUS04NCA4NSAtNDQuMCAxMTkuNjUiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTMwIDQuODAwMDAwMDAwMDAwMDAxUS04NiA4NSAtNDkuNTk5OTk5OTk5OTk5OTk0IDExOS41OCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tMzUgNS42MDAwMDAwMDAwMDAwMDA1US04OCA4NSAtNTUuMTk5OTk5OTk5OTk5OTk2IDExOS41MSIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tNDAgNi40US05MCA4NSAtNjAuOCAxMTkuNDQiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTQ1IDcuMlEtOTIgODUgLTY2LjQgMTE5LjM3IiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTS01MCA4LjBRLTk0IDg1IC03Mi4wIDExOS4zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTS01NSA4LjhRLTk2IDg1IC03Ny42IDExOS4yMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tNjAgOS42MDAwMDAwMDAwMDAwMDFRLTk4IDg1IC04My4xOTk5OTk5OTk5OTk5OSAxMTkuMTYiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTY1IDEwLjRRLTEwMCA4NSAtODguOCAxMTkuMDkiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTcwIDExLjIwMDAwMDAwMDAwMDAwMVEtMTAyIDg1IC05NC4zOTk5OTk5OTk5OTk5OSAxMTkuMDIiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTc1IDEyLjBRLTEwNCA4NSAtMTAwLjAgMTE4Ljk1IiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxnIHRyYW5zZm9ybT0idHJhbnNsYXRlKDUwMiA5MCkgc2NhbGUoMC43MikiPjxwYXRoIGQ9Ik0wIDBRLTc2IDg1IC0xNSAxMjFRLTQ4IDEwOSAtMTA0IDEyMFEtMTE2IDc2IC03NiAxMloiIHN0cm9rZT0iIzY4NDYyMSIgc3Ryb2tlLXdpZHRoPSIyIiBmaWxsPSIjZjRlY2Q4IiBvcGFjaXR5PSIxIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTUgMC44US03NiA4NSAtMjEuNiAxMTkuOTMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTEwIDEuNlEtNzggODUgLTI3LjIgMTE5Ljg2IiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTS0xNSAyLjQwMDAwMDAwMDAwMDAwMDRRLTgwIDg1IC0zMi44IDExOS43OSIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tMjAgMy4yUS04MiA4NSAtMzguNCAxMTkuNzIiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTI1IDQuMFEtODQgODUgLTQ0LjAgMTE5LjY1IiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTS0zMCA0LjgwMDAwMDAwMDAwMDAwMVEtODYgODUgLTQ5LjU5OTk5OTk5OTk5OTk5NCAxMTkuNTgiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTM1IDUuNjAwMDAwMDAwMDAwMDAwNVEtODggODUgLTU1LjE5OTk5OTk5OTk5OTk5NiAxMTkuNTEiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTQwIDYuNFEtOTAgODUgLTYwLjggMTE5LjQ0IiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTS00NSA3LjJRLTkyIDg1IC02Ni40IDExOS4zNyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tNTAgOC4wUS05NCA4NSAtNzIuMCAxMTkuMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tNTUgOC44US05NiA4NSAtNzcuNiAxMTkuMjMiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTYwIDkuNjAwMDAwMDAwMDAwMDAxUS05OCA4NSAtODMuMTk5OTk5OTk5OTk5OTkgMTE5LjE2IiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTS02NSAxMC40US0xMDAgODUgLTg4LjggMTE5LjA5IiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTS03MCAxMS4yMDAwMDAwMDAwMDAwMDFRLTEwMiA4NSAtOTQuMzk5OTk5OTk5OTk5OTkgMTE5LjAyIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTS03NSAxMi4wUS0xMDQgODUgLTEwMC4wIDExOC45NSIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvZz48ZyB0cmFuc2Zvcm09InRyYW5zbGF0ZSgzNjIgMTA0KSBzY2FsZSgwLjU4KSI+PHBhdGggZD0iTTAgMFEtNzYgODUgLTE1IDEyMVEtNDggMTA5IC0xMDQgMTIwUS0xMTYgNzYgLTc2IDEyWiIgc3Ryb2tlPSIjNjg0NjIxIiBzdHJva2Utd2lkdGg9IjIiIGZpbGw9IiNmNGVjZDgiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tNSAwLjhRLTc2IDg1IC0yMS42IDExOS45MyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tMTAgMS42US03OCA4NSAtMjcuMiAxMTkuODYiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTE1IDIuNDAwMDAwMDAwMDAwMDAwNFEtODAgODUgLTMyLjggMTE5Ljc5IiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTS0yMCAzLjJRLTgyIDg1IC0zOC40IDExOS43MiIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tMjUgNC4wUS04NCA4NSAtNDQuMCAxMTkuNjUiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTMwIDQuODAwMDAwMDAwMDAwMDAxUS04NiA4NSAtNDkuNTk5OTk5OTk5OTk5OTk0IDExOS41OCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tMzUgNS42MDAwMDAwMDAwMDAwMDA1US04OCA4NSAtNTUuMTk5OTk5OTk5OTk5OTk2IDExOS41MSIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tNDAgNi40US05MCA4NSAtNjAuOCAxMTkuNDQiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTQ1IDcuMlEtOTIgODUgLTY2LjQgMTE5LjM3IiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTS01MCA4LjBRLTk0IDg1IC03Mi4wIDExOS4zIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTS01NSA4LjhRLTk2IDg1IC03Ny42IDExOS4yMyIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjAuOTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNjYiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0tNjAgOS42MDAwMDAwMDAwMDAwMDFRLTk4IDg1IC04My4xOTk5OTk5OTk5OTk5OSAxMTkuMTYiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTY1IDEwLjRRLTEwMCA4NSAtODguOCAxMTkuMDkiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTcwIDExLjIwMDAwMDAwMDAwMDAwMVEtMTAyIDg1IC05NC4zOTk5OTk5OTk5OTk5OSAxMTkuMDIiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIwLjk1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjY2IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNLTc1IDEyLjBRLTEwNCA4NSAtMTAwLjAgMTE4Ljk1IiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMC45NSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC42NiIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PC9nPjxwYXRoIGQ9Ik00MjIgMzlRNDY1IDEyIDQ4OSAzMVE0NjAgMjYgNDIyIDUxWiIgc3Ryb2tlPSIjOTgyOTFmIiBzdHJva2Utd2lkdGg9IjEiIGZpbGw9IiM5ODI5MWYiIG9wYWNpdHk9IjEiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik01NCAyMjNxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0xNDcgMjI0cTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNMjM1IDIyMnExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTMxMyAyMjFxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0zNjEgMjIwcTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNDU4IDIyMnExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTUzOCAyMjNxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik02MTQgMjIxcTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNjg4IDIyMnExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTc1MyAyMjNxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik01MiAyMjlxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0xMzEgMjI3cTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNMjEyIDIzMHExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTMwOCAyMjdxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0zODIgMjI4cTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNDU2IDIzMXExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTUyMiAyMjdxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik01OTAgMjMwcTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNjc5IDIzMXExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTc0MiAyMzBxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik02MiAyMzRxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0xNDUgMjM4cTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNMjE0IDIzNHExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTI4OCAyMzVxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0zNzkgMjM4cTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNDM1IDIzOHExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTUzNyAyMzhxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik01OTcgMjM1cTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNjY0IDIzOHExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTc0NiAyMzZxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik03OCAyNDRxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0xMzIgMjQxcTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNMjMzIDI0NXExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTMxMyAyNDNxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0zNjcgMjQzcTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNDU5IDI0NXExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTUzMSAyNDVxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik01ODkgMjQ0cTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNjkwIDI0MnExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTczNiAyNDVxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik01NyAyNDlxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0xNTcgMjQ4cTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNMjM0IDI1MnExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTI4MSAyNTJxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0zNjEgMjUxcTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNDU5IDI0OHExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTUxNiAyNDlxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik02MDEgMjUxcTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNjg4IDI1MnExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTc2MiAyNDlxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik02NCAyNTlxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0xNDYgMjU1cTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNMjI5IDI1OHExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTMwMSAyNTlxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0zNTYgMjU1cTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNDM3IDI1OXExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTUzNyAyNTlxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik02MDAgMjU5cTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNjg1IDI1NnExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTc1MCAyNTVxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik03NyAyNjZxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0xNTMgMjYycTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNMjM2IDI2NnExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTI4NCAyNjNxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik0zODEgMjYzcTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNDM4IDI2NHExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTUxNiAyNjNxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjxwYXRoIGQ9Ik02MDYgMjYycTE0IC02IDMzIC0xdDM1IDAiIHN0cm9rZT0iIzg1NjQzYyIgc3Ryb2tlLXdpZHRoPSIxLjE1IiBmaWxsPSJub25lIiBvcGFjaXR5PSIwLjc0IiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBzdHJva2UtbGluZWNhcD0icm91bmQiLz48cGF0aCBkPSJNNjY4IDI2NnExNCAtNiAzMyAtMXQzNSAwIiBzdHJva2U9IiM4NTY0M2MiIHN0cm9rZS13aWR0aD0iMS4xNSIgZmlsbD0ibm9uZSIgb3BhY2l0eT0iMC43NCIgc3Ryb2tlLWxpbmVqb2luPSJyb3VuZCIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PHBhdGggZD0iTTc1MSAyNjVxMTQgLTYgMzMgLTF0MzUgMCIgc3Ryb2tlPSIjODU2NDNjIiBzdHJva2Utd2lkdGg9IjEuMTUiIGZpbGw9Im5vbmUiIG9wYWNpdHk9IjAuNzQiIHN0cm9rZS1saW5lam9pbj0icm91bmQiIHN0cm9rZS1saW5lY2FwPSJyb3VuZCIvPjwvc3ZnPg==\") center/contain no-repeat}\nhtml:root body .notfound .notfound-art{display:none}\nhtml:root body.jr-reading .jh-page>.jh-bar,html:root body.jr-reading .jh-bar{border-bottom-color:var(--pg-red)!important}\nhtml:root body .jh-page :is(.jh-icon,.jh-trail a,.jh-meta button):is(:hover,:focus-visible,[aria-expanded=true]){color:var(--pg-red)!important}\nhtml:root body .jh-page .jh-trail [aria-current=page],html:root body .jh-page .jh-trail :last-child{color:var(--pg-red)}\nhtml:root body :is(.pa-left,.pa-right,.sidebar,.note-side,.note-left,.topbar) :is(.is-current,.is-active,[aria-current=page]){box-shadow:inset 2px 0 var(--pg-red)}\nhtml:root body .jh-page .footnotes :target,html:root body .jh-page :is(.fn-flash,mark:not([class])){background-color:#e5bb694f}\nhtml:root body :is(.sidebar,.topbar,.jd5,.linkpeek,.jw-dialog,.dn-book,.jr-settings,.jr-outline,.jn-callout) a:hover{color:var(--pg-red)}\nhtml:root body .note-main .jh-bar .jh-trail a:hover{color:var(--pg-red)!important}\nhtml:root body :is(.page,.view,.jh-page) :is(.images img,.photo img):focus-visible{outline:2px solid var(--pg-red)}\n@media(max-width:700px){\n html:root body:not(.home-video,.home-photo,.home-color){background-attachment:scroll!important}\n html:root body.jr-reading .note-layout>.note-main.jh-page,html:root body.jr-reading[data-page=post] main#app>.view:has(.article.jh-page){background:var(--grain) 0 0/215px 215px repeat,linear-gradient(90deg,#f6efdc,#faf6ec 30%,#faf6ec 70%,#f6efdc)!important;box-shadow:inset 0 0 0 2px #f8f1e1,inset 0 0 0 3px #85643c38!important}\n}\n@media(prefers-reduced-motion:no-preference){\n html:root body:not(.is-editor) :is(.jh-bar,.jw-tools,.jd5,.pa-tl,.sidebar,.hp-nav,.note-contents,.jr-settings,.jn-callout) :is(button,a,summary){transition-property:color,background-color,box-shadow,text-decoration-color;transition-duration:150ms}\n html:root body #app>.view:not(:has(.jh-page)),html:root body .note-layout>.note-main{animation:pg-fade .22s ease-out}\n}\n@keyframes pg-fade{from{opacity:.66}to{opacity:1}}\n}\n@media print{\n html:root body{background:white!important;color:#25180e!important;overflow:visible!important}\n html:root body :is(.pa-left,.pa-right,.sidebar,.note-left,.note-side,.jh-icons,.jw-tools,.jr-controls,.p1-drop,.theme-toggle,.share,.comments,#jn-hybrid){display:none!important}\n html:root body #app,html:root body #app>.view,html:root body .note-layout,html:root body .note-layout>.note-main{display:block!important;overflow:visible!important;height:auto!important;max-height:none!important;width:auto!important;margin:0!important;box-shadow:none!important;background:none!important}\n html:root body :is(pre,figure,blockquote,.jn-callout,tr){break-inside:avoid}\n html:root body :is(h1,h2,h3,h4){break-after:avoid}\n}\n";
 function sync(){
  const theme=root.getAttribute('data-theme');
  const dark=theme?theme==='dark':system.matches;
  const editor=body.classList.contains('is-editor')||body.dataset.page==='edit'||body.dataset.page==='editor';
  const media=dark||editor?'not all':'all';
  if(sheet.media!==media)sheet.media=media;
 }
 sync();document.head.append(sheet);
 const watcher=new MutationObserver(sync);
 watcher.observe(root,{attributes:true,attributeFilter:['data-theme']});
 watcher.observe(body,{attributes:true,attributeFilter:['class','data-page']});
 system.addEventListener('change',sync);
})();
// Group 4.1 — only pass public index entries into this resolver.
function j41URL(raw,base){
 if(!raw||raw.startsWith('#'))return;
 try{
  const u=new URL(raw,base);
  if(u.username||u.password||u.search||!/^https?:$/.test(u.protocol)||u.port)return;
  const p=decodeURIComponent(u.pathname);
  if(u.hostname==='notes.jeffnet.blog'){
   const legacy=p==='/'&&u.hash.match(/^#\/?([\w-]+)$/);
   if(legacy&&!legacy[1].startsWith('folder-'))return {kind:'note',id:legacy[1],hash:''};
   const n=p.match(/^\/(?:n\/([\w-]+)\.md|([\w-]+)(?:\.html)?\/?)$/);
   if(n&&!/^(edit|private|index|404)$/i.test(n[1]||n[2]))return {kind:'note',id:n[1]||n[2],hash:u.hash};
  }
  if(u.hostname==='jeffnet.blog'||u.hostname==='www.jeffnet.blog'||u.hostname==='notes.jeffnet.blog'){
   const m=p.match(/^\/posts\/([\p{L}\p{N}_.-]+?)(?:\.html|\/)?$/u);
   if(m)return {kind:'post',id:m[1],hash:u.hash};
  }
 }catch{}
}
function j41Find(rows,raw,kind){
 const norm=s=>String(s||'').trim().normalize('NFC').toLowerCase();
 const name=norm(raw).replace(/\.md$/,'');
 const pool=rows.filter(x=>!kind||x.kind===kind);
 let hits=pool.filter(x=>x.id===raw);
 if(!hits.length)hits=pool.filter(x=>norm(x.id)===name);
 if(!hits.length){
  const parts=name.split('/'),title=parts.pop(),folder=parts.join('/');
  hits=pool.filter(x=>{
   const dir=norm(x.folder||(x.path||[]).join('/'));
   const aliases=Array.isArray(x.aliases)?x.aliases:String(x.aliases||'').split(',');
   return (!folder||dir===folder||dir.endsWith('/'+folder))&&[x.title,...aliases].some(n=>norm(n)===title);
  });
 }
 return hits.length===1?hits[0]:hits.length?false:null;
}
function j41Links(root,rows,complete=true){
 function apply(node){
  if(node.closest('pre,code,.comments,.share,.jb,.jr-controls,.jw-tools,.see-also,.post-links,.jw-related'))return;
  const d=node.dataset,raw=node.getAttribute('href')||'',label=node.textContent.trim();
  const wiki=d.j41Target,kind=wiki?.match(/^(note|post):/i)?.[1].toLowerCase();
  const value=wiki?.replace(/^(note|post):/i,'').trim();
  const route=wiki?(/^https?:\/\/|^\//i.test(value)?j41URL(value,location.href):null):j41URL(raw,location.href);
  let item=route?j41Find(rows,route.id,route.kind):wiki?j41Find(rows,value,kind):null;
  if(item===false){
   if(complete&&wiki&&node.tagName==='A'){
    const span=document.createElement('span');span.className='wiki-missing wiki-ambiguous';span.title='Ambiguous link. Specify a folder or ID.';span.textContent=d.j41Label||wiki;node.replaceWith(span);
   }
   return;
  }
  if(!item)return;
  if(!complete&&wiki&&kind!=='note'&&!route&&node.tagName!=='A')return;
  const hash=d.j41Hash||route?.hash||'';
  const href=(item.kind==='post'?'https://jeffnet.blog/posts/'+encodeURIComponent(item.id)+'.html':'https://notes.jeffnet.blog/'+encodeURIComponent(item.id))+hash;
  const a=node.tagName==='A'?node:document.createElement('a');
  if(a!==node){Object.assign(a.dataset,d);a.textContent=label;node.replaceWith(a)}
  a.href=href;a.classList.remove('link-out','wiki-missing');a.classList.add('link-in');
  if(a.target==='_blank')a.removeAttribute('target');
  if(item.kind==='note')a.dataset.note=item.id;
  const auto=wiki?!d.j41Label:!d.j41Label&&(d.lazy||label===raw||label===route?.id||(item.kind==='note'&&(label==='note'||label.startsWith('note › ')))||label===route?.id+' › '+d.heading);
  const heading=d.j41Heading||d.heading||(label.startsWith('note › ')?label.slice(7):'');
  if(auto&&!a.children.length)a.textContent=(item.title||item.id)+(heading?' › '+heading:'');
 }
 const scan=box=>box.querySelectorAll('a[href],[data-j41-target]').forEach(apply);
 scan(root);
 if(!complete)return;
 const observer=new MutationObserver(changes=>{
  for(const change of changes)for(const child of change.addedNodes){
   if(child.nodeType===1&&child.matches('.embed-body,.embed-body *')){if(child.matches('a[href],[data-j41-target]'))apply(child);scan(child)}
  }
 });
 observer.observe(root,{childList:true,subtree:true});
}
function jdOffer(a,key,items){
 if(!a?.isConnected)return;
 a.jdItems={key,items};a.dispatchEvent(new Event('jd-ready'));
}
;(function jeffnetReading(){
'use strict';
const doc=document,body=doc.body,root=doc.documentElement;
const sites=['https://notes.jeffnet.blog','https://jeffnet.blog'];
const framed=window!==window.top;
const small=matchMedia('(max-width: 850px)');
const el=(tag,cls='',text='')=>{const node=doc.createElement(tag);node.className=cls;node.textContent=text;return node};
function button(label,fn){
 const b=el('button','jr-btn',label);b.type='button';b.onclick=fn;return b;
}
function read(key){try{return localStorage.getItem('jr2:'+key)}catch{return null}}
function save(key,val){try{localStorage.setItem('jr2:'+key,String(val))}catch{}}
function target(raw){
 try{
  const u=new URL(raw,location.href);
  if(u.username||u.password||u.search)return;
  if(u.origin===sites[0]){
   const legacy=u.pathname==='/'&&u.hash.match(/^#\/?([\w-]+)$/);
   if(legacy){u.pathname='/'+legacy[1];u.hash=''}
   if(!/^\/[\w-]+\/?$/.test(u.pathname)||/^\/(?:edit|private|index|404)\/?$/i.test(u.pathname))return;
  }else if(u.origin!==sites[1]||!/^\/posts\/[\w.-]+\.html$/.test(u.pathname))return;
  return u.href;
 }catch{}
}
function foldRange(head){
 const siblings=[];
 for(let n=head.nextElementSibling;n;n=n.nextElementSibling){
  if((/^H[1-6]$/.test(n.tagName)&&n.tagName<=head.tagName)||n.matches('.share,.comments,.footnotes,.relations,.jr-end'))break;
  siblings.push(n);
 }
 return siblings;
}
const style=el('style');
style.textContent=`
.jr-controls,.jr-btn,.jr-settings,.jr-outline,.jr-stack,.jr-context{font:13px/1.5 Inter,system-ui,sans-serif;letter-spacing:normal;color:var(--muted)}
.jr-controls{display:flex;flex-wrap:wrap;align-items:center;gap:6px 14px;margin:10px 0 22px}
.jr-btn{cursor:pointer;background:transparent;border:0;padding:4px 0;min-height:30px;text-align:left}
.jr-btn:is(:hover,:focus-visible,[aria-pressed=true],[aria-current=true]){color:var(--text);text-decoration:underline;text-decoration-color:#87b094;text-underline-offset:4px}
.jr-settings,.jr-outline{background:var(--bg);color:var(--text);border:1px solid #8885;padding:16px;border-radius:7px;box-shadow:0 8px 28px #0002;position:fixed;inset:12vh 4vw auto auto;margin:0;width:min(315px,92vw);box-sizing:border-box;max-height:72dvh;overflow:auto;z-index:9000}
.jr-settings[hidden],.jr-outline[hidden],.jr-settings button[hidden]{display:none!important}.jr-settings label{display:flex;justify-content:space-between;align-items:center;margin:14px 0;gap:8px}
.jr-settings input{accent-color:#71927b;max-width:45%;padding:0}
.jr-settings .jr-btn,.jr-outline .jr-btn{display:block;width:100%;padding:6px;overflow-wrap:anywhere}
.jr-outline [aria-current=true]{background:#87b09422;border-inline-start:2px solid #87b094}
.jr-fold{margin-right:8px!important;font:16px/1 system-ui!important;color:var(--muted)!important;vertical-align:middle;width:16px}
.jr-fold:before{content:'⌄'}.jr-fold[aria-expanded=false]:before{content:'›'}
.jr-meter{position:fixed;inset:0 0 auto;height:2px;background:#87b094;transform-origin:left;pointer-events:none;z-index:5000}
body.jr-reading .read-progress,.jr-folded{display:none!important}
body.jr-reading :is(.article,.note-main){max-width:var(--jr-width,100%);margin-inline:auto;min-width:0;overflow-wrap:anywhere}
body.jr-custom :is(.article,.note-main) :is(p:not(.meta,.crumbs),li,blockquote){font-size:var(--jr-size);line-height:var(--jr-spacing)}
.jr-context{display:block;margin:4px 0 14px;overflow-wrap:anywhere}
.jr-clean :is(.note-left,.note-side,.pa-left,.pa-right,.comments,.share,.pa-crumbs,.sidebar,.back-link,.theme-toggle,.post-graph,.post-links){display:none!important}
.jr-clean .note-layout,body.jr-clean.post-app main#app{display:block!important}
body.jr-clean.post-app main#app>.view{max-width:var(--jr-width,720px)!important;margin:0 auto!important;height:100dvh!important;padding:32px 20px!important;box-sizing:border-box}
body.jr-clean.has-side main{max-width:none!important}body.jr-clean .note-main{max-width:var(--jr-width,720px)!important}
body.jr-reading :is(.article,.note-main) .jn-sidenote{box-sizing:border-box;float:none;clear:none;width:auto;max-width:100%;min-width:0;position:static;margin:1.15rem 0;padding:.65rem .9rem;font:14px/1.55 Inter,system-ui,sans-serif;letter-spacing:normal;overflow-wrap:anywhere;border:0;border-left:2px solid #87b094}
body.jr-reading .jn-sidenote :is(p,li){font:inherit!important;letter-spacing:normal;margin:.45em 0!important}
body.jr-reading .jn-sidenote>:last-child{margin-bottom:0!important}
body.jr-reading .jn-sidenote summary{cursor:pointer;line-height:1.45;margin:0}
body.jr-reading .jn-sidenote :is(pre,table,img){max-width:100%;overflow:auto}
body.jr-reading .jn-sidenote table{display:block}
body.jr-reading .jn-sidenote .jw-initial:first-letter{float:none;font:inherit}
body.jr-reading :is(.article,.note-main)>.jr-end{clear:right}
@media(min-width:851px){
 body.jr-reading :is(.article,.note-main).jr-rail{display:flow-root}
 body.jr-reading :is(.article,.note-main).jr-rail>details.jn-sidenote{float:right;clear:right;width:var(--jr-rail-width);margin:0 calc(-1 * var(--jr-rail-width) - 24px) 1.25rem 24px}
}
@media(min-width:1300px){
 body.jr-clean.post-app main#app>.view{max-width:none!important;padding-inline:max(24px,calc((100% - var(--jr-width,720px)) / 2))!important}
}
body.jr-reading :is(.article,.note-main)>p:not(.meta,.crumbs,.aside,.linkrow){margin-block:1em}
body.jr-reading :is(.article,.note-main)[data-jw=poetry]>p:not(.meta,.crumbs){margin-block:1.65em}
body.jr-reading :is(.article,.note-main)>:is(h2,h3,h4){margin-block:1.65em .55em}
body.jr-reading :is(.article,.note-main)>:is(h2,h3,h4)+p{margin-top:0}
body.jr-reading .jn-sidenote :is(h2,h3,h4){font:600 1em/1.45 system-ui;margin:.65em 0}
@media print{body.jr-reading :is(.article,.note-main).jr-rail>details.jn-sidenote{float:none;width:auto;margin:1rem 0}}
.jd5{box-sizing:border-box;color:var(--text,#292922);background:var(--bg,#f6f3eb);width:min(740px,94vw);max-height:87dvh;padding:22px 26px;border:1px solid #8885;border-radius:10px;overflow:auto;overscroll-behavior:contain;font:15px/1.55 Inter,system-ui,sans-serif;letter-spacing:normal;overflow-wrap:anywhere}
.jd5::backdrop{background:#10120fc2}
.jd5 *{box-sizing:border-box}
.jd5 .jd-row{display:flex;align-items:center;gap:6px 14px;flex-wrap:wrap;margin:5px 0}
.jd5 nav.jd-row{border-bottom:1px solid #8885;margin:12px 0 18px;padding-bottom:9px}
.jd5 strong,.jd5 .jd-card a{font:normal 1.28rem/1.32 Georgia,serif;margin-right:auto}
.jd5>.jd-row:first-child strong{font-size:1.7rem}
.jd5 button,.jd5 small{font:13px/1.5 system-ui,sans-serif;color:var(--muted,#73756b);letter-spacing:normal}
.jd5 button{background:none;cursor:pointer;padding:5px 0;border:0;text-align:left}
.jd5 a,.jd5 button:hover,.jd5 button[aria-pressed=true]{color:inherit;text-decoration:underline;text-underline-offset:4px;text-decoration-color:#87b094}
.jd5 :focus-visible{outline:2px solid #87b094;outline-offset:3px}
.jd5 .jd-card{display:flow-root;border-top:1px solid #8884;margin-top:15px;padding-top:15px}
.jd5 .jd-card img{width:92px;height:78px;float:right;object-fit:cover;border-radius:4px;margin:5px 0 8px 14px}
.jd5 p,.jd5 blockquote{font:15px/1.6 Georgia,serif;margin:6px 0;letter-spacing:normal}
.jd5 blockquote{border-left:2px solid #87b094;padding-left:12px}
.jd5 .jd-plot{position:relative;width:100%;aspect-ratio:600/320;background:#879b870b;margin:10px 0}
.jd5 svg{position:absolute;inset:0;width:100%;height:100%;opacity:.45}
.jd5 button.jd-node{position:absolute;transform:translate(-50%,-50%);width:29%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;border:1px solid #8886;text-align:center;padding:7px;background:var(--bg,#f6f3eb);color:inherit;border-radius:6px}
.jd5 button.jd-center{background:#abc6aa;color:#192a1b}
@media(max-width:600px){.jd5{padding:14px}.jd5 .jd-plot{aspect-ratio:auto;height:265px}.jd5 .jd-card img{width:65px;height:65px}.jd5 button.jd-node{font-size:12px;padding:6px 3px}.jd5 .jd-row{gap:4px 10px}}
/* Group 6 · article typography and compact reading tools */
body.jr-reading :is(.article,.note-main)>.jw-tools{
 display:flex;flex-wrap:wrap;align-items:center;gap:3px 14px;margin:7px 0 19px;font:13px/1.5 Inter,system-ui,sans-serif}
body.jr-reading .jw-tools>.jr-controls{display:contents}
body.jr-reading .jw-tools>.jr-controls+.jw-button{margin-inline-start:auto}
body.jr-reading .jw-tools>.jw-info[hidden]{display:none}
body.jr-reading .jw-tools :is(.jr-btn,.jw-button){min-height:34px;transition:color .14s ease;text-underline-offset:4px}
body.jr-reading :is(.article,.note-main)>:is(p,li):not(.meta,.crumbs,.aside,.linkrow){text-wrap:pretty}
body.jr-reading :is(.crumbs,.pa-crumbs){font:12px/1.6 var(--font-mono,monospace);margin:0 0 14px;letter-spacing:.01em}
body.jr-reading :is(.pa-tl,.note-contents) ol{border-inline-start:1px solid var(--border);padding-inline-start:12px}
body.jr-reading :is(.pa-tl,.note-contents) li:is(.is-active,:has(>a[aria-current="location"])){
 color:var(--text);position:relative}
body.jr-reading :is(.pa-tl,.note-contents) li:is(.is-active,:has(>a[aria-current="location"]))::before{
 content:"";position:absolute;left:-13px;top:3px;bottom:3px;width:2px;background:var(--accent,#87b094)}
body.jr-reading :is(.pa-tl,.note-contents,.side-library,.pa-library) a[aria-current]{color:var(--text);font-weight:500}
body.jr-reading .j6-section{display:flex;justify-content:space-between;align-items:center;width:100%;font:inherit;letter-spacing:inherit;color:inherit;text-transform:inherit;background:none;border:0;cursor:pointer;padding:2px 0}
.j6-section::after{content:"⌄";font:16px/1 system-ui}.j6-section[aria-expanded=false]::after{content:"›"}
body.jr-reading .j6-folded>h2~*{display:none!important}
body.jr-reading :is(.pa-library,.side-library) summary{cursor:pointer}
body.jr-reading :is(.pa-library,.side-library) li.is-current>a{color:var(--text);font-style:italic}
body.jr-reading :is(.article,.note-main) img[data-j6]{height:auto;max-width:100%}
@media(max-width:700px){
 body.jr-reading :is(.article,.note-main)>.jw-tools{gap:2px 14px}
 body.jr-reading .jw-tools>.jr-controls{display:flex;width:100%;margin:0;gap:0 14px}
 body.jr-reading .jw-tools>.jr-controls+.jw-button{margin-inline-start:0}
 body.jr-reading .jw-tools :is(.jr-btn,.jw-button){min-height:40px}
 body.jr-reading :is(.article,.note-main)>.meta[data-count]::after{margin-inline-start:0}
 body.jr-reading .j6-section{min-height:42px}
}
@media(prefers-reduced-motion:reduce){body.jr-reading *,body.jr-reading{scroll-behavior:auto!important;transition:none!important}}
@media print{.jr-reading .jw-tools>.jr-controls{display:none!important}}
html[data-pg] body.jr-reading article.article>.jw-tools:not(:has(+hr))::after{
 content:"";flex:0 0 100%;height:22px;margin:10px 0 4px;pointer-events:none;
 background:var(--muted,currentColor);opacity:.78;
 --j6-line:linear-gradient(#0006,#0006);
 --j6-divider:var(--j6-line) left center / calc(50% - 25px) 1px no-repeat,var(--pg-orn,none) center center / 22px 22px no-repeat,var(--j6-line) right center / calc(50% - 25px) 1px no-repeat;
 -webkit-mask:var(--j6-divider);mask:var(--j6-divider)}
body.jr-reading article.article>.jw-tools+:is(h2,h3,h4){margin-top:16px!important}

.j7-trail{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;padding:16px 0;border-block:1px solid var(--border);margin:32px 0;font:14px/1.5 system-ui}
.j7-stage{color:var(--accent,#779c80)}
.jd5 .j7-plot circle:focus,.jd5 .j7-plot circle:hover{stroke:currentColor;stroke-width:3}
.jd5 .j7-plot+small{display:block;margin:8px 0}
.jd5 .j7-plot svg{max-height:44vh}
.jr-stack{position:fixed;inset:0 0 0 auto;width:var(--jr-panel);background:var(--bg);border-left:1px solid #8886;display:flex;flex-direction:column;z-index:7000;box-shadow:-5px 0 20px #0001}
.jr-stack iframe{border:0;flex:1;width:100%;min-height:0;color-scheme:normal}
.jr-stack[hidden],.jr-stack iframe[hidden]{display:none!important}
.jr-bar,.jr-tabs{display:flex;align-items:center;gap:14px;padding:6px 16px;border-bottom:1px solid #8884;overflow-x:auto;white-space:nowrap;flex:none}
.jr-bar a{margin-right:auto;color:inherit}
.jr-tabs button{max-width:200px;text-overflow:ellipsis;overflow:hidden;flex:none}
.jr-grip{position:absolute;inset:0 auto 0 -6px;width:12px;cursor:ew-resize;touch-action:none}
body.jr-drag iframe{pointer-events:none}
@media(min-width:851px){body.jr-split{margin-right:var(--jr-panel)!important;width:auto!important}
.jr-split .note-layout,.jr-split.post-app main#app{display:block!important}
.jr-split :is(.pa-left,.pa-right,.note-left,.note-side){display:none!important}
.jr-split.post-app main#app>.view{margin-inline:auto!important;max-width:760px!important}}
@media(max-width:850px){.jr-stack{width:100%;top:6dvh;border-radius:14px 14px 0 0;box-shadow:0 -20px 100px #0004}.jr-grip{display:none}.jr-btn{min-height:38px}.jr-split{overflow:hidden!important}}
@media print{.jr-controls,.jr-stack,.jr-fold,.jr-meter,.jr-settings,.jr-outline{display:none!important}.jr-folded{display:revert!important}}
/* JEFFNET P0. The same sheet is embedded in each public reader. */
body.jr-reading {
 --p0-serif:"Newsreader",Georgia,"Noto Serif",serif;
 --p0-sans:"Inter",system-ui,-apple-system,"Segoe UI",sans-serif;
 --p0-mono:"IBM Plex Mono",ui-monospace,monospace;
 --p0-xs:4px;--p0-sm:8px;--p0-md:16px;--p0-lg:24px;--p0-xl:32px;
 --p0-fast:120ms;--p0-normal:200ms;--p0-slow:300ms;--p0-ease:cubic-bezier(.2,.8,.2,1);
 --p0-pad:var(--p0-xl);--p0-width:720px;--p0-title:48px;
 --p0-size:1.1rem;--p0-leading:1.7;--p0-stack:1.87rem;
 --p0-frame:var(--p0-width);
}
body.jr-reading.jr-custom{
 --p0-size:var(--jr-size,1.1rem);--p0-leading:var(--jr-spacing,1.7);
 --p0-frame:calc(var(--jr-width,654px) + 66px)
}
@media screen {
 body.jr-reading main:has(.note-layout>.jh-page){
  width:100%;max-width:none;margin:0 auto;padding:40px 0 64px;border:0;background:none;box-shadow:none
 }
 body.jr-reading .note-layout>.note-main.jh-page::before{content:none}
 body.jr-reading .note-layout>.note-main.jh-page,
 body.jr-reading[data-page=post] main#app>.view:has(.article.jh-page){
  box-sizing:border-box;width:100%;min-width:0;max-width:var(--p0-frame);padding:8px var(--p0-pad) 32px;
  margin-inline:auto;border:1px solid var(--border);border-radius:0;
  background:var(--grain,none),var(--card-tint,transparent);background-size:220px 220px,auto;box-shadow:none
 }
 body.jr-reading .note-layout>.note-main.jh-page{position:relative;isolation:isolate}
 body.jr-reading main#app>.view>.article.jh-page{width:100%;max-width:none;padding:0;margin:0}
 body.jr-reading .view:has(.jh-page){letter-spacing:normal;word-spacing:normal}
 body.jr-reading:not(.post-app)[data-page=post] main#app>.view:has(.jh-page){margin-block:0 40px}
 body.jr-reading.jr-split.post-app main#app>.view:has(.jh-page){max-width:var(--p0-frame)!important}
 body.jr-reading.jr-clean .note-layout>.note-main.jh-page{max-width:var(--p0-frame)!important}
 body.jr-reading.jr-clean.post-app main#app>.view:has(.jh-page){padding-inline:max(12px,calc((100% - var(--jr-width,654px)) / 2))!important}
}
@media screen and (min-width:1100px){
 body.jr-reading:not(.jr-clean,.jr-split) .note-layout:has(>.jh-page),
 body.jr-reading.post-app:not(.jr-clean,.jr-split) main#app:has(.jh-page){
  display:grid;grid-template-columns:minmax(0,320px) min(var(--p0-frame),calc(100% - 370px)) minmax(0,320px);
  column-gap:5px;justify-content:center;align-items:start;max-width:none;padding:0;margin:0 auto
 }
 body.jr-reading.post-app:not(.jr-clean) main#app>.view:has(.jh-page){margin-block:40px 16px;height:calc(100dvh - 56px)}
 body.jr-reading .note-layout>.jh-page{grid-area:1/2;align-self:start}
 body.jr-reading :is(.pa-left,.pa-right,.note-left,.note-side){
  box-sizing:border-box;width:100%;max-width:320px;min-width:0;padding-inline:clamp(12px,calc(10vw - 98px),32px);
  overflow-wrap:anywhere;background:none;border:none;box-shadow:none
 }
 body.jr-reading.post-app :is(.pa-left,.pa-right){padding-top:96px}
 body.jr-reading .note-layout>:is(.note-left,.note-side){position:sticky;top:56px;padding-top:56px;max-height:calc(100dvh - 72px)}
 body.jr-reading .note-layout>.note-left{grid-area:1/1}
 body.jr-reading .note-layout>.note-side{grid-area:1/3}
}
@media screen and (max-width:1099px){
 body.jr-reading[data-page=post] main#app:has(.article.jh-page){padding-inline:0;padding-top:40px}
 body.jr-reading .note-layout:has(>.jh-page){display:flex;flex-direction:column;align-items:center;gap:0}
 body.jr-reading .note-layout>:is(.note-left,.note-side){width:100%;max-width:var(--p0-frame);padding-inline:var(--p0-pad);position:static}
}
@media screen and (max-width:800px){
 body.jr-reading{--p0-pad:12px;--p0-title:clamp(32px,7vw,48px)}
 body.jr-reading main:has(.note-layout>.jh-page){padding-top:0}
 body.jr-reading .note-layout>.note-main.jh-page,
 body.jr-reading[data-page=post] main#app>.view:has(.article.jh-page){border:none;padding-top:4px}
}
body.jr-reading :is(.article,.note-main).jh-page{
 font:400 var(--p0-size)/var(--p0-leading) var(--p0-sans);font-stretch:normal;font-variation-settings:normal;
 letter-spacing:normal;word-spacing:normal;overflow-wrap:anywhere;--tracking:normal
}
body.jr-reading .jh-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0;padding:0 0 8px;border-bottom:1px solid var(--text);color:var(--text)}
body.jr-reading .jh-bar .jh-trail,body.jr-reading .jh-bar .jh-trail :is(a,span,i){
 font:small-caps 400 15px/1.3 var(--p0-serif);font-variation-settings:normal;letter-spacing:.03em;
 text-transform:none;white-space:normal;overflow-wrap:anywhere
}
body.jr-reading .jh-bar .jh-trail{min-width:0;display:block}
.jh-bar .jh-trail i{font-style:normal;margin:0 .35em}
.jh-bar .jh-trail a{color:var(--muted);text-decoration:none}
.jh-bar .jh-trail a:hover,.jh-meta a:hover{text-decoration:underline}
.jh-bar .jh-icons{display:flex;align-items:center;gap:8px;flex:none}
body.jr-reading .jh-bar .pa-tools,body.jr-reading:has(.note-main.jh-page .jh-icons button:nth-child(3)) .theme-toggle,body.jr-reading .jh-page>h1 .pg-icon{display:none!important}
body.jr-reading :is(.jh-bar,.jh-meta) button{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:transparent;border:0;color:inherit;cursor:pointer;padding:0;font:inherit;min-height:30px;min-width:32px;transition:background-color var(--p0-fast)}
body.jr-reading .jh-bar .jh-icon{height:32px;width:32px}
.jh-bar .jh-icon svg{width:20px;height:20px}
body.jr-reading :is(.jh-bar,.jh-meta) button:is(:hover,:focus-visible,[aria-expanded=true]){background:#8882;border-radius:4px}
body.jr-reading :is(.article,.note-main).jh-page>h1{
 font:400 var(--p0-title)/1.04 var(--p0-serif)!important;letter-spacing:0!important;margin:32px 0 8px!important;
 font-variation-settings:normal!important;font-stretch:normal!important;overflow-wrap:anywhere;text-wrap:pretty
}
body.jr-reading .jh-page>.meta.jh-meta{
 display:flex;align-items:stretch;flex-wrap:wrap;gap:0;padding:0;margin:0 0 var(--p0-stack);
 border-block:1px solid var(--text);color:var(--muted);font:11.5px/1.4 var(--p0-mono);letter-spacing:normal
}
body.jr-reading .jh-page>.jh-meta:has(+.jh-detail){margin-bottom:0}
body.jr-reading .jh-page>.jh-detail{margin:8px 0 var(--p0-stack);font:11.5px/1.4 var(--p0-mono);color:var(--muted);letter-spacing:normal}
body.jr-reading .jh-page>.jh-meta>*{display:flex;align-items:center;box-sizing:border-box;min-height:30px;padding:0 12px;white-space:nowrap}
body.jr-reading .jh-page>.jh-meta>:first-child{padding-left:2px}
body.jr-reading .jh-page>.jh-meta>*+*{border-left:1px solid var(--border)}
body.jr-reading .jh-page>.jh-meta>.jh-tags{display:block;flex:1 1 0;min-width:0;overflow-x:auto;overflow-y:hidden;font:italic 15px/1.5 var(--p0-serif);padding-block:3px;scrollbar-width:thin}
body.jr-reading .jh-meta .jh-tags a{font:inherit;letter-spacing:normal;color:var(--accent,var(--text));text-decoration:underline;text-decoration-color:#8887;text-underline-offset:3px}
body.jr-reading .jh-page>.jh-meta>.jh-map{margin-left:auto}
body.jr-reading .jh-page>.jh-meta::after,body.jr-reading .jh-page>.jw-tools::after,body.jr-reading .jh-page:not(.jh-open)>:is(.jw-tools,.jr-controls){display:none!important;content:none!important}
body.jr-reading .jh-page.jh-open>:is(.jh-meta:not(:has(+.jh-detail)),.jh-detail){margin-bottom:6px}
body.jr-reading .jh-page.jh-open>.jw-tools .jw-info{flex:1 0 100%;color:var(--muted)}
@media(max-width:800px){
 body.jr-reading .jh-bar .jh-trail{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 body.jr-reading .jh-bar .pa-trail a:not(:first-child),body.jr-reading .jh-bar .pa-trail i:not(:first-of-type){display:none}
 body.jr-reading .jh-bar .jh-trail:has([aria-current=page])>:not(:first-child,[aria-current=page]){display:none}
 body.jr-reading .jh-bar .jh-trail:has([aria-current=page])>a:first-child::after{content:" › ";white-space:pre}
 body.jr-reading .jh-bar .jh-trail :is(a,span,i){white-space:nowrap}
 body.jr-reading .jh-page>.jh-meta>.jh-tags{order:9;flex-basis:100%;border-left:0;border-top:1px solid var(--border);padding-left:2px}
 body.jr-reading .jh-page>.jh-meta>*{padding-inline:8px}
}
body.jr-reading.jr-clean .jh-bar{display:flex!important;border-bottom-color:transparent}
body.jr-reading.jr-clean .jh-bar .jh-trail{visibility:hidden}
@media print{body.jr-reading .jh-bar,body.jr-reading .jh-page>.jh-meta>.jh-map,body.jr-reading .jh-page>.jw-tools{display:none!important}}

/* Keep the user's line breaks, poetry layout, font-size slider and folding. */
body.jr-reading .jh-page>:is(p:not(.meta,.crumbs,.aside,.linkrow),ul,ol,blockquote),
body.jr-reading .jh-page>:is(ul,ol) li{
 font:400 var(--p0-size)/var(--p0-leading) var(--p0-sans);letter-spacing:var(--p2-track);word-spacing:normal
}
body.jr-reading .jh-page>:is(p:not(.meta,.crumbs,.aside,.linkrow),ul,ol){margin-block:var(--p0-md)}
body.jr-reading .jh-page>:is(ul,ol){padding-inline-start:1.65em}
body.jr-reading .jh-page li>:is(ol,ul){margin-block:var(--p0-xs);padding-inline-start:1.4em}
body.jr-reading .jh-page li+li{margin-top:var(--p0-xs)}
body.jr-reading .jh-page[data-jw=poetry]>p:not(.meta,.crumbs){font-family:var(--p0-sans);margin-block:1.65em;text-align:start}
@media(min-width:801px){
 body.jr-reading:not(.jr-split) .jh-page:not([data-jw=poetry])>p:not(.meta,.crumbs,.aside,.linkrow):not(:has(br,math[display=block],.katex-display,img,video,iframe)){
  text-align:justify;text-align-last:start;hyphens:auto;hyphenate-limit-chars:6 3 3;text-wrap:wrap
 }
}
body.jr-reading .jh-page :is(code,pre,kbd,samp,math,.katex){hyphens:none;letter-spacing:normal;word-spacing:normal}
body.jr-reading .jh-page>:is(h2,h3,h4,h5,h6){
 font-family:var(--p0-serif)!important;font-weight:400!important;font-stretch:normal!important;
 font-variation-settings:normal!important;letter-spacing:0!important;text-transform:none;overflow-wrap:anywhere
}
body.jr-reading .jh-page>h2{font-size:30px!important;line-height:1.12!important;margin:32px 0 12px!important}
body.jr-reading .jh-page>h3{font-size:23px!important;line-height:1.2!important;font-style:italic!important;margin:24px 0 8px!important}
body.jr-reading .jh-page>:is(h4,h5,h6){font-size:15px!important;line-height:1.4!important;font-variant-caps:small-caps;letter-spacing:.05em!important;margin:24px 0 8px!important}
body.jr-reading .jh-page>:is(h2,h3,h4,h5,h6)+:is(p,ul,ol){margin-top:0}
body.jr-reading .jh-page:not(.jh-open)>:is(.jw-tools,.jr-controls)+:is(p,ul,ol,figure,h2,h3,h4,.cover){margin-top:0!important}
body.jr-reading[data-page=post] .article.jh-page:not([data-jw=essay])>h1~p:first-of-type:not(.jw-initial)::first-letter{
 float:none;margin:0;font:inherit;color:inherit
}
body.jr-reading .jh-page>:is(p,ol,ul,blockquote,.jn-callout) a:not(.h-link,.footnote-ref):not(:has(img)){
 text-decoration:underline;text-decoration-color:color-mix(in srgb,currentColor 35%,transparent);text-decoration-thickness:1px;
 text-underline-offset:.2em;transition:color var(--p0-normal),text-decoration-color var(--p0-normal)
}
body.jr-reading .jh-page a:is(:hover,:focus-visible){text-decoration-color:currentColor!important}
body.jr-reading .jh-page>blockquote{font-style:italic;border-inline-start:2px solid var(--accent,var(--muted));padding:0 0 0 16px;margin:24px 0}
body.jr-reading .jh-page>:is(.jn-callout,.jn-file,figure,.cover,.embed,.code-block,pre,table,.table-wrap,math[display=block],.katex-display){margin:var(--p0-lg) 0;max-width:100%}
body.jr-reading .jh-page>.jn-callout{border:1px solid var(--border);border-left:2px solid var(--accent,var(--muted));border-radius:0;padding:12px 16px}
body.jr-reading .jh-page .jn-caption{font:small-caps 500 15px/1.4 var(--p0-serif);letter-spacing:.05em}
body.jr-reading .jh-page>.jn-callout>:last-child{margin-bottom:0}
body.jr-reading .jh-page :is(pre,code,kbd,samp){font-family:var(--p0-mono)}
body.jr-reading .jh-page :is(pre,math[display=block],.katex-display,.table-wrap){overflow-x:auto;max-width:100%}
body.jr-reading .jh-page pre{font-size:13px;line-height:1.6}
body.jr-reading .jh-page>table{display:block;overflow-x:auto;border-collapse:collapse;font-size:.94em;line-height:1.5}
body.jr-reading .jh-page table :is(th,td){padding:8px 12px;border-bottom:1px solid var(--border);text-align:start;vertical-align:top}
body.jr-reading .jh-page :is(img,video,iframe){max-width:100%}
body.jr-reading .jh-page :is(figure,.cover)>img{display:block;height:auto;margin:0 auto}
body.jr-reading .jh-page>p:has(>img:only-child,>a:only-child>img:only-child){margin-block:24px}
body.jr-reading .jh-page>p>img:only-child{margin-block:0}
body.jr-reading .jh-page>p:has(+p.aside){margin-bottom:0}
body.jr-reading .jh-page :is(figcaption,p.aside){margin-top:8px;font:italic 12px/1.5 var(--p0-sans);color:var(--muted)}
body.jr-reading .jh-page :is(.footnotes,.jn-sidenote),body.jr-reading .jh-page :is(.footnotes,.jn-sidenote) :is(p,li){font:13px/1.5 var(--p0-sans);letter-spacing:normal}
html body.jr-reading .jh-page>hr,html[data-pg] body.jr-reading .jh-page>.jw-tools+hr{margin:32px auto!important}
body.jr-reading :is(.note-left,.note-side,.pa-left,.pa-right) :is(h2.side-label,.j6-section,.side-block>h2,.note-contents>h2){
 font:small-caps 400 13px/1.3 var(--p0-serif)!important;font-variation-settings:normal;letter-spacing:.06em;text-transform:none
}
body.jr-reading :is(.pa-library,.pa-tl,.side-library,.note-contents) :is(summary,li>a){
 font:400 15.5px/1.3 var(--p0-serif);letter-spacing:normal;word-spacing:normal
}
body.jr-reading :is(.pa-library,.pa-tl,.side-library,.note-contents) :is(.is-current>a,a[aria-current]){font-style:italic;color:var(--text)}
@media(prefers-reduced-motion:reduce){body.jr-reading :is(.jh-page,.jh-bar) :is(button,a){transition:none!important}}
/* Three lines of body text tall, the width of the text. One hairline per day;
   a day with notes stands taller, new notes in ink and updates in rust above. */
.p1-calendar {
  --p1-pitch: 6px;
  --p1-labels: 1.05rem;
  --p1-pad: 0px;
  position: relative;
  height: 4.8rem;
  margin: 1.4rem 0 0.6rem;
  user-select: none;
  -webkit-user-select: none;
}
.p1-calendar[data-state="error"] {
  display: none;
}

.p1-scroll {
  --fade-l: 0px;
  --fade-r: 0px;
  height: 100%;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
  overscroll-behavior-x: contain;
  outline: none;
  cursor: default;
  -webkit-mask-image: var(--p1-mask);
  mask-image: var(--p1-mask);
  --p1-mask: linear-gradient(
    to right,
    transparent 0,
    #000 var(--fade-l),
    #000 calc(100% - var(--fade-r)),
    transparent 100%
  );
}
.p1-scroll::-webkit-scrollbar {
  display: none;
}
.p1-scroll[data-start] {
  --fade-l: 2rem;
}
.p1-scroll[data-end] {
  --fade-r: 2rem;
}
.p1-scroll[data-dragging] {
  cursor: grabbing;
}
.p1-calendar:has(.p1-scroll:focus-visible) {
  box-shadow: 0 1px 0 var(--gold);
}

.p1-track {
  position: relative;
  height: 100%;
}

.p1-d {
  position: absolute;
  bottom: var(--p1-labels);
  left: calc(var(--p1-pad) + var(--i) * var(--p1-pitch));
  width: var(--p1-pitch);
  display: flex;
  flex-direction: column-reverse;
  align-items: center;
  gap: 2px;
  transform-origin: 50% 100%;
  transition: transform 160ms cubic-bezier(0.2, 0.8, 0.2, 1);
}
.p1-d > i {
  display: block;
  width: 2px;
  flex: none;
}
.p1-d > .p1-t {
  width: 1px;
  height: 5px;
  background: color-mix(in srgb, var(--gray) 50%, transparent);
}
.p1-d[data-m] > .p1-t {
  height: 9px;
  background: var(--gray);
}
.p1-d > .p1-n {
  background: var(--darkgray);
}
.p1-d > .p1-u {
  background: var(--rust);
}
.p1-d.on > .p1-t {
  background: var(--gold);
}
.p1-calendar[data-touch] .p1-d[data-a] {
  scroll-snap-align: center;
}
.p1-calendar[data-touch] .p1-scroll {
  scroll-snap-type: x proximity;
}

.p1-m {
  position: absolute;
  bottom: 0;
  left: calc(var(--p1-pad) + var(--i) * var(--p1-pitch) + 2px);
  font: 12.5px/1 var(--fell-sc);
  letter-spacing: 0.03em;
  color: var(--muted);
  white-space: nowrap;
}

.p1-cursor {
  position: absolute;
  top: 0;
  bottom: var(--p1-labels);
  left: var(--p1-pad);
  width: 4px;
  background: color-mix(in srgb, var(--gold) 28%, transparent);
  transform: translateX(calc(var(--c, 0) * var(--p1-pitch) + 1px));
  transition:
    transform 90ms cubic-bezier(0.2, 0.8, 0.2, 1),
    opacity 120ms;
  opacity: 0;
  pointer-events: none;
}
.p1-calendar[data-active] .p1-cursor {
  opacity: 1;
}
/* Under a finger the days move and the cursor stays at the centre. */
.p1-calendar[data-touch] .p1-cursor {
  display: none;
}
.p1-calendar[data-touch]::after {
  content: "";
  position: absolute;
  top: 0;
  bottom: var(--p1-labels);
  left: calc(50% - 2px);
  width: 4px;
  background: color-mix(in srgb, var(--gold) 28%, transparent);
  opacity: 0;
  transition: opacity 120ms;
  pointer-events: none;
}
.p1-calendar[data-touch][data-active]::after {
  opacity: 1;
}

.p1-card {
  position: absolute;
  z-index: 20;
  bottom: calc(100% + 0.3rem);
  left: var(--x, 0px);
  width: max-content;
  max-width: min(24rem, 100%);
  max-height: 13rem;
  overflow-y: auto;
  box-sizing: border-box;
  padding: 0.4rem 0.65rem 0.45rem;
  background: var(--light);
  border: 1px solid var(--hair);
  font: 15px/1.35 var(--fell);
  color: var(--dark);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition:
    opacity 120ms,
    visibility 0s 120ms;
}
.p1-calendar[data-active] .p1-card {
  opacity: 1;
  visibility: visible;
  transition: opacity 120ms;
}
.p1-calendar[data-pinned] .p1-card,
.p1-calendar[data-touch] .p1-card {
  pointer-events: auto;
}
.p1-card time {
  display: block;
  font: 12.5px/1.3 var(--fell-sc);
  letter-spacing: 0.03em;
  color: var(--muted);
}
.p1-card ul {
  list-style: none;
  margin: 0.15rem 0 0;
  padding: 0;
}
.p1-card li {
  margin: 0;
  padding: 0;
}
.p1-card li + li {
  margin-top: 0.12rem;
}
.p1-card a {
  display: block;
  color: var(--dark);
  font-weight: 400;
  background: none;
  text-decoration: none;
}
.p1-card a:hover,
.p1-card a:focus-visible {
  color: var(--rust);
}
.p1-k {
  font: 12.5px/1 var(--fell-sc);
  letter-spacing: 0.04em;
  margin-right: 0.45em;
  color: var(--darkgray);
}
.p1-k[data-k="1"] {
  color: var(--rust);
}
.p1-sub {
  color: var(--muted);
  font-style: italic;
}

@media (prefers-reduced-motion: reduce) {
  .p1-d,
  .p1-cursor,
  .p1-card {
    transition: none !important;
  }
}

/* Upside down, as the toolbar drops it: months along the top, days hanging
   from them, the card below. */
.p1-calendar[data-dir="down"] {
  margin: 0;
}
.p1-calendar[data-dir="down"] .p1-d {
  top: var(--p1-labels);
  bottom: auto;
  flex-direction: column;
  transform-origin: 50% 0;
}
.p1-calendar[data-dir="down"] .p1-m {
  top: 0;
  bottom: auto;
}
.p1-calendar[data-dir="down"] .p1-cursor,
.p1-calendar[data-dir="down"][data-touch]::after {
  top: var(--p1-labels);
  bottom: 0;
}
.p1-calendar[data-dir="down"] .p1-card {
  top: calc(100% + 0.3rem);
  bottom: auto;
}

/* The drop opens below the header rule and pushes the page down: its row grows
   from nothing while the strip slides out from under the rule. No ground or
   rules of its own, so once open it reads as part of the page. */
.p1-drop {
  --p1-ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: 0fr;
  visibility: hidden;
  transition:
    grid-template-rows 300ms var(--p1-ease),
    visibility 0s 300ms;
}
.p1-drop[data-open] {
  grid-template-rows: 1fr;
  visibility: visible;
  transition: grid-template-rows 300ms var(--p1-ease);
}
.p1-panel {
  min-width: 0;
  min-height: 0;
  overflow: hidden;
}
/* Clipped only while it moves, so the card can hang over the page once open. */
.p1-drop[data-settled] .p1-panel {
  overflow: visible;
}
.p1-panel > .p1-calendar {
  margin: 0.9rem 0 0.4rem;
  opacity: 0;
  transform: translateY(-100%);
  transition:
    transform 300ms var(--p1-ease),
    opacity 220ms;
}
.p1-drop[data-open] .p1-panel > .p1-calendar {
  opacity: 1;
  transform: none;
}

@media (prefers-reduced-motion: reduce) {
  .p1-drop,
  .p1-panel > .p1-calendar {
    transition: none !important;
  }
}

body.jr-reading{
 --p1-rust:var(--pg-rust,#98291f);--p1-focus:var(--pg-rust,#98291f);
}
html[data-theme=dark] body.jr-reading{--p1-rust:#e29d91;--p1-focus:#e3b56d}
@media(prefers-color-scheme:dark){html:not([data-theme=light]) body.jr-reading{--p1-rust:#e29d91;--p1-focus:#e3b56d}}
body.jr-reading .p1-drop{
 --light:var(--bg);--hair:var(--border);--darkgray:var(--text);--dark:var(--text);
 --gray:var(--muted);--gold:var(--p1-focus);--rust:var(--p1-rust);
 --fell:var(--p0-serif);--fell-sc:var(--p0-serif);
 position:relative;z-index:11;letter-spacing:normal;word-spacing:normal;min-width:0;
}
.jr-reading .p1-calendar{font:14px/1.5 var(--p0-serif);color:var(--muted)}
.jr-reading .p1-calendar :is(.p1-m,.p1-k,time){font-variant-caps:small-caps}
.jr-reading .p1-calendar .p1-m:last-child{transform:translateX(-75%)}
.jr-reading .p1-calendar .p1-card{border-radius:0;background:var(--bg);box-shadow:0 5px 14px #0001;overflow-wrap:anywhere}
.jr-reading .p1-card ul,.jr-reading .p1-card ul li{padding:0;list-style:none;font:15px/1.35 var(--p0-serif);letter-spacing:normal}
.jr-reading .p1-card li a{font:inherit;text-decoration:none;letter-spacing:normal;color:var(--text)}
.jr-reading .p1-card li a:is(:hover,:focus-visible){color:var(--p1-rust)}
body.jr-reading .jh-bar button.p1-toggle:is(:hover,[aria-expanded=true]){background:none;color:var(--p1-rust)}
body.jr-reading .jh-page>.meta.jh-meta{position:relative;overflow:visible;z-index:5}
body.jr-reading .jh-page>.jh-meta>button:is(:hover,[aria-expanded=true]){color:var(--text);background:#8881;border-radius:0}
body.jr-reading .jh-page>.jh-meta>.p1-drawer{
 position:absolute;inset:calc(100% + 1px) -1px auto;box-sizing:border-box;display:grid;gap:6px;
 padding:12px 14px;white-space:normal;text-align:left;max-height:min(42vh,320px);overflow:auto;
 background:var(--bg);border:1px solid var(--border);border-top:0;border-bottom-color:var(--text);
 box-shadow:0 5px 12px #0001;color:var(--text);font:13px/1.5 var(--p0-sans);animation:p1-show 160ms var(--p0-ease)
}
body.jr-reading .jh-page>.jh-meta>.p1-drawer[hidden]{display:none}
.p1-drawer .p1-row{display:grid;grid-template-columns:minmax(90px,25%) 1fr;gap:10px;overflow-wrap:anywhere}
.p1-row>span:first-child,.p1-drawer strong{font:12px/1.6 var(--p0-mono);color:var(--muted)}
body.jr-reading .jh-meta .p1-drawer a{font:17px/1.3 var(--p0-serif);color:var(--accent,var(--text));overflow-wrap:anywhere}
body.jr-reading .jh-meta .p1-drawer button{justify-self:start;font:12px/1.4 var(--p0-mono)}
@keyframes p1-show{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
body.jr-reading :is(.note-contents,.pa-tl) .j6-section{position:relative;padding-bottom:6px}
body.jr-reading :is(.note-contents,.pa-tl) .j6-section::before{content:"";position:absolute;bottom:0;left:0;width:100%;height:2px;background:var(--accent,#87b094);transform-origin:left;transform:scaleX(var(--p1-progress,0));transition:transform 120ms ease-out}
body.jr-reading :is(.note-contents,.pa-tl) li:has(>a[aria-current=location])::before{width:3px;background:var(--p1-focus)}
body.jr-reading :is(.note-contents,.pa-tl) a[aria-current=location]{font-style:italic;color:var(--text)}
body.jr-reading :is(.note-contents,.pa-tl,.pa-library,.side-library) a{transition:color 160ms ease}
body.jr-reading :is(.pa-library,.side-library) li.is-current>a{box-shadow:inset 2px 0 var(--p1-focus);padding-inline-start:8px}
body.jr-reading .j6-section::after{transition:transform 300ms var(--p0-ease)}
body.jr-reading .j6-section[aria-expanded=false]::after{content:"⌄";transform:rotate(-90deg)}
@media(prefers-reduced-motion:reduce){
 body.jr-reading .jh-meta .p1-drawer{animation:none!important}
 body.jr-reading .j6-section::before,body.jr-reading .j6-section::after,body.jr-reading :is(.pa-tl,.note-contents,.side-library,.pa-library) a{transition:none!important}
}
@media print{body.jr-reading .p1-drop,body.jr-reading .jh-meta .p1-drawer{display:none!important}}

/* P2. The home page quote and writing share the same text face and tracking. */
body.jr-reading{
 --p2-track:-.05em;
 --p2-link:color-mix(in srgb,var(--accent,#526d50) 84%,var(--text));
 --p2-rule:color-mix(in srgb,var(--text) 19%,var(--bg));
 --p2-raised:color-mix(in srgb,var(--bg) 96%,var(--text));
 --p2-ink:color-mix(in srgb,var(--text) 92%,var(--bg));
 --p2-paper:color-mix(in srgb,var(--card-tint,var(--bg)) 94%,transparent);
 --p2-hover:color-mix(in srgb,var(--accent,#526d50) 10%,transparent)
}
body.jr-reading .jh-page>:is(p:not(.meta,.crumbs,.aside,.linkrow),ul,ol,blockquote),
body.jr-reading .jh-page>:is(ul,ol) li,
body.jr-reading .jh-page>:is(blockquote,.jn-callout:not(.jn-sidenote),.embed) :is(p:not(.meta,.aside),li),
body.jr-reading .jh-page>:is(.jn-callout:not(.jn-sidenote),.embed){
 font-family:var(--p0-sans);font-size:var(--p0-size);font-weight:400;line-height:var(--p0-leading);
 letter-spacing:var(--p2-track);word-spacing:normal;color:var(--p2-ink);font-variation-settings:normal;font-stretch:normal
}
body.jr-reading .jh-page :is(table,figcaption,.footnotes,.jn-sidenote,p.aside,.linkrow){
 font-family:var(--p0-sans);letter-spacing:var(--p2-track)
}
body.jr-reading .jh-page :is(.footnotes,.jn-sidenote) :is(p,li){font-family:var(--p0-sans);letter-spacing:var(--p2-track)!important}
body.jr-reading .jh-page :is(.jn-caption,.jr-fold,.h-link,.code-lang,.fn-ref,.fn-back,.jw-info){letter-spacing:normal}
body.jr-reading .jh-page :is(blockquote,.jn-callout,.embed)>:is(h2,h3,h4){letter-spacing:normal}
body.jr-reading .jh-page :is(.jh-meta,.jh-detail,.jh-bar,.jw-tools,button,code,pre,samp,kbd,math,.katex){word-spacing:normal}
body.jr-reading .jh-page :is(.jw-expand,.wiki-jump){font-family:inherit;letter-spacing:inherit}
body.jr-reading .jh-page :is(p,li,blockquote,td)>a:not(.h-link,.fn-ref,.fn-back,.tag,.jh-icon):not(:has(img)){
 color:var(--p2-link);text-underline-offset:.2em;text-decoration-thickness:1px
}
body.jr-reading .jh-page :is(p,li,blockquote,td)>a:not(.h-link):is(:hover,:focus-visible){
 color:var(--text);text-decoration-color:var(--p1-focus)!important
}
body.jr-reading .jh-page ::selection{color:var(--text);background:color-mix(in srgb,var(--accent,#526d50) 26%,var(--bg))}
body.jr-reading .jh-page>.jh-meta{background:color-mix(in srgb,var(--text) 2%,transparent)}
body.jr-reading .jh-page>.jh-meta>*+*{border-left-color:var(--p2-rule)}
body.jr-reading .jh-page>.meta.jh-meta>.p1-drawer,
body.jr-reading .p1-calendar .p1-card{background:var(--bg);border-color:var(--p2-rule);border-bottom-color:var(--text);box-shadow:0 6px 12px #0000000a}
body.jr-reading .jh-page>.jn-callout:not(.jn-sidenote){background:color-mix(in srgb,var(--bg) 72%,transparent);border-color:var(--p2-rule);border-inline-start-color:var(--accent)}
body.jr-reading .jh-page>:is(.jn-warning,.jn-caution){border-inline-start-color:var(--p1-focus)}
body.jr-reading .jh-page>:is(.jn-danger,.jn-error,.jn-bug){border-inline-start-color:var(--p1-rust)}
body.jr-reading .jh-page .jn-sidenote{border-color:var(--p2-rule)}
body.jr-reading .jh-page>:is(.footnotes, .jw-end){border-color:var(--p2-rule)}
body.jr-reading .jh-page :is(pre,code:not(pre code)){background-color:color-mix(in srgb,var(--text) 4%,transparent)}
body.jr-reading .jh-page :is(.footnotes li,.jn-anchor):target{background:color-mix(in srgb,var(--p1-focus) 13%,transparent)}
@media screen {
 body.jr-reading .note-layout>.note-main.jh-page,
 body.jr-reading[data-page=post] main#app>.view:has(.article.jh-page){
  background-color:var(--p2-paper);background-image:var(--grain,none);background-size:220px 220px;
  background-repeat:repeat;border-color:var(--p2-rule);border-radius:0;box-shadow:none
 }
 body.jr-reading :is(.pa-left,.pa-right,.note-left,.note-side) :is(.side-library,.pa-library,.pa-tl,.note-contents,.post-graph,.note-graph):not(.is-full){
  background:transparent;border-radius:0;box-shadow:none
 }
}
/* The graph frame uses gradients, leaving the canvas hit area intact. */
body.jr-reading :is(.post-graph,.note-graph,.local-graph) canvas.pg-canvas{
 --mark:linear-gradient(var(--muted),var(--muted));
 border:0;border-radius:0;background:
 var(--mark) left top/12px 1px,var(--mark) left top/1px 12px,
 var(--mark) right top/12px 1px,var(--mark) right top/1px 12px,
 var(--mark) left bottom/12px 1px,var(--mark) left bottom/1px 12px,
 var(--mark) right bottom/12px 1px,var(--mark) right bottom/1px 12px;
 background-repeat:no-repeat;box-shadow:none;max-width:100%
}
body.jr-reading :is(.note-side,.note-left,.pa-left,.pa-right) .local-graph:not(.is-full) .lg-canvas,
body.jr-reading.post-app .pa-left .post-graph .pg-canvas{height:clamp(190px,18vw,252px)}
body.jr-reading .local-graph .lg-dot{background:var(--accent)}
body.jr-reading .local-graph .lg-sq{background:var(--text)}
body.jr-reading .local-graph :is(.lg-key,.lg-info){font:11px/1.55 var(--p0-mono);letter-spacing:normal;color:var(--muted)}
body.jr-reading .local-graph .lg-tools button{color:var(--muted);border-radius:2px}
body.jr-reading .local-graph .lg-tools button:is(.is-on,:hover){color:var(--text);background:var(--p2-hover)}
body.jr-reading .local-graph .lg-tools button.is-on{box-shadow:inset 0 -2px var(--p1-focus)}
body.jr-reading :is(.jh-page,.jh-bar,.pa-left,.pa-right,.note-left,.note-side) :is(a,button,summary):focus-visible{
 outline:2px solid var(--p1-focus);outline-offset:3px
}
body.jr-reading :is(.jh-bar,.jh-page>.jh-meta,.jw-tools,.lg-tools) button:hover{background-color:var(--p2-hover)}
body.jr-reading .jh-page>.jh-meta>.jh-tags a{transition:color 160ms ease,text-decoration-color 160ms ease}
body.jr-reading .jh-page>.jh-meta>.jh-tags a:is(:hover,:focus-visible){color:var(--text);text-decoration-color:var(--p1-focus)!important}
/* Reader controls should remain reachable at narrow widths and high zoom. */
@media screen and (max-width:800px), screen and (pointer:coarse){
 body.jr-reading .jh-bar .jh-icon,
 body.jr-reading .jh-page>.jh-meta>button,
 body.jr-reading .jh-page .jw-tools button{min-width:44px;min-height:44px}
 body.jr-reading .jh-page>.jh-meta,body.jr-reading .jh-page .jw-tools{flex-wrap:wrap}
 body.jr-reading .jh-bar .jh-trail{min-width:0}
 body.jr-reading .jh-page :is(pre,.katex-display){max-width:100%;overflow-x:auto}
 body.jr-reading .jh-page :is(img,video,iframe){max-width:100%}
}
@media(prefers-reduced-motion:reduce){
 body.jr-reading .jh-page .p1-drawer,body.jr-reading .jh-page .jh-tags a{animation:none;transition:none}
}
@media(prefers-reduced-motion:no-preference){
 body.jr-reading :is(.lg-tools,.jw-tools,.jh-bar,.jh-meta) button,
 body.jr-reading :is(.pa-library,.side-library) summary{
  transition:color var(--p0-fast) ease,background-color var(--p0-normal) ease,box-shadow var(--p0-normal) ease
 }
 body.jr-reading .jh-page.jh-open>.jw-tools{animation:p2-tools 160ms var(--p0-ease)}
 body.jr-reading :is(.jr-settings,.jr-outline):not([hidden]){animation:p2-tools 160ms var(--p0-ease)}
}
@keyframes p2-tools{from{opacity:0;transform:translateY(-3px)}to{opacity:1;transform:none}}
@media(prefers-reduced-motion:reduce){
 body.jr-reading :is(.lg-tools,.jw-tools,.jh-bar,.jh-meta,.pa-library,.side-library) :is(button,a,summary){transition:none!important}
 body.jr-reading.post-app main#app>.view{scroll-behavior:auto}
}
@media print{body.jr-reading .jh-page{background:none!important;color:black}}
`;
doc.head.append(style);
let stack,bar,tabs,entries=[],current,originator,linksInPanel=false;
function resize(width){
 const size=Math.max(315,Math.min(innerWidth*.58,width||innerWidth*.4));
 root.style.setProperty('--jr-panel',size+'px');
 if(stack)stack.querySelector('.jr-grip').setAttribute('aria-valuenow',Math.round(size));
}
function activate(item){
 current=item;
 for(const entry of entries){
  entry.frame.hidden=entry!==item;
  entry.tab.setAttribute('aria-current',String(entry===item));
 }
 bar.replaceChildren();
 const full=el('a','','Open page ↗');full.href=item.url;full.target='_blank';full.rel='noopener';
 const pin=button(item.pinned?'Unpin':'Pin',()=>{item.pinned=!item.pinned;item.tab.textContent=(item.pinned?'• ':'')+item.title;activate(item)});
 pin.setAttribute('aria-pressed',item.pinned);
 bar.append(full,pin,button('Close',()=>remove(item)),button('Done',()=>{for(const x of [...entries])if(!x.pinned)remove(x);if(entries.length){stack.hidden=true;body.classList.remove('jr-split');originator?.focus({preventScroll:true})}}));
 item.tab.scrollIntoView({block:'nearest',inline:'nearest'});
}
function hideStack(){
 stack.remove();body.classList.remove('jr-split','jr-drag');

 for(const x of entries){x.frame.remove();x.tab.remove()}
 entries=[];current=null;stack=null;originator?.focus({preventScroll:true});
}
function remove(item){
 entries.splice(entries.indexOf(item),1);item.frame.remove();item.tab.remove();
 if(entries.length)activate(entries.at(-1));else hideStack();
}
function createStack(){
 stack=el('aside','jr-stack');stack.setAttribute('aria-label','Linked reading');
 tabs=el('div','jr-tabs');bar=el('div','jr-bar');
 const grip=el('div','jr-grip');grip.tabIndex=0;grip.role='separator';grip.setAttribute('aria-orientation','vertical');grip.setAttribute('aria-label','Resize reading panel');
 grip.onpointerdown=e=>{grip.setPointerCapture(e.pointerId);body.classList.add('jr-drag')};
 grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId))resize(innerWidth-e.clientX)};
 grip.onlostpointercapture=()=>{body.classList.remove('jr-drag');save('width',stack.offsetWidth)};
 grip.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();resize(stack.offsetWidth+(e.key==='ArrowLeft'?24:-24));save('width',stack.offsetWidth)}};
 stack.append(grip,tabs,bar);body.append(stack);body.classList.add('jr-split');resize(+read('width'));
}
function openPanel(url,title){
 if(!stack){originator=doc.activeElement;createStack()}
 let item=entries.find(x=>x.url===url);
 if(!item){
  item={url,title:title.slice(0,80)||'Linked page',pinned:false};
  item.tab=button(item.title,()=>activate(item));item.frame=el('iframe');item.frame.title=item.title;
  item.frame.name='jeffnet-reader';item.frame.src=url;entries.push(item);tabs.append(item.tab);stack.append(item.frame);
  if(entries.length>5){const first=entries.find(x=>!x.pinned&&x!==item);if(first)remove(first)}
 }
 stack.hidden=false;body.classList.add("jr-split");activate(item);item.tab.focus({preventScroll:true});
}
window.addEventListener('resize',()=>{if(stack)resize(+read('width'))});
window.addEventListener('message',e=>{
 if(!sites.includes(e.origin)||!entries.some(x=>x.frame.contentWindow===e.source)||e.data?.type!=='jr-open')return;
 const url=target(e.data.url);if(url)openPanel(url,String(e.data.title||''));
});
window.addEventListener('click',e=>{
 if(body.classList.contains('is-editor')||e.ctrlKey||e.metaKey||e.shiftKey||e.button!==0)return;
 const link=e.target.closest('a[href]');if(!link||link.closest('.jr-stack,.jd5')||link.getAttribute('href').startsWith('#')||link.hasAttribute('download'))return;
 if(!e.altKey&&!linksInPanel&&!framed)return;
 const url=target(link.href);if(!url||url.split('#')[0]===location.href.split('#')[0])return;
 const title=link.textContent.trim();
 if(framed){
  if(window.name!=='jeffnet-reader'||!doc.referrer)return;
  const site=new URL(doc.referrer).origin;if(!sites.includes(site))return;
  parent.postMessage({type:'jr-open',url,title},site);
 }else openPanel(url,title);
 e.preventDefault();e.stopImmediatePropagation();
},true);
function railSize(room){
 return room>=240?Math.min(264,Math.floor(room-48)):0;
}
function margins(a,signal){
 const notes=a.querySelectorAll(':scope > .jn-sidenote');
 if(!notes.length)return;
 let raf=0;
 function place(){
  raf=0;
  const r=a.getBoundingClientRect();
  let edge=root.clientWidth;
  for(let p=a.parentElement;p&&p!==body;p=p.parentElement){
   if(getComputedStyle(p).overflowX!=='visible')edge=Math.min(edge,p.getBoundingClientRect().left+p.clientWidth);
  }
  for(const side of doc.querySelectorAll('.pa-right,.note-side,.jr-stack,.sidebar')){
   const b=side.getBoundingClientRect();
   if(b.width&&b.left>=r.left&&getComputedStyle(side).visibility!=='hidden')edge=Math.min(edge,b.left);
  }
  const w=small.matches||body.classList.contains('jr-split')?0:railSize(edge-r.right);
  a.classList.toggle('jr-rail',!!w);
  a.style.setProperty('--jr-rail-width',w+'px');
 }
 function queue(){if(!raf)raf=requestAnimationFrame(place)}
 const ro=new ResizeObserver(queue);
 for(const node of [a,a.parentElement,...doc.querySelectorAll('.pa-right,.note-side,.sidebar')])ro.observe(node);
 const mo=new MutationObserver(queue);mo.observe(body,{attributes:true,attributeFilter:['class']});
 window.addEventListener('resize',queue,{signal});
 doc.addEventListener('transitionend',queue,{signal});
 signal.addEventListener('abort',()=>{ro.disconnect();mo.disconnect();cancelAnimationFrame(raf)},{once:true});
 place();
}
// JEFFNET Group 5. Input is the same filtered public index used by the reader.
function jdRows(rows){
 return rows.filter(r=>r.kind==='note'?/^[\w-]+$/.test(r.id):r.kind==='post'&&/^[\p{L}\p{N}_.-]+$/u.test(r.id)).map(r=>{
  const post=r.kind==='post',id=encodeURIComponent(r.id);
  return {...r,key:(post?'p:':'n:')+r.id,title:String(r.title||r.id),body:String(r.body||r.text||''),
   tags:[...new Set(String(r.tags||'').split(',').map(t=>t.trim().replace(/^#/,'').toLowerCase()).filter(Boolean))],
   url:post?'https://jeffnet.blog/posts/'+id+'.html':'https://notes.jeffnet.blog/'+id};
 });
}
function jdPlain(text){
 return String(text||'').replace(/!\[[^\]]*\]\([^)]+\)/g,'').replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g,'$1').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/[⟦⟧*_\x01\x02]/g,'').replace(/\s+/g,' ').trim();
}
function jdModel(rows){
 const by=new Map(rows.map(r=>[r.key,r])),out=new Map(),incoming=new Map(),topics=new Map();
 for(const r of rows){out.set(r.key,new Map());incoming.set(r.key,new Map());
  for(const t of r.tags){if(!topics.has(t))topics.set(t,[]);topics.get(t).push(r)}
 }
 for(const r of rows){
  function edge(key,quote){
   if(!by.has(key)||key===r.key||out.get(r.key).get(key))return;
   const context=jdPlain(quote);
   out.get(r.key).set(key,context);incoming.get(key).set(r.key,context);
  }
  for(const id of r.links||[])edge('n:'+id,'');
  for(const id of r.posts||[])edge('p:'+id,r.quotes?.[id]?.[0]);
  const source=r.body.replace(/^```[^\n]*[\s\S]*?^```\s*$/gm,'').replace(/`[^`\n]+`/g,'');
  for(const para of source.split(/\n\s*\n/)){
   for(const m of para.matchAll(/\[\[([^\]|#]+)(?:[^\]]*)\]\]|\[[^\]]*\]\(([^)\s]+)\)|https?:\/\/(?:notes\.)?jeffnet\.blog\/[^\s)\]]+/gi)){
    const raw=(m[1]||m[2]||m[0]).trim();
    if(m[1]&&!/^https?:/i.test(raw)){
     const kind=raw.match(/^(note|post):/i)?.[1].toLowerCase();
     const hit=j41Find(rows,raw.replace(/^(note|post):/i,'').trim(),kind);
     if(hit)edge(hit.key,para);
    }else{
     const route=j41URL(raw,r.url);
     if(route)edge((route.kind==='post'?'p:':'n:')+route.id,para);
    }
   }
  }
 }
 return {by,out,incoming,topics};
}
function jdShelf(storage,key){
 let data=[];
 try{const v=JSON.parse(storage.getItem(key));if(Array.isArray(v))data=v.filter(x=>typeof x==='string')}catch{}
 return {get:()=>data.slice(),put(next){
  data=[...new Set(next)];
  try{storage.setItem(key,JSON.stringify(data));return true}catch{return false}
 }};
}
// Group 7. Only the reader's existing public records participate.
function j7Stage(r){
 return new Map([['seedling','Seedling'],['budding','Growing'],['growing','Growing'],['evergreen','Evergreen'],['archived','Archived']]).get(String(r.maturity||'').toLowerCase())||'';
}
function j7Trails(rows){
 const groups=new Map();
 for(const r of rows){
  const name=String(r.props?.trail||'').trim();
  if(!name)continue;
  if(!groups.has(name))groups.set(name,[]);
  groups.get(name).push(r);
 }
 const order=r=>Number(r.props?.trail_order)>0?Number(r.props.trail_order):Infinity;
 for(const list of groups.values())list.sort((a,b)=>order(a)-order(b)||String(a.date||'').localeCompare(String(b.date||''))||a.title.localeCompare(b.title));
 return groups;
}
function j7Log(r){
 const changes=[];
 for(const value of [].concat(r.props?.revisions||[])){
  const m=String(value).match(/^(\d{4}-\d\d-\d\d)\s*\|\s*(.+)$/);
  if(m)changes.push([m[1],m[2]]);
 }
 if(r.updated&&r.updated!==r.date&&!changes.some(c=>c[0]===r.updated))changes.push([r.updated,'Last updated']);
 if(r.date)changes.push([r.date,'Published']);
 return changes.sort((a,b)=>String(b[0]).localeCompare(String(a[0])));
}
function j7Paths(rows,model,me){
 const seen=new Set([me.key]),path=[me];
 while(path.length<6){
  const current=path.at(-1);
  const score=r=>(model.out.get(current.key).has(r.key)?8:0)+(model.incoming.get(current.key).has(r.key)?4:0)+r.tags.filter(t=>current.tags.includes(t)).length;
  const next=rows.filter(r=>!seen.has(r.key)&&score(r)>0).sort((a,b)=>score(b)-score(a)||a.title.localeCompare(b.title))[0];
  if(!next)break;
  seen.add(next.key);path.push(next);
 }
 return path;
}
function j7Slice(rows,model,cutoff){
 const visible=rows.filter(r=>r.date&&r.date<=cutoff),keys=new Set(visible.map(r=>r.key));
 let edges=0;
 for(const k of keys)for(const to of model.out.get(k).keys())if(keys.has(to))edges++;
 return {visible,keys,edges};
}

function jdStart(a,controls,panel,signal){
 if(window!==window.top)return;
 function ready(){
  if(!a.jdItems||controls.dataset.jd)return;
  const {key,items}=a.jdItems,rows=jdRows(items),me=rows.find(x=>x.key===key);
  if(!me)return;
  controls.dataset.jd='1';
  let storage;try{storage=localStorage}catch{}
  const saved=jdShelf(storage,'jd5.saved'),recent=jdShelf(storage,'jd5.history'),off=jdShelf(storage,'jd5.pause');
  let persistent=true,model,dialog,tab='Map',focus=me,topic='',offset=0,filter='All';
  a.jdHint=(kind,id)=>{
   const hit=rows.find(r=>r.kind===kind&&r.id===id);
   if(!hit)return '';
   const shared=hit.tags.filter(t=>me.tags.includes(t)).length;
   return [saved.get().includes(hit.key)?'Saved':'',shared?shared+(shared===1?' shared topic':' shared topics'):''].filter(Boolean).join(' · ');
  };
  const paused=()=>off.get().includes('yes');
  if(!paused())persistent=recent.put([key,...recent.get()].slice(0,60));
  function el(tag,txt='',cls=''){const n=document.createElement(tag);n.className=cls;n.textContent=txt;return n}
  function btn(text,fn,cls=''){const b=el('button',text,cls);b.type='button';b.onclick=fn;return b}
  const launch=btn('Discover',()=>open('Map'),'jr-btn');
  const bookmark=btn('',()=>toggle(me),'jr-btn');
  controls.append(launch,bookmark);
  if(a.tagName){
   model=jdModel(rows);
   a.jhMap={rows,model,key,count:new Set([...model.out.get(key).keys(),...model.incoming.get(key).keys()]).size,open:()=>launch.click()};
  }
  if(a.querySelector){
   const meta=a.querySelector(':scope > .meta');
   if(meta&&!meta.classList?.contains('jh-meta')&&j7Stage(me)&&!meta.querySelector('.pa-mat')&&me.kind==='note'){
    const badge=el('span',j7Stage(me),'j7-stage');meta.append(badge);
   }
   const name=String(me.props?.trail||'').trim(),trail=j7Trails(rows).get(name);
   if(trail){
    const pos=trail.indexOf(me),bar=el('nav','','j7-trail');
    bar.setAttribute('aria-label','Reading trail');
    const link=(r,prefix)=>{if(r){const l=el('a',prefix+r.title);l.href=r.url;bar.append(l)}};
    link(trail[pos-1],'← ');bar.append(btn(name+' · '+(pos+1)+' / '+trail.length,()=>open('Trails',name),'jr-btn'));link(trail[pos+1],'Next → ');
    const end=a.querySelector('.jw-end,.footnotes,.share,.comments');if(end)end.before(bar);else a.append(bar);
   }
  }
  function sync(){
   const yes=saved.get().includes(key);bookmark.textContent=yes?'Saved':'Save';
   bookmark.setAttribute('aria-pressed',String(yes));
   bookmark.title=persistent?'Bookmark this page':'Storage unavailable. Changes are temporary.';
  }
  sync();
  function toggle(r){
   const x=saved.get();persistent=saved.put(x.includes(r.key)?x.filter(k=>k!==r.key):[r.key,...x]);sync();
   if(dialog?.open)draw();
  }
  function open(t,value=''){
   model??=jdModel(rows);
   if(!dialog){
    dialog=el('dialog','','jd5');dialog.setAttribute('aria-label','Discover JEFFNET');document.body.append(dialog);
    dialog.addEventListener('close',()=>{if(dialog?.open)return;dialog?.remove();dialog=null});
   }
   tab=t;topic=value;offset=0;filter='All';draw();if(!dialog.open)dialog.showModal();
  }
  signal.addEventListener('abort',()=>{dialog?.close();dialog?.remove();dialog=null},{once:true});
  function go(r){if(r.key===key){dialog.close();return}dialog.close();panel(r.url,r.title)}
  function card(r,why='',quote=''){
   const box=el('div','','jd-card'),head=el('div','','jd-row'),link=el('a',r.title);
   link.href=r.url;
   const yes=saved.get().includes(r.key);
   head.append(link,btn(yes?'Unsave':'Save',()=>toggle(r)));
   if(r.key!==key)head.append(btn('Panel',()=>go(r)));
   head.append(btn('Map',()=>{focus=r;open('Map')}));
   box.append(head,el('small',[why,r.kind,j7Stage(r),r.date,r.tags.slice(0,3).map(t=>'#'+t).join('  ')].filter(Boolean).join('  ·  ')));
   const text=quote||jdPlain(r.excerpt||r.body);
   if(text)box.append(el(quote?'blockquote':'p',text.length>330?text.slice(0,330)+'…':text));
   const image=r.cover||r.body.match(/!\[[^\]]*\]\(([^)\s]+)/)?.[1];
   if(why==='Excerpt'&&r.kind==='note'&&!quote){
    const context=btn('Show mention',async()=>{
     context.disabled=true;context.textContent='Loading…';
     try{
      const res=await fetch('https://notes.jeffnet.blog/n/'+encodeURIComponent(r.id)+'.md',{signal});
      if(!res.ok)throw Error();
      const source=(await res.text()).replace(/^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/,'');
      const copy=rows.map(x=>({...x,body:x===r?source:'',links:[],posts:[]}));
      const mention=jdModel(copy).incoming.get(key).get(r.key);
      if(!mention)throw Error();
      model.incoming.get(key).set(r.key,mention);
      box.replaceWith(card(r,'Mention',mention));
     }catch{context.textContent='Mention unavailable'}
    });box.append(context);
   }
   if(image)try{
    const u=new URL(image,new URL(r.url).origin+'/');
    if(['https://jeffnet.blog','https://notes.jeffnet.blog'].includes(u.origin)){
     const img=el('img');img.alt='';img.loading='lazy';img.src=u.href;img.onerror=()=>img.remove();box.prepend(img);
    }
   }catch{}
   return box;
  }
  function draw(){
   dialog.replaceChildren();
   const top=el('div','','jd-row'),tabs=el('nav','','jd-row'),main=el('div','','jd-body');
   top.append(el('strong','Discover'),btn('Random',()=>{
    const pool=rows.filter(r=>r.key!==key);if(pool.length)go(pool[Math.floor(Math.random()*pool.length)]);
   }),btn('Close',()=>dialog.close()));
   for(const t of ['Map','Backlinks','Trails','Timeline','Revisions','Topics','All pages','Saved','History']){
    const b=btn(t,()=>open(t));b.setAttribute('aria-pressed',String(t===tab));tabs.append(b);
   }
   dialog.append(top,tabs,main);
   if(!persistent)main.append(el('small','Browser storage unavailable. Changes are temporary.'));
   const {by,incoming,out,topics}=model;
   function list(records,why=()=>'',quote=()=>'',empty='No entries yet.'){
    if(!records.length){main.append(el('p',empty));return}
    if(offset>=records.length)offset=0;
    for(const r of records.slice(offset,offset+10))main.append(card(r,why(r),quote(r)));
    if(records.length>10){
     const nav=el('div','','jd-row');
     if(offset)nav.append(btn('Previous',()=>{offset-=10;draw()}));
     nav.append(el('small',(offset+1)+'–'+Math.min(records.length,offset+10)+' of '+records.length));
     if(offset+10<records.length)nav.append(btn('Next',()=>{offset+=10;draw()}));
     main.append(nav);
    }
   }
   if(tab==='Trails'){
    const groups=j7Trails(rows);
    const picks=el('div','','jd-row');
    picks.append(btn('From this page',()=>open('Trails')));
    for(const [name,trail] of groups)picks.append(btn(name+' · '+trail.length,()=>open('Trails',name)));
    main.append(picks,el('strong',topic||'Follow the connections'));
    const trail=groups.get(topic)||j7Paths(rows,model,me);
    if(topic){
     const url=new URL(me.url);url.searchParams.set('trail',topic);
     const share=el('a','Permalink');share.href=url.href;picks.append(share);
    }
    if(!topic&&trail.length===1)main.append(el('p','No linked pages or shared tags yet. Choose another starting point in All pages.'));
    list(trail,r=>(trail.indexOf(r)+1)+' / '+trail.length+(r===me?' · Current page':''));
   }else if(tab==='Revisions'){
    main.append(el('strong',me.title),el('p',j7Stage(me)||'No maturity selected'));
    const entries=j7Log(me);
    for(const [date,note] of entries){
     const line=el('div','','jd-card');line.append(el('small',date),el('p',note));main.append(line);
    }
    if(!entries.length)main.append(el('p','No dates recorded.'));
    const post=me.kind==='post';
    const path=(post?'blogs/commits/main/posts/':'notes/commits/main/n/')+encodeURIComponent(me.id)+(post?'.html':'.md');
    const log=el('a','Full file history on GitHub ↗');log.href='https://github.com/emsuregot/'+path;log.target='_blank';log.rel='noopener noreferrer';main.append(log);
   }else if(tab==='Timeline'){
    const dates=[...new Set(rows.map(r=>r.date).filter(Boolean))].sort();
    if(!dates.length){main.append(el('p','No dated pages yet.'));return}
    const bar=el('input'),summary=el('output'),plot=el('div','','j7-plot'),caption=el('small');
    bar.type='range';bar.min=0;bar.max=dates.length-1;bar.value=dates.length-1;bar.style.width='100%';bar.setAttribute('aria-label','Published through date');
    main.append(summary,bar,plot,caption,el('small','Current links between pages published by the selected date. Undated pages are excluded.'));
    function paint(){
     const date=dates[+bar.value],s=j7Slice(rows,model,date);
     summary.textContent=date+' · '+s.visible.length+' pages · '+s.edges+' directed links';
     bar.setAttribute('aria-valuetext',date);plot.replaceChildren();
     const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
     svg.setAttribute('viewBox','0 0 600 340');svg.style.cssText='position:static;display:block;width:100%;height:auto;opacity:1';
     const points=new Map(),ordered=rows.filter(r=>r.date).sort((a,b)=>a.date.localeCompare(b.date)||a.key.localeCompare(b.key));
     ordered.forEach((r,i)=>{if(s.keys.has(r.key)){const t=i*2.4,d=Math.sqrt((i+.3)/ordered.length);points.set(r.key,[300+270*d*Math.cos(t),170+150*d*Math.sin(t)])}});
     function shape(name,attrs){const n=document.createElementNS(svg.namespaceURI,name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);svg.append(n);return n}
     for(const [k,[x,y]] of points)for(const to of out.get(k).keys())if(points.has(to)){
      const [x2,y2]=points.get(to);shape('line',{x1:x,y1:y,x2,y2,stroke:'currentColor',opacity:'.26'});
     }
     for(const [k,[cx,cy]] of points){
      const r=by.get(k),dot=shape('circle',{cx,cy,r:k===key?10:7,fill:r.kind==='post'?'#bd9257':'#779c80',tabindex:0,role:'button','aria-label':r.title});
      dot.style.cursor='pointer';dot.onfocus=dot.onmouseenter=()=>caption.textContent=r.title;
      dot.onclick=()=>{focus=r;open('Map')};dot.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();dot.onclick()}};
     }
     plot.append(svg);caption.textContent='Sage · notes    /    Ochre · posts    /    Select a dot to explore';
    }
    bar.oninput=paint;paint();
   }else if(tab==='Saved'||tab==='History'){

    const hist=tab==='History',shelf=hist?recent:saved;
    main.append(el('small','Stored in this browser on '+location.hostname+'.'));
    if(hist){
     const actions=el('div','','jd-row');
     actions.append(btn(paused()?'Resume history':'Pause history',()=>{persistent=off.put(paused()?[]:['yes']);draw()}),btn('Clear history',()=>{persistent=recent.put([]);draw()}));main.append(actions);
    }
    list(shelf.get().map(k=>by.get(k)).filter(Boolean),undefined,undefined,hist?'No reading history.':'Use Save on a page to keep it here.');
   }else if(tab==='Topics'){
    if(!topic){
     const tags=el('div','','jd-row');
     for(const [t,group] of [...topics].sort((a,b)=>b[1].length-a[1].length||a[0].localeCompare(b[0])))tags.append(btn('#'+t+' · '+group.length,()=>open('Topics',t)));
     main.append(tags.childElementCount?tags:el('p','No public tags yet.'));
    }else{
     const url=new URL(me.url);url.searchParams.set('topic',topic);
     const share=el('a','Permalink');share.href=url.href;
     const row=el('div','','jd-row');row.append(el('strong','#'+topic),share);
     for(const f of ['All','Posts','Notes']){
      const b=btn(f,()=>{filter=f;offset=0;draw()});b.setAttribute('aria-pressed',String(filter===f));row.append(b);
     }
     main.append(row);list(topics.get(topic).filter(r=>filter==='All'||filter.toLowerCase()===r.kind+'s').sort((a,b)=>String(b.date).localeCompare(String(a.date))));
    }
   }else if(tab==='All pages'){
    list([...rows].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))));
   }else if(tab==='Backlinks'){
    const links=incoming.get(key);main.append(el('strong','Links to '+me.title));
    list([...links.keys()].map(k=>by.get(k)),r=>links.get(r.key)?'Mention':'Excerpt',r=>links.get(r.key),'No other indexed page links here yet.');
   }else{
    const ins=incoming.get(focus.key),outs=out.get(focus.key);
    const near=[...new Set([...ins.keys(),...outs.keys()])].map(k=>by.get(k));
    const similar=rows.filter(r=>r!==focus&&!near.includes(r)&&r.tags.some(t=>focus.tags.includes(t)));
    const group=[...near,...similar];
    const why=r=>ins.has(r.key)?outs.has(r.key)?'Mutual':'Links here':outs.has(r.key)?'Linked from here':'Shared tag';
    const title=el('div','','jd-row');title.append(el('strong',focus.title));
    if(focus!==me)title.append(btn('Read',()=>go(focus)),btn('Reset',()=>{focus=me;open('Map')}));
    main.append(title);
    if(group.length){
     const visible=group.slice(offset,offset+10);
     const plot=el('div','','jd-plot');
     const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
     svg.setAttribute('viewBox','0 0 600 320');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');plot.append(svg);
     function node(r,x,y,center){
      const n=btn(r.title,()=>{if(center)go(r);else{focus=r;open('Map')}},center?'jd-node jd-center':'jd-node');
      n.style.left=x/6+'%';n.style.top=y/3.2+'%';n.title=r.title+' · '+(center?'Read':why(r));plot.append(n);
     }
     visible.forEach((r,i)=>{
      const left=i%2===0,count=left?Math.ceil(visible.length/2):Math.floor(visible.length/2);
      const x=left?95:505,y=(Math.floor(i/2)+.5)*320/count;
      const line=document.createElementNS(svg.namespaceURI,'line');
      for(const [k,v] of Object.entries({x1:300,y1:160,x2:x,y2:y,stroke:'currentColor','stroke-dasharray':why(r)==='Shared tag'?'5 5':'none'}))line.setAttribute(k,v);
      svg.append(line);node(r,x,y,false);
     });
     node(focus,300,160,true);main.append(plot,el('small','Select a title to explore. Solid lines show links. Dashes show shared tags.'));
    }
    list(group,why,r=>ins.get(r.key),'No connections yet. Try Topics or Random.');
   }
   dialog.scrollTop=0;
   if(dialog.open)tabs.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
  }
  const trailName=new URLSearchParams(location.search).get('trail');
  if(trailName&&j7Trails(rows).has(trailName)){open('Trails',trailName);return}
  const topicName=new URLSearchParams(location.search).get('topic');
  if(topicName&&rows.some(r=>r.tags.includes(topicName)))open('Topics',topicName);
 }
 a.addEventListener('jd-ready',ready,{signal});ready();
}

/*
JEFFNET P1 adapts the ewan-timeline client and styles from Ewan Pedersen’s ewan.my, snapshot e2ee5ee3e4f7715095521ef6216335225c2fdec4. Source https://github.com/Gassandrid/ewan.my

MIT License

Copyright (c) 2021 jackyzha0

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
// Activity dates are civil dates, independent of the visitor's UTC offset.
function p1Calendar(rows,limit){
 const seen=new Set(),notes=[],events=[];
 const valid=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&d<=limit&&!!jhDate(d);
 for(const row of rows){
  if(!['post','note'].includes(row.kind)||!row.key||seen.has(row.key))continue;
  if([row,row.props].some(x=>x&&(['private','unlisted','hidden','draft','disabled'].some(k=>/^(true|1|yes)$/i.test(String(x[k]).trim()))||['publish','public','published','enabled'].some(k=>/^(false|0|no)$/i.test(String(x[k]).trim()))||/^(scheduled|private|draft|unlisted|hidden|disabled)$/i.test(String(x.status||x.visibility||'').trim()))))continue;
  if(String(row.folder||'').split('/').some(k=>k.trim().toLowerCase()==='private'))continue;
  const start=String(row.date||'').slice(0,10);
  if(start&&!valid(start))continue;
  seen.add(row.key);
  const edits=new Map();
  for(const [day,label] of j7Log(row)){
   if(valid(day)&&(!start||day>start)&&!edits.has(day))edits.set(day,label==='Last updated'?'':String(label).slice(0,100));
  }
  if(!start&&!edits.size)continue;
  const id=notes.push([row.url,row.title,row.kind])-1;
  if(start)events.push([start,0,id]);
  for(const [day,label] of edits)events.push([day,1,id,label]);
 }
 return {notes,events:events.sort((x,y)=>x[0].localeCompare(y[0])||x[1]-y[1])};
}
function p1Activity(a,bar,toggle,signal){
 const DAY=864e5,PITCH=6,MONTHS='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
 const today=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/DAY};
 const dayIndex=s=>Date.parse(s+'T00:00:00Z')/DAY;
 const esc=v=>String(v).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const seg=(n,base,cap)=>Math.min(cap,Math.round(base*(.1+.9*Math.sqrt(n))));
 const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const on=(node,type,fn,opts={})=>node.addEventListener(type,fn,{...opts,signal});
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 function go(url,e){
  const link=el('a');link.href=url;
  if(e.ctrlKey||e.metaKey){link.target='_blank';link.rel='noopener'}
  root.append(link);link.click();link.remove();
 }
 const drop=el('div','p1-drop'),panel=el('div','p1-panel'),root=el('div','p1-calendar');
 drop.id='p1-calendar-panel';root.dataset.dir='down';panel.append(root);drop.append(panel);bar.after(drop);
 toggle.classList.remove('jh-read');toggle.classList.add('p1-toggle');
 toggle.title='Writing timeline';toggle.setAttribute('aria-label',toggle.title);
 toggle.setAttribute('aria-controls',drop.id);toggle.setAttribute('aria-expanded','false');
 let built=false,settle=0,reset=()=>{};
 const isOpen=()=>drop.hasAttribute('data-open');
 function set(open){
  clearTimeout(settle);
  drop.removeAttribute('data-settled');
  drop.toggleAttribute('data-open',open);drop.inert=!open;
  toggle.setAttribute('aria-expanded',String(open));
  if(!open){reset();return}
  if(!built){
   const limit=new Date(today()*DAY).toISOString().slice(0,10);
   const data=p1Calendar(a.jhMap.rows,limit);
   if(!data.events.length)root.textContent='No dated writing available.';
   else build(root,data,on);
   built=true;
  }
  root.querySelector('.p1-scroll')?.focus({preventScroll:true});
  settle=setTimeout(()=>drop.setAttribute('data-settled',''),reduce.matches?0:320);
 }
 toggle.onclick=()=>set(!isOpen());
 on(doc,'keydown',e=>{
  if(!isOpen()||e.key!=='Escape'||doc.querySelector('dialog[open]')||e.target?.closest?.('.jh-meta,.jr-settings,.jr-outline'))return;
  e.preventDefault();e.stopPropagation();
  if(root.hasAttribute('data-active')){reset();root.querySelector('.p1-scroll')?.focus({preventScroll:true});return}
  set(false);toggle.focus({preventScroll:true});
 },{capture:true});
 signal.addEventListener('abort',()=>{clearTimeout(settle);drop.remove()},{once:true});
 // Adapted from Ewan Pedersen's ewan-timeline client, see NOTICE.txt.
 function build(root, json, on) {
    const { notes, events } = json
    if (!events.length) throw new Error("empty")
    const first = Math.min(dayIndex(events[0][0]),today()-Math.max(119,Math.ceil(root.clientWidth/PITCH)))
    if(today()-first>36525){
      root.style.overflow='auto'
      for(const [day,,id] of [...events].reverse()){
       const line=el('div'),l=el('a','',notes[id][1]);l.href=notes[id][0];line.append(day+' · ',l);root.append(line)
      }
      return
    }
    const n = Math.max(today(), dayIndex(events.at(-1)[0])) - first + 1
    const days = new Array(n).fill(null)
    for (const [iso, k, note, label, anchor] of events) {
      const i = dayIndex(iso) - first
      if (i >= 0 && i < n) (days[i] ??= []).push({ k, note, label, anchor })
    }

    let html = ""
    for (let i = 0; i < n; i++) {
      const date = new Date((first + i) * DAY)
      const month = date.getUTCDate() === 1
      const list = days[i]
      let inner = '<i class="p1-t"></i>'
      if (list) {
        const created = list.filter((e) => !e.k).length
        const updated = list.length - created
        inner =
          (created ? `<i class="p1-n" style="height:${seg(created, 11, 34)}px"></i>` : "") +
          (updated ? `<i class="p1-u" style="height:${seg(updated, 8, 12)}px"></i>` : "")
      }
      html += `<span class="p1-d" style="--i:${i}"${list ? " data-a" : ""}${month ? " data-m" : ""}>${inner}</span>`
      const m = date.getUTCMonth()
      const roomy = i === 0 && 32 - date.getUTCDate() > 10
      if (month || roomy) {
        const text =
          m === 0
            ? date.getUTCFullYear()
            : i === 0
              ? `${MONTHS[m]} ${date.getUTCFullYear()}`
              : MONTHS[m]
        html += `<span class="p1-m" style="--i:${i}">${text}</span>`
      }
    }

    root.innerHTML =
      `<div class="p1-scroll" tabindex="0" role="group" aria-label="Notes by day">` +
      `<div class="p1-track" style="width:calc(var(--p1-pad) * 2 + ${n} * var(--p1-pitch))">` +
      `<span class="p1-cursor"></span>${html}</div></div>` +
      `<div class="p1-card" aria-live="polite"></div>`
    const scroll = root.querySelector(".p1-scroll")
    const track = root.querySelector(".p1-track")
    const card = root.querySelector(".p1-card")
    const dayEls = track.querySelectorAll(".p1-d")
    const touch = matchMedia("(hover: none)").matches
    const active = days.flatMap((d, i) => (d ? [i] : []))
    let pad = 0
    let sel = -1
    let pinned = false
    let hoverX = null
    let lifted = []

    const href = (e) => notes[e.note][0]
    const dayAt = (x) =>
      clamp(Math.floor((x - track.getBoundingClientRect().left - pad) / PITCH), 0, n - 1)
    // Days with notes pull the cursor from two days away.
    const snap = (i) => {
      if (days[i]) return i
      for (let d = 1; d <= 2; d++) {
        if (days[i - d]) return i - d
        if (days[i + d]) return i + d
      }
      return i
    }

    function lift(c) {
      for (const el of lifted) el.style.transform = ""
      lifted = []
      if (c < 0) return
      for (let d = -4; d <= 4; d++) {
        const el = dayEls[c + d]
        if (!el) continue
        el.style.transform = `scaleY(${(1 + 0.25 * Math.exp(-(d * d) / 3)).toFixed(3)})`
        lifted.push(el)
      }
    }

    function place() {
      if (sel < 0) return
      const x = pad + sel * PITCH + PITCH / 2 - scroll.scrollLeft
      const width = card.offsetWidth
      root.style.setProperty("--x", `${clamp(x - width / 2, 0, root.clientWidth - width)}px`)
    }

    function render(i) {
      const date = new Date((first + i) * DAY)
      const list = days[i] ?? []
      card.innerHTML =
        `<time>${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}</time>` +
        (list.length
          ? `<ul>${list
              .map((e) => {
                const sub = e.k && e.label && !/^update$/i.test(e.label) ? e.label : ""
                return (
                  `<li><a href="${esc(href(e))}"><span class="p1-k" data-k="${e.k}">${e.k ? "update" : notes[e.note][2]==="note"?"new note":"new post"}</span>` +
                  `${esc(notes[e.note][1])}${sub ? `<span class="p1-sub"> — ${esc(sub)}</span>` : ""}</a></li>`
                )
              })
              .join("")}</ul>`
          : "")
      card.scrollTop = 0
    }

    function select(i) {
      if (i === sel) return false
      dayEls[sel]?.classList.remove("on")
      sel = i
      lift(i)
      if (i < 0) {
        delete root.dataset.active
        return true
      }
      dayEls[i].classList.add("on")
      root.style.setProperty("--c", String(i))
      render(i)
      root.dataset.active = ""
      place()
      return true
    }

    const unpin = () => {
      pinned = false
      delete root.dataset.pinned
    }

    reset=()=>{unpin();hoverX=null;select(-1);delete root.dataset.engaged}
    function activate(i, event) {
      const list = days[i]
      if (pinned && i === sel) return unpin()
      unpin()
      if (list?.length === 1) return go(href(list[0]), event)
      select(i)
      if (list) {
        pinned = true
        root.dataset.pinned = ""
      }
    }

    function reveal(i) {
      const x = pad + i * PITCH
      if (touch) scroll.scrollLeft = i * PITCH
      else if (x < scroll.scrollLeft + 24 || x > scroll.scrollLeft + scroll.clientWidth - 24)
        scroll.scrollLeft = x - scroll.clientWidth / 2
    }

    const edges = () => {
      const max = scroll.scrollWidth - scroll.clientWidth
      scroll.toggleAttribute("data-start", scroll.scrollLeft > 1)
      scroll.toggleAttribute("data-end", scroll.scrollLeft < max - 1)
    }

    const setPad = () => {
      pad = touch ? Math.max(0, scroll.clientWidth / 2 - PITCH / 2) : 0
      root.style.setProperty("--p1-pad", `${pad}px`)
    }

    if (touch) root.dataset.touch = ""
    setPad()
    scroll.scrollLeft = scroll.scrollWidth
    edges()
    root.dataset.state = "ready"

    on(window, "resize", () => {
      setPad()
      edges()
      place()
    })
    on(document, "pointerdown", (e) => {
      if (root.contains(e.target)) return
      unpin()
      select(-1)
    })

    let frame = 0
    signal.addEventListener("abort",()=>cancelAnimationFrame(frame),{once:true})
    on(
      scroll,
      "scroll",
      () => {
        if (frame) return
        frame = requestAnimationFrame(() => {
          frame = 0
          edges()
          if (touch) {
            if (!root.hasAttribute("data-engaged")) return
            const i = clamp(Math.round(scroll.scrollLeft / PITCH), 0, n - 1)
            select(i)
          } else if (hoverX !== null && !pinned) select(snap(dayAt(hoverX)))
          else place()
        })
      },
      { passive: true },
    )

    if (touch) {
      on(scroll, "touchstart", () => (root.dataset.engaged = ""), { passive: true })
      on(scroll, "click", (e) => {
        root.dataset.engaged = ""
        const i = snap(dayAt(e.clientX))
        if (i === sel && days[i]?.length === 1) return go(href(days[i][0]), e)
        scroll.scrollTo({ left: i * PITCH, behavior: reduce.matches?"auto":"smooth" })
        select(i)
      })
    } else {
      let drag = null
      on(scroll, "pointerdown", (e) => {
        if (e.pointerType === "touch" || e.button !== 0) return
        drag = { x: e.clientX, left: scroll.scrollLeft, moved: false }
      })
      on(scroll, "pointermove", (e) => {
        if (e.pointerType === "touch") return
        hoverX = e.clientX
        if (drag) {
          const dx = e.clientX - drag.x
          if (!drag.moved && Math.abs(dx) > 4) {
            drag.moved = true
            scroll.dataset.dragging = ""
            scroll.setPointerCapture(e.pointerId)
          }
          if (drag.moved) {
            scroll.scrollLeft = drag.left - dx
            return
          }
        }
        if (!pinned) select(snap(dayAt(e.clientX)))
      })
      on(scroll,"pointercancel",()=>{drag=null;delete scroll.dataset.dragging})
      on(scroll, "pointerup", (e) => {
        if (e.pointerType === "touch") return
        const d = drag
        drag = null
        delete scroll.dataset.dragging
        if (d && !d.moved) activate(snap(dayAt(e.clientX)), e)
      })
      on(scroll, "pointerleave", (e) => {
        if (e.pointerType === "touch" || drag?.moved) return
        hoverX = null
        if (!pinned) select(-1)
      })
    }

    on(scroll, "keydown", (e) => {
      let i = -1
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const dir = e.key === "ArrowRight" ? 1 : -1
        const from = sel >= 0 ? sel : dir > 0 ? -1 : n
        i =
          dir > 0 ? (active.find((a) => a > from) ?? -1) : (active.findLast((a) => a < from) ?? -1)
      } else if (e.key === "Home") i = active[0]
      else if (e.key === "End") i = active.at(-1)
      else if (e.key === "Enter" && sel >= 0) {
        e.preventDefault()
        activate(sel, e)
        if (pinned) card.querySelector("a")?.focus()
        return
      } else if (e.key === "Escape") {
        unpin()
        select(-1)
        return
      } else return
      e.preventDefault()
      if (i < 0) return
      unpin()
      reveal(i)
      select(i)
    })
    on(root, "keydown", (e) => {
      if (e.key !== "Escape" || !card.contains(e.target)) return
      unpin()
      scroll.focus()
    })
    on(root, "focusout", (e) => {
      if (root.contains(e.relatedTarget)) return
      unpin()
      if (hoverX === null) select(-1)
    })
  }


}
function p1Details(a,meta,item,signal){
 const drawer=el('span','p1-drawer');
 drawer.id='p1-article-info';drawer.setAttribute('role','region');drawer.hidden=true;
 let current=null,pinned=false,timer;
 const stop=()=>clearTimeout(timer);
 function close(){
  stop();current?.setAttribute('aria-expanded','false');current=null;pinned=false;
  drawer.hidden=true;
 }
 function delay(){stop();timer=setTimeout(()=>{if(!pinned)close()},150)}
 function trigger(b,label,fill){
  b.setAttribute('aria-controls',drawer.id);b.setAttribute('aria-label',label);b.setAttribute('aria-expanded','false');
  function open(){
   stop();if(current===b)return;
   close();current=b;b.setAttribute('aria-expanded','true');
   drawer.setAttribute('aria-label',label);drawer.replaceChildren();fill();drawer.hidden=false;
  }
  b.onpointerenter=e=>{if(e.pointerType==='mouse'&&!pinned)open()};
  b.onpointerleave=delay;
  b.onfocus=()=>{if(b.matches(':focus-visible'))open()};
  b.onclick=()=>{if(pinned&&current===b){close();return}open();pinned=true};
 }
 function line(label,value){
  const row=el('span','p1-row');row.append(el('span','',label),el('span','',value));drawer.append(row);
 }
 const date=meta.querySelector('time'),stats=meta.querySelector('.jh-stats'),graph=meta.querySelector('.jh-map');
 if(date){
  const b=button('',()=>{});b.className='p1-date';date.replaceWith(b);b.append(date);date.removeAttribute('title');
  trigger(b,'Publication history · '+date.textContent,()=>{
   line('Published',date.textContent+(item.time?' · '+item.time:''));
   if(jhDate(item.updated))line('Modified on',jhDate(item.updated));
   for(const [when,label] of j7Log(item)){
    if(jhDate(when)&&!['Published','Last updated'].includes(label))line(jhDate(when),label);
   }
  });
 }
 if(stats){
  const b=button(stats.textContent,()=>{});b.className='p1-stats';stats.replaceWith(b);
  trigger(b,'Reading details · '+b.textContent,()=>{
   line('Length',item.words.toLocaleString()+' words · '+b.textContent);
   if(j7Stage(item))line('Stage',j7Stage(item));
   if(item.category||item.folder)line('Filed under',String(item.category||item.folder));
   const sections=[...a.querySelectorAll(':scope > h2,:scope > h3')];
   if(sections.length)line('Headings',String(sections.length));
  });
 }
 if(graph){
  graph.removeAttribute('title');
  trigger(graph,'Connected pages · '+a.jhMap.count,()=>{
   const {model,key}=a.jhMap;
   for(const [label,edges] of [['Links here',model.incoming.get(key)],['Links from here',model.out.get(key)]]){
    if(!edges.size)continue;
    drawer.append(el('strong','',label+' · '+edges.size));
    for(const id of edges.keys()){
     const r=model.by.get(id);if(!r)continue;
     const link=el('a','',r.title);link.href=r.url;drawer.append(link);
    }
   }
   if(!a.jhMap.count)drawer.append(el('span','','No direct connections yet.'));
   drawer.append(button('Open Discover ↗',()=>{close();a.jhMap.open()}));
  });
 }
 meta.append(drawer);
 drawer.onpointerenter=stop;drawer.onpointerleave=delay;
 drawer.onfocusin=()=>{stop();pinned=true};
 meta.onfocusout=e=>{if(!meta.contains(e.relatedTarget)&&!pinned)close()};
 meta.onkeydown=e=>{if(e.key==='Escape'&&current){e.stopPropagation();e.preventDefault();const b=current;b.focus();close()}};
 const outside=e=>{if(!meta.contains(e.target))close()};
 doc.addEventListener('pointerdown',outside,{signal});doc.addEventListener('focusin',outside,{signal});
 signal.addEventListener('abort',close,{once:true});
}

function jhDate(value){
 const v=String(value||'').slice(0,10);
 if(!/^\d{4}-\d\d-\d\d$/.test(v))return '';
 const d=new Date(v+'T00:00:00Z');
 return Number.isFinite(+d)&&d.toISOString().startsWith(v)?d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'';
}
function jhHeader(a,controls,signal){
 const title=a.querySelector(':scope > h1');
 if(!title?.tagName)return;
 a.classList.add('jh-page');
 if(doc.head&&!doc.getElementById('p0-fonts')){
  const faces=doc.createElement('link');
  faces.id='p0-fonts';faces.rel='stylesheet';
  faces.href='https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=Newsreader:ital,wght@0,400;0,500;1,400&display=swap';
  doc.head.append(faces);
 }
 let bar=a.querySelector(':scope > .crumbs')||a.closest('.view')?.querySelector('.pa-crumbs');
 const anchor=(label,url)=>{const l=el('a','',label);l.href=url;return l};
 if(!bar){
  bar=el('nav','crumbs');
  const current=el('span','',title.textContent);current.setAttribute('aria-current','page');bar.append(anchor('Home','/'),el('i','','›'),anchor('Writing','/index.html#/writing'),el('i','','›'),current);
  title.before(bar);
 }
 bar.classList.add('jh-bar');bar.setAttribute('aria-label','Breadcrumb');
 let trail=bar.querySelector('.pa-trail');
 if(!trail){
  trail=el('span','jh-trail');
  if(a.classList.contains('note-main'))trail.append(anchor('Home','https://jeffnet.blog/'),el('i','','›'));
  for(const n of [...bar.childNodes]){
   if(n.nodeType===3&&n.textContent.trim()==='/'){const sep=el('i','','›');trail.append(sep);continue}else if(n.nodeType===3&&!n.textContent.trim())continue;
   else if(n.textContent.trim()==='/'){trail.append(el('i','','›'));continue}
   trail.append(n);
  }
  bar.append(trail);
 }
 trail.classList.add('jh-trail');
 const icons=el('span','jh-icons');
 bar.append(icons);
 function icon(label,path,fn){
  const b=button('',fn);b.className='jh-icon';b.title=label;b.setAttribute('aria-label',label);
  b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round">'+path+'</svg>';
  icons.append(b);return b;
 }
 const read=icon('Reading settings','<path d="M3 5v9m5-9v15m5-15v6m5-6v11m4-11v5"/>',()=>controls.firstElementChild.click());
 read.classList.add('jh-read');
 const theme=doc.querySelector('#theme-toggle,.theme-toggle,#pa-theme');
 if(theme)icon('Switch colour theme','<circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',()=>theme.click());
 const more=icon('Article tools','<path stroke-width="3.6" d="M4 12h.01M12 12h.01M20 12h.01"/>',()=>expand(!a.classList.contains('jh-open')));
 function expand(open){a.classList.toggle('jh-open',open);more.setAttribute('aria-expanded',String(open))}
 expand(false);
 doc.addEventListener('keydown',e=>{if(e.key==='Escape'&&a.classList.contains('jh-open')){expand(false);more.focus()}},{signal});
 doc.addEventListener('click',e=>{if(!more.contains(e.target)&&!e.target.closest('.jw-tools,.jr-controls'))expand(false)},{signal});
 let timeline=false,details;
 signal.addEventListener('abort',()=>details?.abort(),{once:true});
 function render(){
  if(!timeline&&a.jhMap?.rows){
   p1Activity(a,bar,read,signal);timeline=true;
  }
  const item=a.jhItem;if(!item)return;
  let meta=a.querySelector(':scope > .meta');
  if(!meta){meta=el('p','meta');title.after(meta)}
  meta.classList.add('jh-meta');meta.replaceChildren();
  function stamp(v,label){
   const date=jhDate(v);if(!date)return;
   const t=el('time','',label+date);t.dateTime=String(v).slice(0,10);
   t.title=label?label+date:'Published '+date+(item.time?' · '+item.time:'');meta.append(t);
  }
  stamp(item.date,'');
  let detail=a.querySelector(':scope > .jh-detail');
  const revised=jhDate(item.updated),stage=j7Stage(item);
  if(revised||stage){
   if(!detail){detail=el('div','jh-detail');meta.after(detail)}
   detail.replaceChildren();
   if(revised){
    const t=el('time','','Modified on '+revised);t.dateTime=String(item.updated).slice(0,10);detail.append(t);
   }
   if(stage)detail.append((revised?' · ':'')+stage);
  }else detail?.remove();
  const count=item.words.toLocaleString()+' words',min=Math.max(1,Math.ceil(item.words/210))+' min read';
  const stats=el('span','jh-stats',min);stats.title=count;meta.append(stats);
  const tags=el('span','jh-tags');tags.setAttribute('aria-label','Topics');
  for(const t of String(item.tags||'').split(',').map(t=>t.trim().replace(/^#/,'')).filter(Boolean)){
   if(tags.childNodes.length)tags.append(' · ');
   tags.append(anchor(t,'https://jeffnet.blog/index.html#/tag/'+t.split('/').map(encodeURIComponent).join('/')));
  }
  if(tags.childNodes.length)meta.append(tags);
  if(a.jhMap){
   const b=button('',a.jhMap.open);b.className='jh-map';
   b.innerHTML='<svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true" stroke="currentColor" fill="none" stroke-width="1.5"><path d="M5 13l4-7m2 0 4 7"/><circle cx="10" cy="4" r="2.4"/><circle cx="4" cy="15" r="2.4"/><circle fill="currentColor" cx="16" cy="15" r="2.4"/></svg>';
   b.append(String(a.jhMap.count),'⌄');b.title='Discover · '+a.jhMap.count+' connected pages';b.setAttribute('aria-label',b.title);meta.append(b);
  }
  if(meta.nodeType===1){
   details?.abort();details=new AbortController();p1Details(a,meta,item,details.signal);
  }
  const info=a.querySelector(':scope > .jw-tools .jw-info');
  if(info){info.textContent=[count,item.category].filter(Boolean).join(' · ');info.hidden=false}
 }
 render();a.addEventListener('jw-ready',render,{signal});a.addEventListener('jd-ready',render,{signal});
 signal.addEventListener('abort',()=>{icons.remove();a.classList.remove('jh-page','jh-open');bar.classList.remove('jh-bar')},{once:true});
}
function j6UI(a,controls,signal){
 if(!a.parentElement)return;
 function combine(){
  const tools=a.querySelector(':scope > .jw-tools'),meta=a.querySelector(':scope > .meta');
  if(!tools)return;
  const info=tools.querySelector('.jw-info');
  if(info&&meta){meta.dataset.count=info.textContent;info.hidden=true}
  if(!tools.contains(controls))tools.prepend(controls);
 }
 combine();a.addEventListener('jw-ready',combine,{signal});
 if(typeof jhHeader==='function')jhHeader(a,controls,signal);
 const shell=a.closest('.note-layout,main')||a.parentElement;
 
 const headings=new Map();
 function wire(){
  for(const nav of shell.querySelectorAll('.note-left .note-contents,.note-side .side-library,.pa-left .pa-tl,.pa-right .pa-library,.note-left .side-linked')){
   if(nav.dataset.j6)continue;
   const h=nav.querySelector(':scope > h2');if(!h)continue;
   nav.dataset.j6='1';
   const key='section:'+nav.classList[0]+':'+h.textContent.trim();
   const b=button(h.textContent,()=>{const closed=!nav.classList.contains('j6-folded');save(key,String(closed));paint(closed)});
   b.className='j6-section';h.replaceChildren(b);
   function paint(closed=read(key)==='true'){nav.classList.toggle('j6-folded',closed);b.setAttribute('aria-expanded',String(!closed))}
   paint();
   for(const link of nav.querySelectorAll('a[href^="#"]')){
    const heading=doc.getElementById(link.hash.slice(1));
    if(heading&&a.contains(heading)){headings.set(heading,link)}
   }
   for(const folder of nav.querySelectorAll('details')){
    const parts=[];let node=folder;
    while(node&&node!==nav){if(node.tagName==='DETAILS')parts.unshift(node.querySelector('summary')?.textContent.trim());node=node.parentElement}
    const k='folder:'+JSON.stringify(parts);
    const current=folder.querySelector('li.is-current>a,[aria-current="page"]');
    if(current){folder.open=true;current.setAttribute('aria-current','page')}
    else if(read(k)!==null)folder.open=read(k)==='true';
    folder.addEventListener('toggle',()=>save(k,String(folder.open)),{signal});
   }
  }
 }
 wire();
 const observer=new MutationObserver(wire);
 for(const side of shell.querySelectorAll('.note-left,.note-side,.pa-left,.pa-right'))observer.observe(side,{childList:true,subtree:true});
 signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
 let last;
 return (top,progress)=>{
  shell.style?.setProperty('--p1-progress',String(progress||0));
  let active;
  for(const [h,link] of headings){
   if(!h.isConnected||!h.getClientRects().length)continue;
   if(!active||h.getBoundingClientRect().top<=top+105)active=link;
  }
  if(last!==active){
   last?.removeAttribute('aria-current');active?.setAttribute('aria-current','location');last=active;
   const side=active?.closest('.note-left,.pa-left');
   if(side&&side.scrollHeight>side.clientHeight&&getComputedStyle(side).position!=='static'){
    const box=side.getBoundingClientRect(),r=active.getBoundingClientRect();
    if(r.top<box.top||r.bottom>box.bottom)side.scrollTop+=r.top-box.top-side.clientHeight/3;
   }
  }
 };
}

// Responsive readers keep src intact for downloads and the original viewer.
function j6Sources(url,entry){
 if(!entry||!(entry.w>0&&entry.h>0)||!Array.isArray(entry.variants))return '';
 return entry.variants.filter(([p,w])=>/^reader-images\/[a-f0-9]{20}-\d+\.webp$/.test(p)&&Number.isInteger(w)&&w>0)
  .map(([p,w])=>url.origin+'/'+p+' '+w+'w').join(', ');
}
function j6Images(article,signal){
 if(!article.parentElement)return;
 const indexes=new Map();
 function scan(){
  for(const img of article.querySelectorAll('img[src]:not([srcset]):not([data-j6]):not(.web-button)')){
   let url,key;
   try{url=new URL(img.src);key=decodeURIComponent(url.pathname)}catch{continue}
   if(!['https://jeffnet.blog','https://notes.jeffnet.blog',location.origin].includes(url.origin)||!/^\/(images|img)\//.test(key)||img.closest('.comments,.jb,.imgview'))continue;
   img.dataset.j6='pending';
   if(!indexes.has(url.origin))indexes.set(url.origin,fetch(url.origin+'/reader-images/index.json',{cache:'no-cache',signal}).then(r=>r.ok?r.json():{}).catch(()=>({})));
   indexes.get(url.origin).then(index=>{
    if(signal.aborted||!img.isConnected||img.src!==url.href)return;
    const data=index[key],set=j6Sources(url,data);
    if(!set){img.dataset.j6='original';return}
    if(!img.hasAttribute('width')&&!img.hasAttribute('height')){img.width=data.w;img.height=data.h}
    img.decoding='async';
    img.addEventListener('error',()=>{
     img.removeAttribute('srcset');img.removeAttribute('sizes');img.dataset.j6='original';img.src=url.href;
    },{once:true});
    img.dataset.j6='responsive';
    img.sizes='auto, (max-width: 750px) 94vw, 740px';img.srcset=set;
   });
  }
 }
 const watcher=new MutationObserver(changes=>{
  if(changes.some(c=>[...c.addedNodes].some(n=>n.nodeType===1&&(n.tagName==='IMG'||n.querySelector('img')))))scan();
 });
 watcher.observe(article,{subtree:true,childList:true});signal.addEventListener('abort',()=>watcher.disconnect(),{once:true});scan();
}

let article,cleanup=()=>{},settings,outline;
function setup(){
 const next=doc.querySelector('.note-main')||(body.dataset.page==='post'&&(!body.dataset.publish||body.dataset.publish<=nowStamp())?doc.querySelector('article.article'):null);
 if(next===article)return;
 cleanup();article=next;if(!next)return;
 const a=next,view=body.classList.contains('post-app')?a.closest('.view'):null;
 const path=location.pathname==='/'?location.hash:location.pathname;
 const key='read:'+path,old=+read(key);
 const ac=new AbortController(),opts={signal:ac.signal};
 body.classList.add('jr-reading');
 const controls=el('div','jr-controls'),meter=el('div','jr-meter');
 meter.setAttribute('aria-hidden','true');
 settings=el('div','jr-settings');outline=el('nav','jr-outline');
 outline.setAttribute('aria-label','On this page');
 settings.hidden=outline.hidden=true;body.append(settings,outline,meter);
 const meta=a.querySelector(':scope > .meta,:scope > h1');
 (a.querySelector(':scope > .meta')||meta)?.after(controls);
 const toggle=button('Reading',()=>{outline.hidden=true;settings.hidden=!settings.hidden;toggle.setAttribute('aria-expanded',String(!settings.hidden))});
 controls.append(toggle);
 jdStart(a,controls,openPanel,ac.signal);
 const spy6=j6UI(a,controls,ac.signal);
 j6Images(a,ac.signal);
 const focus=button('Hestia Focus',()=>setFocus(!body.classList.contains('jr-clean')));
 function setFocus(yes){body.classList.toggle('jr-clean',yes);focus.setAttribute('aria-pressed',yes);focus.textContent=yes?'Exit focus':'Hestia Focus';ask()}
 const side=button('Open links in panels',()=>{linksInPanel=!linksInPanel;side.setAttribute('aria-pressed',linksInPanel)});
 settings.append(focus);
 if(!framed){
  const restore=button('Show pinned pages',()=>{if(stack){stack.hidden=false;body.classList.add('jr-split');activate(current);settings.hidden=true}});
  restore.hidden=true;
  toggle.addEventListener('click',()=>restore.hidden=!stack?.hidden);
  settings.append(side,restore);
 }
 const ranges=[];
 for(const [name,label,min,max,step,initial,unit] of [['size','Text',14,26,.2,17.6,'px'],['spacing','Spacing',1.3,2.2,.1,1.7,''],['width','Width',440,940,2,654,'px']]){
  const row=el('label','',label),range=el('input'),out=el('output');
  range.type='range';range.min=min;range.max=max;range.step=step;range.value=read('pref-'+name)||initial;range.setAttribute('aria-label',label);
  function paint(){out.textContent=range.value+unit;if(read('pref-'+name))root.style.setProperty('--jr-'+name,range.value+unit);else root.style.removeProperty('--jr-'+name)}
  range.oninput=()=>{body.classList.add('jr-custom');save('pref-'+name,range.value);paint();ask()};
  if(read('pref-'+name))body.classList.add('jr-custom');
  paint();ranges.push(()=>{range.value=initial;save('pref-'+name,'');paint()});row.append(range,out);settings.append(row);
 }
 settings.append(button('Reset type',()=>{ranges.forEach(f=>f());body.classList.remove('jr-custom');ask()}),button('Done',()=>{settings.hidden=true;toggle.focus()}));
 const titles=Array.from(a.children).filter(x=>/^H[2-6]$/.test(x.tagName));
 const folded=new Set(),sections=new Map(),jumps=[];
 function refresh(){
  const hidden=new Set();
  for(const h of folded)for(const node of foldRange(h))hidden.add(node);
  for(const node of a.children)node.classList.toggle('jr-folded',hidden.has(node));
  for(const [h,b] of sections)b.setAttribute('aria-expanded',String(!folded.has(h)));
  ask();
 }
 function reveal(node){for(const h of folded)if(foldRange(h).some(n=>n.contains(node)))folded.delete(h);refresh()}
 for(const h of titles){
  const title=h.textContent.trim();
  const b=button('',()=>{if(folded.has(h))folded.delete(h);else folded.add(h);refresh()});
  b.classList.add('jr-fold');b.setAttribute('aria-label','Toggle '+title);b.setAttribute('aria-expanded','true');
  sections.set(h,b);h.prepend(b);
  const jump=button(title,()=>{reveal(h);h.scrollIntoView({block:'start'});if(small.matches)outline.hidden=true});
  jump.style.paddingLeft=(6+(+h.tagName[1]-2)*12)+'px';outline.append(jump);jumps.push(jump);
 }
 if(titles.length){
  controls.append(button('Contents',()=>{settings.hidden=true;outline.hidden=!outline.hidden;ask()}));
  outline.prepend(button('Close contents',()=>outline.hidden=true));
 }
 for(const note of a.querySelectorAll('aside.jn-sidenote')){
  const d=el('details','jn-callout jn-sidenote'),label=note.querySelector('.jn-caption');
  const summary=el('summary');if(label)summary.append(...label.childNodes);else summary.textContent='Sidenote';d.append(summary);label?.remove();d.append(...note.childNodes);d.open=!small.matches;note.replaceWith(d);
 }
 margins(a,ac.signal);
 a.addEventListener('click',e=>{
  const ref=e.target.closest('.fn-ref');if(!ref)return;
  const text=doc.getElementById(ref.hash.slice(1));if(!text)return;
  e.preventDefault();e.stopImmediatePropagation();
  const prev=ref.parentElement.nextElementSibling;
  if(prev?.classList.contains('jr-foot')){prev.remove();return}
  const box=el('span','jn-sidenote jr-foot',text.textContent.replace(/[↩↵↑]$/,''));
  box.style.display='block';ref.parentElement.after(box);
 },{capture:true,signal:ac.signal});
 doc.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');
  if(link?.hash){const dest=doc.getElementById(link.hash.slice(1));if(dest&&a.contains(dest))reveal(dest)}
  if(!e.target.closest(".jh-read")&&!controls.contains(e.target)&&!settings.contains(e.target)&&!outline.contains(e.target)){settings.hidden=outline.hidden=true;toggle.setAttribute('aria-expanded','false')}
 },{capture:true,signal:ac.signal});
 let raf=0,timer,last=0,moved=false;
 function bounds(){
  const r=a.getBoundingClientRect(),top=view?view.getBoundingClientRect().top:0;
  const last=a.querySelector(':scope > .share,:scope > .comments');
  const bottom=last?last.getBoundingClientRect().top:r.bottom;
  return {top,offset:top-r.top,length:Math.max(0,bottom-r.top-(view?view.clientHeight:innerHeight))};
 }
 function update(){
  raf=0;const {top,offset,length}=bounds();
  last=length?Math.max(0,Math.min(1,offset/length)):0;
  spy6?.(top,last);meter.style.transform='scaleX('+last+')';
  if(!outline.hidden){
   let active=0;
   titles.forEach((h,i)=>{if(h.getClientRects().length&&h.getBoundingClientRect().top<=top+105)active=i});
   jumps.forEach((j,i)=>j.setAttribute('aria-current',String(i===active)));
  }
 }
 function ask(){if(!raf)raf=requestAnimationFrame(update)}
 function remember(){if(moved&&!framed)save(key,last)}
 (view||window).addEventListener('scroll',()=>{moved=true;ask();clearTimeout(timer);timer=setTimeout(remember,350)},opts);
 window.addEventListener('pagehide',remember,opts);window.addEventListener('resize',ask,opts);
 const observer=new ResizeObserver(ask);observer.observe(a);
 if(framed&&window.name==='jeffnet-reader')setFocus(true);
 if(old>.03&&old<.98&&!framed&&(!location.hash||location.pathname==='/')){
  const resume=button('Resume '+Math.round(old*100)+'%',()=>{
   const {length,offset}=bounds();(view||window).scrollBy({top:old*length-offset,behavior:'instant'});resume.remove();
  });controls.append(resume);
 }
 ask();
 cleanup=()=>{remember();clearTimeout(timer);cancelAnimationFrame(raf);ac.abort();observer.disconnect();for(const n of [settings,outline,meter,controls])n.remove();body.classList.remove('jr-reading','jr-clean','jr-custom');root.style.removeProperty('--jr-width');linksInPanel=false};
}
window.addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.key!=='Escape'||doc.querySelector('dialog[open]'))return;
 if(settings&&!settings.hidden)settings.hidden=true;
 else if(outline&&!outline.hidden)outline.hidden=true;
 else if(stack&&!stack.hidden){if(current.pinned){stack.hidden=true;body.classList.remove('jr-split')}else remove(current)}
 else if(body.classList.contains('jr-clean'))settings?.querySelector('button')?.click();
});
setup();
const app=doc.getElementById('app');
if(app)new MutationObserver(setup).observe(app,{childList:true});
})();

/* JEFFNET P3 · Hybrid pointer */
;(() => {
  if (typeof window === 'undefined' || !window.matchMedia || !window.PointerEvent) return;
  const doc = document;
  function mount() {
    if (doc.getElementById('jn-hybrid')) return;
    const fine = matchMedia('(any-pointer: fine)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const contrast = matchMedia('(forced-colors: active)');
    const layer = doc.createElement('div');
    layer.id = 'jn-hybrid';
    layer.setAttribute('aria-hidden','true');
    const style = doc.createElement('style');
    style.textContent = `
      #jn-hybrid {display:none;pointer-events:none;position:fixed;inset:0 auto auto 0;
        width:0;height:0;z-index:2147483647;color:#38583c}
      :root[data-theme="dark"] #jn-hybrid {color:#d4f6c6}
      @media(prefers-color-scheme:dark){:root:not([data-theme="light"]) #jn-hybrid{color:#d4f6c6}}
      @media(any-pointer:fine) and (forced-colors:none){
        #jn-hybrid[data-icon]{display:block}
        html [data-jn-pointer],html[data-jn-pointer]{cursor:none!important}
      }
      #jn-hybrid *{pointer-events:none}
      #jn-hybrid>span{position:absolute;top:-14px;left:-14px;width:28px;height:28px;will-change:transform}
      #jn-hybrid svg{display:block;width:28px;height:28px;filter:drop-shadow(0 0 1px var(--bg,#fff))}
      #jn-hybrid .jn-orbit{display:none}
      #jn-hybrid[data-icon="dot"] .jn-orbit{display:block}
      #jn-hybrid .jn-orbit::before{display:block;content:"";margin:4px;width:20px;height:20px;
        box-sizing:border-box;border:1px solid;border-radius:50%;opacity:.8}
      @media(prefers-reduced-motion:no-preference){
        #jn-hybrid svg,#jn-hybrid .jn-orbit::before{transition:transform 140ms ease}
        #jn-hybrid[data-press] svg,#jn-hybrid[data-press] .jn-orbit::before{transform:scale(.75)}
      }`;
    const tip = doc.createElement('span'), ring = doc.createElement('span');
    ring.className = 'jn-orbit';
    layer.append(ring,tip);
    doc.head.append(style);
    doc.body.append(layer);
    const icons = {
      dot:'<circle r="3" fill="currentColor" stroke="none"/>',
      hollow:'<circle r="8"/>',
      external:'<path d="M-7 7L7 -7H-5M7 -7V5"/>',
      cross:'<path d="M0 -12V-4M0 4V12M-12 0H-4M4 0H12"/>',
      zoom:'<circle r="8"/><path d="M6 6L12 12M-3 0H3M0 -3V3"/>',
      time:'<path d="M0 -11V11M-3 -11H3M-3 11H3"/>'
    };
    function iconFor(t,pressed) {
      if (doc.fullscreenElement || !t?.closest || !t.isConnected || !layer.isConnected ||
          t.closest('dialog,[popover],iframe,video,audio,input,textarea,select,option,[contenteditable]:not([contenteditable=false]),[draggable=true],:disabled,[role=textbox],[role=slider],.jr-grip,.jb-viewport,.p1-scroll[data-dragging],.jb-full')) return '';
      if (t.closest('canvas')) return !pressed && t.matches('canvas.pg-canvas') && t.style.cursor==='pointer' ? 'cross' : '';
      if (t.closest('.images img,.photo button')) return 'zoom';
      const link = t.closest('a[href]');
      if (link) {
        try {
          const url = new URL(link.getAttribute('href'), doc.baseURI);
          if (url.origin!==location.origin && !/^(?:www\.|notes\.)?jeffnet\.blog$/i.test(url.hostname)) return 'external';
        } catch {}
        return 'hollow';
      }
      if (t.closest('.p1-calendar') && !t.closest('.p1-card')) return 'time';
      if (t.closest('button,summary,label,[role=button],[role=link]')) return 'hollow';
      if (t.closest('p,li,blockquote,code,pre,kbd,math,.katex,h1,h2,h3,h4,h5,h6,figcaption,td,th,dt,dd,time,.jn-sidenote,.hp-quote,.jh-meta,caption')) return '';
      return 'dot';
    }
    let target=null, icon='', x=0,y=0,rx=0,ry=0,frame=0,scrollFrame=0,mouse=false,held=false;
    function put(el,a,b){el.style.transform='translate3d('+a+'px,'+b+'px,0)'}
    function ease(){
      frame=0;
      rx+=(x-rx)*.32;ry+=(y-ry)*.32;
      if (Math.abs(x-rx)+Math.abs(y-ry)>.3) frame=requestAnimationFrame(ease);
      else {rx=x;ry=y}
      put(ring,rx,ry);
    }
    function clear(){
      target?.removeAttribute('data-jn-pointer');target=null;
      layer.removeAttribute('data-icon');layer.removeAttribute('data-press');icon='';
      cancelAnimationFrame(frame);frame=0;
    }
    function leave(){
      mouse=held=false;clear();cancelAnimationFrame(scrollFrame);scrollFrame=0;
    }
    function paint(t){
      if (!mouse || !fine.matches || contrast.matches || doc.hidden) return clear();
      const next=iconFor(t,held);
      if (!next || (held && next==='dot')) return clear();
      if (next!==icon) {
        clear();
        tip.innerHTML='<svg aria-hidden="true" viewBox="-14 -14 28 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">'+icons[next]+'</svg>';
        icon=next;layer.dataset.icon=icon;rx=x;ry=y;put(ring,x,y);
      }
      if (t!==target) {
        target?.removeAttribute('data-jn-pointer');target=t;
        target.setAttribute('data-jn-pointer','');
      }
      if (layer.hasAttribute('data-press')!==held) layer.toggleAttribute('data-press',held);
      put(tip,x,y);
      if (icon==='dot'){
        if (reduced.matches) {cancelAnimationFrame(frame);frame=0;put(ring,x,y)}
        else if (!frame) frame=requestAnimationFrame(ease);
      }
    }
    function move(e){
      if (e.pointerType!=='mouse' || (e.buttons & ~1)) return leave();
      mouse=true;held=!!(e.buttons&1);x=e.clientX;y=e.clientY;
      paint(e.target);
    }
    function refresh(){
      if (mouse && !scrollFrame) scrollFrame=requestAnimationFrame(()=>{
        scrollFrame=0;if(mouse)paint(doc.elementFromPoint(x,y));
      });
    }
    // Bubble after the graph has updated its hit test. Never intercept site shortcuts.
    doc.addEventListener('pointermove',move,{passive:true});
    doc.addEventListener('pointerdown',move,{capture:true,passive:true});
    doc.addEventListener('pointerup',e=>{move(e);refresh()},{capture:true,passive:true});
    doc.addEventListener('pointerout',e=>{if(!e.relatedTarget)leave();else refresh()},true);
    for (const event of ['pointercancel','dragstart','visibilitychange','fullscreenchange','contextmenu','keydown']) doc.addEventListener(event,leave,true);
    for (const event of ['blur','pagehide']) window.addEventListener(event,leave);
    for (const event of ['scroll','resize','click']) window.addEventListener(event,refresh,{capture:true,passive:true});
    for (const media of [fine,reduced,contrast]) media.addEventListener('change',leave);
  }
  if(doc.body)mount();else doc.addEventListener('DOMContentLoaded',mount,{once:true});
})();
