/* ==========================================================================
   Media: anime, movies and books
   A "now" strip for what you're in the middle of, then posters that are grey
   until you point at them. Anime can also be pulled in from AniList.
   The settings live in content.js (see add-media-to-content.js).
   ========================================================================== */


/* ==========================================================================
   What kind of thing, and where you are with it
   ========================================================================== */

const MEDIA_TYPES = [
  { key: "anime", label: "Anime", single: "Anime", unit: "Episode" },
  { key: "movie", label: "Movies", single: "Movie", unit: "" },
  { key: "book", label: "Books", single: "Book", unit: "Page" },
  { key: "other", label: "Other", single: "Other", unit: "" }
];

// The words used for each status, depending on the type.
const MEDIA_STATUS_WORDS = {
  current: { anime: "Watching", movie: "Watching", book: "Reading", other: "In progress", all: "Now" },
  done: { anime: "Completed", movie: "Watched", book: "Read", other: "Finished", all: "Finished" },
  planned: { anime: "Plan to watch", movie: "Watchlist", book: "Want to read", other: "Planned", all: "Up next" },
  later: { anime: "On hold and dropped", movie: "On hold and dropped", book: "On hold and dropped", other: "On hold and dropped", all: "On hold and dropped" }
};

function mediaTypeOf(value) {
  const text = String(value || "").trim().toLowerCase();

  if (/^(anime|ova|ona)/.test(text)) {
    return "anime";
  }

  if (/^(movie|film)/.test(text)) {
    return "movie";
  }

  if (/^(book|novel|manga|comic)/.test(text)) {
    return "book";
  }

  return "other";
}

// One of: current, done, planned, later (on hold or dropped).
function mediaStatusOf(item) {
  const text = String(item.status || item.tag || "").trim().toLowerCase();

  if (/^(watching|reading|current|now|in progress|ongoing|repeating)/.test(text)) {
    return "current";
  }

  if (/^(plan|want|to watch|to read|queue|next|wishlist|watchlist)/.test(text)) {
    return "planned";
  }

  if (/^(on hold|paused|hold|drop)/.test(text)) {
    return "later";
  }

  return "done";
}

function mediaTypeInfo(key) {
  return MEDIA_TYPES.filter(function (type) { return type.key === key; })[0] || MEDIA_TYPES[3];
}

function mediaNormalize(item) {
  return Object.assign({}, item, {
    kind: mediaTypeOf(item.type),
    state: mediaStatusOf(item)
  });
}


/* ==========================================================================
   Pictures
   ========================================================================== */

function mediaImageOf(item) {
  if (item.image) {
    return item.image;
  }

  // For books, an ISBN number finds the cover on Open Library.
  if (item.kind === "book" && item.isbn) {
    return "https://covers.openlibrary.org/b/isbn/" + String(item.isbn).replace(/[^0-9Xx]/g, "") + "-L.jpg?default=false";
  }

  return "";
}

// A poster. With no picture it becomes a plain card with the title printed on it.
function mediaPosterHtml(item) {
  const image = mediaImageOf(item);
  const rating = Number(item.rating) > 0
    ? '<span class="rating-badge" title="Rated ' + Number(item.rating) + ' out of 10">' + Number(item.rating) + "</span>"
    : "";

  if (!image) {
    return '<div class="poster is-empty" data-title="' + escapeHtml(item.title) + '">' + escapeHtml(item.title) + rating + "</div>";
  }

  return '<div class="poster" data-title="' + escapeHtml(item.title) + '">' + imageHtml(item.title, image) + rating + "</div>";
}

function mediaWrap(item, inner) {
  return item.url
    ? '<a class="media-link" href="' + escapeHtml(safeUrl(item.url)) + '" target="_blank" rel="noopener noreferrer">' + inner + "</a>"
    : '<div class="media-link">' + inner + "</div>";
}


/* ==========================================================================
   Cards
   ========================================================================== */

// How far along you are, for example "Episode 8 of 12" or "40%".
function mediaProgress(item) {
  const done = Number(item.progress);
  const total = Number(item.total);

  if (!item.progress && item.progress !== 0) {
    return { label: "", percent: 0 };
  }

  if (total > 0) {
    const unit = mediaTypeInfo(item.kind).unit;
    const percent = Math.max(0, Math.min(100, Math.round((done / total) * 100)));

    return { label: (unit ? unit + " " : "") + done + " of " + total, percent: percent };
  }

  const percent = Math.max(0, Math.min(100, Math.round(done) || 0));

  return { label: percent + "%", percent: percent };
}

function mediaMeta(item, showType) {
  const parts = [];

  if (showType) {
    parts.push(mediaTypeInfo(item.kind).single);
  }

  if (item.author) {
    parts.push(item.author);
  }

  if (item.year) {
    parts.push(item.year);
  }

  return parts.map(function (part) { return escapeHtml(part); }).join(" · ");
}

// A poster with the title under it.
function mediaCardHtml(item, showType) {
  const meta = mediaMeta(item, showType);

  return `
    <li class="media-card">
      ${mediaWrap(item, `
        ${mediaPosterHtml(item)}
        <div class="media-info">
          <span class="media-title">${escapeHtml(item.title)}</span>
          ${meta ? '<span class="media-meta">' + meta + "</span>" : ""}
        </div>
      `)}
    </li>
  `;
}

// A bigger card for what you're in the middle of, with a thin progress line.
function mediaNowHtml(item) {
  const progress = mediaProgress(item);
  const words = MEDIA_STATUS_WORDS.current[item.kind];
  const meta = [progress.label, item.author, item.year].filter(Boolean).map(function (part) { return escapeHtml(part); }).join(" · ");
  const name = item.url ? linkHtml(item.title, item.url) : escapeHtml(item.title);

  const line = progress.label
    ? '<span class="now-progress"><i style="width:' + progress.percent + '%"></i></span>'
    : "";

  return `
    <li class="now-card">
      ${mediaWrap(item, mediaPosterHtml(item))}
      <div class="now-text">
        <span class="now-label"><i class="pulse" aria-hidden="true"></i>${escapeHtml(words)} now · ${escapeHtml(mediaTypeInfo(item.kind).single)}</span>
        <span class="now-title">${name}</span>
        ${meta ? '<span class="now-meta">' + meta + "</span>" : ""}
        ${line}
      </div>
    </li>
  `;
}


/* ==========================================================================
   The whole page body for one tab
   ========================================================================== */

function mediaSectionHtml(title, count, grid) {
  return '<h2 class="media-heading">' + escapeHtml(title) + ' <span class="count">' + count + "</span></h2>" + grid;
}

function mediaBodyHtml(items, active) {
  const visible = active === "all" ? items : items.filter(function (item) { return item.kind === active; });
  const showType = active === "all";
  const wordsKey = active === "all" ? "all" : active;

  if (visible.length === 0) {
    return '<p class="not-found">Nothing here yet.</p>';
  }

  const group = function (state) {
    return visible.filter(function (item) { return item.state === state; });
  };

  const now = group("current");
  const sections = [];

  if (now.length > 0) {
    sections.push(
      '<h2 class="media-heading">' + escapeHtml(MEDIA_STATUS_WORDS.current[wordsKey]) + ' <span class="count">' + now.length + "</span></h2>" +
      '<ul class="now-list">' + now.map(mediaNowHtml).join("") + "</ul>"
    );
  }

  ["done", "planned", "later"].forEach(function (state) {
    const list = group(state);

    if (list.length > 0) {
      sections.push(mediaSectionHtml(
        MEDIA_STATUS_WORDS[state][wordsKey],
        list.length,
        '<ul class="media-grid">' + list.map(function (item) { return mediaCardHtml(item, showType); }).join("") + "</ul>"
      ));
    }
  });

  return sections.join("");
}

function mediaTabsHtml(items, active) {
  const tabs = [{ key: "all", label: "All", count: items.length }];

  MEDIA_TYPES.forEach(function (type) {
    const count = items.filter(function (item) { return item.kind === type.key; }).length;

    if (count > 0) {
      tabs.push({ key: type.key, label: type.label, count: count });
    }
  });

  return tabs.map(function (tab) {
    return '<button type="button" data-type="' + tab.key + '"' + (tab.key === active ? ' class="is-active"' : "") + ">" +
      escapeHtml(tab.label) + ' <span class="count">' + tab.count + "</span></button>";
  }).join("");
}


/* ==========================================================================
   AniList: your anime list, pulled in by itself
   ========================================================================== */

const MEDIA_ANILIST_QUERY =
  "query ($user: String) { MediaListCollection(userName: $user, type: ANIME) { lists { entries { " +
  "status score(format: POINT_10) progress updatedAt " +
  "media { siteUrl episodes seasonYear title { romaji english } coverImage { large } } } } } }";

const MEDIA_ANILIST_WORDS = {
  CURRENT: "Watching",
  REPEATING: "Watching",
  COMPLETED: "Completed",
  PLANNING: "Plan to watch",
  PAUSED: "On hold",
  DROPPED: "Dropped"
};

// Turns AniList's answer into media items, newest activity first.
function mediaFromAnilist(data) {
  const lists = data.data.MediaListCollection.lists || [];
  const seen = {};
  const entries = [];

  lists.forEach(function (list) {
    list.entries.forEach(function (entry) {
      // A show can sit in several of your custom lists. Keep it once.
      if (entry.media && !seen[entry.media.siteUrl]) {
        seen[entry.media.siteUrl] = true;
        entries.push(entry);
      }
    });
  });

  entries.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });

  return entries.map(function (entry) {
    const names = entry.media.title || {};

    return {
      type: "anime",
      title: names.english || names.romaji || "Untitled",
      status: MEDIA_ANILIST_WORDS[entry.status] || "Completed",
      image: (entry.media.coverImage || {}).large || "",
      url: entry.media.siteUrl,
      year: entry.media.seasonYear || "",
      rating: entry.score || 0,
      progress: entry.progress,
      total: entry.media.episodes || 0
    };
  });
}

async function mediaLoadAnilist(username) {
  const response = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Accept": "application/json" },
    body: JSON.stringify({ query: MEDIA_ANILIST_QUERY, variables: { user: username } })
  });

  const data = await response.json();

  if (!response.ok || data.errors) {
    const reason = data.errors && data.errors[0] ? data.errors[0].message : "AniList answered " + response.status;

    throw new Error(reason);
  }

  return mediaFromAnilist(data);
}

// Your own anime entries win over AniList ones with the same title.
function mediaMerge(own, fromAnilist) {
  const known = {};

  own.forEach(function (item) { known[String(item.title).trim().toLowerCase()] = true; });

  return own.concat(fromAnilist.filter(function (item) {
    return !known[String(item.title).trim().toLowerCase()];
  }));
}


/* ==========================================================================
   TMDB: movie posters found by title
   Give a movie a title (and a year, if the title is common) and its poster is found
   for you. A poster you add yourself always wins. The key goes in content.js.
   ========================================================================== */

// Posters found ahead of time by a GitHub job (.github/scripts/media-posters.js) and saved in
// media-auto.json. They load from your own site, so nothing has to reach TMDB in the browser.
async function mediaStaticLoad() {
  try {
    const response = await fetch(siteRoot + "media-auto.json?v=" + Math.floor(Date.now() / 60000), { cache: "no-cache" });
    const data = response.ok ? await response.json() : {};

    return data && typeof data === "object" ? data : {};
  } catch (error) {
    return {};
  }
}

const MEDIA_TMDB_STORE = "tmdbPosters";
const MEDIA_TMDB_DAY = 24 * 60 * 60 * 1000;

function mediaTmdbRead() {
  try {
    return JSON.parse(localStorage.getItem(MEDIA_TMDB_STORE) || "{}") || {};
  } catch (error) {
    return {};
  }
}

function mediaTmdbWrite(cache) {
  try {
    localStorage.setItem(MEDIA_TMDB_STORE, JSON.stringify(cache));
  } catch (error) {
    // Storage can be blocked, so posters are simply looked up again next time.
  }
}

// Movies with no picture of their own.
function mediaWantsPoster(item) {
  return item.kind === "movie" && !item.image;
}

function mediaTmdbKey(item) {
  return item.tmdb
    ? "id:" + item.tmdb
    : String(item.title).trim().toLowerCase() + "|" + (item.year || "");
}

// A poster that was found is remembered for a month. A title that wasn't found is
// remembered for a day, so it isn't asked about again on every visit.
function mediaTmdbFresh(entry) {
  return Date.now() - (entry.t || 0) < (entry.image ? 30 : 1) * MEDIA_TMDB_DAY;
}

function mediaTmdbApply(item, entry) {
  if (!entry.image) {
    return;
  }

  item.image = entry.image;

  if (!item.url && entry.url) {
    item.url = entry.url;
  }

  if (!item.year && entry.year) {
    item.year = entry.year;
  }
}

// Fills in the posters that are already remembered. Returns the movies that still need a lookup.
function mediaTmdbFromCache(list) {
  const cache = mediaTmdbRead();

  return list.filter(function (item) {
    const entry = cache[mediaTmdbKey(item)];

    if (entry && mediaTmdbFresh(entry)) {
      mediaTmdbApply(item, entry);
      return false;
    }

    return true;
  });
}

async function mediaTmdbRequest(apiKey, path, params) {
  const query = new URLSearchParams(params);
  const headers = { "Accept": "application/json" };

  // The long "API Read Access Token" (starts with eyJ) goes in a header.
  // The short "API Key" goes in the address.
  if (/^eyJ/.test(apiKey)) {
    headers["Authorization"] = "Bearer " + apiKey;
  } else {
    query.set("api_key", apiKey);
  }

  const response = await fetch("https://api.themoviedb.org/3" + path + "?" + query.toString(), { headers: headers });

  if (response.status === 401) {
    throw new Error("key");
  }

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error("TMDB answered " + response.status);
  }

  return response.json();
}

async function mediaTmdbLookup(apiKey, item) {
  let movie = null;

  if (item.tmdb) {
    movie = await mediaTmdbRequest(apiKey, "/movie/" + encodeURIComponent(item.tmdb), {});
  } else {
    const params = { query: item.title, include_adult: "false" };

    if (item.year) {
      params.year = String(item.year);
    }

    const data = await mediaTmdbRequest(apiKey, "/search/movie", params);

    // The best match that has a poster.
    movie = ((data && data.results) || []).filter(function (result) { return result.poster_path; })[0] || null;
  }

  return {
    image: movie && movie.poster_path ? "https://image.tmdb.org/t/p/w342" + movie.poster_path : "",
    year: movie && movie.release_date ? movie.release_date.slice(0, 4) : "",
    url: movie && movie.id ? "https://www.themoviedb.org/movie/" + movie.id : "",
    t: Date.now()
  };
}

// Looks the movies up a few at a time and calls onUpdate after each group, so posters appear as they arrive.
async function mediaTmdbFill(apiKey, list, onUpdate) {
  const cache = mediaTmdbRead();
  let failure = null;

  for (let start = 0; start < list.length; start += 4) {
    await Promise.all(list.slice(start, start + 4).map(async function (item) {
      try {
        const entry = await mediaTmdbLookup(apiKey, item);

        cache[mediaTmdbKey(item)] = entry;
        mediaTmdbApply(item, entry);
      } catch (error) {
        failure = failure || error;
      }
    }));

    // A wrong key fails every lookup, so stop at once.
    if (failure && failure.message === "key") {
      break;
    }

    mediaTmdbWrite(cache);
    onUpdate();
  }

  if (failure) {
    throw failure;
  }
}


/* ==========================================================================
   The page
   ========================================================================== */

// Which addresses open the Media page: its own, and #/books, #/anime and #/movies.
function mediaRoute(page) {
  const settings = mediaSettings();

  return page === settings.page || page === "books" || page === "anime" || page === "movies";
}

// Which tab to show first.
function mediaStartTab(page, sub) {
  const wanted = { books: "book", anime: "anime", movies: "movie" };
  const fromSub = { books: "book", book: "book", anime: "anime", movies: "movie", movie: "movie" };

  return wanted[page] || fromSub[sub] || "all";
}

async function renderMedia(startTab) {
  const settings = mediaSettings();
  const page = customPage(settings.page);
  const heading = page ? page.title : settings.title;

  let intro = "";

  if (page && page.body) {
    intro = '<div class="list-intro">' + renderMarkdown(page.body) + "</div>";
  } else if (settings.intro) {
    intro = '<div class="list-intro"><p>' + renderInline(settings.intro) + "</p></div>";
  }

  show(`
    <h1 class="view-title">${escapeHtml(heading)}</h1>
    ${intro}
    <div class="media-tabs" id="media-tabs"></div>
    <div class="media-body" id="media-body"></div>
    <p class="media-note" id="media-note"></p>
    <p class="media-note" id="media-credit"></p>
  `, "wide");

  setTitle(heading);

  const tabs = document.getElementById("media-tabs");
  const body = document.getElementById("media-body");
  const note = document.getElementById("media-note");
  const credit = document.getElementById("media-credit");

  let items = settings.items.map(mediaNormalize);
  let active = startTab || "all";

  // Movies with no picture of their own get a poster: first from media-auto.json, then (if a key is set) from TMDB.
  const staticPosters = mediaStaticLoad();

  function draw() {
    // A tab with nothing in it falls back to All.
    if (active !== "all" && !items.some(function (item) { return item.kind === active; })) {
      active = "all";
    }

    tabs.innerHTML = mediaTabsHtml(items, active);
    body.innerHTML = mediaBodyHtml(items, active);
  }

  tabs.addEventListener("click", function (event) {
    const button = event.target.closest("button");

    if (button) {
      active = button.dataset.type;
      draw();
    }
  });

  // If a picture can't be found, the poster turns into a plain title card.
  body.addEventListener("error", function (event) {
    const poster = event.target.closest ? event.target.closest(".poster") : null;

    if (event.target.tagName === "IMG" && poster) {
      const badge = poster.querySelector(".rating-badge");

      poster.className = "poster is-empty";
      poster.textContent = poster.dataset.title;

      if (badge) {
        poster.appendChild(badge);
      }
    }
  }, true);

  draw();

  staticPosters.then(function (found) {
    const wanting = items.filter(mediaWantsPoster);
    let used = false;

    wanting.forEach(function (item) {
      const entry = found[mediaTmdbKey(item)];

      if (entry && entry.image) {
        mediaTmdbApply(item, entry);
        used = true;
      }
    });

    if (body !== document.getElementById("media-body")) {
      return;
    }

    if (used) {
      draw();
    }

    // Anything still without a poster is looked up live, if a TMDB key is set.
    const wantPoster = settings.tmdb ? items.filter(mediaWantsPoster) : [];
    const toLookUp = mediaTmdbFromCache(wantPoster);

    if (used || wantPoster.length > 0) {
      credit.textContent = "Movie posters from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.";
    }

    if (toLookUp.length === 0) {
      return;
    }

    mediaTmdbFill(settings.tmdb, toLookUp, function () {
      if (body === document.getElementById("media-body")) {
        draw();
      }
    }).catch(function (error) {
      // Posters from media-auto.json are already showing, so a failed live lookup stays quiet.
      if (credit === document.getElementById("media-credit") && error.message === "key") {
        credit.textContent = "Couldn't load posters from TMDB. Check the key.";
      }
    });
  });

  if (!settings.anilist) {
    return;
  }

  note.textContent = "Loading your anime list from AniList…";

  try {
    const fromAnilist = await mediaLoadAnilist(settings.anilist);

    // Someone may have gone to another page while it was loading.
    if (body !== document.getElementById("media-body")) {
      return;
    }

    items = mediaMerge(items, fromAnilist.map(mediaNormalize));
    note.textContent = "";
    draw();
  } catch (error) {
    note.textContent = "Couldn't load AniList right now. Check the username, and that your AniList list is public.";
  }
}