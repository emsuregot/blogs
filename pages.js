/* ==========================================================================
   Extra pages & custom list layouts (Art, Newsletter, Contact, Wishlist, Books, Gears)
   ========================================================================== */

/* 1. ART PAGE */
function renderArt() {
  const settings = artSettings();
  if (!settings) {
    renderNotFound();
    return;
  }

  const page = customPage(settings.page);
  const heading = page ? page.title : settings.title;
  const intro = page && page.body ? '<div class="list-intro">' + renderMarkdown(page.body) + "</div>" : "";
  const instaLink = settings.instagram
    ? '<p class="art-follow">' + linkHtml("Follow on Instagram", settings.instagram) + "</p>"
    : "";

  show(`
    <h1 class="view-title">${escapeHtml(heading)}</h1>
    ${intro}
    ${instaLink}
    <div class="photo-grid" id="art-grid"></div>
  `, "wide");

  const grid = document.getElementById("art-grid");

  function drawItems(items) {
    if (!items || items.length === 0) {
      grid.innerHTML = '<p class="not-found">No artwork added yet.</p>';
      return;
    }

    grid.innerHTML = items.map(function (item, index) {
      return (
        '<figure class="photo">' +
          '<button type="button" data-index="' + index + '" aria-label="Open artwork ' + (index + 1) + '">' +
            imageHtml(item.caption || "", item.url) +
          "</button>" +
        "</figure>"
      );
    }).join("");

    grid.addEventListener("click", function (event) {
      const button = event.target.closest("button");
      if (button) {
        openLightbox(Number(button.dataset.index), items);
      }
    });
  }

  if (settings.behold) {
    grid.innerHTML = "<p>Loading artwork…</p>";
    fetch(settings.behold)
      .then(function (res) { return res.json(); })
      .then(function (data) {
        const postsList = Array.isArray(data) ? data : (data.posts || []);
        const instaItems = postsList.map(function (p) {
          return {
            url: p.mediaUrl || p.sizes?.large?.mediaUrl || "",
            caption: p.caption || "",
            date: p.timestamp ? p.timestamp.slice(0, 10) : "",
            link: p.permalink || ""
          };
        }).filter(function (i) { return i.url; });

        drawItems(instaItems.concat(settings.items));
      })
      .catch(function () {
        drawItems(settings.items);
      });
  } else {
    drawItems(settings.items);
  }

  setTitle(heading);
}

/* 2. NEWSLETTER PAGE */
function renderNewsletter() {
  const settings = newsletterSettings();
  if (!settings) {
    renderNotFound();
    return;
  }

  const page = customPage(settings.page);
  const heading = page ? page.title : settings.title;
  const intro = page && page.body
    ? '<div class="list-intro">' + renderMarkdown(page.body) + "</div>"
    : (settings.text ? "<p>" + escapeHtml(settings.text) + "</p>" : "");

  const archiveUrl = "https://buttondown.com/" + encodeURIComponent(settings.username) + "/archive";
  const archiveHtml = settings.archive
    ? '<p class="signup-archive">' + linkHtml("Read past issues →", archiveUrl) + "</p>"
    : "";

  show(`
    <section class="page">
      <h1>${escapeHtml(heading)}</h1>
      ${intro}
      ${newsletterFormHtml(settings)}
      ${archiveHtml}
    </section>
  `);

  setTitle(heading);
}

/* 3. CONTACT PAGE */
function renderContact() {
  const settings = contactSettings();
  if (!settings) {
    renderNotFound();
    return;
  }

  const page = customPage(settings.page);
  const heading = page ? page.title : settings.title;
  const intro = page && page.body ? '<div class="list-intro">' + renderMarkdown(page.body) + "</div>" : "";

  const extraInputs = Object.keys(settings.extra || {}).map(function (key) {
    return '<input type="hidden" name="' + escapeHtml(key) + '" value="' + escapeHtml(settings.extra[key]) + '">';
  }).join("");

  show(`
    <section class="page">
      <h1>${escapeHtml(heading)}</h1>
      ${intro}
      <form class="contact-form" id="contact-form" action="${escapeHtml(safeUrl(settings.endpoint))}" method="POST">
        ${extraInputs}
        <label>Name <input type="text" name="name" required></label>
        <label>Email <input type="email" name="email" required></label>
        <label>Message <textarea name="message" rows="6" required></textarea></label>
        <button type="submit" class="primary">Send message</button>
        <p class="status" id="contact-status" role="status"></p>
      </form>
    </section>
  `);

  const form = document.getElementById("contact-form");
  const status = document.getElementById("contact-status");

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    status.textContent = "Sending…";

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { "Accept": "application/json" }
      });

      if (response.ok) {
        form.reset();
        status.textContent = "Message sent. Thanks for reaching out!";
      } else {
        status.textContent = "Couldn't send message. Check your form endpoint in content.js.";
      }
    } catch (error) {
      status.textContent = "Network error. Please try again later.";
    }
  });

  setTitle(heading);
}

/* 5. BOOKMARKS PAGE */
function bookmarkDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch (error) {
    return "";
  }
}

// A small site icon. If it can't load, a plain letter is shown instead.
function bookmarkIconHtml(item) {
  const letter = escapeHtml(String(item.title).trim().charAt(0).toUpperCase());
  const domain = bookmarkDomain(item.url || "");
  const source = item.icon || (domain ? "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(domain) + "&sz=64" : "");

  if (!source) {
    return '<span class="link-icon is-letter" aria-hidden="true">' + letter + "</span>";
  }

  return '<span class="link-icon" aria-hidden="true" data-letter="' + letter + '">' +
    '<img src="' + escapeHtml(safeUrl(source)) + '" alt="" width="18" height="18" loading="lazy">' +
  "</span>";
}

function bookmarkItemHtml(item) {
  const name = item.url ? linkHtml(item.title, item.url) : escapeHtml(item.title);
  const note = item.note ? "<p>" + renderInline(item.note) + "</p>" : "";
  const meta = [bookmarkDomain(item.url || ""), item.date ? formatDate(item.date) : ""]
    .filter(Boolean)
    .map(escapeHtml)
    .join(" · ");

  return `
    <li class="link-item">
      ${bookmarkIconHtml(item)}
      <div class="link-body">
        <h3>${name}</h3>
        ${meta ? '<span class="meta">' + meta + "</span>" : ""}
        ${note}
      </div>
    </li>
  `;
}

function bookmarkCategory(item) {
  return item.category || "More";
}

function bookmarkMatches(item, query, category) {
  if (category && bookmarkCategory(item) !== category) {
    return false;
  }

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const haystack = [item.title, item.note, item.category, item.url].join(" ").toLowerCase();

  return words.every(function (word) {
    return haystack.indexOf(word) !== -1;
  });
}

function renderBookmarks() {
  const settings = bookmarkSettings();

  if (!settings) {
    renderNotFound();
    return;
  }

  const page = customPage(settings.page);
  const heading = page ? page.title : settings.title;

  let intro = "";

  if (page && page.body) {
    intro = '<div class="list-intro">' + renderMarkdown(page.body) + "</div>";
  } else if (settings.intro) {
    intro = '<div class="list-intro"><p>' + renderInline(settings.intro) + "</p></div>";
  }

  const items = settings.items.filter(function (item) {
    return item && item.title;
  });

  // Folders of bookmarks, in the order they first appear.
  const categories = [];
  const counts = {};

  items.forEach(function (item) {
    const name = bookmarkCategory(item);

    if (categories.indexOf(name) === -1) {
      categories.push(name);
    }

    counts[name] = (counts[name] || 0) + 1;
  });

  const chips = categories.length > 1
    ? '<div class="tag-filter" id="b-cats">' +
        '<button type="button" data-cat="" class="is-active">All</button>' +
        categories.map(function (name) {
          return '<button type="button" data-cat="' + escapeHtml(name) + '">' + escapeHtml(name) + " (" + counts[name] + ")</button>";
        }).join("") +
      "</div>"
    : "";

  show(`
    <h1 class="view-title">${escapeHtml(heading)}</h1>
    ${intro}
    <div class="filter">
      <input id="b-search" class="search-field" type="search" placeholder="Search bookmarks" aria-label="Search bookmarks" autocomplete="off">
      ${chips}
    </div>
    <div id="b-body"></div>
    <p class="not-found" id="b-empty" hidden>No bookmarks match.</p>
  `, "wide");

  const search = document.getElementById("b-search");
  const body = document.getElementById("b-body");
  const empty = document.getElementById("b-empty");
  const cats = document.getElementById("b-cats");

  let query = "";
  let activeCategory = "";

  function update() {
    const matches = items.filter(function (item) {
      return bookmarkMatches(item, query, activeCategory);
    });

    body.innerHTML = categories.map(function (name) {
      const group = matches.filter(function (item) {
        return bookmarkCategory(item) === name;
      });

      if (group.length === 0) {
        return "";
      }

      return '<section class="link-group">' +
        '<h2 class="link-heading">' + escapeHtml(name) + ' <span class="count">' + group.length + "</span></h2>" +
        '<ul class="link-list">' + group.map(bookmarkItemHtml).join("") + "</ul>" +
      "</section>";
    }).join("");

    empty.hidden = matches.length > 0;
  }

  search.addEventListener("input", function () {
    query = search.value;
    update();
  });

  if (cats) {
    cats.addEventListener("click", function (event) {
      const button = event.target.closest("button");

      if (!button) {
        return;
      }

      activeCategory = button.dataset.cat;

      cats.querySelectorAll("button").forEach(function (other) {
        other.classList.toggle("is-active", other === button);
      });

      update();
    });
  }

  // If a site icon can't load, show the first letter of the title instead.
  body.addEventListener("error", function (event) {
    const image = event.target;
    const icon = image.closest ? image.closest(".link-icon") : null;

    if (image.tagName === "IMG" && icon) {
      icon.classList.add("is-letter");
      icon.textContent = icon.dataset.letter;
    }
  }, true);

  update();
  setTitle(heading);
}

/* 6. THREADS: the Changelog and the history on the Now page share one look */

// Every entry gets a short, steady address like #/changelog/2026-12-01. It comes from the
// entry's "id" if it has one, and from its date if not. Two entries on the same day get -2, -3
// and so on, counted from the oldest, so a link you shared never changes when you add new entries.
function threadKeys(entries) {
  const keys = [];
  const used = {};

  for (let i = entries.length - 1; i >= 0; i--) {
    const base = slugify(String(entries[i].id || entries[i].date || "")) || "entry-" + (i + 1);
    let key = base;
    let number = 2;

    while (used[key]) {
      key = base + "-" + number;
      number += 1;
    }

    used[key] = true;
    keys[i] = key;
  }

  return keys;
}

// One entry of a thread. With options.fold, the text sits in a closed box that opens on click.
function threadEntryHtml(item, base, options) {
  const entry = item.entry;
  const address = pageUrl("#/" + base + "/" + encodeURIComponent(item.key));
  const when = formatDate(entry.date, entry.time);
  const tag = entry.tag ? '<span class="cl-tag">' + escapeHtml(entry.tag) + "</span>" : "";
  const title = escapeHtml(entry.title || options.fallback);
  const body = entry.body ? '<div class="cl-body">' + renderMarkdown(entry.body) + "</div>" : "";

  const content = options.fold
    ? '<details class="cl-fold"><summary class="cl-title">' + title + "</summary>" + body + "</details>"
    : '<h2 class="cl-title">' + title + "</h2>" + body;

  return `
    <li class="cl-entry" id="t-${escapeHtml(item.key)}">
      <span class="cl-dot" aria-hidden="true"></span>
      <div class="cl-head">
        <a class="cl-date meta" href="${escapeHtml(address)}">${escapeHtml(when)}</a>
        ${tag}
        <button type="button" class="cl-copy" data-key="${escapeHtml(item.key)}">Copy link</button>
      </div>
      ${content}
    </li>
  `;
}

// items: a list of { entry, key }. base: the page address, for example "changelog".
function threadHtml(items, base, options) {
  return '<ol class="cl-thread" id="thread-' + base + '">' +
    items.map(function (item) { return threadEntryHtml(item, base, options); }).join("") +
  "</ol>";
}

// Makes the "Copy link" buttons work.
function bindThread(base) {
  const thread = document.getElementById("thread-" + base);

  if (!thread) {
    return;
  }

  thread.addEventListener("click", async function (event) {
    const button = event.target.closest(".cl-copy");

    if (!button) {
      return;
    }

    const url = window.location.href.split("#")[0] + "#/" + base + "/" + encodeURIComponent(button.dataset.key);
    const copied = await copyText(url);

    if (!copied) {
      window.prompt("Copy this link", url);
      return;
    }

    button.textContent = "Link copied";

    setTimeout(function () {
      if (button.textContent === "Link copied") {
        button.textContent = "Copy link";
      }
    }, 1800);
  });
}

// Scrolls to the entry in the address (#/changelog/<key>) and marks it. Returns true if it was found.
function focusThreadEntry(raw) {
  document.querySelectorAll(".cl-entry.is-target").forEach(function (item) {
    item.classList.remove("is-target");
  });

  if (!raw) {
    return false;
  }

  let key = raw;

  try {
    key = decodeURIComponent(raw);
  } catch (error) {
    // A broken address just won't match any entry.
  }

  const entry = document.getElementById("t-" + key);

  if (!entry) {
    return false;
  }

  entry.classList.add("is-target");

  const fold = entry.querySelector("details");

  if (fold) {
    fold.open = true;
  }

  // After the router has put the page at the top.
  requestAnimationFrame(function () {
    entry.scrollIntoView({ block: "start" });
  });

  return true;
}

function renderChangelog() {
  const settings = changelogSettings();

  if (!settings) {
    renderNotFound();
    return;
  }

  const page = customPage(settings.page);
  const heading = page ? page.title : settings.title;

  let intro = "";

  if (page && page.body) {
    intro = '<div class="list-intro">' + renderMarkdown(page.body) + "</div>";
  } else if (settings.intro) {
    intro = '<div class="list-intro"><p>' + renderInline(settings.intro) + "</p></div>";
  }

  const entries = settings.entries.filter(function (entry) {
    return entry && (entry.title || entry.body);
  });

  const keys = threadKeys(entries);
  const items = entries.map(function (entry, index) {
    return { entry: entry, key: keys[index] };
  });

  show(`
    <h1 class="view-title">${escapeHtml(heading)}</h1>
    ${intro}
    ${threadHtml(items, "changelog", { fold: false, fallback: "Update" })}
  `);

  bindThread("changelog");
  setTitle(heading);
}

/* 7. NOW PAGE: the newest snapshot on top, older snapshots in a thread underneath */
function renderNow() {
  const settings = nowSettings();

  if (!settings) {
    renderNotFound();
    return;
  }

  const entries = settings.entries.filter(function (entry) {
    return entry && (entry.title || entry.body);
  });

  if (entries.length === 0) {
    renderNotFound();
    return;
  }

  const keys = threadKeys(entries);
  const current = entries[0];

  const past = entries.slice(1).map(function (entry, index) {
    return { entry: entry, key: keys[index + 1] };
  });

  const updated = current.date
    ? '<span class="meta">Updated ' + escapeHtml(formatDate(current.date, current.time)) + "</span>"
    : "";

  const earlier = past.length > 0
    ? '<h2 class="media-heading">Earlier <span class="count">' + past.length + "</span></h2>" +
      threadHtml(past, "now", { fold: true, fallback: "What I was up to" })
    : "";

  show(`
    <section class="page">
      <h1>${escapeHtml(settings.title)}</h1>
      ${updated}
      ${renderMarkdown(current.body || "")}
    </section>
    ${earlier}
  `);

  bindThread("now");
  setTitle(settings.title);
}

/* 8. GUESTBOOK: one giscus thread for the whole site, on its own page */
function renderGuestbook() {
  const settings = guestbookSettings();

  if (!settings) {
    renderNotFound();
    return;
  }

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
    <p class="comments-note">Sign in with GitHub to leave a message.</p>
    <div id="comments-box" class="guestbook-box"></div>
  `);

  loadComments(commentSettings(), settings.term);
  setTitle(heading);
}

/* 9. FRIENDS PAGE */
function friendAvatarHtml(friend) {
  const letter = escapeHtml(String(friend.name).trim().charAt(0).toUpperCase());

  if (!friend.image) {
    return '<span class="friend-avatar is-letter" aria-hidden="true">' + letter + "</span>";
  }

  return '<span class="friend-avatar" aria-hidden="true" data-letter="' + letter + '">' +
    '<img src="' + escapeHtml(safeUrl(friend.image)) + '" alt="" loading="lazy">' +
  "</span>";
}

function friendItemHtml(friend) {
  const name = friend.url ? linkHtml(friend.name, friend.url) : escapeHtml(friend.name);
  const domain = friend.url ? bookmarkDomain(friend.url) : "";
  const note = friend.note ? "<p>" + renderInline(friend.note) + "</p>" : "";

  const links = Array.isArray(friend.links) && friend.links.length > 0
    ? '<p class="friend-links">' + friend.links
        .filter(function (link) { return link && link.label && link.url; })
        .map(function (link) { return linkHtml(link.label, link.url); })
        .join(" · ") + "</p>"
    : "";

  return `
    <li class="friend-item">
      ${friendAvatarHtml(friend)}
      <div class="friend-body">
        <h2>${name}</h2>
        ${domain ? '<span class="meta">' + escapeHtml(domain) + "</span>" : ""}
        ${note}
        ${links}
      </div>
    </li>
  `;
}

function renderFriends() {
  const settings = friendsSettings();

  if (!settings) {
    renderNotFound();
    return;
  }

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
    <ul class="friend-list" id="friend-list">${settings.items.map(friendItemHtml).join("")}</ul>
  `, "wide");

  // If a picture can't load, show the first letter of the name instead.
  document.getElementById("friend-list").addEventListener("error", function (event) {
    const image = event.target;
    const avatar = image.closest ? image.closest(".friend-avatar") : null;

    if (image.tagName === "IMG" && avatar) {
      avatar.classList.add("is-letter");
      avatar.textContent = avatar.dataset.letter;
    }
  }, true);

  setTitle(heading);
}

/* 4. CUSTOM LIST LAYOUTS (Wishlist, Books, Gears) */
const listLayouts = {
  wishlist: function (list) {
    const intro = list.intro ? '<div class="list-intro">' + renderMarkdown(list.intro) + "</div>" : "";
    const items = list.items || [];

    const rows = items.map(function (item) {
      const got = /^got/i.test(item.tag || "");
      const name = item.url ? linkHtml(item.title, item.url) : escapeHtml(item.title);
      const note = item.note ? "<p>" + renderInline(item.note) + "</p>" : "";
      const meta = [item.tag, item.price].filter(Boolean).map(escapeHtml).join(" · ");
      const img = item.image ? '<div class="list-image">' + imageHtml(item.title, item.image) + "</div>" : "";

      return `
        <li class="list-item ${got ? "is-got" : ""}">
          ${img}
          <div class="list-body">
            <h2>${name}</h2>
            ${note}
          </div>
          ${meta ? '<span class="meta list-label">' + meta + "</span>" : ""}
        </li>
      `;
    }).join("");

    show(`
      <h1 class="view-title">${escapeHtml(list.title)}</h1>
      ${intro}
      <ul class="list-items">${rows}</ul>
    `);
  },

  books: function (list) {
    const intro = list.intro ? '<div class="list-intro">' + renderMarkdown(list.intro) + "</div>" : "";
    const items = list.items || [];

    const cards = items.map(function (book) {
      const coverUrl = book.image || (book.isbn ? "https://covers.openlibrary.org/b/isbn/" + encodeURIComponent(book.isbn) + "-M.jpg" : "");
      const cover = coverUrl
        ? '<div class="book-cover">' + imageHtml(book.title, coverUrl) + "</div>"
        : '<div class="book-cover is-typo"><span>' + escapeHtml(book.title) + "</span></div>";

      const title = book.url ? linkHtml(book.title, book.url) : escapeHtml(book.title);
      const author = book.author ? '<span class="meta">' + escapeHtml(book.author) + "</span>" : "";
      const tag = book.tag ? '<span class="book-tag">' + escapeHtml(book.tag) + "</span>" : "";
      const note = book.note ? "<p>" + renderInline(book.note) + "</p>" : "";
      const rating = book.rating
        ? '<span class="book-rating" aria-label="Rating ' + book.rating + ' of 5">' + "●".repeat(book.rating) + "○".repeat(Math.max(0, 5 - book.rating)) + "</span>"
        : "";
      const progress = typeof book.progress === "number"
        ? '<div class="book-progress"><span style="width:' + Math.min(100, Math.max(0, book.progress)) + '%"></span></div>'
        : "";

      return `
        <li class="book-item">
          ${cover}
          <div class="book-info">
            ${tag}
            <h2>${title}</h2>
            ${author}
            ${rating}
            ${progress}
            ${note}
          </div>
        </li>
      `;
    }).join("");

    show(`
      <h1 class="view-title">${escapeHtml(list.title)}</h1>
      ${intro}
      <ul class="book-grid">${cards}</ul>
    `);
  },

  gears: function (list) {
    const intro = list.intro ? '<div class="list-intro">' + renderMarkdown(list.intro) + "</div>" : "";
    const items = list.items || [];

    const groups = {};
    items.forEach(function (item) {
      const cat = item.category || "General";
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(item);
    });

    const sections = Object.keys(groups).map(function (cat) {
      const rows = groups[cat].map(function (item) {
        const name = item.url ? linkHtml(item.title, item.url) : escapeHtml(item.title);
        const note = item.note ? "<p>" + renderInline(item.note) + "</p>" : "";
        const since = item.since ? '<span class="meta">Since ' + escapeHtml(item.since) + "</span>" : "";
        const specs = Array.isArray(item.specs) && item.specs.length > 0
          ? '<div class="gear-specs">' + item.specs.map(function (s) { return "<span>" + escapeHtml(s) + "</span>"; }).join("") + "</div>"
          : "";
        const img = item.image ? '<div class="list-image">' + imageHtml(item.title, item.image) + "</div>" : "";

        return `
          <li class="list-item">
            ${img}
            <div class="list-body">
              <h2>${name}</h2>
              ${note}
              ${specs}
            </div>
            ${since}
          </li>
        `;
      }).join("");

      return `<h2 class="gear-category">${escapeHtml(cat)}</h2><ul class="list-items">${rows}</ul>`;
    }).join("");

    show(`
      <h1 class="view-title">${escapeHtml(list.title)}</h1>
      ${intro}
      ${sections}
    `);
  }
};