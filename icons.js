/* jeffnet page icons. One icon for each page, beside its title with the Greek name,
   and in the middle of every line break (---). Used by the blog, notes and Now sites.
   To change a page's icon or Greek name, edit its line in PAGES. */
(function () {
  if (window.jeffnetIcons) { return; }
  window.jeffnetIcons = true;

  var me = document.currentScript;
  var site = (me && me.getAttribute("data-site")) || "blog";
  var root = document.documentElement;

  // page: [icon, Greek name]
  var PAGES = {
    "home": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M34 4c7 9 1 13-4 17-3-5-1-11 4-17zM30 21h4v8h-4z\"/><path fill-rule=\"evenodd\" d=\"M12 30h34l16 8-15 3C42 50 32 55 21 52 10 49 4 43 3 36zm1 8c3 5 11 9 18 8v-3c-6 0-12-3-14-5z\"/><path d=\"M19 55h25v5H19z\"/></svg>", "Hestia"],
    "writing": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M8 5h48v6H8zM6 51h52v6H6zM3 59h58v3H3zM15 16h34l-3 5H18zM19 24h5v24h-5zM28 24h8v24h-8zM40 24h5v24h-5z\"/><path d=\"M14 9a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm36-5a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z\" fill-rule=\"evenodd\"/></svg>", "Stoa"],
    "blogs": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M5 61 17 43C19 24 39 7 61 2c-1 19-15 35-36 43L8 63zm15-17L46 17 23 38z\"/><path d=\"M25 39 47 33 25 44z\"/></svg>", "Logoi"],
    "review": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M29 4h6v51h-6zM18 56h28v5H18zM9 11h46v4H9z\"/><path fill-rule=\"evenodd\" d=\"M14 16 3 38h22zm0 7 6 12H8zm36-7L39 38h22zm0 7 6 12H44z\"/><path d=\"M2 40h24c-1 7-6 11-12 11S3 47 2 40zm36 0h24c-1 7-6 11-12 11s-11-4-12-11z\"/></svg>", "Krisis"],
    "articles": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M16 8h39a8 8 0 0 1 0 16h-5v27a7 7 0 0 1-7 7H10a8 8 0 0 1 0-16h6zm7 11h25v3H23zm0 9h21v3H23zm0 9h17v3H23zM10 47a3 3 0 0 0 0 6h27v-6H10Z\"/><path d=\"M14 8a8 8 0 0 0 0 16h2V8z\"/></svg>", "Dokimia"],
    "archive": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M10 4h44l4 5v48l-5 4H9l-3-5V9zm8 11 12 3-12 3 4-3zm20 0 12 3-12 3 4-3zM16 26l10 3-10 3 3-3zm16 0 13 3-13 3 4-3zm-14 12 13 3-13 3 4-3zm20 0 12 3-12 3 4-3zM15 49h34v3H15z\"/></svg>", "Archeion"],
    "projects": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M25 7h14v11h8v11h8v11h7v18H2V40h7V29h8V18h8zm-2 35h18v3H23zm3-10h12v3H26zm3-11h6v3h-6zm-9 31h24v3H20z\"/></svg>", "Erga"],
    "gallery": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M7 58V29a25 25 0 0 1 50 0v29H42V29a10 10 0 0 0-20 0v29H7Zm3-7h7v3h-7zm37 0h7v3h-7zM29 7h6v10h-6zM12 19l4-5 7 6-2 4zM43 24l-2-4 7-6 4 5z\"/><path d=\"M3 59h58v3H3z\"/></svg>", "Pinakotheke"],
    "art": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M22 4h20v5h-5v9c0 3 9 7 12 13 6 10 1 22-10 28H25c-11-6-16-18-10-28 3-6 12-10 12-13V9h-5zm-3 32h26v3H19zm1 9h24v3H20z\"/><path d=\"M18 23C1 17 3 38 15 43l2-5C8 34 7 25 18 28zm28 0c17-6 15 15 3 20l-2-5c9-4 10-13-1-10z\"/></svg>", "Techne"],
    "photos": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M1 32C12 17 24 13 32 13s20 4 31 19C52 47 40 51 32 51S12 47 1 32zm9 0c8 10 16 13 22 13s14-3 22-13c-8-10-16-13-22-13s-14 3-22 13z\"/><circle cx=\"32\" cy=\"32\" r=\"9\"/></svg>", "Eikones"],
    "library": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M2 9c13-1 23 2 28 8v38c-7-6-17-9-28-7zm60 0c-13-1-23 2-28 8v38c7-6 17-9 28-7zM8 20v3c6 0 12 2 17 5v-3c-5-3-11-5-17-5zm0 10v3c6 0 12 2 17 5v-3c-5-3-11-5-17-5zm48-10c-6 0-12 2-17 5v3c5-3 11-5 17-5zm0 10c-6 0-12 2-17 5v3c5-3 11-5 17-5z\"/><path d=\"M2 52c12-1 23 2 30 8 7-6 18-9 30-8v4c-12-1-23 2-30 8-7-6-18-9-30-8z\"/></svg>", "Bibliotheca"],
    "media": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M2 20 32 4 62 20v4H2zM8 27h48v4H8zM12 34h7v20h-7zM28 34h8v20h-8zM45 34h7v20h-7zM6 56h52v4H6zM2 62h60v2H2z\"/></svg>", "Mouseion"],
    "music": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M10 6c-7 3-8 12-3 19l8 12c2 4 4 9 4 15H12v6h40v-6h-7c0-6 2-11 4-15l8-12c5-7 4-16-3-19l-5 4c5 4 4 8 0 14l-7 11c-3 5-5 11-5 17H27c0-6-2-12-5-17l-7-11c-4-6-5-10 0-14z\"/><path d=\"M13 14h38v5H13zM24 20h3v23h-3zM31 20h3v31h-3zM38 20h3v23h-3z\"/></svg>", "Mousike"],
    "bookmarks": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M32 2a30 30 0 1 0 0 60 30 30 0 0 0 0-60zm0 5a25 25 0 1 1 0 50 25 25 0 0 1 0-50z\"/><path d=\"M33 12c8 0 12 6 11 12l5 6-5 2-1 7c-2 4-6 5-10 3v4l10 5H19v-4l8-4v-6c-4-4-6-9-5-14 1-7 5-11 11-11z\"/></svg>", "Thesauros"],
    "stuff": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M31 6 2 55h38zM34 8l10 47h18zM2 58h60v4H2z\"/></svg>", "Ktemata"],
    "wishlist": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M32 2 36 25 51 13 39 28 62 32 39 36 51 51 36 39 32 62 28 39 13 51 25 36 2 32 25 28 13 13 28 25z\"/></svg>", "Epithymia"],
    "gears": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M14 7C31 0 50 5 56 21v13H44l-4 10-8-9-5 15-14-4V29L6 26c0-9 2-14 8-19zm5 19 12 4 4-8h-14z\"/><path d=\"M13 4C26-3 44 0 55 8L43 7 39 2 36 8zM13 48l14 5-5 8H9z\"/></svg>", "Organa"],
    "me": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M1 57 23 21l7 10L41 7l22 50zm32-28 8-13 7 13-7-3z\"/></svg>", "Autos"],
    "now": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M4 44 32 29 60 44 32 59zM4 45l28 15 28-15v5L32 64 4 50zM30 6 49 43 32 43z\"/><path d=\"M4 19h8v4H4zm7-10 6 6-3 3-6-6zM22 4h4v9h-4z\"/></svg>", "Kairos"],
    "changelog": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M11 4h42v6H11zM11 54h42v6H11z\"/><path fill-rule=\"evenodd\" d=\"M16 12h32v5c0 8-6 12-12 15 6 3 12 7 12 15v5H16v-5c0-8 6-12 12-15-6-3-12-7-12-15zm5 5c0 7 7 12 11 14 4-2 11-7 11-14zm11 18c-5 4-11 7-11 13h22c0-6-6-9-11-13z\"/><path d=\"M24 44l8-7 8 7z\"/></svg>", "Chronika"],
    "about": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M30 3c-9 0-17 5-18 16-1 4-1 7-6 12l7 2 1 7c1 6 5 9 12 7v3L8 54v8h48v-8l-17-6V37c6-5 9-11 8-19-1-10-8-15-17-15zm-9 19 8-2v3h-8zm-5 12 9 2-8 2zm10 7 8-4-3 6-5 2z\"/></svg>", "Bios"],
    "friends": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M32 32C25 20 19 16 13 18 1 21 1 43 14 46c8 2 14-6 18-14 7-12 13-16 19-14 12 3 12 25-1 28-8 2-14-6-18-14Z\" fill=\"none\" stroke=\"#000\" stroke-width=\"6\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>", "Philia"],
    "buttons": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M32 3 55 12v22c0 13-11 22-23 28C20 56 9 47 9 34V12zM32 14 18 20v14c0 8 6 15 14 19 8-4 14-11 14-19V20z\"/><path d=\"M32 20l5 9 9 3-9 3-5 9-5-9-9-3 9-3z\"/></svg>", "Symbola"],
    "guestbook": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M12 58C25 49 34 32 51 7l3 2C40 35 28 51 14 61z\"/><path d=\"M23 48C11 48 5 41 5 31c13 1 20 6 18 17zm8-12C18 35 14 26 16 17c10 5 16 10 15 19zm9-15C29 17 29 8 33 1c7 6 10 12 7 20zm-11 25c4-12 13-17 25-14-5 11-14 16-25 14zm10-13c4-12 12-15 23-14-3 10-12 16-23 14zm10-16c0-11 5-16 14-17 1 9-4 15-14 17z\"/></svg>", "Xenia"],
    "contact": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M42 4A28 28 0 1 0 60 43 25 25 0 0 1 42 4z\"/><path d=\"m48 9 2.7 7.3L58 19l-7.3 2.7L48 29l-2.7-7.3L38 19l7.3-2.7z\"/></svg>", "Epistole"],
    "newsletter": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M2 38h55l5-7-1 18-9 7H11zM29 6h4v30h-4zM26 8C16 13 12 21 11 32h15zm10 0c10 5 14 13 15 24H36zM7 59h50v3H7z\"/><path d=\"M14 42l-9 18M24 42l-9 18M34 42l-9 18M44 42l-9 18M54 42l-9 18\" stroke=\"#000\" stroke-width=\"2\" fill=\"none\"/></svg>", "Epistolai"],
    "colophon": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M30 61C16 50 9 36 11 18c3 14 7 25 21 39C46 43 50 32 53 18c2 18-5 32-19 43z\"/><path d=\"M11 25C2 21 2 12 8 5c5 6 8 13 3 20zm4 12C5 37 1 31 2 24c8 1 14 6 13 13zm7 11C10 49 4 44 3 37c10-1 17 4 19 11zm8 8C18 61 10 56 7 50c10-4 18-2 23 6zM53 25c9-4 9-13 3-20-5 6-8 13-3 20zm-4 12c10 0 14-6 13-13-8 1-14 6-13 13zm-7 11c12 1 18-4 19-11-10-1-17 4-19 11zm-8 8c12 5 20 0 23-6-10-4-18-2-23 6z\"/></svg>", "Kolophon"],
    "folder": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M30 60H5V5h54v54H38V21H21v22h9V31h-2v6M13 51V13h38v38h-5V29\" fill=\"none\" stroke=\"#000\" stroke-width=\"4.5\" stroke-linejoin=\"miter\"/></svg>", "Pinakes"],
    "notes": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M9 4 21 12a23 23 0 0 1 22 0L55 4l-2 23c6 15 3 30-12 34H23C8 57 5 42 11 27zm5 20a9 9 0 1 0 18 0 9 9 0 0 0-18 0zm18 0a9 9 0 1 0 18 0 9 9 0 0 0-18 0zm-6 14 6 8 6-8z\"/><circle cx=\"23\" cy=\"24\" r=\"3\"/><circle cx=\"41\" cy=\"24\" r=\"3\"/></svg>", "Hypomnemata"],
    "graph": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><circle cx=\"32\" cy=\"28\" r=\"23\" fill=\"none\" stroke=\"#000\" stroke-width=\"4\"/><path d=\"M8 28h48M32 5v46\" fill=\"none\" stroke=\"#000\" stroke-width=\"3\"/><ellipse cx=\"32\" cy=\"28\" rx=\"12\" ry=\"25\" transform=\"rotate(-38 32 28)\" fill=\"none\" stroke=\"#000\" stroke-width=\"3\"/><path d=\"M28 48h8v8h10v5H18v-5h10z\"/></svg>", "Kosmos"],
    "status": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><circle cx=\"32\" cy=\"32\" r=\"13\"/><path d=\"M32 1 36 15h-8zM32 63l-4-14h8zM1 32l14-4v8zM63 32l-14 4v-8zM10 10l13 7-6 6zM54 54l-13-7 6-6zM54 10l-7 13-6-6zM10 54l7-13 6 6z\"/></svg>", "Hygieia"],
    "tags": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M31 2 22 15l3 40h13l3-40L33 2zM18 57h28v4H18zM12 62h40v2H12z\"/></svg>", ""],
    "garden": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M24 13c-5-3-3-10 4-11 8-1 15 4 12 9-2 4-11 5-16 2zM15 28c-7-2-7-8 1-10 11-3 26-2 31 3 7 8-22 10-32 7zM10 43c-10-4-4-10 8-11 17-2 29-1 36 5 7 7-27 12-44 6zM5 56c0-6 15-9 30-9 15 0 24 2 24 8 0 8-54 10-54 1z\"/></svg>", "Kepos"],
    "search": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M33 1c3 8-6 12-4 20 2-3 4-6 8-9 8 6 10 14 5 20H22C13 22 26 12 33 1zm-14 33h26v6H19zm5 8h16l-5 19h-6z\"/></svg>", ""],
    "missing": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path fill-rule=\"evenodd\" d=\"M32 4C15 4 5 16 5 31c0 10 5 15 13 18v10h28V49c8-3 13-8 13-18C59 16 49 4 32 4zM12 30a9 9 0 1 0 18 0 9 9 0 0 0-18 0zm22 0a9 9 0 1 0 18 0 9 9 0 0 0-18 0zm-2 8-5 8h10zm-9 13h3v8h-3zm8 0h3v8h-3zm8 0h3v8h-3z\"/></svg>", ""],
    "default": ["<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\" fill=\"#000\"><path d=\"M2 48V16h60v26H35V26h15v8h-7v2h13V22H8v20h16V31H14v-7h16v24zm0 4h60v6H2z\"/></svg>", ""]
  };

  function url(key) { return 'url("data:image/svg+xml,' + encodeURIComponent(PAGES[key][0]) + '")'; }

  var style = document.createElement("style");
  style.textContent = [
    "h1 .pg-icon{display:inline-block;width:.82em;height:.82em;margin-right:.35em;vertical-align:-.06em;background:currentColor;opacity:.62;",
    "-webkit-mask:var(--pg-title) center/contain no-repeat;mask:var(--pg-title) center/contain no-repeat}",
    "h1 .pg-greek::before{content:attr(data-g)}",
    "h1 .pg-greek + .pg-en{display:inline-block;margin-left:.6em;font-size:max(.42em,.95rem);opacity:.6;letter-spacing:0}",
    "html[data-pg][data-pg] body hr{display:block;position:relative;height:30px;margin:2.6em 0;border:0;overflow:visible;",
    "background:linear-gradient(var(--border),var(--border)) left center/calc(50% - 30px) 1px no-repeat,linear-gradient(var(--border),var(--border)) right center/calc(50% - 30px) 1px no-repeat}",
    "html[data-pg][data-pg] body hr::after{content:'';position:absolute;left:50%;top:50%;width:28px;height:28px;transform:translate(-50%,-50%);background:var(--muted,currentColor);",
    "-webkit-mask:var(--pg-orn) center/contain no-repeat;mask:var(--pg-orn) center/contain no-repeat}"
  ].join("");
  document.head.appendChild(style);

  var postType = "";

  // Which page is this? Returns [key, whether it is the page's own main screen].
  function where() {
    if (site === "now") { return ["now", true]; }
    if (site === "notes") {
      var id = location.pathname.replace(/^\/+|\/+$/g, "").replace(/(index)?\.html$/, "") || location.hash.replace(/^#\/?/, "");
      return ["notes", !id || /^folder-/.test(id)];
    }
    if (document.body.dataset.page === "post") { return [postType || "blogs", false]; }

    var parts = location.hash.replace(/^#\/?/, "").split("/");
    var page = parts[0];
    var main = !parts[1];
    var writing = { blogs: "blogs", blog: "blogs", review: "review", articles: "articles", article: "articles", writing: "writing", note: "notes" };

    if (!page) { return location.hash && location.hash !== "#/" && location.hash !== "#" ? ["default", false] : ["home", true]; }
    if (page === "write") { return null; }
    if (page === "writing") { return [writing[parts[1]] || "writing", true]; }
    if (page === "type") { return [writing[parts[1]] || "writing", false]; }
    if (page === "types") { return ["writing", false]; }
    if (page === "tag") { return ["tags", false]; }
    if (page === "library") { return ["library", main]; }
    return [PAGES[page] ? page : "default", main];
  }

  function span(name) {
    var el = document.createElement("span");
    el.className = name;
    return el;
  }

  function decorate() {
    var here = where();

    if (!here) {
      if (root.hasAttribute("data-pg")) { root.removeAttribute("data-pg"); }
      return;
    }

    var title = document.querySelector("#app h1:not(.hs-quote)");
    var lost = title && title.closest(".notfound");
    var key = lost ? "missing" : here[0];
    var orn = key === "tags" ? "tags" : key;

    if (root.getAttribute("data-pg") !== key) {
      root.setAttribute("data-pg", key);
      root.style.setProperty("--pg-orn", url(orn));
    }

    if (!title || title.querySelector(".pg-icon") || title.closest(".embed") || key === "default") { return; }

    var english = span("pg-en");
    while (title.firstChild) { english.appendChild(title.firstChild); }

    var icon = span("pg-icon");
    icon.setAttribute("aria-hidden", "true");
    icon.style.setProperty("--pg-title", url(key));
    title.appendChild(icon);

    // The Greek name goes on a section's own page, not on a single post, album or folder.
    if (here[1] && !lost && PAGES[key][1]) {
      var greek = span("pg-greek");
      greek.setAttribute("data-g", PAGES[key][1]);
      title.appendChild(greek);
      title.appendChild(document.createTextNode(" "));
      title.appendChild(english);
    } else {
      while (english.firstChild) { title.appendChild(english.firstChild); }
    }
  }

  // A post's icon follows its type: review, article, or blog.
  function findPostType() {
    if (site !== "blog" || document.body.dataset.page !== "post") { return; }
    var slug = decodeURIComponent(location.pathname.split("/").pop().replace(/\.html$/, ""));

    fetch((document.body.dataset.root || "../") + "posts.js").then(function (r) { return r.text(); }).then(function (text) {
      var post = new Function(text + "\n;return posts;")().filter(function (p) { return p.slug === slug; })[0];
      var kind = post ? String(post.type || post.category || "").toLowerCase() : "";

      postType = { review: "review", article: "articles", articles: "articles", note: "notes" }[kind] || "";

      if (postType) {
        var icon = document.querySelector("#app h1 .pg-icon");
        if (icon) { icon.style.setProperty("--pg-title", url(postType)); }
        root.removeAttribute("data-pg");
        decorate();
      }
    }).catch(function () { /* keeps the blog icon */ });
  }

  function start() {
    var queued = false;
    function later() {
      if (queued) { return; }
      queued = true;
      Promise.resolve().then(function () { queued = false; decorate(); });
    }
    new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
    window.addEventListener("hashchange", later);
    decorate();
    findPostType();
  }

  if (document.body) { start(); } else { document.addEventListener("DOMContentLoaded", start); }
})();
