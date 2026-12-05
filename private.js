/* The page friends open. It asks for the password, decrypts private.json in the
   browser and shows the posts. Nothing readable is ever stored on the server. */

(function () {
  const root = document.getElementById("pv");
  const PW_KEY = "pv-password";
  let data = null;

  function getSaved() {
    try { return sessionStorage.getItem(PW_KEY) || ""; } catch (e) { return ""; }
  }

  function save(password) {
    try { sessionStorage.setItem(PW_KEY, password); } catch (e) {}
  }

  function forget() {
    try { sessionStorage.removeItem(PW_KEY); } catch (e) {}
    data = null;
  }

  function head(withLock) {
    return '<header class="pv-head"><a class="site-name" href="#/" style="text-decoration:none;color:inherit">jeffnet<span class="pv-tag">private</span></a>' +
      (withLock ? '<button class="pv-link" id="pv-lock" type="button">Lock</button>' : "") + "</header>";
  }

  function showLock(message, isError) {
    root.innerHTML = head(false) +
      '<section class="pv-lock"><h1>Private</h1><p>This part is only for friends. Enter the password I gave you.</p>' +
      '<form class="pv-form" id="pv-form"><input id="pv-pass" type="password" autocomplete="current-password" placeholder="Password" autofocus>' +
      '<button type="submit">Open</button></form>' +
      '<p class="pv-msg' + (isError ? " is-error" : "") + '" id="pv-msg">' + pvEsc(message || "") + "</p></section>";

    document.getElementById("pv-form").addEventListener("submit", function (event) {
      event.preventDefault();
      unlock(document.getElementById("pv-pass").value, true);
    });
  }

  async function unlock(password, fromForm) {
    const button = root.querySelector("button[type=submit]");
    const msg = document.getElementById("pv-msg");

    if (!password) {
      return;
    }

    if (!pvCanEncrypt()) {
      showLock("This browser can't unlock it. Use https and an up to date browser.", true);
      return;
    }

    if (button) { button.disabled = true; }
    if (msg) { msg.textContent = "Opening…"; msg.classList.remove("is-error"); }

    try {
      const remote = await pvReadFromSite();

      if (!remote) {
        throw new Error("no-file");
      }

      data = await pvDecrypt(remote.file, password);
      save(password);
      route();
    } catch (error) {
      if (!fromForm) { forget(); }

      showLock(
        error.message === "wrong-password" ? "That password didn't work." :
        error.message === "no-file" ? "Nothing here yet." : "Couldn't open it. " + error.message,
        true
      );
    }
  }

  function listView() {
    const posts = pvNewestFirst(data.posts).filter(function (p) { return !p.draft; });

    root.innerHTML = head(true) + (posts.length
      ? '<ul class="pv-list">' + posts.map(function (p) {
          return '<li class="pv-item"><h2><a href="#/p/' + pvEsc(p.id) + '">' + pvEsc(p.title || "Untitled") + "</a></h2>" +
            '<div class="meta" style="color:var(--muted)">' + pvEsc(pvDate(p)) + "</div></li>";
        }).join("") + "</ul>"
      : '<p style="color:var(--muted)">No posts yet.</p>');

    document.title = "jeffnet / private";
    bindLock();
  }

  function postView(id) {
    const post = data.posts.find(function (p) { return p.id === id && !p.draft; });

    if (!post) {
      listView();
      return;
    }

    root.innerHTML = head(true) +
      '<p><a class="pv-link" href="#/">← All posts</a></p>' +
      '<article class="article pv-article"><h1 class="pv-title">' + pvEsc(post.title || "Untitled") + "</h1>" +
      '<p class="meta">' + pvEsc(pvDate(post)) + "</p>" + pvMarkdown(post.body, data.images) + "</article>";

    document.title = (post.title || "Untitled") + " / private";
    window.scrollTo(0, 0);
    bindLock();
  }

  function bindLock() {
    const lock = document.getElementById("pv-lock");

    if (lock) {
      lock.addEventListener("click", function () {
        forget();
        location.hash = "";
        showLock("Locked.");
      });
    }
  }

  function route() {
    if (!data) {
      return;
    }

    const match = location.hash.match(/^#\/p\/([a-z0-9]+)$/i);

    if (match) { postView(match[1]); } else { listView(); }
  }

  window.addEventListener("hashchange", route);

  // Optional magic link: private.html#pw=PASSWORD opens straight away,
  // then the password is wiped from the address bar.
  const magic = location.hash.match(/^#pw=(.+)$/);

  if (magic) {
    const password = decodeURIComponent(magic[1]);

    history.replaceState(null, "", location.pathname + location.search);
    unlock(password, false);
  } else if (getSaved()) {
    unlock(getSaved(), false);
  } else {
    showLock("");
  }
})();