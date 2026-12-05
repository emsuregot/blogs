/* Your writing desk for the private blog. Only you use this page.
   It loads private.json, decrypts it with your password, lets you write,
   then encrypts again and saves to GitHub (using the GitHub settings of your
   normal editor, kept in this browser). */

(function () {
  const root = document.getElementById("pv");
  let password = "";
  let data = null;     // { posts, images }
  let sha = "";        // version of private.json on GitHub
  let current = null;  // id of the post being edited
  let dirty = false;

  function el(id) { return document.getElementById(id); }

  function say(text, isError) {
    const box = el("pv-msg");

    if (box) {
      box.textContent = text || "";
      box.className = "pv-msg" + (isError ? " is-error" : "");
    }
  }

  /* ---------- unlock / create ---------- */

  async function start() {
    root.innerHTML = '<header class="pv-head"><span class="site-name">jeffnet<span class="pv-tag">private editor</span></span></header>' +
      '<section class="pv-lock"><h1>Editor</h1><p id="pv-intro">Loading…</p>' +
      '<form class="pv-form" id="pv-form" hidden><input id="pv-pass" type="password" autocomplete="current-password" placeholder="Password">' +
      '<button type="submit">Open</button></form><p class="pv-msg" id="pv-msg"></p></section>';

    if (!pvCanEncrypt()) {
      el("pv-intro").textContent = "This page needs https (or localhost) to encrypt.";
      return;
    }

    const settings = pvGithubSettings();
    let remote = null;

    try {
      remote = pvGithubReady(settings) ? await pvReadFromGithub(settings) : await pvReadFromSite();
    } catch (error) {
      el("pv-intro").textContent = "Couldn't read private.json: " + error.message;
      return;
    }

    const fresh = !remote;
    const form = el("pv-form");

    el("pv-intro").textContent = fresh
      ? "No private blog yet. Choose a password (a long passphrase is best, like four random words). You will give this to your friends."
      : "Enter your password to open your private posts.";
    el("pv-pass").autocomplete = fresh ? "new-password" : "current-password";
    form.querySelector("button").textContent = fresh ? "Create" : "Open";
    form.hidden = false;
    el("pv-pass").focus();

    form.addEventListener("submit", async function (event) {
      event.preventDefault();

      const typed = el("pv-pass").value;

      if (!typed) { return; }

      if (fresh && typed.length < 12) {
        say("Use at least 12 characters. Anyone can try guesses offline against the file.", true);
        return;
      }

      say("Opening…");

      try {
        data = fresh ? { posts: [], images: {} } : await pvDecrypt(remote.file, typed);
        sha = remote ? remote.sha : "";
        password = typed;
        current = null;
        main();
      } catch (error) {
        say(error.message === "wrong-password" ? "That password didn't work." : error.message, true);
      }
    });
  }

  /* ---------- main screen ---------- */

  function main() {
    const list = pvNewestFirst(data.posts);

    root.innerHTML =
      '<header class="pv-head"><span class="site-name">jeffnet<span class="pv-tag">private editor</span></span>' +
      '<button class="pv-link" id="pv-lock" type="button">Lock</button></header>' +
      '<div class="pv-bar"><button class="pv-btn" id="pv-new" type="button">New post</button>' +
      '<button class="pv-btn" id="pv-save" type="button">Save to GitHub</button>' +
      '<button class="pv-btn" id="pv-download" type="button">Download file</button>' +
      '<span class="pv-msg" id="pv-msg"></span></div>' +
      '<div class="pv-grid"><nav class="pv-posts" id="pv-posts">' +
      (list.length ? list.map(function (p) {
        return '<button type="button" data-id="' + pvEsc(p.id) + '"' + (p.id === current ? ' class="is-active"' : "") + ">" +
          pvEsc(p.title || "Untitled") + (p.draft ? " (draft)" : "") + "</button>";
      }).join("") : '<span style="color:var(--muted)">No posts yet.</span>') +
      '</nav><section id="pv-edit"></section></div>' +
      '<details class="pv-details"><summary>Password and sharing</summary>' +
      '<p>Change the password (everything is re-encrypted; your friends need the new one):</p>' +
      '<div class="pv-form"><input id="pv-newpass" type="password" placeholder="New password (12+ characters)" autocomplete="new-password"><button class="pv-btn" id="pv-change" type="button">Change</button></div>' +
      '<p>Link for friends: <code>' + pvEsc(new URL("private.html", location.href).href) + "</code></p></details>";

    el("pv-lock").onclick = function () {
      if (dirty && !confirm("You have unsaved changes. Lock anyway?")) { return; }
      password = ""; data = null; start();
    };
    el("pv-new").onclick = newPost;
    el("pv-save").onclick = saveToGithub;
    el("pv-download").onclick = download;
    el("pv-change").onclick = changePassword;
    el("pv-posts").onclick = function (event) {
      const id = event.target.getAttribute && event.target.getAttribute("data-id");

      if (id) { current = id; main(); }
    };

    renderEditor();
  }

  function newPost() {
    const now = pvTodayParts();
    const post = { id: pvId(), title: "", date: now.date, time: now.time, body: "", draft: false };

    data.posts.push(post);
    current = post.id;
    dirty = true;
    main();
  }

  function renderEditor() {
    const box = el("pv-edit");
    const post = data.posts.find(function (p) { return p.id === current; });

    if (!post) {
      box.innerHTML = '<p style="color:var(--muted)">Pick a post, or start a new one.</p>';
      return;
    }

    box.innerHTML =
      '<label class="pv-field">Title<input id="f-title" value="' + pvEsc(post.title) + '"></label>' +
      '<div class="pv-row"><label class="pv-field">Date<input id="f-date" type="date" value="' + pvEsc(post.date) + '"></label>' +
      '<label class="pv-field">Time<input id="f-time" type="time" value="' + pvEsc(post.time || "") + '"></label></div>' +
      '<label class="pv-field">Write<textarea id="f-body"></textarea></label>' +
      '<div class="pv-bar"><label class="pv-btn" style="cursor:pointer">Add picture<input id="f-image" type="file" accept="image/*" hidden></label>' +
      '<label style="color:var(--muted)"><input id="f-draft" type="checkbox"' + (post.draft ? " checked" : "") + '> Draft (hidden from friends)</label>' +
      '<button class="pv-btn" id="f-delete" type="button">Delete post</button></div>' +
      '<div class="pv-preview article pv-article" id="f-preview"></div>';

    el("f-body").value = post.body;

    function sync() {
      post.title = el("f-title").value;
      post.date = el("f-date").value;
      post.time = el("f-time").value;
      post.body = el("f-body").value;
      post.draft = el("f-draft").checked;
      dirty = true;
      preview(post);
    }

    ["f-title", "f-date", "f-time", "f-body", "f-draft"].forEach(function (id) {
      el(id).addEventListener("input", sync);
      el(id).addEventListener("change", sync);
    });

    el("f-image").addEventListener("change", function () { addImage(post, this.files[0]); this.value = ""; });
    el("f-delete").onclick = function () {
      if (!confirm("Delete this post?")) { return; }
      data.posts = data.posts.filter(function (p) { return p.id !== post.id; });
      current = null; dirty = true; main();
    };

    preview(post);
  }

  function preview(post) {
    const box = el("f-preview");

    if (box) {
      box.innerHTML = "<h1>" + pvEsc(post.title || "Untitled") + "</h1>" + pvMarkdown(post.body, data.images);
    }
  }

  /* ---------- pictures: shrunk and stored inside the encrypted file ---------- */

  function addImage(post, file) {
    if (!file) { return; }

    const reader = new FileReader();

    reader.onload = function () {
      const img = new Image();

      img.onload = function () {
        const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");

        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);

        const id = pvId();

        data.images[id] = canvas.toDataURL("image/jpeg", 0.82);

        const body = el("f-body");
        const cursor = body.selectionStart || body.value.length;

        body.value = body.value.slice(0, cursor) + "\n\n![](img:" + id + ")\n\n" + body.value.slice(cursor);
        body.dispatchEvent(new Event("input"));
        say("Picture added (" + Math.round(data.images[id].length / 1024) + " KB).");
      };

      img.onerror = function () { say("That file isn't a picture I can read.", true); };
      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  }

  function unusedImagesRemoved() {
    const text = data.posts.map(function (p) { return p.body; }).join("\n");

    Object.keys(data.images).forEach(function (id) {
      if (text.indexOf("img:" + id) === -1) { delete data.images[id]; }
    });
  }

  /* ---------- saving ---------- */

  async function sealed() {
    unusedImagesRemoved();
    return JSON.stringify(await pvEncrypt(data, password), null, 1);
  }

  async function saveToGithub() {
    const settings = pvGithubSettings();

    if (!pvGithubReady(settings)) {
      say("Add your GitHub details in your normal editor first (same browser), or use Download file.", true);
      return;
    }

    el("pv-save").disabled = true;
    say("Encrypting and saving…");

    try {
      const text = await sealed();

      // Another device may have saved since we opened: refuse to overwrite blindly.
      const latest = await pvReadFromGithub(settings);

      if (latest && latest.sha !== sha) {
        try { await pvDecrypt(latest.file, password); } catch (e) { throw new Error("The file on GitHub uses a different password."); }

        if (!confirm("private.json changed on GitHub since you opened it. Overwrite it with this version?")) {
          throw new Error("Not saved.");
        }
      }

      const result = await pvWriteToGithub(settings, text, latest ? latest.sha : "");

      sha = result.content.sha;
      dirty = false;
      say("Saved. It goes live in a minute or two.");
    } catch (error) {
      say(error.message, true);
    }

    el("pv-save").disabled = false;
  }

  async function download() {
    const blob = new Blob([await sealed()], { type: "application/json" });
    const link = document.createElement("a");

    link.href = URL.createObjectURL(blob);
    link.download = PRIVATE_FILE;
    link.click();
    URL.revokeObjectURL(link.href);
    say("Downloaded. Upload it to the repository as private.json.");
  }

  function changePassword() {
    const next = el("pv-newpass").value;

    if (next.length < 12) {
      say("Use at least 12 characters.", true);
      return;
    }

    password = next;
    dirty = true;
    el("pv-newpass").value = "";
    say("Password changed here. Press Save to GitHub to apply it.");
  }

  window.addEventListener("beforeunload", function (event) {
    if (dirty) { event.preventDefault(); event.returnValue = ""; }
  });

  start();
})();