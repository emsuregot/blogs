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