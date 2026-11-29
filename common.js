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

function formatDate(isoDate) {
  if (!isoDate) {
    return "";
  }

  const date = new Date(isoDate + "T00:00:00");

  if (isNaN(date.getTime())) {
    return isoDate;
  }

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });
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
  return typeof lists === "undefined" ? [] : lists;
}

// The web address of the site, used for the RSS feed. Empty if it isn't set.
function feedUrl() {
  return typeof siteUrl === "undefined" || !siteUrl ? "" : siteUrl.replace(/\/+$/, "");
}

function feedLinks() {
  return feedUrl() ? [{ label: "RSS", url: siteRoot + "feed.xml" }] : [];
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

  listPages().forEach(function (list) {
    items.push({ label: list.title, route: list.slug });
  });

  pages.forEach(function (page) {
    items.push({ label: page.title, route: page.slug });
  });

  items.push({ label: "About", route: "about" });

  return items;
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

      ${linksBlock}

      <div class="side-footer">
        <button id="theme-toggle" type="button" aria-label="Switch colour theme">Dark</button>
        <p>&copy; ${new Date().getFullYear()} ${escapeHtml(siteName)}</p>
      </div>
    </aside>
  `;
}

document.body.insertAdjacentHTML("afterbegin", chromeHtml());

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


/* Blog post pages */

if (document.body.dataset.page === "post") {
  setActiveLink("writing");
}