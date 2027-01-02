window.jeffnetOpenEditor = function jeffnetOpenEditor() {
  // Lets the editor be installed on a phone ("Add to Home Screen") and open like an app.
  if (!document.querySelector('link[rel="manifest"]')) {
    document.head.insertAdjacentHTML("beforeend",
      '<link rel="manifest" href="' + siteRoot + 'manifest.webmanifest">' +
      '<meta name="mobile-web-app-capable" content="yes">' +
      '<meta name="apple-mobile-web-app-capable" content="yes">' +
      '<meta name="apple-mobile-web-app-title" content="writer">' +
      '<meta name="theme-color" content="#fcfcfb">');
  }

  const github = loadGithub();

  show(`
    <section class="editor">
      <div class="ed-head">
        <h1>Editor</h1>
        <div class="ed-tabs" role="tablist">
          <button type="button" id="e-side" class="ghost" title="Show or hide the list (Ctrl+\\)">Hide list</button>
          <button type="button" class="is-on" data-tab="write" role="tab">Write</button>
          <button type="button" data-tab="graph" role="tab">Graph</button>
          <button type="button" data-tab="organise" role="tab">Organise</button>
          <button type="button" data-tab="links" role="tab">Connections</button>
          <button type="button" data-tab="templates" role="tab">Templates</button>
          <button type="button" data-tab="colophon" role="tab">Colophon</button>
          <button type="button" data-tab="stats" role="tab">Analytics</button>
          <button type="button" id="e-theme" class="ghost" title="Switch between light and dark">Theme</button>
          ${editorLoginConfig() ? '<button type="button" id="e-logout" class="ghost">Log out</button>' : ""}
        </div>
      </div>

      <div class="ed-layout">
        <aside class="ed-list">
          <a class="ed-back" href="${pageUrl("#/")}">&larr; Back to the site</a>
          <button type="button" id="e-new" class="primary">+ New</button>
          <input id="e-filter" class="ed-filter" type="search" placeholder="Search" autocomplete="off">
          <ul id="e-list" class="ed-posts"></ul>
          <select id="e-select" hidden></select>
          <details class="ed-details" id="e-index-box">
            <summary>Index page text</summary>
            <p class="hint" id="e-index-hint"></p>
            <textarea id="e-index" rows="7"></textarea>
            <button type="button" id="e-index-save">Save index text</button>
            <button type="button" id="e-index-rebuild">Rebuild index</button>
            <p class="slug-hint" id="e-index-status"></p>
          </details>
          <div id="e-panels"></div>
        </aside>

        <div class="ed-main">
      <div class="ed-pane" id="pane-write">
      <p class="hint" id="e-hint">Write a post, then press <strong>Publish</strong> to put it on your site, or <strong>Download zip</strong> to upload it yourself. Your work is kept in this browser as you type. Use one browser for writing.</p>

      <div class="editor-form">
          <label class="ed-title">Title <input id="e-title" type="text"></label>
          <p class="slug-hint" id="e-slug"></p>
          <details class="ed-details">
          <summary>Details: type, link name, tags, date, cover image, summary, draft</summary>
          <div class="ed-fields">
          <div class="field-row">
            <label>Type <select id="e-type"></select></label>
            <label>Maturity <select id="e-maturity"></select></label>
          </div>
          <label>Link name (optional, set once) <input id="e-linkname" type="text" autocomplete="off" placeholder="made for you if empty"></label>
          <label>Folder (optional, such as Tech/Setup) <input id="e-folder" type="text" list="e-folders" autocomplete="off"></label><datalist id="e-folders"></datalist>
          <label>Tags (separated by commas; use / for a sub-tag, such as technology/linux) <input id="e-tags" type="text" autocomplete="off"></label>
          <div class="tag-picker" id="e-tag-picker" aria-label="Your tags. Click one to add or remove it."></div>
          <label>Other names (aliases, separated by commas; [[links]] can use them) <input id="e-aliases" type="text" autocomplete="off"></label>
          <div class="field-row">
            <label>Date <input id="e-date" type="date"></label>
            <label>Time (IST, optional) <input id="e-time" type="time"></label>
          </div>
          <p class="slug-hint">Times use IST. Future entries stay local until you publish them manually. Pictures upload publicly immediately.</p>
          <label>Cover image link (optional) <input id="e-cover" type="url" placeholder="https://"></label>
          <div class="upload-row"><button type="button" id="e-cover-upload">Upload a picture instead</button></div>
          <label>Short summary (optional) <input id="e-excerpt" type="text"></label>
          <label class="check"><input id="e-draft" type="checkbox"> Keep as a draft (not published)</label>
          <p class="slug-hint" id="e-revision"></p>
          </div>
          </details>

          <details class="ed-details pp-box"><summary>Template and properties</summary><div class="pp" id="e-props"></div></details>
          <div class="editor-grid" id="e-split">
          <div class="ed-write">
          <p class="field-label" id="e-body-label">Post</p>
          ${editorToolbarHtml("e-tools")}
          <textarea id="e-body" rows="18" placeholder="Start writing here. Paste an image link on its own line to add a photo, or drop or paste a picture to upload it."></textarea>
          <div id="e-wiki"></div>
          <input id="e-pick" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml" multiple style="display:none">
          </div>

          <div class="editor-preview">
            <p class="field-label">Preview</p>
            <div id="e-preview" class="preview"></div>
          </div>
          </div>
      </div>

      <div class="editor-footer">
        <button type="button" id="e-publish" class="primary">Publish</button>
        <button type="button" id="e-rebuild">Rebuild all pages</button>
        <button type="button" id="e-copy">Copy link</button>
        <button type="button" id="e-preview-toggle">Hide preview</button>
        <button type="button" id="e-download">Download zip</button>
        <button type="button" id="e-reset">Discard changes</button>
        <button type="button" id="e-delete">Delete post</button>
        <span id="e-status" class="status" role="status"></span>
        <span id="e-autosave" class="status" role="status"></span>
        <span id="e-count" class="status"></span>
      </div>


      </div>

      <div id="settings-wrap">
      <details class="settings" id="e-theme-box">
        <summary>Theme for this page</summary>
        <p class="note">This changes only the post you have open: its colours and fonts. Posts you don't change keep the default look. It's saved with the post, so press Publish on the post to put it on the live page. The preview on the right shows it.</p>
        <div class="settings-grid">
          <label>Colours <select id="t-preset"></select></label>
          <label>Font <select id="t-font">
            <option value="auto">Match the colours</option>
            <option value="serif">Serif (default)</option>
            <option value="georgia">Georgia</option>
            <option value="sans">Sans-serif</option>
            <option value="mono">Monospace</option>
            <option value="special">Special Elite (typewriter)</option>
          </select></label>
          <label>Layout <select id="t-layout">
            <option value="">Standard</option>
            <option value="doc">Project page (contents bar, accent headings, tables)</option>
          </select></label>
          <label>Heading font <select id="t-heading">
            <option value="">Same as the text</option>
            <option value="distressed">Rubik Distressed (ink-bled)</option>
            <option value="dirt">Rubik Dirt (rough)</option>
            <option value="wet">Rubik Wet Paint (dripping)</option>
            <option value="plain">Rubik (clean sans)</option>
          </select></label>
        </div>
        <div id="t-swatches" class="theme-swatches"></div>
        <p class="note">Make your own: click a colour box for the colour wheel, or type a hex code (like #ffd6e0). Then press Save as new theme and it joins the Colours list.</p>
        <div class="theme-wheels">
          <div class="wheel"><span>Page colour (light)</span><input type="color" id="t-lbg"><input type="text" class="hex" id="t-lbg-hex" maxlength="7" spellcheck="false"></div>
          <div class="wheel"><span>Text colour (light)</span><input type="color" id="t-ltx"><input type="text" class="hex" id="t-ltx-hex" maxlength="7" spellcheck="false"></div>
          <div class="wheel"><span>Page colour (dark)</span><input type="color" id="t-dbg"><input type="text" class="hex" id="t-dbg-hex" maxlength="7" spellcheck="false"></div>
          <div class="wheel"><span>Text colour (dark)</span><input type="color" id="t-dtx"><input type="text" class="hex" id="t-dtx-hex" maxlength="7" spellcheck="false"></div>
        </div>
        <button type="button" id="t-save-new">Save as new theme</button>
        <button type="button" id="t-delete" hidden>Delete this theme</button>
        <button type="button" id="t-reset">Use the default look</button>
        <span id="t-status" class="status" role="status"></span>
      </details>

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

        <label class="check"><input id="g-backup" type="checkbox"> Back up my drafts to GitHub by themselves (encrypted with a passphrase you choose, as drafts.enc.json, a few seconds after you stop typing)</label>
        <p class="note">Your site's repository is public, so a backed-up draft can be read by anyone who knows its address. Turn this off for anything private. Drafts are always kept in this browser either way.</p>

        <button type="button" id="g-save">Save settings</button>
        <button type="button" id="g-forget">Forget settings</button>
        <span id="g-status" class="status" role="status"></span>
      </details>
      </div>

      <div class="ed-pane" id="pane-graph" hidden>
        <div class="graph-bar">
          <input id="g-search" type="search" placeholder="Find a post or note" autocomplete="off">
          <label class="check"><input id="g-loose" type="checkbox" checked> Show ones with no links</label>
          <button type="button" id="g-fit">Fit to screen</button>
          <span class="graph-legend"><i class="dot-post"></i> post <i class="dot-note"></i> note</span>
          <span id="g-info" class="status"></span>
        </div>
        <canvas id="g-canvas" class="graph-canvas"></canvas>
        <p class="hint">Scroll to zoom, drag the background to move, drag a dot to pull it, click a dot to open it.</p>
      </div>

      <div class="ed-pane" id="pane-organise" hidden>
        <div id="e-organise"></div>
      </div>

      <div class="ed-pane" id="pane-templates" hidden>
        <div id="e-templates"></div>
      </div>

      <div class="ed-pane" id="pane-colophon" hidden>
        <p class="hint">The words of your <a href="#/colophon" target="_blank">colophon</a>. {{stats}}, {{palette}}, {{typography}}, {{changelog}} and {{related}} fill themselves in. A section holding only a &lt;!-- comment --&gt; stays hidden.</p>
        <div id="c-toolbar-holder"></div>
        <div class="editor-grid">
          <div class="ed-write"><textarea id="c-body" rows="24" spellcheck="true"></textarea><input type="file" id="c-pick" accept="image/*" multiple hidden></div>
          <div class="preview" id="c-preview"></div>
        </div>
        <div class="org-bar"><button type="button" id="c-save">Save to GitHub</button><button type="button" id="c-reset">Discard my changes</button><span class="hint" id="c-msg" aria-live="polite"></span></div>
      </div>

      <div class="ed-pane" id="pane-links" hidden>
        <div id="e-links"></div>
      </div>

      <div class="ed-pane" id="pane-stats" hidden>
        <div id="e-stats"></div>
      </div>
        </div>
      </div>
    </section>
  `, "wide");

  const select = document.getElementById("e-select");
  const title = document.getElementById("e-title");
  const slugHint = document.getElementById("e-slug");
  const typeSelect = document.getElementById("e-type");
  const maturitySelect = document.getElementById("e-maturity");

  typeSelect.innerHTML = editorTypes().map(function (type) { return '<option value="' + type.key + '">' + escapeHtml(type.one) + "</option>"; }).join("");
  maturitySelect.innerHTML = '<option value="">Not set</option>' + MATURITY_STAGES.map(function (stage) { return '<option value="' + stage.key + '">' + stage.glyph + " " + stage.label + "</option>"; }).join("");
  const date = document.getElementById("e-date");
  const time = document.getElementById("e-time");
  const cover = document.getElementById("e-cover");
  const excerpt = document.getElementById("e-excerpt");
  const tags = document.getElementById("e-tags");
  let postPanel = null;
  const aliasesInput = document.getElementById("e-aliases");
  const tagPicker = document.getElementById("e-tag-picker");
  const folderInput = document.getElementById("e-folder");

  setTimeout(function () { attachLinkSuggest(document.getElementById("e-body"), "", function () { return state.posts.filter(function (p) { return p.slug && p.dirty && posts.every(function (q) { return q.slug !== p.slug; }); }).map(function (p) { return { kind: "post", key: "p:" + p.slug, id: p.slug, title: p.title || p.slug, path: [] }; }); }); }, 0);

  (function () {
    const names = {};

    posts.forEach(function (post) { if (post.folder) { names[post.folder] = true; } });
    libraryLoad().then(function (items) {
      items.forEach(function (item) { if (item.path.length) { names[item.path.join("/")] = true; } });
      document.getElementById("e-folders").innerHTML = Object.keys(names).sort().map(function (name) { return '<option value="' + escapeHtml(name) + '"></option>'; }).join("");
    });
  })();

  const draftBox = document.getElementById("e-draft");
  const body = document.getElementById("e-body");
  const preview = document.getElementById("e-preview");
  const status = document.getElementById("e-status");
  const publishButton = document.getElementById("e-publish");

  const autosave = document.getElementById("e-autosave");

  let state = loadState();
  let noteState = loadNoteState();
  let current = 0;
  const held = { posts: 0, notes: 0 };
  const isNotes = function () { return editorMode === "notes"; };
  // The list you are writing in. Everything on the form works on this.
  const active = function () { return isNotes() ? noteState : state; };
  const livePost = function (item) { return Boolean(item.slug) && typeof posts !== "undefined" && posts.some(function (p) { return p.slug === item.slug; }); };
  const isLive = function (item) { return Boolean(item.live) || (!isNotes() && livePost(item)); };
  let editorMode = "posts";
  let themePanel = null;
  let notesPane = null;

  function saveState() {
    writeStorage(STATE_KEY, state);
    writeStorage(NOTE_STATE_KEY, noteState);
  }

  function clock() {
    return new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  }

  function noteAutosave(text) {
    autosave.textContent = text;
  }

  // Drafts: every post that is a draft or has changes that aren't published yet.
  function draftPosts() {
    return state.posts.filter(function (post) {
      return isUsed(post) && (post.draft || post.dirty);
    });
  }

  function backupOn() {
    const settings = loadGithub();

    return githubReady(settings) && settings.backup;
  }

  let backupTimer = null;
  let backupRunning = false;

  async function backupDrafts() {
    const settings = loadGithub();

    if (!githubReady(settings) || !settings.backup) {
      return;
    }

    if (backupRunning) {
      scheduleBackup(5000);
      return;
    }

    backupRunning = true;
    noteAutosave("Backing up drafts…");

    try {
      const folder = settings.folder.replace(/^\/+|\/+$/g, "");
      const pass = draftPassphrase(false);

      if (!pass) {
        noteAutosave("Saved in this browser. No backup to GitHub without a passphrase.");
        return;
      }

      const prefix = folder ? folder + "/" : "";
      const text = await encryptDrafts(JSON.stringify({ posts: draftPosts(), notes: noteState.posts.filter(function (item) { return isUsed(item) && (item.draft || item.dirty); }) }), pass);

      await putFile(settings, prefix + "drafts.enc.json", text, "Save drafts (encrypted)");

      // The old plain-text backup was readable by anyone, so it is removed once the encrypted one is saved.
      try { await removeFile(settings, prefix + "drafts.json", "Remove plain-text drafts"); } catch (error) { /* ignore */ }

      noteAutosave("Drafts backed up to GitHub (encrypted), " + clock() + ".");
    } catch (error) {
      noteAutosave("Saved in this browser. Couldn't back up to GitHub: " + error.message);
    } finally {
      backupRunning = false;
    }
  }


  // Waits until you stop typing, so GitHub isn't sent a new version on every key.
  function scheduleBackup(delay) {
    clearTimeout(backupTimer);

    if (backupOn()) {
      backupTimer = setTimeout(backupDrafts, delay || 15000);
    }
  }

  // Leaving the tab or the page sends any waiting draft at once.
  editorBackupNow = function () {
    if (backupTimer) {
      clearTimeout(backupTimer);
      backupTimer = null;
      backupDrafts();
    }
  };

  // Brings back drafts saved from another browser or device, or from before this browser was cleared.
  async function restoreDrafts() {
    const settings = loadGithub();

    if (!githubReady(settings) || !settings.backup) {
      return;
    }

    const folder = settings.folder.replace(/^\/+|\/+$/g, "");
    const prefix = folder ? folder + "/" : "";
    const sealed = await githubRequest(settings, "GET", prefix + "drafts.enc.json");
    const plain = sealed && sealed.content ? null : await githubRequest(settings, "GET", prefix + "drafts.json");
    let remote = [];
    let remoteNotes = [];

    try {
      if (sealed && sealed.content) {
        let pass = draftPassphrase(false);
        let opened = "";

        for (let attempt = 0; pass && attempt < 3 && !opened; attempt += 1) {
          try { opened = await decryptDrafts(fromBase64(sealed.content), pass); } catch (error) { try { sessionStorage.removeItem(DRAFT_PASS_KEY); } catch (e) { /* ignore */ } pass = draftPassphrase(true); }
        }

        if (!opened) {
          return;
        }

        const parsed = JSON.parse(opened);

        remote = parsed.posts || [];
        remoteNotes = parsed.notes || [];
      } else if (plain && plain.content) {
        remote = JSON.parse(fromBase64(plain.content)).posts || [];
      } else {
        return;
      }
    } catch (error) {
      return;
    }

    const wanted = active().posts[current] ? active().posts[current].uid : "";
    let restored = 0;

    remoteNotes.forEach(function (draft) {
      if (!draft || typeof draft.body !== "string") { return; }

      const item = draft.uid ? draft : oldNoteDraft(draft);
      const mine = noteState.posts.filter(function (other) { return other.uid === item.uid || (item.slug && other.slug === item.slug); })[0];

      if (!mine) { noteState.posts.push(item); restored += 1; }
      else if ((item.edited || "") > (mine.edited || "")) { Object.assign(mine, item); restored += 1; }
    });

    remote.forEach(function (post) {
      if (!post || !post.uid || typeof post.body !== "string") {
        return;
      }

      const local = state.posts.filter(function (item) { return item.uid === post.uid; })[0];

      if (!local) {
        state.posts.unshift(Object.assign({}, post));
        restored += 1;
      } else if ((post.edited || "") > (local.edited || "")) {
        Object.assign(local, post);
        restored += 1;
      }
    });

    if (restored === 0) {
      return;
    }

    // A restored blank post shouldn't leave the editor showing nothing.
    current = Math.max(0, active().posts.findIndex(function (item) { return item.uid === wanted; }));

    saveState();
    fillSelect();
    loadFields();
    noteAutosave("Brought back " + restored + (restored === 1 ? " draft" : " drafts") + " from GitHub.");
  }

  function fillSelect() {
    select.innerHTML = active().posts
      .map(function (post, index) {
        return '<option value="' + index + '">' + escapeHtml(postLabel(post)) + "</option>";
      })
      .join("");

    select.value = String(current);
    drawPostList();
  }

  // The list on the left. Click one to open it.
  function drawPostList() {
    const list = document.getElementById("e-list");
    const query = document.getElementById("e-filter").value.trim().toLowerCase();

    const rows = [];

    [["posts", state.posts], ["notes", noteState.posts]].forEach(function (pair) {
      pair[1].forEach(function (post, index) {
        // An empty one is only a blank page to write on. It joins the list once it has something in it.
        if (!isUsed(post) && !post.draft) { return; }
        if (query && (post.title + " " + post.body).toLowerCase().indexOf(query) === -1) { return; }

        rows.push({ post: post, index: index, mode: pair[0], stamp: post.date ? post.date + " " + (post.time || "") : "9999" });
      });
    });

    rows.sort(function (x, y) { return y.stamp.localeCompare(x.stamp); });

    list.innerHTML = rows.map(function (row) {
      const post = row.post;
      const live = Boolean(post.live) || (row.mode === "posts" && livePost(post));
      const note = post.draft ? "Draft" : isScheduled(post) ? "Scheduled" : !live ? "New" : post.dirty ? "Changed" : "";
      const kind = typeOf(post, row.mode);
      const info = editorTypes().filter(function (type) { return type.key === kind; })[0];
      const meta = [info ? info.one : kind, post.date ? formatDate(post.date) : "", note].filter(Boolean).join(" · ");

      return '<li><button type="button" class="ed-post' + (row.mode === editorMode && row.index === current ? " is-current" : "") + '" data-index="' + row.index + '" data-mode="' + row.mode + '">' +
        '<span class="ed-post-title">' + escapeHtml(post.title.trim() || "Untitled") + "</span>" +
        '<span class="ed-post-meta">' + escapeHtml(meta) + "</span></button></li>";
    }).join("");
  }

  // Pictures just uploaded show from this browser at once, because the site needs a minute to have them.
  const uploaded = {};

  function showPreview() {
    if (document.getElementById("e-split").classList.contains("no-preview")) { showWikiProblems(); return; }

    const item = active().posts[current];
    let html = articleHtml(item, isNotes() ? ["note:" + (item.slug || "")] : null);

    Object.keys(uploaded).forEach(function (address) {
      html = html.split(escapeHtml(address)).join(uploaded[address]);
    });

    preview.innerHTML = html;
    hydrateEmbeds(preview);
    showWikiProblems();
    drawPanels();
  }

  // "Linked from": what points at the piece you have open.
  function drawPanels() {
    const box = document.getElementById("e-panels");
    const item = active().posts[current];

    if (!box) { return; }

    box.innerHTML = "";

    if (!item || !item.slug) { return; }

    const name = String(item.title || "").trim().toLowerCase();
    const points = function (body) {
      return noteTargets(body || "").some(function (target) {
        const plain = target.replace(/[#|].*$/, "").trim();

        if (/^post:/i.test(plain)) { return !isNotes() && plain.slice(5) === item.slug; }

        const found = noteResolve(plain);

        return isNotes() ? Boolean(found) && found.id === item.slug : !found && plain.toLowerCase() === name;
      });
    };
    const back = [];

    [["posts", state.posts], ["notes", noteState.posts]].forEach(function (pair) {
      pair[1].forEach(function (other) {
        if (other !== item && isUsed(other) && points(other.body)) { back.push({ mode: pair[0], item: other }); }
      });
    });

    if (!back.length) { return; }

    box.innerHTML = '<div class="ed-panel"><h3>Linked from</h3>' + back.map(function (row, i) { return '<button type="button" class="ed-post" data-back="' + i + '">' + escapeHtml(row.item.title || "Untitled") + "</button>"; }).join("") + "</div>";
    box.onclick = function (event) {
      const button = event.target.closest("[data-back]");

      if (!button) { return; }

      const row = back[Number(button.dataset.back)];

      setEditorMode(row.mode);
      openIndex(Math.max(0, active().posts.indexOf(row.item)));
    };
  }

  // Choosing Note (or choosing something else for a note) moves the piece to the other site.
  function moveToType(kind) {
    const fromMode = editorMode;
    const toMode = kind === "note" ? "notes" : "posts";
    const from = active();
    const to = toMode === "notes" ? noteState : state;
    const item = from.posts[current];
    const back = item.was && item.was.mode === toMode ? item.was : null;
    const published = fromMode === "notes" ? Boolean(item.sha) : Boolean(item.slug) && (Boolean(item.live) || livePost(item));

    if (published && !back && !confirm("\"" + postLabel(item) + "\" is already on your " + (fromMode === "notes" ? "notes site" : "blog") + ". Changing the type moves it to your " + (toMode === "notes" ? "notes site" : "blog") + " when you publish. Its address changes, so old links and comments stay behind.")) {
      typeSelect.value = typeOf(item, fromMode);
      return;
    }

    from.posts.splice(current, 1);

    if (!from.posts.length) { from.posts.push(blankPost()); }

    if (back) {
      // Changed back before publishing: it keeps its old address.
      to.deleted = to.deleted.filter(function (slug) { return slug !== back.keep.slug; });
      Object.assign(item, back.keep);
      delete item.was;
    } else {
      item.was = { mode: fromMode, keep: { slug: item.slug, sha: item.sha || "", live: Boolean(item.live), linkName: item.linkName || "" } };

      if (published) { rememberDeleted(from, item); item.dateSet = true; }

      item.slug = "";
      item.sha = "";
      item.live = false;
    }

    item.type = kind;
    item.category = toMode === "notes" ? "" : categoryForType(kind);
    item.dirty = true;
    item.edited = new Date().toISOString();
    to.posts.unshift(item);
    editorMode = toMode;
    current = 0;
    labelMode();
    fillSelect();
    loadFields();
    saveState();
    scheduleBackup();
  }

  typeSelect.addEventListener("input", function (event) {
    active().posts[current].typeChosen = true;

    if ((typeSelect.value === "note") !== isNotes()) {
      event.stopPropagation();
      moveToType(typeSelect.value);
    }
  });

  function openIndex(index) {
    current = index;
    select.value = String(index);
    loadFields();
    drawPostList();
  }

  // A link to something not written yet: make an empty note with that title and point the link at it.
  async function createStub(title_) {
    const note = { id: noteRandomId(), sha: "", title: title_, date: todayLocal(), time: nowTime(), body: "" };

    status.textContent = "Creating " + title_ + "\u2026";

    try {
      await putNote(note, "Note: " + title_);
      editorNotes.unshift(note);
      noteState.posts.push(noteItem(note));

      const fixed = normalizeNoteLinks(body.value);

      if (fixed !== body.value) { body.value = fixed; readFields(); }

      saveState();
      fillSelect();
      showPreview();
      status.textContent = "Created. Open it from the Notes list to write in it.";
      syncNotesIndex().catch(function () {});
    } catch (error) {
      status.textContent = "Couldn't create it: " + error.message;
    }
  }

  // Links that don't work: missing, ambiguous or pointing at a heading that is not there.
  function showWikiProblems() {
    const box = document.getElementById("e-wiki");

    if (!box) { return; }

    wikiPanel(box, editorNotesLoaded || !/\[\[/.test(body.value) ? wikiScan(body.value) : [], notesReady() ? createStub : null);
  }

  const picker = document.getElementById("e-pick");
  let pickTarget = "body";

  async function uploadPictures(files, target) {
    const pictures = Array.prototype.slice.call(files).filter(function (file) {
      return /^image\//.test(file.type);
    });

    if (pictures.length === 0) {
      status.textContent = "That isn't a picture.";
      return;
    }

    const settings = isNotes() ? notesSettings() : loadGithub();

    if (!githubReady(settings)) {
      document.getElementById("e-settings").open = true;
      status.textContent = "Fill in the publishing settings below first. Pictures are sent to your GitHub.";
      return;
    }

    const wanted = target === "cover" ? pictures.slice(0, 1) : pictures;
    let sent = 0;

    for (let i = 0; i < wanted.length; i++) {
      status.textContent = "Uploading " + (i + 1) + " of " + wanted.length + "…";

      try {
        const current_ = active().posts[current];
        requireRelease([current_]);
        const result = await (isNotes() ? uploadNoteImage : uploadImage)(settings, wanted[i], (current_ && (current_.slug || current_.title)) || "");

        uploaded[result.url] = result.local;

        if (target === "cover") {
          cover.value = result.url;
        } else {
          // The caption is also the picture's description for screen readers and Google Images.
          const caption = (prompt("Caption for " + (wanted[i].name || "this picture") + " (also its description for screen readers and Google. Optional):") || "").replace(/[\[\]]/g, "").trim();

          insertText(body, "\n\n![" + caption + "](" + result.url + ")\n\n");
        }

        sent += 1;
      } catch (error) {
        status.textContent = "Couldn't upload " + (wanted[i].name || "the picture") + ": " + error.message;
        break;
      }
    }

    if (sent > 0) {
      readFields();
      status.textContent = "Uploaded " + sent + (sent === 1 ? " picture" : " pictures") + ". It is on your site in about a minute.";
    }
  }

  function showAddress() {
    const post = active().posts[current];
    const slug = post.slug || slugify(post.linkName || "") || (isNotes() ? "" : slugify(post.title) || "post");

    slugHint.textContent = "Page address: " + (isNotes() ? notesAddress() + (slug || "(made when you publish)") : "posts/" + slug + ".html");
  }

  // Every tag already used in a post (published or in the editor), so you can click one
  // instead of typing it. Type a new name in the box to add a new tag.
  function knownTags() {
    const found = {};
    const all = (typeof posts === "undefined" ? [] : posts).concat(state.posts || [], noteState.posts);

    all.forEach(function (item) {
      tagList(item).forEach(function (name) { found[name] = true; });
    });

    return Object.keys(found).sort();
  }

  function drawTagPicker() {
    const chosen = tagList({ tags: tags.value });

    tagPicker.innerHTML = knownTags().map(function (name) {
      const on = chosen.indexOf(name) !== -1;

      return '<button type="button" class="tag-chip' + (on ? " is-on" : "") + '" data-tag="' + escapeHtml(name) + '" aria-pressed="' + on + '">' + escapeHtml(name) + "</button>";
    }).join("");
  }

  tagPicker.addEventListener("click", function (event) {
    const chip = event.target.closest(".tag-chip");

    if (!chip) {
      return;
    }

    const name = chip.dataset.tag;
    const chosen = tagList({ tags: tags.value });
    const at = chosen.indexOf(name);

    if (at === -1) {
      chosen.push(name);
    } else {
      chosen.splice(at, 1);
    }

    tags.value = chosen.join(", ");
    readFields();
  });

  // Puts the chosen post into the form.
  function loadFields() {
    const post = active().posts[current];

    const linkName = document.getElementById("e-linkname");
    const folders = {};

    linkName.value = post.slug || post.linkName || "";
    linkName.disabled = Boolean(post.slug);
    active().posts.forEach(function (item) { if (item.folder) { folders[item.folder] = true; } });
    title.value = post.title;
    date.value = post.date;
    time.value = post.time || "";
    cover.value = post.cover;
    excerpt.value = post.excerpt;
    tags.value = post.tags || "";
    aliasesInput.value = post.aliases || "";
    drawTagPicker();
    folderInput.value = post.folder || "";
    typeSelect.value = typeOf(post, editorMode);
    folderInput.placeholder = isNotes() ? "empty: shared by link only" : "uses the type when empty";
    maturitySelect.value = post.maturity || "";
    draftBox.checked = Boolean(post.draft);
    if (postPanel) { postPanel.draw(); }
    if (Object.keys(folders).length) { document.getElementById("e-folders").innerHTML = Object.keys(folders).sort().map(function (name) { return '<option value="' + escapeHtml(name) + '"></option>'; }).join(""); }
    document.getElementById("e-revision").textContent = post.date ? "Created " + formatDate(post.date) + (post.updated ? " \u00b7 revised " + formatDate(post.updated) : "") : "";
    body.value = post.body;

    if (themePanel) { themePanel.load(post); }

    showPreview();
    showAddress();
  }

  // Copies what you typed into the chosen post and saves it.
  function readFields() {
    const post = active().posts[current];

    post.title = title.value.trim();
    post.date = date.value;
    post.time = time.value;
    post.cover = cover.value.trim();
    post.excerpt = excerpt.value.trim();
    post.tags = tags.value.trim();
    post.aliases = aliasesInput.value.trim();
    drawTagPicker();
    post.folder = folderInput.value.trim().replace(/^\/+|\/+$/g, "");
    const kind = typeSelect.value;

    // The site still files writing by "category"; it now simply follows the type.
    if (isNotes()) { post.category = ""; } else if (kind !== typeOf(post, "posts") || (!post.slug && !post.category)) { post.category = categoryForType(kind); }

    post.type = kind;
    post.maturity = maturitySelect.value;

    // Changing a published piece records the day of the change as its revision date.
    if (!post.slug) { post.linkName = document.getElementById("e-linkname").value.trim(); }

    post.draft = draftBox.checked;
    post.body = body.value;
    post.dirty = true;
    post.edited = new Date().toISOString();

    select.options[current].textContent = postLabel(post);
    drawPostList();

    saveState();
    showPreview();
    showAddress();

    status.textContent = "";
    noteAutosave("Saved in this browser, " + clock() + (backupOn() ? ". Backing up soon…" : "."));
    scheduleBackup();
  }


  async function publishNotesNow() {
    const settings = notesSettings();

    if (!githubReady(settings)) {
      document.getElementById("e-settings").open = true;
      status.textContent = "Fill in the publishing settings below first, or use Download zip.";
      return false;
    }

    publishButton.disabled = true;

    try {
      if (!editorNotesLoaded) { await syncNotes(); }

      await publishNotes(settings, noteState, function (message) { status.textContent = message; });
      saveState();
      fillSelect();
      loadFields();
      status.textContent = "Published. Your site updates in about a minute.";
      scheduleBackup(1000);
      return true;
    } catch (error) {
      status.textContent = "Couldn't publish: " + error.message;
      return false;
    } finally {
      publishButton.disabled = false;
    }
  }

  // One Publish button: notes that changed go to the notes site, everything else to the blog.
  function notesWaiting() {
    return noteState.deleted.length > 0 || noteState.posts.some(function (item) { return item.draft ? Boolean(item.sha) : isUsed(item) && item.dirty; });
  }

  function postsWaiting() {
    return state.deleted.length > 0 || state.posts.some(function (item) { return item.draft ? livePost(item) : isUsed(item) && item.dirty; });
  }

  async function publish() {
    const onNote = isNotes();

    try {
      if (!onNote || postsWaiting()) requireRelease(usedPosts(state.posts));
      if (onNote || notesWaiting()) requireRelease(usedPosts(noteState.posts).filter(item => item.dirty));
    } catch (error) { status.textContent = error.message; return; }

    // Notes first, so a post never links to a note that isn't there yet.
    if (onNote || notesWaiting()) {
      if (!(await publishNotesNow()) || !postsWaiting()) { return; }
    }

    const settings = loadGithub();

    if (!githubReady(settings)) {
      document.getElementById("e-settings").open = true;
      status.textContent = "Fill in the publishing settings below first, or use Download zip.";
      return;
    }

    publishButton.disabled = true;

    try {
      if (!editorNotesLoaded && notesReady()) {
        try { await fetchNotes(); } catch (error) { /* the notes can't be reached: links stay as they are */ }
      }

      // First take in anything changed elsewhere since this browser loaded it.
      status.textContent = "Checking the live site…";

      const folder = settings.folder.replace(/^\/+|\/+$/g, "");
      const live = await githubRequest(settings, "GET", (folder ? folder + "/" : "") + "posts.js");

      if (live && live.content) {
        const open = !isNotes() && active().posts[current] ? active().posts[current].uid : "";
        const conflicts = refreshFromLive(state, fromBase64(live.content));

        if (conflicts.length) {
          const names = conflicts.map(function (c) { return (c.item.title || c.item.slug) + (c.gone ? " (you deleted it here)" : c.now ? "" : " (removed from the site)"); }).join(", ");

          if (!confirm("Changed somewhere else since this browser loaded them: " + names + ".\n\nOK keeps what is written here and replaces the live version. Cancel publishes nothing.")) {
            saveState();
            throw new Error("Cancelled. Nothing was changed.");
          }

          conflicts.forEach(function (c) {
            if (c.gone) { state.deletedBase = state.deletedBase || {}; state.deletedBase[c.item.slug] = c.now; return; }

            c.item.base = c.now;
            c.item.dirty = true;
          });
        }

        if (!isNotes()) {
          const at = state.posts.findIndex(function (item) { return item.uid === open; });

          current = at === -1 ? Math.max(0, Math.min(current, state.posts.length - 1)) : at;
        }

        saveState();
        loadFields();
        drawPostList();
      }

      if (editorNotesLoaded) {
        state.posts.forEach(function (post) {
          const fixed = normalizeNoteLinks(post.body || "");

          if (fixed !== post.body) {
            post.body = fixed;
            post.dirty = true;
          }
        });

        loadFields();
      }

      state.posts.forEach(function (post) { if (isUsed(post) && !post.draft) { const published = post.live || livePost(post);
        stampForPublish(post, published);
        if (published && post.dirty && post.base && postPrint(post) !== post.base) post.updated = todayLocal();
       } });
      assignSlugs(state.posts);
      saveState();
      showAddress();

      await publishToGithub(settings, state, function (message) {
        status.textContent = message;
      });

      usedPosts(state.posts).forEach(function (post) { post.live = true; post.base = postPrint(post); });
      state.posts.forEach(function (post) { post.dirty = false; });
      state.deleted = [];
      state.deletedBase = {};
      saveState();
      loadFields();
      drawPostList();

      status.textContent = "Published. Your site updates in about a minute.";
      scheduleBackup(1000);
    } catch (error) {
      status.textContent = "Couldn't publish: " + error.message;
    } finally {
      publishButton.disabled = false;
    }
  }

  function downloadZip() {
    try { requireRelease(usedPosts(active().posts)); }
    catch (error) { status.textContent = error.message; return; }
    if (isNotes()) {
      const files = noteState.posts.filter(function (item) { return isUsed(item) && !item.draft; }).map(function (item) {
        const copy = Object.assign({}, item);

        stampForPublish(copy, copy.live);

        if (!copy.slug) { copy.slug = newNoteId(copy, noteState); }

        return { name: "n/" + copy.slug + ".md", text: noteSerialize(itemNote(copy)) };
      });

      downloadBlob("notes-update.zip", buildZip(files));
      status.textContent = "Downloaded. Unzip into your notes folder and upload.";
      return;
    }

    state.posts.forEach(function (post) { if (isUsed(post) && !post.draft) { const published = post.live || livePost(post);
        stampForPublish(post, published);
        if (published && post.dirty && post.base && postPrint(post) !== post.base) post.updated = todayLocal();
       } });
    assignSlugs(state.posts);
    saveState();
    showAddress();

    const used = usedPosts(state.posts);

    graphPostList = used;

    const files = [{ name: "posts.js", text: buildPostsFile(used) }].concat(
      used.map(function (post) {
        return { name: "posts/" + post.slug + ".html", text: buildPostPage(post) };
      })
    );

    if (feedUrl()) {
      files.push({ name: "feed.xml", text: buildFeed(used) });
      files.push({ name: "sitemap.xml", text: buildSitemap(used) });
      files.push({ name: "robots.txt", text: buildRobots() });
    }

    downloadBlob("blog-update.zip", buildZip(files));

    status.textContent = "Downloaded. Delete your old posts folder, then unzip this into your site folder and upload.";
  }

  select.addEventListener("change", function () {
    current = Number(select.value);
    loadFields();
    drawPostList();
  });

  document.getElementById("e-list").addEventListener("click", function (event) {
    const row = event.target.closest(".ed-post");

    if (!row) {
      return;
    }

    const index = Number(row.dataset.index);

    setEditorMode(row.dataset.mode);
    openIndex(index);
  });

  document.getElementById("e-new").addEventListener("click", function () {
    setEditorMode("posts");

    const blank = active().posts.findIndex(function (post) { return !isUsed(post) && !post.slug && !post.draft; });

    document.getElementById("e-filter").value = "";

    if (blank === -1) {
      active().posts.unshift(blankPost());
      current = 0;
    } else {
      current = blank;
    }

    fillSelect();
    loadFields();
    saveState();
    scheduleBackup();

    title.focus();
  });

  document.getElementById("e-delete").addEventListener("click", function () {
    const post = active().posts[current];

    if (!confirm("Delete \"" + postLabel(post) + "\"? It is removed from your site when you publish.")) {
      return;
    }

    if (post.slug && (!isNotes() || post.sha)) {
      rememberDeleted(active(), post);
    }

    active().posts.splice(current, 1);

    if (active().posts.length === 0) {
      active().posts.push(blankPost());
    }

    current = Math.min(current, active().posts.length - 1);

    fillSelect();
    loadFields();
    saveState();
    scheduleBackup();
  });

  // Typing a date or time yourself keeps it; leaving them empty means "when I publish".
  [date, time].forEach(function (field) {
    field.addEventListener("input", function () { active().posts[current].dateSet = Boolean(date.value || time.value); });
  });

  document.getElementById("e-filter").addEventListener("input", function (event) { event.stopPropagation(); drawPostList(); });

  document.querySelector(".editor-form").addEventListener("input", readFields);

  publishButton.addEventListener("click", publish);

  // Pictures: the Upload image button, dropping a file on the box, or pasting one.
  document.getElementById("e-cover-upload").addEventListener("click", function () {
    pickTarget = "cover";
    picker.click();
  });

  picker.addEventListener("change", function () {
    uploadPictures(picker.files, pickTarget);
    picker.value = "";
  });

  // Sends every post page again, for example after the site's design has changed.
  document.getElementById("e-rebuild").addEventListener("click", function () {
    if (isNotes()) {
      publishNotesNow();
      return;
    }

    if (!confirm("Send every post page to your site again? This can take a little while.")) {
      return;
    }

    state.posts.forEach(function (post) { post.dirty = true; });
    saveState();
    publish();
  });
  document.getElementById("e-download").addEventListener("click", downloadZip);

  document.getElementById("e-reset").addEventListener("click", function () {
    if (!confirm("Discard the changes kept in this browser and start again from " + (isNotes() ? "the notes" : "the posts") + " on your site?")) {
      return;
    }

    if (isNotes()) {
      noteState = { posts: [], deleted: [] };
      mergeNotes(noteState);
      noteState.posts.unshift(blankPost());
      current = 0;
      saveState();
      fillSelect();
      loadFields();
      status.textContent = "Changes discarded.";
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
  const backupBox = document.getElementById("g-backup");
  const settingsStatus = document.getElementById("g-status");

  owner.value = github.owner;
  repo.value = github.repo;
  branch.value = github.branch;
  folder.value = github.folder;
  token.value = github.token;
  backupBox.checked = github.backup;

  function storeSettings() {
    writeStorage(GITHUB_KEY, {
      owner: owner.value.trim(),
      repo: repo.value.trim(),
      branch: branch.value.trim() || "main",
      folder: folder.value.trim(),
      token: token.value.trim(),
      backup: backupBox.checked
    });
  }

  // The settings are kept as you type, so a token you pasted is never lost, and posts and notes share it.
  document.getElementById("e-settings").addEventListener("input", function () {
    storeSettings();
    settingsStatus.textContent = "Saved in this browser.";
  });

  // Asks the browser not to clear this site's saved data by itself.
  try { if (navigator.storage && navigator.storage.persist) { navigator.storage.persist(); } } catch (error) {}


  // Theme for the open post. It's saved on the post itself and written into its page when you publish.
  (function setupThemePicker() {
    const box = document.getElementById("e-theme-box");
    const presetBox = document.getElementById("t-preset");
    const fontBox = document.getElementById("t-font");
    const headingBox = document.getElementById("t-heading");
    const layoutBox = document.getElementById("t-layout");
    const swatches = document.getElementById("t-swatches");
    const status = document.getElementById("t-status");
    const deleteButton = document.getElementById("t-delete");
    const wheels = { lightBg: "t-lbg", lightText: "t-ltx", darkBg: "t-dbg", darkText: "t-dtx" };
    const pickers = {};
    const hexes = {};
    const LIBRARY_KEY = "site-theme-library";
    let library = [];
    let loading = false;

    Object.keys(wheels).forEach(function (key) {
      pickers[key] = document.getElementById(wheels[key]);
      hexes[key] = document.getElementById(wheels[key] + "-hex");
    });

    function readLibrary() {
      try { return JSON.parse(localStorage.getItem(LIBRARY_KEY) || "[]"); } catch (error) { return []; }
    }

    function writeLibrary() {
      try { localStorage.setItem(LIBRARY_KEY, JSON.stringify(library)); } catch (error) { /* ignore */ }
    }

    library = readLibrary();

    // Your saved themes are also kept in theme.json on the site, so they follow you to other browsers.
    async function syncLibrary() {
      const settings = readStorage(GITHUB_KEY) || {};

      if (!settings.owner || !settings.repo || !settings.token) { return; }

      const folderName = String(settings.folder || "").replace(/^\/+|\/+$/g, "");

      try {
        await putFile(settings, (folderName ? folderName + "/" : "") + "theme.json", JSON.stringify({ saved: library }, null, 2) + "\n", "Update saved themes");
      } catch (error) { /* the list is still kept in this browser */ }
    }

    function colorsNow() {
      const colors = {};

      Object.keys(pickers).forEach(function (key) { colors[key] = pickers[key].value; });

      return colors;
    }

    function setColors(colors) {
      Object.keys(pickers).forEach(function (key) {
        pickers[key].value = colors[key];
        hexes[key].value = colors[key];
      });
    }

    function presetColors(key) {
      const t = SITE_THEMES[key] || SITE_THEMES.default;
      const l = t.light.bg ? t.light : { bg: "#fcfcfb", text: "#222222" };
      const d = t.dark.bg ? t.dark : { bg: "#1b1b1a", text: "#e8e8e5" };

      return { lightBg: l.bg, lightText: l.text, darkBg: d.bg, darkText: d.text };
    }

    function chosen() {
      const value = presetBox.value;
      const theme = { preset: value, font: fontBox.value, heading: headingBox.value, layout: layoutBox.value };

      if (value === "custom" || value.indexOf("saved:") === 0) {
        theme.preset = "custom";
        theme.colors = colorsNow();

        if (value.indexOf("saved:") === 0) { theme.customId = value.slice(6); }
      }

      return theme;
    }

    function isDefault(theme) {
      return theme.preset === "default" && theme.font === "auto" && !theme.heading && !theme.layout;
    }

    function fillList(selected) {
      let html = Object.keys(SITE_THEMES).map(function (key) {
        return '<option value="' + key + '">' + escapeHtml(SITE_THEMES[key].name) + "</option>";
      }).join("");

      if (library.length) {
        html += '<optgroup label="Your themes">' + library.map(function (item) {
          return '<option value="saved:' + escapeHtml(item.id) + '">' + escapeHtml(item.name) + "</option>";
        }).join("") + "</optgroup>";
      }

      if (selected === "custom") { html += '<option value="custom">Unsaved colours</option>'; }

      presetBox.innerHTML = html;
      presetBox.value = selected;
    }

    function paintSwatches() {
      const all = Object.keys(SITE_THEMES).map(function (key) {
        return { key: key, name: SITE_THEMES[key].name, c: presetColors(key) };
      }).concat(library.map(function (item) {
        return { key: "saved:" + item.id, name: item.name, c: item.colors };
      }));

      swatches.innerHTML = all.map(function (t) {
        return '<button type="button" class="theme-swatch' + (presetBox.value === t.key ? " is-on" : "") + '" data-key="' + escapeHtml(t.key) + '" title="' + escapeHtml(t.name) + '">' +
          '<i style="background:' + t.c.lightBg + ";color:" + t.c.lightText + '">Aa</i><i style="background:' + t.c.darkBg + ";color:" + t.c.darkText + '">Aa</i></button>';
      }).join("");
    }

    function updateButtons() {
      deleteButton.hidden = presetBox.value.indexOf("saved:") !== 0;
    }

    // Shows the theme in the preview, and keeps it on the open post.
    function apply(message) {
      const theme = chosen();

      applySiteTheme(theme, "#e-preview");
      paintSwatches();
      updateButtons();

      if (loading) { return; }

      const post = active().posts[current];

      post.theme = isDefault(theme) ? null : theme;
      post.dirty = true;
      post.edited = new Date().toISOString();

      saveState();
      scheduleBackup();
      status.textContent = message || (post.theme ? "Saved on this post. Publish the post to put it live." : "This post uses the default look.");
    }

    function choose(value) {
      if (value.indexOf("saved:") === 0) {
        const item = library.filter(function (entry) { return "saved:" + entry.id === value; })[0];

        if (item) {
          setColors(item.colors);
          fontBox.value = item.font || "auto";
          headingBox.value = item.heading || "";
        }
      } else if (value !== "custom") {
        setColors(presetColors(value));
      }

      presetBox.value = value;
      apply();
    }

    // Fill the panel from a post (called whenever you open one).
    function loadPost(post) {
      const theme = post.theme;

      loading = true;

      let start = "default";

      if (theme && theme.preset === "custom" && theme.colors) {
        start = theme.customId && library.some(function (item) { return item.id === theme.customId; }) ? "saved:" + theme.customId : "custom";
        setColors(theme.colors);
      } else if (theme && SITE_THEMES[theme.preset]) {
        start = theme.preset;
        setColors(presetColors(start));
      } else {
        setColors(presetColors("default"));
      }

      fontBox.value = (theme && theme.font) || "auto";
      headingBox.value = (theme && theme.heading) || "";
      layoutBox.value = (theme && theme.layout) || "";
      fillList(start);
      apply();
      loading = false;
      status.textContent = theme ? "This post has its own theme." : "This post uses the default look.";
    }

    themePanel = { load: loadPost };
    loadPost(active().posts[current] || blankPost());

    fetch(siteRoot + "theme.json?v=" + Date.now(), { cache: "no-cache" })
      .then(function (response) { return response.ok ? response.json() : null; })
      .then(function (remote) {
        if (!remote || !Array.isArray(remote.saved)) { return; }

        let added = false;

        remote.saved.forEach(function (item) {
          if (item && item.id && !library.some(function (entry) { return entry.id === item.id; })) {
            library.push(item);
            added = true;
          }
        });

        if (added) {
          writeLibrary();
          loadPost(active().posts[current]);
        }
      })
      .catch(function () { /* no saved list on the site yet */ });

    swatches.addEventListener("click", function (event) {
      const button = event.target.closest(".theme-swatch");

      if (button) { choose(button.dataset.key); }
    });

    presetBox.addEventListener("change", function () { choose(presetBox.value); });
    fontBox.addEventListener("change", function () { apply(); });
    headingBox.addEventListener("change", function () { apply(); });
    layoutBox.addEventListener("change", function () { apply(); });

    function normalHex(text) {
      let t = String(text).trim().replace(/^#/, "");

      if (/^[0-9a-f]{3}$/i.test(t)) { t = t.replace(/(.)/g, "$1$1"); }

      return /^[0-9a-f]{6}$/i.test(t) ? "#" + t.toLowerCase() : "";
    }

    function becameCustom() {
      if (presetBox.value !== "custom") { fillList("custom"); }

      apply();
    }

    Object.keys(pickers).forEach(function (key) {
      pickers[key].addEventListener("input", function () {
        hexes[key].value = pickers[key].value;
        becameCustom();
      });

      hexes[key].addEventListener("input", function () {
        const value = normalHex(hexes[key].value);

        if (value) {
          pickers[key].value = value;
          becameCustom();
        }
      });

      hexes[key].addEventListener("blur", function () { hexes[key].value = pickers[key].value; });
    });

    document.getElementById("t-save-new").addEventListener("click", function () {
      const name = (prompt("Name this theme:", "Custom " + (library.length + 1)) || "").trim();

      if (!name) { return; }

      const item = { id: "t" + Date.now().toString(36), name: name.slice(0, 40), colors: colorsNow(), font: fontBox.value, heading: headingBox.value };

      library.push(item);
      writeLibrary();
      syncLibrary();
      fillList("saved:" + item.id);
      apply("Saved as \"" + item.name + "\". You can pick it for any post from the Colours list.");
    });

    deleteButton.addEventListener("click", function () {
      const id = presetBox.value.slice(6);
      const item = library.filter(function (entry) { return entry.id === id; })[0];

      if (!item || !confirm("Delete the theme \"" + item.name + "\" from your list? Posts that already use it keep their colours.")) { return; }

      library = library.filter(function (entry) { return entry.id !== id; });
      writeLibrary();
      syncLibrary();
      fillList("custom");
      apply("Deleted \"" + item.name + "\" from your list. This post keeps the colours as they are now.");
    });

    document.getElementById("t-reset").addEventListener("click", function () {
      fontBox.value = "auto";
      headingBox.value = "";
      choose("default");
    });
  })();

  document.getElementById("g-save").addEventListener("click", function () {
    storeSettings();

    settingsStatus.textContent = "Saved in this browser.";

    if (backupOn()) {
      restoreDrafts().catch(function () {});
    }
  });

  document.getElementById("g-forget").addEventListener("click", function () {
    removeStorage(GITHUB_KEY);

    owner.value = "";
    repo.value = "";
    branch.value = "main";
    folder.value = "";
    token.value = "";
    backupBox.checked = true;

    settingsStatus.textContent = "Settings removed from this browser.";
  });

  // The editor opens on an empty new post. A blank one that is already there is reused.
  state.posts = state.posts.filter(function (post) { return isUsed(post) || post.draft || post.slug; });
  state.posts.unshift(blankPost());
  noteState.posts = noteState.posts.filter(function (post) { return isUsed(post) || post.draft || post.slug; });
  noteState.posts.unshift(blankPost());

  current = 0;

  /* The Organise tab: choose many posts at once and give them a type, maturity, folder, category or tags.
     Nothing is published until you press Publish, and nothing is guessed for you. */
  const organiseState = { filter: "all", query: "", picked: {}, kind: "posts" };

  function organiseSwitch() {
    return '<div class="org-kind" role="group" aria-label="What to organise">' + [["posts", "Posts"], ["notes", "Notes"]].map(function (k) {
      return '<button type="button" data-org="' + k[0] + '" class="' + (organiseState.kind === k[0] ? "is-on" : "") + '">' + k[1] + "</button>";
    }).join("") + "</div>";
  }

  function wireOrganiseSwitch(holder) {
    Array.prototype.forEach.call(holder.querySelectorAll("[data-org]"), function (button) {
      button.addEventListener("click", function () {
        organiseState.kind = button.dataset.org;
        organiseState.filter = "all";
        organiseState.picked = {};
        drawOrganise();
      });
    });
  }

  async function drawOrganiseNotes() {
    const holder = document.getElementById("e-organise");

    if (notesReady() && !editorNotesLoaded) {
      holder.innerHTML = organiseSwitch() + '<p class="hint">Reading your notes\u2026</p>';
      wireOrganiseSwitch(holder);

      try { await fetchNotes(); } catch (error) { /* shown as an empty list */ }

      if (organiseState.kind !== "notes") { return; }
    }

    const query = organiseState.query.trim().toLowerCase();
    const picked = function () { return editorNotes.filter(function (note) { return organiseState.picked[note.id]; }); };
    const rows = editorNotes.filter(function (note) {
      const f = organiseState.filter;

      if (f === "nomaturity" && note.maturity) { return false; }
      if (f === "nofolder" && note.folder) { return false; }
      if (f === "notags" && noteList(note.tags).length) { return false; }

      return !query || (note.title + " " + note.tags + " " + note.folder).toLowerCase().indexOf(query) !== -1;
    });

    holder.innerHTML = organiseSwitch() + '<p class="hint">Tick the notes you want, choose what to set, and press Apply. Notes are saved to GitHub straight away, after you confirm.</p>' +
      '<div class="org-bar"><input id="o-q" type="search" placeholder="Filter by title, tag or folder" value="' + escapeHtml(organiseState.query) + '">' +
      '<select id="o-f">' + [["all", "All notes"], ["nomaturity", "No maturity"], ["nofolder", "No folder (unlisted)"], ["notags", "No tags"]].map(function (o) { return '<option value="' + o[0] + '"' + (organiseState.filter === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>" +
      '<button type="button" id="o-all">Select shown</button><button type="button" id="o-none">Clear</button></div>' +
      '<div class="org-apply"><strong>' + picked().length + " selected</strong>" +
      '<label>Maturity <select id="o-mat"><option value="">(leave)</option><option value="__none">Not set</option>' + MATURITY_STAGES.map(function (stage) { return '<option value="' + stage.key + '">' + stage.label + "</option>"; }).join("") + "</select></label>" +
      '<label>Folder <input id="o-folder" type="text" placeholder="(leave)"></label>' +
      '<label>Add tags <input id="o-add" type="text" placeholder="a, b/c"></label>' +
      '<label>Remove tags <input id="o-del" type="text" placeholder="a, b/c"></label>' +
      '<button type="button" id="o-go">Apply to selected</button><span id="o-msg" class="hint"></span></div>' +
      '<ul class="org-list">' + rows.map(function (note) {
        return '<li><label><input type="checkbox" data-id="' + escapeHtml(note.id) + '"' + (organiseState.picked[note.id] ? " checked" : "") + '> <span class="org-title">' + escapeHtml(note.title) + "</span></label>" +
          '<span class="org-meta">' + escapeHtml([note.maturity || "", note.folder || "unlisted", noteList(note.tags).join(", ")].filter(Boolean).join(" \u00b7 ")) + "</span></li>";
      }).join("") + "</ul>";

    wireOrganiseSwitch(holder);
    document.getElementById("o-q").addEventListener("change", function (event) { organiseState.query = event.target.value; drawOrganiseNotes(); });
    document.getElementById("o-f").addEventListener("change", function (event) { organiseState.filter = event.target.value; drawOrganiseNotes(); });
    document.getElementById("o-all").addEventListener("click", function () { rows.forEach(function (note) { organiseState.picked[note.id] = true; }); drawOrganiseNotes(); });
    document.getElementById("o-none").addEventListener("click", function () { organiseState.picked = {}; drawOrganiseNotes(); });
    holder.querySelector(".org-list").addEventListener("change", function (event) {
      const box = event.target.closest("[data-id]");

      if (box) {
        organiseState.picked[box.dataset.id] = box.checked;
        holder.querySelector(".org-apply strong").textContent = picked().length + " selected";
      }
    });
    document.getElementById("o-go").addEventListener("click", async function () {
      const value = function (id) { return document.getElementById(id).value; };
      const add = value("o-add").split(",").map(function (tag) { return tag.trim(); }).filter(Boolean);
      const del = value("o-del").split(",").map(function (tag) { return tagKey(tag); }).filter(Boolean);
      const folder = value("o-folder").trim().replace(/^\/+|\/+$/g, "");
      const mat = value("o-mat");
      const list = picked();
      const msg = document.getElementById("o-msg");

      if (!list.length) { msg.textContent = "Tick some notes first."; return; }
      if (!add.length && !del.length && !folder && !mat) { msg.textContent = "Choose something to change."; return; }
      if (!githubReady(notesSettings())) { msg.textContent = "Fill in the publishing settings first."; return; }
      if (!confirm("Save " + list.length + (list.length === 1 ? " note" : " notes") + " to GitHub now?")) { return; }

      this.disabled = true;

      let done = 0;
      let failed = "";

      for (const note of list) {
        const next = Object.assign({}, note);

        if (mat) { next.maturity = mat === "__none" ? "" : mat; }
        if (folder) { next.folder = cleanFolder(folder); }

        if (add.length || del.length) {
          const tagsNow = noteList(note.tags).filter(function (tag) { return del.indexOf(tagKey(tag)) === -1; });

          add.forEach(function (tag) { if (!tagsNow.some(function (own) { return tagKey(own) === tagKey(tag); })) { tagsNow.push(tag); } });
          next.tags = tagsNow.join(", ");
        }

        if (noteSerialize(next) !== noteSerialize(note)) next.updated = todayLocal();

        msg.textContent = "Saving " + (done + 1) + " of " + list.length + "\u2026";

        try {
          await putNote(next, "Note (organise): " + next.title);
          Object.assign(note, next);
          done += 1;
        } catch (error) {
          failed = error.message;
          break;
        }
      }

      if (done) {
        try { await syncNotesIndex(); } catch (error) { failed = failed || "the index could not be updated (press Rebuild index)"; }
        if (notesPane) { notesPane.reload(); }
      }

      await drawOrganiseNotes();
      document.getElementById("o-msg").textContent = done + " saved." + (failed ? " Stopped: " + failed : "");
    });
  }

  function drawOrganise() {
    if (organiseState.kind === "notes") { drawOrganiseNotes(); return; }

    const holder = document.getElementById("e-organise");
    const query = organiseState.query.trim().toLowerCase();
    const rows = state.posts.map(function (post, index) { return { post: post, index: index }; }).filter(function (row) {
      const post = row.post;
      const f = organiseState.filter;

      if (f === "unsorted" && post.type) { return false; }
      if (f === "nomaturity" && post.maturity) { return false; }
      if (f === "nofolder" && post.folder) { return false; }
      if (f === "notags" && tagList(post).length) { return false; }
      if (f.indexOf("type:") === 0 && post.type !== f.slice(5)) { return false; }

      return !query || (post.title + " " + post.tags + " " + post.folder + " " + post.category).toLowerCase().indexOf(query) !== -1;
    });
    const pickedCount = Object.keys(organiseState.picked).filter(function (key) { return organiseState.picked[key]; }).length;

    holder.innerHTML = organiseSwitch() + '<p class="hint">Tick the posts you want, choose what to set, and press Apply. Posts are only changed in this browser until you press Publish.</p>' +
      '<div class="org-bar"><input id="o-q" type="search" placeholder="Filter by title, tag or folder" value="' + escapeHtml(organiseState.query) + '">' +
      '<select id="o-f">' + [["all", "All posts"], ["unsorted", "Unsorted (no type)"], ["nomaturity", "No maturity"], ["nofolder", "No folder"], ["notags", "No tags"]].concat(contentTypeList().map(function (type) { return ["type:" + type.key, type.label]; })).map(function (option) { return '<option value="' + option[0] + '"' + (organiseState.filter === option[0] ? " selected" : "") + ">" + option[1] + "</option>"; }).join("") + "</select>" +
      '<button type="button" id="o-all">Select shown</button><button type="button" id="o-none">Clear</button></div>' +
      '<div class="org-apply"><strong>' + pickedCount + " selected</strong>" +
      '<label>Type <select id="o-type"><option value="">(leave)</option><option value="__none">Unsorted</option>' + editorTypes().filter(function (type) { return type.key !== "note"; }).map(function (type) { return '<option value="' + type.key + '">' + escapeHtml(type.one) + "</option>"; }).join("") + "</select></label>" +
      '<label>Maturity <select id="o-mat"><option value="">(leave)</option><option value="__none">Not set</option>' + MATURITY_STAGES.map(function (stage) { return '<option value="' + stage.key + '">' + stage.label + "</option>"; }).join("") + "</select></label>" +
      '<label>Folder <input id="o-folder" type="text" placeholder="(leave)"></label>' +
      '<label>Add tags <input id="o-add" type="text" placeholder="a, b/c"></label>' +
      '<label>Remove tags <input id="o-del" type="text" placeholder="a, b/c"></label>' +
      '<button type="button" id="o-go">Apply to selected</button><span id="o-msg" class="hint"></span></div>' +
      '<ul class="org-list">' + rows.map(function (row) {
        const post = row.post;
        const info = typeInfo(post.type);

        return '<li><label><input type="checkbox" data-i="' + row.index + '"' + (organiseState.picked[post.uid] ? " checked" : "") + "> <span class=\"org-title\">" + escapeHtml(post.title || "Untitled") + "</span></label>" +
          '<span class="org-meta">' + escapeHtml([info ? info.one : "unsorted", post.maturity || "", post.folder || post.category || "", tagList(post).join(", ")].filter(Boolean).join(" · ")) + "</span></li>";
      }).join("") + "</ul>";

    const redraw = function () { drawOrganise(); };

    wireOrganiseSwitch(holder);

    document.getElementById("o-q").addEventListener("change", function (event) { organiseState.query = event.target.value; redraw(); });
    document.getElementById("o-f").addEventListener("change", function (event) { organiseState.filter = event.target.value; redraw(); });
    document.getElementById("o-all").addEventListener("click", function () { rows.forEach(function (row) { organiseState.picked[row.post.uid] = true; }); redraw(); });
    document.getElementById("o-none").addEventListener("click", function () { organiseState.picked = {}; redraw(); });
    holder.querySelector(".org-list").addEventListener("change", function (event) {
      const box = event.target.closest("[data-i]");

      if (box) {
        organiseState.picked[state.posts[Number(box.dataset.i)].uid] = box.checked;
        holder.querySelector(".org-apply strong").textContent = Object.keys(organiseState.picked).filter(function (key) { return organiseState.picked[key]; }).length + " selected";
      }
    });
    document.getElementById("o-go").addEventListener("click", function () {
      const value = function (id) { return document.getElementById(id).value; };
      const add = value("o-add").split(",").map(function (tag) { return tag.trim(); }).filter(Boolean);
      const del = value("o-del").split(",").map(function (tag) { return tagKey(tag); }).filter(Boolean);
      const folder = value("o-folder").trim().replace(/^\/+|\/+$/g, "");
      let changed = 0;

      state.posts.forEach(function (post) {
        if (!organiseState.picked[post.uid] || (!isUsed(post) && !post.draft)) { return; }

        if (value("o-type")) { post.type = value("o-type") === "__none" ? "" : value("o-type"); post.category = categoryForType(post.type); }
        if (value("o-mat")) { post.maturity = value("o-mat") === "__none" ? "" : value("o-mat"); }
        if (folder) { post.folder = folder; }

        if (add.length || del.length) {
          const list = tagList(post).filter(function (tag) { return del.indexOf(tagKey(tag)) === -1; });

          add.forEach(function (tag) { if (!list.some(function (own) { return tagKey(own) === tagKey(tag); })) { list.push(tag); } });
          post.tags = list.join(", ");
        }

        post.dirty = true;
        post.edited = new Date().toISOString();
        changed += 1;
      });

      saveState();
      fillSelect();
      drawOrganise();
      document.getElementById("o-msg").textContent = changed ? changed + " changed here. Press Publish to put them on the site." : "Tick some posts first.";
    });
  }

  /* ---------- Templates tab: create, duplicate, change and delete templates ---------- */
  let editingTemplate = null;

  function drawTemplatesTab(message) {
    const holder = document.getElementById("e-templates");

    if (!holder) { return; }

    const list = templateList();
    const own = templateStore().own;
    const row = function (t) {
      const changed = !t.builtin && BUILTIN_TEMPLATES.some(function (b) { return b.id === t.id; });

      return '<li><span class="org-title">' + escapeHtml(t.name) + '</span> <span class="org-meta">' + (t.builtin ? "built in" : changed ? "built in, changed" : "yours") + " \u00b7 " + t.fields.length + ' fields</span><span class="lk-act">' +
        '<button type="button" data-tpl="edit" data-id="' + escapeHtml(t.id) + '">Edit</button><button type="button" data-tpl="copy" data-id="' + escapeHtml(t.id) + '">Duplicate</button>' +
        (changed ? '<button type="button" data-tpl="delete" data-id="' + escapeHtml(t.id) + '">Reset to original</button>' : t.builtin ? "" : '<button type="button" data-tpl="delete" data-id="' + escapeHtml(t.id) + '">Delete</button>') + "</span></li>";
    };
    const t = editingTemplate;
    const fieldRow = function (f) {
      return '<div class="tf-row"><input class="tf-label" type="text" placeholder="Field name" value="' + escapeHtml(f.label || "") + '" data-key="' + escapeHtml(f.key || "") + '"><select class="tf-type">' + FIELD_TYPES.map(function (ft) { return '<option value="' + ft[0] + '"' + (ft[0] === f.type ? " selected" : "") + ">" + ft[1] + "</option>"; }).join("") + '</select><input class="tf-options" type="text" placeholder="Dropdown choices, a, b, c" value="' + escapeHtml((f.options || []).join(", ")) + '"><button type="button" data-tpl="remove-field" aria-label="Remove field">\u00d7</button></div>';
    };

    holder.innerHTML = '<p class="hint">Templates work in both editors. Changes stay in this browser until you press <strong>Save templates to GitHub</strong>, which also makes them available to the Obsidian plugin.' + (Object.keys(own).length ? " You have unsaved changes here." : "") + "</p>" +
      '<div class="org-bar"><button type="button" data-tpl="new">New template</button><button type="button" data-tpl="publish">Save templates to GitHub</button><span class="hint tf-msg" aria-live="polite">' + escapeHtml(typeof message === "string" ? message : "") + "</span></div>" +
      (t ? '<div class="tf-form"><label>Name <input class="tf-name" type="text" value="' + escapeHtml(t.name) + '"></label>' +
        '<div class="field-row"><label>Default type <select class="tf-dtype"><option value=""></option>' + contentTypeList().map(function (c) { return '<option value="' + c.key + '"' + (t.defaults.type === c.key ? " selected" : "") + ">" + escapeHtml(c.one) + "</option>"; }).join("") + '</select></label><label>Default maturity <select class="tf-dmat"><option value=""></option>' + MATURITY_STAGES.map(function (m) { return '<option value="' + m.key + '"' + (t.defaults.maturity === m.key ? " selected" : "") + ">" + m.label + "</option>"; }).join("") + "</select></label></div>" +
        '<div class="field-row"><label>Default tags <input class="tf-dtags" type="text" value="' + escapeHtml(t.defaults.tags || "") + '"></label><label>Default folder <input class="tf-dfolder" type="text" value="' + escapeHtml(t.defaults.folder || "") + '"></label></div>' +
        '<p class="field-label">Fields</p><div class="tf-rows">' + t.fields.map(fieldRow).join("") + '</div><button type="button" data-tpl="add-field">Add field</button>' +
        '<label>Starting body<textarea class="tf-body" rows="8">' + escapeHtml(t.body || "") + "</textarea></label>" +
        '<div class="lk-act"><button type="button" data-tpl="save">Save template</button><button type="button" data-tpl="cancel">Cancel</button></div></div>' : "") +
      '<ul class="org-list">' + list.map(row).join("") + "</ul>";

    function readForm() {
      const form = holder.querySelector(".tf-form");
      const val = function (c) { return form.querySelector(c).value.trim(); };
      const used = {};
      const fields = [];

      Array.prototype.forEach.call(form.querySelectorAll(".tf-row"), function (r) {
        const label = r.querySelector(".tf-label").value.trim();

        if (!label) { return; }

        let key = r.querySelector(".tf-label").dataset.key || label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "field";

        if (PROP_RESERVED.indexOf(key) !== -1) { key = "my_" + key; }
        while (used[key]) { key += "_2"; }
        used[key] = true;

        const field = { key: key, label: label, type: r.querySelector(".tf-type").value };

        if (field.type === "dropdown") { field.options = noteList(r.querySelector(".tf-options").value); }

        fields.push(field);
      });

      const defaults = {};

      [["type", ".tf-dtype"], ["maturity", ".tf-dmat"], ["tags", ".tf-dtags"], ["folder", ".tf-dfolder"]].forEach(function (d) { if (val(d[1])) { defaults[d[0]] = val(d[1]); } });

      return { id: editingTemplate.id, name: val(".tf-name") || "Untitled template", fields: fields, body: form.querySelector(".tf-body").value, defaults: defaults, builtin: false };
    }

    holder.onclick = async function (event) {
      const button = event.target.closest("[data-tpl]");

      if (!button) { return; }

      const what = button.dataset.tpl;
      const found = button.dataset.id ? templateById(button.dataset.id) : null;

      if (what === "new") { editingTemplate = { id: "t-" + newUid(), name: "", fields: [], body: "", defaults: {} }; drawTemplatesTab(); }
      else if (what === "edit") { editingTemplate = JSON.parse(JSON.stringify(found)); drawTemplatesTab(); }
      else if (what === "copy") { editingTemplate = Object.assign(JSON.parse(JSON.stringify(found)), { id: "t-" + newUid(), name: found.name + " copy" }); drawTemplatesTab(); }
      else if (what === "cancel") { editingTemplate = null; drawTemplatesTab(); }
      else if (what === "add-field") { editingTemplate = readForm(); editingTemplate.fields.push({ key: "", label: "", type: "text" }); drawTemplatesTab(); }
      else if (what === "remove-field") { button.parentElement.remove(); }
      else if (what === "save") {
        const next = readForm();

        templateStore(function (mine) { mine[next.id] = next; });
        editingTemplate = null;
        drawTemplatesTab("Saved in this browser.");
      } else if (what === "delete") {
        if (!confirm("Delete this template? Articles that used it keep their properties.")) { return; }

        templateStore(function (mine) { mine[button.dataset.id] = null; });
        drawTemplatesTab("Done. Save to GitHub to keep the change.");
      } else if (what === "publish") {
        const settings = loadGithub();

        if (!githubReady(settings)) { drawTemplatesTab("Fill in the publishing settings first."); return; }

        try {
          const folder = settings.folder.replace(/^\/+|\/+$/g, "");
          const text = templatesJson();

          await putFile(settings, (folder ? folder + "/" : "") + "templates.json", text, "Save templates");
          remoteTemplates = JSON.parse(text).templates;
          writeStorage(TEMPLATE_KEY, { own: {} });
          drawTemplatesTab("Saved to GitHub.");
        } catch (error) { drawTemplatesTab("Couldn't save: " + error.message); }
      }
    };
  }

  /* ---------- Colophon tab ---------- */
  let colophonWired = false;
  let colophonSaved = "";

  function openColophonTab() {
    const box = document.getElementById("c-body");
    const preview = document.getElementById("c-preview");
    const msg = document.getElementById("c-msg");
    let timer = 0;
    const draw = function () {
      preview.innerHTML = '<article class="article">' + colophonHtml(box.value) + "</article>";
      hydrateEmbeds(preview);
      colophonFill(preview);
    };

    if (colophonWired) { draw(); return; }

    colophonWired = true;
    document.getElementById("c-toolbar-holder").innerHTML = editorToolbarHtml("c-tools");

    const suggest = attachNoteSuggest(box, { posts: linkablePosts, choosePost: choosePost });
    const upload = async function (files) {
      const settings = loadGithub();

      if (!githubReady(settings)) { msg.textContent = "Fill in the publishing settings first."; return; }

      try {
        for (const file of Array.prototype.slice.call(files)) {
          msg.textContent = "Uploading " + file.name + "\u2026";
          const result = await uploadImage(settings, file, "colophon");

          boxReplace(box, box.selectionStart, box.selectionEnd, "\n\n![" + file.name.replace(/\.[^.]+$/, "").replace(/[\[\]]/g, "") + "](" + result.url + ")\n\n");
        }
        msg.textContent = "Uploaded.";
      } catch (error) { msg.textContent = "Upload failed: " + error.message; }
    };
    const publish = async function () {
      const settings = loadGithub();

      if (!githubReady(settings)) { msg.textContent = "Fill in the publishing settings first."; return; }

      try {
        const folder = settings.folder.replace(/^\/+|\/+$/g, "");

        msg.textContent = "Saving\u2026";
        await putFile(settings, (folder ? folder + "/" : "") + "colophon.md", box.value, "Update colophon");
        colophonSaved = box.value;
        writeStorage(COLOPHON_DRAFT_KEY, "");
        msg.textContent = "Saved. It shows on the site in about a minute.";
      } catch (error) { msg.textContent = "Couldn't save: " + error.message; }
    };

    editorKit({ body: box, toolbar: document.getElementById("c-tools"), suggest: suggest, upload: upload, pick: function () { document.getElementById("c-pick").click(); }, save: publish, active: function () { return !document.getElementById("pane-colophon").hidden; } });
    document.getElementById("c-pick").addEventListener("change", function () { upload(this.files); this.value = ""; });
    document.getElementById("c-save").addEventListener("click", publish);
    document.getElementById("c-reset").addEventListener("click", function () {
      if (!confirm("Throw away the changes that are not saved to GitHub?")) { return; }

      writeStorage(COLOPHON_DRAFT_KEY, "");
      box.value = colophonSaved;
      draw();
    });
    box.addEventListener("input", function () {
      writeStorage(COLOPHON_DRAFT_KEY, box.value === colophonSaved ? "" : box.value);
      clearTimeout(timer);
      timer = setTimeout(draw, 300);
    });

    // Don't let typing start before the saved text has arrived.
    box.disabled = true;
    loadColophon().then(function (text) {
      const draft = readStorage(COLOPHON_DRAFT_KEY);

      colophonSaved = text;
      box.value = typeof draft === "string" && draft ? draft : text;
      box.disabled = false;
      msg.textContent = box.value !== text ? "Showing your unsaved changes." : "";
      draw();
    });
  }

  /* ---------- Connections tab: unlinked mentions, broken links, unwritten notes, orphans, suggestions, duplicates ----------
     Everything is a suggestion. A link is only written when you press its button, one at a time. */
  const linksUi = { threshold: 0.2, open: {} };

  function linkIgnored(change) {
    let list = [];

    try { list = JSON.parse(localStorage.getItem("links-ignore") || "[]"); } catch (error) { list = []; }

    if (change) { list = list.filter(function (item) { return item !== change.id; }); if (change.add) { list.push(change.id); } try { localStorage.setItem("links-ignore", JSON.stringify(list)); } catch (error) { /* ignore */ } }

    return list;
  }

  function linksItems() {
    const items = [];

    state.posts.forEach(function (post, index) {
      if (!isUsed(post) && !post.draft) { return; }

      const slug = post.slug || slugify(post.title || "");

      if (!slug) { return; }

      items.push({ kind: "post", key: "p:" + slug, id: slug, title: String(post.title || "").trim() || "Untitled", url: "posts/" + slug + ".html", date: post.date || "", path: [], tags: tagList(post), aliases: noteList(post.aliases), body: post.body || "", excerpt: post.excerpt || "", draft: !!post.draft, ref: index });
    });

    editorNotes.forEach(function (note) {
      items.push({ kind: "note", key: "n:" + note.id, id: note.id, title: String(note.title || "").trim() || "Untitled", url: "", date: note.date || "", path: note.folder ? [note.folder] : [], tags: [], aliases: String(note.aliases || "").split(",").map(function (a) { return a.trim(); }).filter(Boolean), body: note.body || "", excerpt: "", scanBody: true, ref: note.id });
    });

    return items;
  }

  // The text with links, code and addresses blanked out (same length), so a mention only counts in plain prose.
  function linksMask(text) {
    const blank = function (m) { return m.replace(/[^\n]/g, " "); };

    return String(text)
      .replace(/```[\s\S]*?```/g, blank).replace(/`[^`\n]*`/g, blank)
      .replace(/!?\[\[[^\]\n]*\]\]/g, blank).replace(/!?\[[^\]\n]*\]\([^)\n]*\)/g, blank)
      .replace(/<[^>\n]+>/g, blank).replace(/https?:\/\/\S+/g, blank).replace(/^---[\s\S]*?\n---/m, blank);
  }

  function linksFindMentions(items) {
    const titles = {};
    const rows = [];

    items.forEach(function (item) { [item.title].concat(item.aliases).forEach(function (name) { const k = name.toLowerCase(); titles[k] = (titles[k] || 0) + 1; }); });

    const targets = [];

    items.forEach(function (item) {
      [item.title].concat(item.aliases).forEach(function (name) {
        if (name.length >= 4 && titles[name.toLowerCase()] === 1 && name !== "Untitled") { targets.push({ item: item, name: name, re: new RegExp("(^|[^\\w])(" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+") + ")(?![\\w])", "gi") }); }
      });
    });

    const ignored = linkIgnored();

    items.forEach(function (source) {
      const masked = linksMask(source.body);

      targets.forEach(function (target) {
        if (target.item === source || ignored.indexOf(source.key + ">" + target.item.key) !== -1 || (target.item.draft && !source.draft)) { return; }

        const re = new RegExp(target.re.source, "gi");
        let m;
        let count = 0;

        while ((m = re.exec(masked)) && count < 2) {
          const at = m.index + m[1].length;

          rows.push({ source: source, target: target.item, at: at, text: source.body.substr(at, m[2].length), name: target.name });
          count += 1;
        }
      });
    });

    return rows;
  }

  function linksEditPost(post, text) {
    if (active().posts[current] === post) {
      body.value = text;
      body.dispatchEvent(new Event("input", { bubbles: true }));
    } else {
      post.body = text;
      post.dirty = true;
      post.edited = new Date().toISOString();
    }

    saveState();
  }

  function linksOpen(item) {
    if (item.kind === "post") {
      setEditorMode("posts");
      select.value = String(item.ref);
      select.dispatchEvent(new Event("change"));
    } else {
      setEditorMode("notes");
      notesPane.openId(item.ref);
    }

    showEditorTab("write");
  }

  function linkRef(item, label) {
    return "[[" + (item.kind === "post" ? "post:" + item.id : item.id) + "|" + label + "]]";
  }

  async function drawLinksTab() {
    const holder = document.getElementById("e-links");

    holder.innerHTML = '<p class="hint">Reading your posts and notes…</p>';

    if (notesReady() && !editorNotesLoaded) {
      try { await fetchNotes(); } catch (error) { /* posts only */ }
    }

    const items = linksItems();
    const byKey = {};
    const model = libLinkMap(items);

    items.forEach(function (item) { byKey[item.key] = item; });

    const ctx = function (item, at, len) { const t = item.body.replace(/\n/g, " "); return escapeHtml(t.slice(Math.max(0, at - 50), at)) + "<mark>" + escapeHtml(t.substr(at, len)) + "</mark>" + escapeHtml(t.slice(at + len, at + len + 60)); };
    const name = function (item) { return '<a href="#" class="lk-open" data-open="' + escapeHtml(item.key) + '">' + escapeHtml(item.title) + "</a>" + (item.kind === "note" ? ' <span class="rel-tag">note</span>' : "") + (item.draft ? ' <span class="rel-tag">draft</span>' : ""); };
    const section = function (id, title, count, bodyHtml, hint) {
      return '<details class="lk-sec" data-sec="' + id + '"' + (linksUi.open[id] !== false && count ? " open" : "") + "><summary><strong>" + title + "</strong> <span>" + count + "</span></summary>" + (hint ? '<p class="hint">' + hint + "</p>" : "") + (count ? bodyHtml : '<p class="lk-none">Nothing to show.</p>') + "</details>";
    };

    // 1. Unlinked mentions
    const mentions = linksFindMentions(items);
    const mentionHtml = '<ul class="lk-list">' + mentions.slice(0, 120).map(function (row, i) {
      return '<li><div><span class="lk-ctx">…' + ctx(row.source, row.at, row.text.length) + '…</span></div><div class="lk-meta">in ' + name(row.source) + " mentions " + name(row.target) + "</div>" +
        '<div class="lk-act"><button type="button" class="ghost" data-mention="' + i + '">Link it</button>' + (row.source.kind === "note" ? '<span class="lk-note">opens the note; press Publish</span>' : "") + '<button type="button" class="ghost" data-ignore="' + i + '">Ignore</button></div></li>';
    }).join("") + "</ul>" + (mentions.length > 120 ? '<p class="hint">Showing the first 120.</p>' : "");

    // 2. Broken links and 3. unwritten notes
    const broken = [];
    const unwritten = {};
    const postIds = {};

    items.forEach(function (item) { if (item.kind === "post") { postIds[item.id] = true; } });

    items.forEach(function (item) {
      wikiScan(item.body).forEach(function (problem) {
        if (problem.kind === "missing") {
          (unwritten[problem.target] = unwritten[problem.target] || []).push(item);
        } else {
          broken.push({ item: item, text: problem.kind === "ambiguous" ? "\u201c" + problem.target + "\u201d matches several articles" : problem.kind === "heading" ? "no heading \u201c" + problem.heading + "\u201d" + (problem.title ? " in \u201c" + problem.title + "\u201d" : " here") : "", raw: problem.raw });
        }
      });

      if (item.kind === "post") {
        const re = /posts\/([a-z0-9-]+)\.html/gi;
        let m;

        while ((m = re.exec(item.body))) { if (!postIds[m[1]]) { broken.push({ item: item, text: "no post called \u201c" + m[1] + "\u201d", raw: m[0] }); } }
      }
    });

    const brokenHtml = '<ul class="lk-list">' + broken.slice(0, 100).map(function (row) { return "<li><div><code>" + escapeHtml(row.raw) + "</code> \u2014 " + escapeHtml(row.text) + '</div><div class="lk-meta">in ' + name(row.item) + "</div></li>"; }).join("") + "</ul>";
    const unwrittenNames = Object.keys(unwritten).sort();
    const unwrittenHtml = '<ul class="lk-list">' + unwrittenNames.map(function (n, i) {
      return "<li><div><strong>" + escapeHtml(n) + '</strong></div><div class="lk-meta">linked from ' + unwritten[n].map(function (item) { return name(item); }).join(", ") + '</div><div class="lk-act"><button type="button" class="ghost" data-stub="' + i + '"' + (notesReady() ? "" : " disabled") + ">Create note</button></div></li>";
    }).join("") + "</ul>";

    // 4. Orphans
    const orphans = items.filter(function (item) { return !(model.out[item.key] && Object.keys(model.out[item.key]).length) && !(model.inn[item.key] && Object.keys(model.inn[item.key]).length) && !item.draft; });
    const orphanHtml = '<ul class="lk-list">' + orphans.map(function (item) { return "<li>" + name(item) + "</li>"; }).join("") + "</ul>";

    // 5. Suggested connections
    let suggestions = [];

    if (items.length <= 700) {
      const docs = relModel(items.filter(function (item) { return item.body; }));

      for (let i = 0; i < docs.length; i += 1) {
        for (let j = i + 1; j < docs.length; j += 1) {
          const a = docs[i].item;
          const b = docs[j].item;

          if ((model.out[a.key] && model.out[a.key][b.key]) || (model.out[b.key] && model.out[b.key][a.key])) { continue; }
          if ((a.draft && !b.draft) || (b.draft && !a.draft)) { continue; }

          const r = relCompare(docs[i], docs[j]);

          if (r.score >= linksUi.threshold) { suggestions.push({ a: a, b: b, score: r.score, terms: r.terms }); }
        }
      }

      suggestions.sort(function (x, y) { return y.score - x.score; });
      suggestions = suggestions.slice(0, 30);
    }

    const suggestHtml = '<p class="hint">Minimum match <select id="lk-thr"><option value="0.12">12%</option><option value="0.2">20%</option><option value="0.3">30%</option><option value="0.45">45%</option></select></p><ul class="lk-list">' + suggestions.map(function (row, i) {
      return "<li><div>" + name(row.a) + " \u2194 " + name(row.b) + ' <span class="rel-pct">' + Math.round(row.score * 100) + "%</span></div>" + (row.terms.length ? '<div class="lk-meta">' + escapeHtml(row.terms.join(", ")) + "</div>" : "") +
        '<div class="lk-act">' + (row.a.kind === "post" ? '<button type="button" class="ghost" data-lksuggest="' + i + ':a">Add link in \u201c' + escapeHtml(row.a.title) + "\u201d</button>" : "") + (row.b.kind === "post" ? '<button type="button" class="ghost" data-lksuggest="' + i + ':b">Add link in \u201c' + escapeHtml(row.b.title) + "\u201d</button>" : "") + "</div></li>";
    }).join("") + "</ul>";

    // 6. Duplicate titles
    const groups = {};

    items.forEach(function (item) { [item.title].concat(item.aliases).forEach(function (n) { const k = n.toLowerCase(); (groups[k] = groups[k] || []).indexOf(item) === -1 && groups[k].push(item); }); });

    const dupes = Object.keys(groups).filter(function (k) { return groups[k].length > 1; });
    const dupeHtml = '<ul class="lk-list">' + dupes.map(function (k) { return "<li><div><strong>" + escapeHtml(groups[k][0].title) + '</strong></div><div class="lk-meta">' + groups[k].map(function (item) { return name(item) + (item.path.length ? " in " + escapeHtml(item.path[0]) : ""); }).join(" \u00b7 ") + "</div></li>"; }).join("") + "</ul>";

    holder.innerHTML =
      '<p class="hint">' + items.length + " articles read. Nothing here changes your writing until you press a button, and each button changes one place. Changes to posts stay as drafts until you press Publish.</p>" +
      section("mentions", "Unlinked mentions", mentions.length, mentionHtml, "A title or alias written in plain text where there is no link yet.") +
      section("broken", "Broken links", broken.length, brokenHtml) +
      section("unwritten", "Unwritten notes", unwrittenNames.length, unwrittenHtml, "Links to a note that doesn\u2019t exist yet.") +
      section("orphans", "Orphans", orphans.length, orphanHtml, "Nothing links to these and they link to nothing.") +
      section("suggest", "Suggested connections", suggestions.length, suggestHtml, "Pairs with similar wording that don\u2019t link to each other.") +
      section("dupes", "Duplicate titles", dupes.length, dupeHtml, "Two articles with the same title or alias can\u2019t be linked by name alone; write Folder/Title or use the picker.");

    Array.prototype.forEach.call(holder.querySelectorAll("details.lk-sec"), function (d) { d.addEventListener("toggle", function () { linksUi.open[d.dataset.sec] = d.open; }); });

    const thr = holder.querySelector("#lk-thr");

    if (thr) {
      thr.value = String(linksUi.threshold);
      if (thr.value !== String(linksUi.threshold)) { thr.value = "0.2"; }
      thr.addEventListener("change", function () { linksUi.threshold = Number(thr.value); drawLinksTab(); });
    }

    holder.onclick = function (event) {
      const t = event.target;
      const open = t.closest && t.closest("[data-open]");

      if (open) { event.preventDefault(); linksOpen(byKey[open.dataset.open]); return; }

      const ment = t.closest && t.closest("[data-mention]");

      if (ment) {
        const row = mentions[Number(ment.dataset.mention)];

        if (row.source.kind === "note") {
          const stored = editorNotes.filter(function (note) { return note.id === row.source.ref; })[0];
          const open = notesPane ? notesPane.currentText(row.source.ref) : null;
          const now_ = open !== null ? open : (stored ? stored.body : "");

          if (now_.substr(row.at, row.text.length) !== row.text) { linksOpen(row.source); return; }

          setEditorMode("notes");
          notesPane.openWith(row.source.ref, now_.slice(0, row.at) + linkRef(row.target, row.text) + now_.slice(row.at + row.text.length));
          showEditorTab("write");
          return;
        }

        const post = state.posts[row.source.ref];
        const text = post.body || "";

        // Make sure the text is still where it was before changing it.
        if (text.substr(row.at, row.text.length) !== row.text) { drawLinksTab(); return; }

        linksEditPost(post, text.slice(0, row.at) + linkRef(row.target, row.text) + text.slice(row.at + row.text.length));
        drawLinksTab();
        return;
      }

      const ign = t.closest && t.closest("[data-ignore]");

      if (ign) {
        const row = mentions[Number(ign.dataset.ignore)];

        linkIgnored({ id: row.source.key + ">" + row.target.key, add: true });
        drawLinksTab();
        return;
      }

      const stub = t.closest && t.closest("[data-stub]");

      if (stub && notesPane) {
        stub.disabled = true;
        notesPane.createStub(unwrittenNames[Number(stub.dataset.stub)]).then(function () { drawLinksTab(); });
        return;
      }

      const sug = t.closest && t.closest("[data-lksuggest]");

      if (sug) {
        const parts = sug.dataset.lksuggest.split(":");
        const row = suggestions[Number(parts[0])];
        const from = parts[1] === "a" ? row.a : row.b;
        const to = parts[1] === "a" ? row.b : row.a;
        const post = state.posts[from.ref];

        linksEditPost(post, String(post.body || "").replace(/\s+$/, "") + "\n\nSee also: " + linkRef(to, to.title) + "\n");
        drawLinksTab();
      }
    };
  }

  function showEditorTab(name) {
    document.querySelectorAll(".ed-tabs [data-tab]").forEach(function (button) {
      button.classList.toggle("is-on", button.dataset.tab === name);
    });

    document.getElementById("pane-write").hidden = name !== "write";
    document.getElementById("pane-stats").hidden = name !== "stats";
    document.getElementById("pane-organise").hidden = name !== "organise";
    document.getElementById("pane-links").hidden = name !== "links";
    document.getElementById("pane-templates").hidden = name !== "templates";
    document.getElementById("pane-colophon").hidden = name !== "colophon";
    if (name === "colophon") { openColophonTab(); }
    document.getElementById("pane-graph").hidden = name !== "graph";
    document.getElementById("settings-wrap").hidden = name !== "write";
    document.querySelector(".ed-layout").classList.toggle("tab-wide", name !== "write");

    if (name === "graph") {
      showGraph();
    }

    if (name === "organise") {
      drawOrganise();
    }

    if (name === "templates") {
      loadRemoteTemplates().then(drawTemplatesTab);
    }

    if (name === "write") {
      if (postPanel) { postPanel.draw(); }
    }

    if (name === "links") {
      drawLinksTab();
    }

    if (name === "stats") {
      loadEditorStats(document.getElementById("e-stats"), state.posts);
    }
  }

  async function showGraph() {
    if (notesReady() && !editorNotesLoaded) {
      try { await fetchNotes(); } catch (error) { /* the graph then shows posts only */ }
    }

    graph.setData(buildGraphData(state.posts, editorNotes));
  }

  const graph = createGraph({
    canvas: document.getElementById("g-canvas"),
    search: document.getElementById("g-search"),
    loose: document.getElementById("g-loose"),
    fit: document.getElementById("g-fit"),
    info: document.getElementById("g-info"),
    open: function (node) {
      if (node.kind === "post") {
        setEditorMode("posts");
        select.value = String(node.ref);
        select.dispatchEvent(new Event("change"));
      } else {
        notesPane.openId(node.ref);
      }

      showEditorTab("write");
    }
  });

  const WRITE_HINT = "Write, choose a type, then press <strong>Publish</strong>. A <strong>Note</strong> goes to your notes site; every other type goes to your blog. Your work is kept in this browser as you type.";
  const MODE_TEXT = {
    posts: { one: "post", index: "The writing at the top of your Writing page." },
    notes: { one: "note", index: "The writing at the top of notes.jeffnet.blog." }
  };

  function labelMode() {
    const text = MODE_TEXT[editorMode];

    document.getElementById("e-hint").innerHTML = WRITE_HINT;
    document.getElementById("e-body-label").textContent = text.one.charAt(0).toUpperCase() + text.one.slice(1);
    document.getElementById("e-delete").textContent = "Delete " + text.one;
    document.getElementById("e-rebuild").textContent = "Rebuild all pages";
    document.getElementById("e-index-hint").textContent = text.index;
    document.getElementById("e-index-status").textContent = "";
    document.getElementById("e-index-box").open = false;
  }

  // Reads the notes from GitHub and puts them next to your unpublished ones.
  async function syncNotes() {
    await fetchNotes();

    const open = noteState.posts[isNotes() ? current : held.notes];

    mergeNotes(noteState);

    const at = open ? noteState.posts.findIndex(function (item) { return item.uid === open.uid; }) : -1;

    saveState();

    if (isNotes()) {
      current = Math.max(0, at);
      fillSelect();
      loadFields();
    } else {
      held.notes = Math.max(0, at);
      drawPostList();
      showPreview();
    }
  }

  function setEditorMode(mode) {
    if (mode !== editorMode) {
      held[editorMode] = current;
      editorMode = mode;
      current = Math.max(0, Math.min(held[mode], active().posts.length - 1));
      status.textContent = "";
      labelMode();
      fillSelect();
      loadFields();

      if (mode === "notes" && !editorNotesLoaded && notesReady()) {
        status.textContent = "Loading notes\u2026";
        syncNotes().then(function () { status.textContent = ""; }).catch(function (error) { status.textContent = "Couldn't load notes: " + error.message; });
      }
    }

    showEditorTab("write");
  }

  // The writing at the top of each index: index.md for notes, writing.md for the blog.
  function indexTarget() {
    const settings = isNotes() ? notesSettings() : loadGithub();
    const folder = isNotes() ? "" : settings.folder.replace(/^\/+|\/+$/g, "");

    return { settings: settings, path: (folder ? folder + "/" : "") + (isNotes() ? "index.md" : "writing.md") };
  }

  function indexSay(text) { document.getElementById("e-index-status").textContent = text; }

  document.getElementById("e-index-box").addEventListener("toggle", async function () {
    if (!this.open) { return; }

    const to = indexTarget();
    const box = document.getElementById("e-index");

    box.value = "";
    box.disabled = true;

    if (!githubReady(to.settings)) { indexSay("Fill in the publishing settings first."); return; }

    try {
      const file = await githubRequest(to.settings, "GET", to.path);

      box.value = file && file.content ? fromBase64(file.content) : "";
      box.disabled = false;
      box.dataset.mode = editorMode;
    } catch (error) { indexSay("Couldn't read it: " + error.message); }
  });

  document.getElementById("e-index-save").addEventListener("click", async function () {
    const to = indexTarget();
    const box = document.getElementById("e-index");

    if (!githubReady(to.settings) || box.disabled || box.dataset.mode !== editorMode) { indexSay("Open the box again first."); return; }

    indexSay("Saving\u2026");

    try {
      await putFile(to.settings, to.path, box.value.replace(/\s+$/, "") + "\n", "Index page text");
      indexSay("Saved. It shows in about a minute.");
    } catch (error) { indexSay("Couldn't save: " + error.message); }
  });

  document.getElementById("e-index-rebuild").addEventListener("click", async function () {
    if (!isNotes()) { publish(); return; }

    indexSay("Rebuilding\u2026");

    try {
      if (!editorNotesLoaded) { await syncNotes(); }
      await syncNotesIndex();
      indexSay("Index rebuilt.");
    } catch (error) { indexSay("Couldn't rebuild: " + error.message); }
  });

  (function sideToggle() {
    const layout = document.querySelector(".ed-layout");
    const button = document.getElementById("e-side");
    const apply = function (off) {
      layout.classList.toggle("no-side", off);
      button.textContent = off ? "Show list" : "Hide list";
      button.setAttribute("aria-expanded", off ? "false" : "true");
    };
    const flip = function () {
      const off = !layout.classList.contains("no-side");

      apply(off);
      writeStorage("editorSideOff", off);
    };

    button.addEventListener("click", flip);
    document.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key === "\\" && button.isConnected) { event.preventDefault(); flip(); }
    });
    apply(readStorage("editorSideOff") === true);
  })();

  document.querySelector(".ed-tabs").addEventListener("click", function (event) {
    const button = event.target.closest("[data-tab]");

    if (button) {
      showEditorTab(button.dataset.tab);
    }
  });

  const themeButton = document.getElementById("e-theme");

  if (themeButton) {
    const label = function () { themeButton.textContent = document.documentElement.getAttribute("data-theme") === "dark" ? "Light mode" : "Dark mode"; };

    label();
    themeButton.addEventListener("click", function () { themeToggle.click(); label(); });
  }

  // Words and characters, like Obsidian's status bar.
  const countPost = function () {
    const box = document.getElementById("e-body");
    const out = document.getElementById("e-count");

    if (box && out) {
      const words = box.value.trim().split(/\s+/).filter(Boolean).length;

      out.textContent = words + " words · " + box.value.length + " characters";
    }
  };

  document.addEventListener("input", function (event) { if (event.target && event.target.id === "e-body") { countPost(); } });
  setInterval(countPost, 1500);

  const logout = document.getElementById("e-logout");

  if (logout) {
    logout.addEventListener("click", function () {
      editorSignOut();
      renderEditorGate();
    });
  }

  fillSelect();
  loadFields();
  setTitle("Editor");

  // Posts a [[ link can point to: the ones with a page (not drafts), except the one being written.
  function linkablePosts() {
    return state.posts.filter(function (post, index) {
      return isUsed(post) && !post.draft && !(editorMode === "posts" && index === current);
    });
  }

  // A post that gets linked needs its page address now, so the link can be written.
  function choosePost(post) {
    assignSlugs(state.posts);
    saveState();
  }

  // Every published post, for [[links]] and ![[embeds]] (the one being written is included).
  window.wikiPosts = function () {
    return state.posts.filter(function (post) { return isUsed(post) && !post.draft; }).map(function (post) {
      return { slug: post.slug || slugify(post.title), title: post.title.trim() || "Untitled", aliases: post.aliases || "", folder: post.folder || "", body: post.body || "", type: post.type || "" };
    });
  };

  window.postPublic = function (slug) {
    const found = state.posts.filter(function (post) { return post.slug === slug && isUsed(post) && !post.draft; })[0];

    return Boolean(found) && !isScheduled(found);
  };

  window.postResolver = function (slug) {
    const found = state.posts.filter(function (post) { return post.slug === slug && isUsed(post) && !post.draft; })[0];

    return found ? { slug: slug, title: found.title.trim() || "Untitled" } : null;
  };

  // With "peek" nothing is changed: the post's address may not exist yet.
  window.postFinder = function (target, peek) {
    const lower = String(target).trim().toLowerCase();
    const found = linkablePosts().filter(function (post) { return post.title.trim().toLowerCase() === lower; })[0];

    if (!found) {
      return null;
    }

    if (!peek) {
      choosePost(found);
    }

    return { slug: found.slug || slugify(found.title), title: found.title.trim() };
  };

  const postSuggest = attachNoteSuggest(body, { create: true, exclude: function () { return isNotes() ? active().posts[current].slug || "" : ""; }, posts: linkablePosts, choosePost: choosePost });

  postPanel = propsPanel(document.getElementById("e-props"), {
    get: function () {
      const post = active().posts[current];

      return Object.assign({}, post, { body: body.value, title: title.value, tags: tags.value, aliases: aliasesInput.value, folder: folderInput.value, type: post.slug || post.typeChosen ? typeSelect.value : "", maturity: maturitySelect.value, date: date.value, cover: cover.value, excerpt: excerpt.value });
    },
    set: function (patch) {
      const post = active().posts[current];
      const boxes = { title: title, date: date, time: time, folder: folderInput, tags: tags, aliases: aliasesInput, maturity: maturitySelect, type: typeSelect, cover: cover, excerpt: excerpt, body: body };

      if (patch.date || patch.time) { post.dateSet = true; }

      Object.keys(patch).forEach(function (k) {
        if (k === "type") { return; }
        if (boxes[k]) { boxes[k].value = patch[k]; } else if (k === "template" || k === "props") { post[k] = patch[k]; }
      });

      // A template can set the type, which may move the piece between the blog and the notes.
      if (patch.type) {
        const kind = patch.type === "writing" ? "article" : patch.type;

        setTimeout(function () {
          const before = typeSelect.value;

          typeSelect.value = kind;
          if (typeSelect.value !== kind) { typeSelect.value = before; return; }
          active().posts[current].typeChosen = true;
          if ((kind === "note") !== isNotes()) { moveToType(kind); } else { readFields(); }
        }, 0);
      }
    },
    changed: function () { readFields(); },
    manage: function () { showEditorTab("templates"); }
  });
  postPanel.draw();

  editorKit({
    body: body,
    toolbar: document.getElementById("e-tools"),
    suggest: postSuggest,
    upload: function (files) { uploadPictures(files, "body"); },
    pick: function () { pickTarget = "body"; picker.click(); },
    togglePreview: function () { document.getElementById("e-preview-toggle").click(); },
    // Ctrl+S keeps the post in this browser (publishing is the Publish button).
    save: function () { readFields(); saveState(); noteAutosave("Saved in this browser at " + clock()); },
    active: function () { return !document.getElementById("pane-write").hidden; }
  });

  document.getElementById("e-copy").addEventListener("click", function () {
    const post = active().posts[current];

    if (!post || !post.slug || post.draft || !isLive(post)) { status.textContent = "Publish it first: it has no address yet."; return; }

    const address = isNotes() ? notesAddress() + post.slug : new URL("posts/" + post.slug + ".html", siteRoot || location.href).href;

    copyToClipboard(address).then(function (ok) { status.textContent = ok ? "Link copied." : "Press Ctrl+C to copy: " + address; });
  });

  (function previewToggle() {
    const split = document.getElementById("e-split");
    const button = document.getElementById("e-preview-toggle");

    function apply(off) {
      split.classList.toggle("no-preview", off);
      button.textContent = off ? "Show preview" : "Hide preview";
      try { localStorage.setItem("postsPreviewOff", off ? "1" : ""); } catch (error) { /* ignore */ }

      if (!off) { showPreview(); }
    }

    button.addEventListener("click", function () { apply(!split.classList.contains("no-preview")); });

    try { if (localStorage.getItem("postsPreviewOff")) { split.classList.add("no-preview"); button.textContent = "Show preview"; } } catch (error) { /* ignore */ }
  })();

  // What the Graph, Organise and Connections tabs use to work with notes.
  notesPane = {
    openId: function (id) {
      setEditorMode("notes");

      const at = noteState.posts.findIndex(function (item) { return item.slug === id; });

      if (at !== -1) { openIndex(at); }
    },
    openWith: function (id, text) {
      notesPane.openId(id);

      if (active().posts[current].slug === id) { body.value = text; readFields(); }
    },
    currentText: function (id) {
      const item = noteState.posts.filter(function (entry) { return entry.slug === id; })[0];

      return item && item.dirty ? item.body : null;
    },
    createStub: createStub,
    // After a bulk change: unpublished edits keep their text and take the new folder, tags and maturity.
    reload: function () {
      editorNotes.forEach(function (note) {
        const item = noteState.posts.filter(function (entry) { return entry.slug === note.id; })[0];

        if (item && item.dirty && item.sha !== note.sha) {
          Object.assign(item, { sha: note.sha, folder: note.folder || "", tags: noteList(note.tags).join(", "), maturity: note.maturity || "" });
        }
      });
      mergeNotes(noteState);
      current = Math.min(current, active().posts.length - 1);
      saveState();
      fillSelect();
      loadFields();
    }
  };

  labelMode();

  // With the notes loaded, [[Title]] in a preview shows as a link, not as a missing note.
  if (notesReady()) {
    syncNotes().catch(function () {});
  }

  if (/^#\/write\/notes/.test(window.location.hash)) {
    setEditorMode("notes");
  }

  noteAutosave(backupOn() ? "Drafts save themselves here and on GitHub." : "Drafts save themselves in this browser.");

  // Drafts from another device or an earlier visit, if the backup is on.
  restoreDrafts().catch(function () {
    // No backup yet, or GitHub can't be reached. The drafts in this browser are still here.
  });
};
