/* ==========================================================================
   Writing format (a small, friendly Markdown)
   ========================================================================== */

function imageHtml(alt, url) {
  // ![button: name](address) is a tiny 88x31 web button, shown at its real size with sharp pixels.
  if (/^button:/i.test(alt)) {
    return '<img class="web-button" src="' + escapeHtml(safeUrl(url)) + '" alt="' + escapeHtml(alt.replace(/^button:\s*/i, "")) + '" width="88" height="31" loading="lazy">';
  }

  return '<img src="' + escapeHtml(safeUrl(url)) + '" alt="' + escapeHtml(alt) + '" loading="lazy">';
}

/* Links to notes. [[abc123|words]] links to notes.jeffnet.blog/abc123. In the editor, [[A title]] works too:
   window.noteResolver looks a note up by its link name or title (it is set while the editor has the notes). */
function notesAddress() {
  return typeof notesSite === "string" && notesSite.trim() ? notesSite.trim().replace(/\/*$/, "/") : "https://notes.jeffnet.blog/";
}

/* Wiki-links, the way Obsidian writes them:
     [[Title]]  [[Title|words]]  [[Title#Heading]]  [[Title#Heading|words]]  [[#Heading]]  ![[Title]]  ![[Title#Heading]]
   A title can also be an alias, a link name (note id), post:address, or Folder/Title when two articles share a title.
   When a note is saved they are rewritten to the permanent form ([[abc123#Heading|words]]), so renaming never breaks them. */
function wikiParse(raw) {
  let target = String(raw);
  let label = "";
  const bar = target.indexOf("|");

  if (bar !== -1) { label = target.slice(bar + 1).trim(); target = target.slice(0, bar); }

  let heading = "";
  const hash = target.indexOf("#");

  // "C#" is a title, not a heading link: a heading needs some text after the #.
  if (hash !== -1 && target.slice(hash + 1).trim()) { heading = target.slice(hash + 1).trim(); target = target.slice(0, hash); }

  return { target: target.trim(), heading: heading, label: label };
}

// What each article offers to a link: notes (when the editor has them) and this blog's posts.
function wikiSources() {
  const notes = typeof editorNotes !== "undefined" && editorNotesLoaded ? editorNotes.map(function (note) {
    return { kind: "note", id: note.id, title: String(note.title || "").trim(), aliases: noteList(note.aliases), folder: note.folder || "", body: note.body || "" };
  }) : [];
  let list = [];

  if (typeof window.wikiPosts === "function") {
    list = window.wikiPosts();
  } else if (typeof posts !== "undefined" && Array.isArray(posts)) {
    list = posts.filter(function (post) { return post.slug && !post.draft; }).map(function (post) {
      return { slug: post.slug, title: post.title, aliases: post.aliases, folder: post.folder || "", body: post.body || "", type: post.type || "" };
    });
  }

  return notes.concat(list.map(function (post) {
    return { kind: "post", id: post.slug, title: String(post.title || "").trim(), aliases: noteList(post.aliases), folder: post.folder || "", body: post.body || "", type: post.type || "" };
  }));
}

function wikiHeadings(body) {
  return typeof noteHeadings === "function" ? noteHeadings(body) : [];
}

// Looks a link target up. status: ok, ambiguous, missing, unknown (notes not loaded yet, so it can't be checked).
function wikiLookup(rawTarget) {
  const text = String(rawTarget || "").trim().replace(/^note:/i,"");
  const all = wikiSources().filter(x=>!/^note:/i.test(rawTarget)||x.kind==="note");
  const lower = text.toLowerCase();

  if (/^post:/i.test(text)) {
    const slug = text.slice(5).trim();
    const post = all.filter(function (item) { return item.kind === "post" && item.id === slug; })[0];

    if (post) { return { status: "ok", item: post }; }

    const peek = typeof window.postResolver === "function" ? window.postResolver(slug) : undefined;

    return peek === null || (peek === undefined && all.some(function (item) { return item.kind === "post"; })) ? { status: "missing" } : { status: "unknown", id: slug, kind: "post" };
  }

  const byId = all.filter(function (item) { return item.id === text; });

  if (byId.length === 1) { return { status: "ok", item: byId[0] }; }

  // Folder/Title: pick the article of that title inside that folder.
  let wantedFolder = "";
  let wantedTitle = lower;
  const slash = text.lastIndexOf("/");

  if (slash > 0) { wantedFolder = text.slice(0, slash).trim().toLowerCase(); wantedTitle = text.slice(slash + 1).trim().toLowerCase(); }

  const found = all.filter(function (item) {
    const names = [item.title.toLowerCase()].concat(item.aliases.map(function (alias) { return alias.toLowerCase(); }));

    if (names.indexOf(wantedTitle) === -1) { return false; }

    return !wantedFolder || String(item.folder || "").toLowerCase().replace(/\/+$/, "").endsWith(wantedFolder);
  });

  if (found.length === 1) { return { status: "ok", item: found[0] }; }
  if (found.length > 1) { return { status: "ambiguous", candidates: found }; }

  return !editorNotesLoaded && /^[a-z0-9_-]{4,}$/i.test(text) ? { status: "unknown", id: text, kind: "note" } : { status: "missing" };
}

function wikiHref(kind, id, heading) {
  const slug = heading ? "#" + jnJump(heading) : "";

  return kind === "post" ? "/posts/" + id + ".html" + slug : notesAddress() + id + slug;
}

// One [[...]] link as HTML. "embed" is for a ![[...]] that sits inside a line of text: it becomes a plain link.
function wikiLinkHtml(raw){
 const p=wikiParse(raw),html=wikiLinkHtml41Base(raw);
 if(!p.target)return html;
 const attrs=' data-j41-target="'+escapeHtml(p.target)+'" data-j41-label="'+escapeHtml(p.label)+'"'+
  (p.heading?' data-j41-heading="'+escapeHtml(p.heading)+'" data-j41-hash="#'+escapeHtml(jnJump(p.heading))+'"':'');
 return html.replace(/^<(a|span) /,(_,tag)=>'<'+tag+attrs+' ');
}
function wikiLinkHtml41Base(raw) {
  const part = wikiParse(raw);

  // [[#Heading]]: a jump inside this page.
  if (!part.target && part.heading) {
    return '<a class="wikilink wiki-jump" href="#' + escapeHtml(jnJump(part.heading)) + '" data-jump="' + escapeHtml(jnJump(part.heading)) + '">' + escapeHtml(part.label || part.heading) + "</a>";
  }

  const result = wikiLookup(part.target);

  if (result.status === "ambiguous") {
    return '<span class="wiki-missing wiki-ambiguous" title="Several articles are called this. Write Folder/Title, or pick one from the list when you type [[">' + escapeHtml(part.label || part.target) + "</span>";
  }

  if (result.status === "missing") {
    return '<span class="wiki-missing" title="No article with this name">' + escapeHtml(part.label || part.target) + "</span>";
  }

  const kind = result.status === "ok" ? result.item.kind : result.kind;
  const id = result.status === "ok" ? result.item.id : result.id.replace(/[^a-zA-Z0-9_-]/g, "");
  const title = result.status === "ok" ? result.item.title : "";
  const words = part.label || ((title || (part.target.replace(/^(post|note):/i,""))) + (part.heading ? " \u203a " + part.heading : ""));
  const html = linkHtml(words, wikiHref(kind, id, part.heading), true);

  // The heading has to exist in the article it points at.
  if (part.heading && !part.heading.startsWith("^") && result.status === "ok" && result.item.body && !wikiHeadings(result.item.body).some(function (h) { return slugify(h.text) === jnJump(part.heading); })) {
    return html.replace("<a ", '<a data-badheading="1" title="No heading called ' + escapeHtml(part.heading) + ' in this article" ');
  }

  return html;
}

// [[post:address|words]] kept for older code paths.
function postLinkHtml(target, label) {
  return wikiLinkHtml(target + (label ? "|" + label : ""));
}

function noteLinkHtml(target, label) {
  return wikiLinkHtml(target + (label ? "|" + label : ""));
}

// A heading's address on the page: its words, made safe, and numbered if another heading has the same words.
function headingId(markup) {
  const plain = String(markup).replace(/\[\[(?:[^\]|]+\|)?([^\]]+)\]\]/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`~=]/g, "");
  const base = slugify(plain) || "section";
  let id = base;
  let number = 2;

  while (mdState.used[id]) { id = base + "-" + number; number += 1; }

  mdState.used[id] = true;

  return mdState.prefix + id;
}

// The part of a markdown text under one heading, up to the next heading of the same or a higher level.
// JEFFNET Group 5. A block ID belongs to the preceding Markdown paragraph.
function jnJump(h){return /^\^[a-zA-Z0-9-]+$/.test(h)?"jn-block-"+h.slice(1).toLowerCase():slugify(h);}
function jnBlocks(lines) {
  const anchors = new Map(), blocks = new Map();
  let fenced=false, start=0;
  for(let i=0;i<lines.length;i++){
    const line=lines[i];
    if(/^\s*(```|~~~)/.test(line)){ fenced=!fenced;start=i+1;continue; }
    if(fenced)continue;
    const match=line.match(/(?:^|[ \t]+)\^([a-zA-Z0-9-]+)\s*$/);
    if(!match)continue;
    const id=match[1].toLowerCase();
    let end=i;
    const stripped=line.slice(0,match.index);
    if(!stripped.trim())while(end>=start && (end===i || !lines[end].trim()))end--;
    if(end<start || blocks.has(id))continue;
    let first=end;
    while(first>start && lines[first-1].trim() && !/^\s*#{1,6}\s/.test(lines[first-1]) && !/^\s*#{1,6}\s/.test(lines[first]))first--;
    lines[i]=stripped;
    anchors.set(first,id);blocks.set(id,lines.slice(first,end+1).join("\n").trim());
    start=i+1;
  }
  return {anchors,blocks};
}
function jnFile(line){
  const match=line.match(/^\[([^\]\n]*)\]\((https:\/\/jeffnet\.blog\/attachments\/[a-f0-9]{64}\.(pdf|mp3|wav|ogg|m4a|mp4|webm)(?:#page=\d+)?)\)$/i);
  if(!match)return "";
  const url=escapeHtml(match[2]), name=escapeHtml(match[1]||"Open attachment"), ext=match[3].toLowerCase();
  const tag=ext==="pdf"?"iframe":/^(mp4|webm)$/.test(ext)?"video":"audio";
  const attrs=tag==="iframe"?' loading="lazy" title="'+name+'"':' controls preload="metadata"';
  return '<figure class="jn-file"><'+tag+attrs+' src="'+url+'"></'+tag+'><figcaption><a href="'+url+'">'+name+'</a></figcaption></figure>';
}
function jnCallout(lines,i){
  const h=lines[i].match(/^\s*>\s*\[!([a-zA-Z0-9_-]+)\]([+-]?)[ \t]*(.*)$/);
  if(!h)return null;
  const type=h[1].toLowerCase(), title=h[3]||type[0].toUpperCase()+type.slice(1);
  const content=[];
  while(++i<lines.length && /^\s*>/.test(lines[i]))content.push(lines[i].replace(/^\s*> ?/,""));
  const tag=h[2]?"details":"aside",head=h[2]?"summary":"div";
  return {i,html:'<'+tag+' class="jn-callout jn-'+type+'"'+(h[2]==="+"?" open":"")+'><'+head+' class="jn-caption">'+renderInline(title)+'</'+head+'>'+renderMarkdown(content.join("\n"),{inherit:true})+'</'+tag+'>'};
}

function markdownSection(body, heading) {
  if(/^\^[a-zA-Z0-9-]+$/.test(heading))return jnBlocks(String(body).replace(/\r/g,"").split("\n")).blocks.get(heading.slice(1).toLowerCase()) || null;
  const lines = String(body || "").replace(/\r\n?/g, "\n").split("\n");
  const wanted = jnJump(heading);
  let start = -1;
  let level = 0;
  let fenced = false;

  for (let i = 0; i < lines.length; i += 1) {
    if (/^\s*(```|~~~)/.test(lines[i])) { fenced = !fenced; continue; }
    if (fenced) { continue; }

    const m = lines[i].match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);

    if (!m) { continue; }

    if (start === -1 && slugify(relPlain(m[2])) === wanted) { start = i + 1; level = m[1].length; continue; }

    if (start !== -1 && m[1].length <= level) { return lines.slice(start, i).join("\n").trim(); }
  }

  return start === -1 ? null : lines.slice(start).join("\n").trim();
}

const EMBED_DEPTH = 3;

// ![[...]]: the other article, drawn inside this one. An article is never drawn inside itself, and nesting stops after a few levels.
function embedHtml(raw) {
  const part = wikiParse(raw);
  const label = part.heading ? part.target + " \u203a " + part.heading : part.target;
  const missing = function (text, why) { return '<div class="embed embed-missing"><span class="wiki-missing" title="' + escapeHtml(why) + '">' + escapeHtml(text) + "</span></div>"; };

  if (!part.target) { return missing(raw, "An embed needs an article name"); }

  const result = wikiLookup(part.target);

  if (result.status === "ambiguous") { return missing(label, "Several articles are called this. Write Folder/Title."); }
  if (result.status === "missing") { return missing(label, "No article with this name"); }

  const kind = result.status === "ok" ? result.item.kind : result.kind;
  const id = result.status === "ok" ? result.item.id : result.id;
  const key = kind + ":" + id;
  const title = result.status === "ok" ? result.item.title : id;
  const url = wikiHref(kind, id, part.heading);
  const head = '<div class="embed-head"><a href="' + escapeHtml(url) + '">' + escapeHtml(title + (part.heading ? " \u203a " + part.heading : "")) + "</a></div>";

  if (mdState.chain.indexOf(key) !== -1 || mdState.depth >= EMBED_DEPTH) {
    return '<div class="embed embed-loop">' + head + '<p class="embed-note">Already shown above, so it isn\'t repeated here.</p></div>';
  }

  if (result.status !== "ok" || !result.item.body) {
    // Not available here (the notes are not loaded). The page fills it in when it can.
    return '<div class="embed embed-pending" data-embed="' + escapeHtml(key) + '" data-heading="' + escapeHtml(part.heading) + '" data-chain="' + escapeHtml(mdState.chain.concat(key).join(",")) + '">' + head + "</div>";
  }

  let text = result.item.body;

  if (part.heading) {
    text = markdownSection(text, part.heading);

    if (text === null) { return '<div class="embed embed-loop">' + head + '<p class="embed-note">There is no heading called \u201c' + escapeHtml(part.heading) + "\u201d in this article.</p></div>"; }
  }

  // Our own chain: the article we are inside of is added by the caller through mdState.chain.
  return '<div class="embed" data-embed="' + escapeHtml(key) + '">' + head + '<div class="embed-body">' + renderMarkdown(text, { embedded: true, chain: mdState.chain.concat(key), prefix: "e" + (mdState.depth + 1) + "-" + slugify(id) + "-" }) + "</div></div>";
}

// An article being rendered is "in the chain", so embedding it inside itself is stopped.
function renderArticle(source, key) {
  return renderMarkdown(source, { chain: key ? [key] : [] });
}

// Handles links, images, bold, italic, code and bare web addresses inside a line.
// Footnotes: [^1] in the text, and a line "[^1]: the note" anywhere in the post.
let footnotes = { defs: {}, order: [] };

function renderInline(text) {
  const saved = [];

  // Finished pieces of HTML are set aside, so later steps can't mangle them.
  function keep(html) {
    saved.push(html);
    return "\u0000" + (saved.length - 1) + "\u0000";
  }

  let result = text;

  // [^1]: a footnote mark that points to the References list
  result = result.replace(/\[\^([^\]\s]+)\]/g, function (match, name) {
    if (!Object.prototype.hasOwnProperty.call(footnotes.defs, name)) { return match; }

    let n = footnotes.order.indexOf(name) + 1;

    if (!n) { footnotes.order.push(name); n = footnotes.order.length; }

    const id = slugify(name) || String(n);

    return keep('<sup class="fn"><a class="fn-ref" id="fnref-' + id + '" href="#fn-' + id + '" aria-label="Note ' + n + '">[' + n + "]</a></sup>");
  });

  // ![caption](link)
  result = result.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (match, alt, url) {
    return keep(imageHtml(alt, url));
  });

  // [[note]] or [[note|words]]: a link to one of your notes (see notes.jeffnet.blog).
  result = result.replace(/!?\[\[((?:(?!\[\[)[^\]\n])+)\]\]/g, function (match, inner) {
    return keep(wikiLinkHtml(inner));
  });

  // [text](link)
  result = result.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (match, label, url) {
    // A picture inside a link, like [![button: x](pic)](site).
    const picture = label.match(/^\u0000(\d+)\u0000$/);

    if (picture) {
      const href = safeUrl(url);
      const attributes = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : "";

      return keep('<a href="' + escapeHtml(href) + '"' + attributes + ">" + saved[Number(picture[1])] + "</a>");
    }

    return keep(linkHtml(label, url, true).replace('<a ', '<a data-j41-label="1" '));
  });

  // `code`
  result = result.replace(/`([^`]+)`/g, function (match, code) {
    return keep("<code>" + escapeHtml(code) + "</code>");
  });

  // https://bare-links.com
  result = result.replace(/https?:\/\/[^\s<\u0000]*[^\s<.,;:!?)\u0000]/g, function (url) {
    return keep(linkHtml(url, url, true));
  });

  result = jwInline(result,keep);
  result = escapeHtml(result);
  result = result.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  result = result.replace(/\*(.+?)\*/g, "<em>$1</em>");
  result = result.replace(/~~(.+?)~~/g, "<del>$1</del>");
  result = result.replace(/==(red|orange|yellow|green|cyan|blue|purple|pink|grey|gray):(.+?)==/g, function (m, color, text) {
    return '<mark class="hl-' + (color === "gray" ? "grey" : color) + '">' + text + "</mark>";
  });
  result = result.replace(/==(.+?)==/g, "<mark>$1</mark>");

  return result.replace(/\u0000(\d+)\u0000/g, function (match, index) {
    return saved[Number(index)];
  });
}

/* YouTube videos: a YouTube link on its own line becomes a video player. */

// The 11-character video code from any kind of YouTube link. Unlisted videos work too.
function youtubeId(url) {
  const match = String(url).trim().match(
    /^https?:\/\/(?:www\.|m\.|music\.)?(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])/i
  );

  return match ? match[1] : "";
}

// A start time in the link, such as ?t=90, &t=1m30s or &start=90, as seconds.
function youtubeStart(url) {
  const match = String(url).match(/[?&#](?:t|start)=([0-9hms]+)/i);

  if (!match) {
    return 0;
  }

  const text = match[1].toLowerCase();

  if (/^\d+$/.test(text)) {
    return Number(text);
  }

  const parts = text.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);

  return parts ? Number(parts[1] || 0) * 3600 + Number(parts[2] || 0) * 60 + Number(parts[3] || 0) : 0;
}

function youtubeHtml(url, caption) {
  const start = youtubeStart(url);
  const source = "https://www.youtube-nocookie.com/embed/" + youtubeId(url) + "?rel=0" + (start ? "&start=" + start : "");
  const label = caption || "YouTube video";

  return (
    '<figure class="video">' +
      '<div class="video-frame">' +
        '<iframe src="' + escapeHtml(source) + '" title="' + escapeHtml(label) + '" loading="lazy" ' +
          'referrerpolicy="strict-origin-when-cross-origin" ' +
          'allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" ' +
          "allowfullscreen></iframe>" +
      "</div>" +
      (caption ? "<figcaption>" + escapeHtml(caption) + "</figcaption>" : "") +
    "</figure>"
  );
}

// A line that is only a YouTube link, or ![caption](YouTube link).
function parseVideoLine(line) {
  const captioned = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);

  if (captioned && youtubeId(captioned[2])) {
    return { caption: captioned[1], url: captioned[2] };
  }

  return /^https?:\/\/\S+$/.test(line) && youtubeId(line) ? { caption: "", url: line } : null;
}

function isImageLine(line) {
  const markdownImage = /^!\[[^\]]*\]\([^)\s]+\)$/;
  const bareImageLink = /^https?:\/\/\S+\.(jpe?g|png|gif|webp|avif|svg)(\?\S*)?$/i;

  return markdownImage.test(line) || bareImageLink.test(line);
}

function parseImageLine(line) {
  const match = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);

  if (match) {
    return { alt: match[1], url: match[2] };
  }

  return { alt: "", url: line };
}

// One image becomes a full-width picture, several become a grid.
function renderImages(lines) {
  const figures = lines.map(function (line) {
    const image = parseImageLine(line);
    const link = escapeHtml(safeUrl(image.url));
    const caption = image.alt ? "<figcaption>" + escapeHtml(image.alt) + "</figcaption>" : "";

    return (
      "<figure>" +
        '<a href="' + link + '" target="_blank" rel="noopener noreferrer">' +
          imageHtml(image.alt, image.url) +
        "</a>" +
        caption +
      "</figure>"
    );
  });

  const layout = figures.length > 1 ? "gallery" : "single";

  return '<div class="images ' + layout + '">' + figures.join("") + "</div>";
}

/* Lists, quotes and the rest, read line by line. Lists can sit inside lists (indent two spaces),
   and "- [ ] item" is a task. */
const LIST_ITEM = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/;

function listHtml(lines, start, end) {
  const first = lines[start].match(LIST_ITEM);
  const indent = first[1].length;
  const ordered = /\d/.test(first[2]);
  let out = ordered ? "<ol>" : "<ul>";
  let i = start;

  while (i < end) {
    const item = lines[i].match(LIST_ITEM);

    if (!item || item[1].length !== indent) {
      break;
    }

    let j = i + 1;

    while (j < end) {
      const deeper = lines[j].match(LIST_ITEM);

      if (deeper && deeper[1].length > indent) {
        j += 1;
      } else {
        break;
      }
    }

    const inner = j > i + 1 ? listHtml(lines, i + 1, j) : "";
    const task = item[3].match(/^\[( |x|X)\]\s+(.*)$/);

    if (task) {
      const done = task[1] !== " ";

      out += '<li class="task' + (done ? " done" : "") + '"><input type="checkbox" disabled' + (done ? " checked" : "") + "> " + renderInline(task[2]) + inner + "</li>";
    } else {
      out += "<li>" + renderInline(item[3]) + inner + "</li>";
    }

    i = j;
  }

  return out + (ordered ? "</ol>" : "</ul>");
}

// A fenced code block: three backticks, the code, three backticks. Blank lines inside stay inside.
// Local MathML for common school-level TeX. Unknown expressions stay readable.
function jwEquation(raw,display){
 const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 const source=raw.trim();
 const fallback='<code class="jw-tex">'+esc(raw)+'</code>';
 if(!source||source.length>1500)return fallback;
 const symbols={alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ε',theta:'θ',lambda:'λ',mu:'μ',pi:'π',rho:'ρ',sigma:'σ',tau:'τ',phi:'φ',omega:'ω',Delta:'Δ',Omega:'Ω',infty:'∞',times:'×',div:'÷',cdot:'⋅',pm:'±',to:'→',rightarrow:'→',le:'≤',ge:'≥',leq:'≤',geq:'≥',neq:'≠',approx:'≈',sum:'∑',prod:'∏',int:'∫',partial:'∂',nabla:'∇',in:'∈',forall:'∀',exists:'∃',sin:'sin',cos:'cos',tan:'tan',log:'log',ln:'ln',lim:'lim'};
 const tokens=source.replace(/\\(?:left|right)\b/g,'').replace(/\\[,;! ]/g,' ').match(/\\[a-zA-Z]+|\d+(?:\.\d+)?|[^\s]/gu)||[];
 let i=0;
 function atom(depth){
  if(depth>36||i>=tokens.length)throw Error();
  const t=tokens[i++];
  if(t==='{'){const v=row(depth+1);if(tokens[i++]!=='}')throw Error();return v}
  if(['}','^','_','\\','$'].includes(t))throw Error();
  if(t==='\\frac'||t==='\\dfrac')return '<mfrac>'+atom(depth+1)+atom(depth+1)+'</mfrac>';
  if(t==='\\sqrt')return '<msqrt>'+atom(depth+1)+'</msqrt>';
  const val=t.startsWith('\\')?Object.hasOwn(symbols,t.slice(1))?symbols[t.slice(1)]:null:t;
  if(val===null)throw Error();
  const tag=/^\d/.test(val)?'mn':/^\p{L}/u.test(val)?'mi':'mo';
  return '<'+tag+'>'+esc(val)+'</'+tag+'>';
 }
 function row(depth){
  let html='';
  while(i<tokens.length&&tokens[i]!=='}'){
   const base=atom(depth);let lo='',hi='';
   while(['_','^'].includes(tokens[i])){
    if(tokens[i++]==='_'){if(lo)throw Error();lo=atom(depth+1)}
    else{if(hi)throw Error();hi=atom(depth+1)}
   }
   const tag=lo&&hi?'msubsup':lo?'msub':hi?'msup':'';
   html+=tag?'<'+tag+'>'+base+lo+hi+'</'+tag+'>':base;
  }
  return '<mrow>'+html+'</mrow>';
 }
 try{
  const body=row(0);if(i!==tokens.length)return fallback;
  return '<math xmlns="http://www.w3.org/1998/Math/MathML" display="'+(display?'block':'inline')+'" aria-label="'+esc(source)+'">'+body+'</math>';
 }catch{return fallback}
}
function jwInline(text,keep){
 return text.replace(/`[^`\n]*`|\$\$([^$\n]+)\$\$|\$(?!\s)([^$\n]*?\S)\$(?!\d)/g,(all,block,inline)=>all[0]==='`'?all:keep(jwEquation(block||inline,!!block)));
}
function jwDisplay(lines,i){
 if(lines[i].trim()!=='$$')return null;
 for(let j=i+1;j<lines.length;j++){
  if(lines[j].trim()==='$$')return {html:jwEquation(lines.slice(i+1,j).join('\n'),true),next:j+1};
  if(/^\s*```/.test(lines[j]))break;
 }
 return null;
}

function codeBlockHtml(language, code) {
if(language==='math')return jwEquation(code,true);
  const label = language ? '<span class="code-lang">' + escapeHtml(language) + "</span>" : "";

  return '<div class="code-block">' + label +
    '<button type="button" class="code-copy" aria-label="Copy the code">Copy</button>' +
    '<pre' + (language ? ' data-lang="' + escapeHtml(language) + '"' : "") + "><code>" + escapeHtml(code) + "</code></pre></div>";
}

// One row of a table: "| a | b |" becomes ["a", "b"]. A pipe written as \| stays in the cell.
function tableCells(line) {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split(/(?<!\\)\|/)
    .map(function (cell) { return cell.replace(/\\\|/g, "|").trim(); });
}

function isTableDivider(line) {
  return /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?$/.test(line) && line.indexOf("|") !== -1;
}

function renderTable(lines) {
  const head = tableCells(lines[0]);

  const aligns = tableCells(lines[1]).map(function (cell) {
    if (/^:-+:$/.test(cell)) { return "center"; }
    if (/-:$/.test(cell)) { return "right"; }
    return "";
  });

  const cell = function (tag, text, index) {
    const align = aligns[index] ? ' style="text-align:' + aligns[index] + '"' : "";

    return "<" + tag + align + ">" + renderInline(text || "") + "</" + tag + ">";
  };

  const rows = lines.slice(2).map(function (line) {
    const cells = tableCells(line);

    return "<tr>" + head.map(function (name, index) { return cell("td", cells[index], index); }).join("") + "</tr>";
  });

  return '<div class="table-wrap"><table><thead><tr>' +
    head.map(function (name, index) { return cell("th", name, index); }).join("") +
    "</tr></thead><tbody>" + rows.join("") + "</tbody></table></div>";
}

// State of the render in progress. An embedded article is rendered inside another one, so each render keeps its own.
let mdState = { used: {}, prefix: "", chain: [], depth: 0 };

function renderMarkdown(source, options) {
  const outer = mdState;
  const outerNotes = footnotes;

  options = options || {};

  // A quote inside a text is part of the same page: same heading numbers, same footnotes.
  if (options.inherit) { return renderMarkdownCore(source, true); }

  mdState = { used: {}, prefix: options.prefix || "", chain: options.chain || [], depth: options.depth !== undefined ? options.depth : outer.depth + (options.embedded ? 1 : 0) };

  try {
    return renderMarkdownCore(source, false);
  } finally {
    mdState = outer;

    if (options.embedded) { footnotes = outerNotes; }
  }
}

function renderMarkdownCore(source, inherit) {
  if (!inherit) { footnotes = { defs: {}, order: [] }; }

  // Take the footnote lines out first, so the marks in the text know their notes.
  const body = String(source).replace(/\r\n?/g, "\n").replace(/^\[\^([^\]\s]+)\]:[ \t]*(.*(?:\n(?:[ \t]+\S.*))*)$/gm, function (match, name, text) {
    footnotes.defs[name] = text.replace(/\n[ \t]+/g, " ").trim();

    return "";
  });
  const lines = body.trim().split("\n");
  const out = [];
  let i = 0;

  function isBlank(line) { return !line.trim(); }

  const jnParts=jnBlocks(lines),jnMap=jnParts.anchors;
function startsBlock(line) {
    const t = line.trim();

    return t==='$$' || Boolean(jnFile(t)) || /^!\[\[.+\]\]$/.test(t) || /^\s*```/.test(line) || /^#{1,4}\s/.test(t) || /^\s*>/.test(line) || /^(-{3,}|\*{3,})$/.test(t) ||
      LIST_ITEM.test(line) || isImageLine(t) || Boolean(parseVideoLine(t));
  }

  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();

    if (isBlank(line)) {
      i += 1;
      continue;
    }

    const displayMath=jwDisplay(lines,i);if(displayMath){out.push(displayMath.html);i=displayMath.next;continue;}
    if(jnMap.has(i))out.push('<span class="jn-anchor" id="'+mdState.prefix+'jn-block-'+jnMap.get(i)+'"></span>');
    const callout=jnCallout(lines,i);
    if(callout){out.push(callout.html);i=callout.i;continue;}
    const media=jnFile(t);
    if(media){out.push(media);i++;continue;}
    const transclusion=t.match(/^!\[\[([^\]\n]+)\]\]$/);
    if(transclusion){
      const ref=wikiParse(transclusion[1]);
      if(!ref.target && ref.heading.startsWith("^")){
        const block=jnParts.blocks.get(ref.heading.slice(1).toLowerCase());
        out.push(block?'<div class="embed"><div class="embed-body">'+renderMarkdown(block,{inherit:true})+'</div></div>':'<p class="embed-note">Block unavailable</p>');
      }else out.push(embedHtml(transclusion[1]));
      i++;continue;
    }
    const fence = line.match(/^(\s*)```\s*([\w+#.-]*)\s*$/);

    if (fence) {
      const code = [];

      i += 1;

      while (i < lines.length && !/^\s*```\s*$/.test(lines[i])) {
        code.push(fence[1] && lines[i].indexOf(fence[1]) === 0 ? lines[i].slice(fence[1].length) : lines[i]);
        i += 1;
      }

      i += 1;
      out.push(codeBlockHtml(fence[2], code.join("\n")));
      continue;
    }

    const heading = t.match(/^(#{1,4})\s+(.+)$/);

    if (heading) {
      const level = Math.max(2, heading[1].length);

      const headId = headingId(heading[2]);

      out.push("<h" + level + ' id="' + escapeHtml(headId) + '">' + renderInline(heading[2]) + "</h" + level + ">");
      i += 1;
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(t)) {
      out.push("<hr>");
      i += 1;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote = [];

      while (i < lines.length && /^\s*>/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }

      out.push("<blockquote>" + renderMarkdown(quote.join("\n"), { inherit: true }) + "</blockquote>");
      continue;
    }

    if (LIST_ITEM.test(line)) {
      const from = i;

      while (i < lines.length && LIST_ITEM.test(lines[i])) {
        i += 1;
      }

      out.push(listHtml(lines, from, i));
      continue;
    }

    if (parseVideoLine(t)) {
      while (i < lines.length && parseVideoLine(lines[i].trim())) {
        const video = parseVideoLine(lines[i].trim());

        out.push(youtubeHtml(video.url, video.caption));
        i += 1;
      }

      continue;
    }

    if (isImageLine(t)) {
      const pictures = [];

      while (i < lines.length && isImageLine(lines[i].trim()) && !parseVideoLine(lines[i].trim())) {
        pictures.push(lines[i].trim());
        i += 1;
      }

      out.push(renderImages(pictures));
      continue;
    }

    if (t.indexOf("|") !== -1 && i + 1 < lines.length && isTableDivider(lines[i + 1].trim())) {
      const rows = [t, lines[i + 1].trim()];

      i += 2;

      while (i < lines.length && lines[i].trim() && lines[i].indexOf("|") !== -1) {
        rows.push(lines[i].trim());
        i += 1;
      }

      out.push(renderTable(rows));
      continue;
    }

    const paragraph = [];

    while (i < lines.length && !isBlank(lines[i]) && (paragraph.length === 0 || (!jnMap.has(i) && !startsBlock(lines[i])))) {
      paragraph.push(lines[i].trim());
      i += 1;
    }

    const whole = paragraph.join(" ");
    const linkItem = "(?:\\[[^\\]\\n]+\\]\\([^)\\s]+\\)|\\[\\[[^\\]\\n]+\\]\\])";
    const isRow = new RegExp("^" + linkItem + "(?:\\s*\\|\\s*" + linkItem + ")+$").test(whole);

    if (isRow) {
      out.push('<p class="linkrow">' + whole.split(/\s*\|\s*/).map(function (item) { return renderInline(item); }).join("") + "</p>");
      continue;
    }

    // ![[Title]] or ![[Title#Heading]] on a line of its own shows that article (or that part of it) right here.
    const embed = whole.match(/^!\[\[([^\]\n]+)\]\]$/);

    if (embed) {
      out.push(embedHtml(embed[1]));
      continue;
    }

    const isAside = /^\([^()]*\)$/.test(whole) || /^\(\([\s\S]+\)\)$/.test(whole);

    out.push((isAside ? '<p class="aside">' : "<p>") + paragraph.map(function (line) { return renderInline(isAside ? line.replace(/^\(\(([\s\S]*)\)\)$/, "($1)") : line); }).join("<br>") + "</p>");
  }

  if (footnotes.order.length) {
    out.push('<section class="footnotes"><h2>References</h2><ol>' + footnotes.order.map(function (name) {
      const id = slugify(name) || "";

      return '<li id="fn-' + id + '">' + renderInline(footnotes.defs[name]) + ' <a class="fn-back" href="#fnref-' + id + '" aria-label="Back to the text">\u21a9</a></li>';
    }).join("") + "</ol></section>");
  }

  return out.join("\n");
}

// A short plain-text summary, used when a post has no excerpt of its own.
function makeExcerpt(body) {
  const plain = body
    .replace(/```[\s\S]*?```/g, "")
    .replace(/^\|.*\|\s*$/gm, "")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/^[#>*\-\s]+/gm, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();

  return plain.length > 140 ? plain.slice(0, 140).trim() + "…" : plain;
}

// Gives every post a web address, built from its title if none is set.
posts.forEach(function (post, index) {
  post.slug = post.slug || slugify(post.title) || "post-" + (index + 1);
});


/* ==========================================================================
   Post pages and files
   Every post becomes its own page: posts/<address>.html
   ========================================================================== */

// The small muted line under a title: the date, then any extra bits, joined by dots.
function metaHtml(date, extras, time) {
  const parts = [formatDate(date, time)].concat(extras || []).filter(Boolean);

  return parts.length > 0
    ? '<span class="meta">' + parts.map(escapeHtml).join(" · ") + "</span>"
    : "";
}

// A post's tags as a clean list. Works with a list or with "a, b, c" typed in the editor.
function tagList(post) {
  const tags = Array.isArray(post.tags) ? post.tags : String(post.tags || "").split(",");

  return tags
    .map(function (tag) { return String(tag).trim(); })
    .filter(Boolean);
}

// Very short posts (such as photo posts) get no reading time.
function readingTime(body) {
  const words = (body || "").trim().split(/\s+/).filter(Boolean).length;

  return words < 30 ? "" : Math.max(1, Math.round(words / 200)) + " min read";
}

function filterPosts(list, query, tag) {
  const text = query.trim().toLowerCase();

  return list.filter(function (post) {
    const tags = tagList(post);

    if (tag && tags.indexOf(tag) === -1) {
      return false;
    }

    if (!text) {
      return true;
    }

    const haystack = [post.title, post.excerpt, post.body, tags.join(" ")].join(" ").toLowerCase();

    return haystack.indexOf(text) !== -1;
  });
}

function articleHtml(post, chain) {
  const cover = post.cover
    ? '<figure class="cover">' + imageHtml(post.title || "", post.cover) + "</figure>"
    : "";

  const inner = [
    "<h1>" + escapeHtml(post.title || "Untitled") + "</h1>",
    metaHtml(post.date, [readingTime(post.body), tagList(post).join(", ")], post.time),
    cover,
    propsHtml(post.template, post.props),
    renderMarkdown(post.body || "", { chain: chain || (post.slug ? ["post:" + post.slug] : []) })
  ].filter(Boolean).join("\n");

  return '<article class="article">\n' + indent(inner, 2) + "\n</article>";
}

function indent(text, spaces) {
  const padding = " ".repeat(spaces);

  return text
    .split("\n")
    .map(function (line) { return padding + line; })
    .join("\n");
}

// The "seo" block in content.js (optional): who wrote the blog, and what it is about.
function seoSettings() {
  const given = typeof seo !== "undefined" && seo ? seo : {};

  return { author: String(given.author || "").trim(), description: String(given.description || "").trim() };
}

// Tags that help search engines and link previews (WhatsApp, Discord, X) understand a post.
function seoTags(post, title, description) {
  const base = feedUrl();
  const settings = seoSettings();
  const address = base && post.slug ? base + "/posts/" + encodeURIComponent(post.slug) + ".html" : "";
  const image = post.cover ? (/^https?:\/\//i.test(post.cover) ? post.cover : base ? base + "/" + post.cover.replace(/^\/+/, "") : "") : "";
  const tags = tagList(post);

  const lines = [
    '  <meta property="og:type" content="article">',
    '  <meta property="og:site_name" content="' + escapeHtml(siteName) + '">',
    '  <meta name="twitter:card" content="' + (image ? "summary_large_image" : "summary") + '">',
    '  <meta name="twitter:title" content="' + escapeHtml(title) + '">',
    '  <meta name="twitter:description" content="' + escapeHtml(description) + '">'
  ];

  if (address) {
    lines.push('  <link rel="canonical" href="' + escapeHtml(address) + '">');
    lines.push('  <meta property="og:url" content="' + escapeHtml(address) + '">');
  }

  if (image) {
    lines.push('  <meta property="og:image" content="' + escapeHtml(image) + '">');
    lines.push('  <meta name="twitter:image" content="' + escapeHtml(image) + '">');
  }

  if (post.date) {
    lines.push('  <meta property="article:published_time" content="' + escapeHtml(post.date) + '">');
  }

  tags.forEach(function (tag) {
    lines.push('  <meta property="article:tag" content="' + escapeHtml(tag) + '">');
  });

  // Structured data: tells Google "this is a blog post, by this person, on this date".
  const data = { "@context": "https://schema.org", "@type": "BlogPosting", headline: title, description: description };

  if (post.date) {
    data.datePublished = post.date;
    data.dateModified = post.date;
  }

  if (image) {
    data.image = [image];
  }

  if (address) {
    data.mainEntityOfPage = { "@type": "WebPage", "@id": address };
  }

  if (settings.author) {
    data.author = { "@type": "Person", name: settings.author };
  }

  if (tags.length > 0) {
    data.keywords = tags.join(", ");
  }

  lines.push('  <script type="application/ld+json">' + JSON.stringify(data).replace(/</g, "\\u003c") + "</script>");

  return lines;
}

// The complete HTML file for one post.
let graphPostList = [];

// The notes and posts this post connects to, for the small graph at the end of its page.
function postGraphNodes(post) {
  const nodes = [];
  const seen = {};
  const body = post.body || "";
  let match;

  function add(kind, label, url) {
    if (!seen[kind + url] && nodes.length < 14) {
      seen[kind + url] = true;
      nodes.push({ kind: kind, label: label, url: url });
    }
  }

  const links = /\[\[([^\]|\n]+)(?:\|([^\]\n]*))?\]\]/g;

  while ((match = links.exec(body))) {
    const target = match[1].trim();
    const label = (match[2] || "").trim();
    if (/^post:/i.test(target)) {
      const other = graphPostList.filter(function (item) { return item !== post && item.slug === target.slice(5); })[0];

      if (other) {
        add("post", other.title || "Untitled", other.slug + ".html");
      }

      continue;
    }

    const found = typeof noteResolve === "function" ? noteResolve(target) : null;

    if (found) {
      add("note", found.title, notesAddress() + found.id);
    } else if (label && /^[a-z0-9_-]{6,}$/i.test(target)) {
      add("note", label, notesAddress() + target);
    }
  }

  const pages = /posts\/([a-z0-9-]+)\.html/gi;

  while ((match = pages.exec(body))) {
    const other = graphPostList.filter(function (item) { return item !== post && item.slug === match[1]; })[0];

    if (other) {
      add("post", other.title || "Untitled", other.slug + ".html");
    }
  }

  graphPostList.forEach(function (item) {
    if (item !== post && post.slug && ((item.body || "").indexOf("posts/" + post.slug + ".html") !== -1 || (item.body || "").indexOf("[[post:" + post.slug + "|") !== -1)) {
      add("post", item.title || "Untitled", item.slug + ".html");
    }
  });

  return nodes;
}

// A post can have its own colours and fonts. They are written into its page, so the page looks right at once.
function postThemeHead(post) {
  if (!post.theme) {
    return "";
  }

  const css = siteThemeCss(post.theme).replace(/:root/g, "html:root").replace(/</g, "\\3c ");
  const fonts = themeFontHref(post.theme);

  return (fonts ? '  <link rel="stylesheet" href="' + escapeHtml(fonts) + '">\n' : "") + (css ? '  <style id="post-theme">' + css + "</style>" : "");
}

function buildPostPage(post) {
  const title = post.title || "Untitled";
  const description = post.excerpt || makeExcerpt(post.body || "");

  const head = [
    '  <meta charset="UTF-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <link rel="icon" type="image/png" href="../favicon.png">',
    "  <title>" + escapeHtml(title + " | " + siteName) + "</title>",
    '  <meta name="description" content="' + escapeHtml(description) + '">',
    '  <meta property="og:title" content="' + escapeHtml(title) + '">',
    '  <meta property="og:description" content="' + escapeHtml(description) + '">'
  ];

  seoTags(post, title, description).forEach(function (line) { head.push(line); });

  return [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "<head>",
    head.join("\n"),
    "",
    "  <!-- Sets the colour theme before the page paints, so it doesn't flash. -->",
    "  <script>",
    "    (function () {",
    "      try {",
    '        var saved = localStorage.getItem("theme");',
    '        document.documentElement.setAttribute("data-theme", saved || "light");',
    "      } catch (error) {}",
    "    })();",
    "  </script>",
    "",
    '  <link rel="preconnect" href="https://fonts.googleapis.com">',
    '  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    '  <link href="https://fonts.googleapis.com/css2?family=Source+Serif+4:ital,opsz,wght@0,8..60,400;0,8..60,600;1,8..60,400&family=Dela+Gothic+One&family=Fira+Code:wght@400..600&display=swap" rel="stylesheet">',
    "",
    "  <!-- Loads the styles with a number that changes every minute, so updates show up by themselves. -->",
    "  <script>",
    "    document.write('<link rel=\"stylesheet\" href=\"../style.css?v=' + Math.floor(Date.now() / 600000) + '\">');",
    "  </script>",
    postThemeHead(post),
    "</head>",
    '<body data-root="../" data-page="post" data-publish="' + escapeHtml(entryStamp(post)) + '">',
    "",
    '  <main id="app">',
    '    <div class="view">',
    indent(articleHtml(post), 6),
    (function () {
      const nodes = postGraphNodes(post);

      return nodes.length
        ? '      <script type="application/json" id="post-graph">' + JSON.stringify({ title: post.title || "Untitled", nodes: nodes }).replace(/</g, "\\u003c") + "</script>"
        : "";
    })(),
    '      <a class="back-link" href="../index.html#/writing">Back to all posts</a>',
    "    </div>",
    "  </main>",
    "",
    "  <script>",
    "    (function () {",
    "      var version = Math.floor(Date.now() / 600000);",
    '      ["content.js", "common.js"].forEach(function (file) {',
    "        document.write('<script src=\"../' + file + '?v=' + version + '\"><\\/script>');",
    "      });",
    "    })();",
    "  </script>",
    "</body>",
    "</html>",
    ""
  ].join("\n");
}

function isUsed(post) {
  return Boolean(post.title.trim() || post.body.trim());
}

// Posts with no title and no text are left out of everything.
function usedPosts(list) {
  return list.filter(function (post) {
    return isUsed(post) && !post.draft;
  });
}

// Gives new posts a page address, made from the title and never repeated.
function assignSlugs(list) {
  const taken = new Set(list.map(function (post) { return post.slug; }).filter(Boolean));

  list.forEach(function (post) {
    if (post.slug || !isUsed(post) || post.draft) {
      return;
    }

    const base = slugify(post.linkName || post.title) || "post";
    let slug = base;
    let number = 2;

    while (taken.has(slug)) {
      slug = base + "-" + number;
      number += 1;
    }

    post.slug = slug;
    taken.add(slug);
  });
}

const POSTS_FILE_HEADER = [
  "/* ==========================================================================",
  "   Your blog posts",
  "   This file is written by the editor (open index.html#/write), so it is",
  "   best not to edit it by hand. Write and publish your posts in the editor.",
  "",
  "   Inside a post's body you can use:",
  "",
  "     Leave a blank line between paragraphs.",
  "",
  "     ## A heading",
  "     > A quote",
  "     - A bullet point (start each line with \"- \")",
  "     **bold**   *italic*   `code`",
  "",
  "     [link text](https://example.com)      a hyperlink",
  "     https://example.com                   a bare link also works",
  "     ![Caption](https://site.com/pic)      an image with a caption",
  "     https://site.com/photo.jpg            an image link on its own line",
  "",
  "     Several image lines together (no blank line between) become a photo grid.",
  "   ========================================================================== */",
  "",
  ""
].join("\n");

// Makes text safe to place between backticks in posts.js.
function escapeForTemplate(text) {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${");
}

function buildPostCode(post) {
  const lines = [
    "  {",
    "    slug: " + JSON.stringify(post.slug) + ",",
    "    title: " + JSON.stringify(post.title) + ",",
    "    date: " + JSON.stringify(post.date) + ","
  ];

  if (post.category) {
    lines.push("    category: " + JSON.stringify(post.category) + ",");
  }

  if (post.folder) {
    lines.push("    folder: " + JSON.stringify(post.folder) + ",");
  }

  if (post.type) {
    lines.push("    type: " + JSON.stringify(post.type) + ",");
  }

  if (post.maturity) {
    lines.push("    maturity: " + JSON.stringify(post.maturity) + ",");
  }

  if (post.updated && post.updated !== post.date) {
    lines.push("    updated: " + JSON.stringify(post.updated) + ",");
  }

  if (post.time) {
    lines.push("    time: " + JSON.stringify(post.time) + ",");
  }

  if (post.template) {
    lines.push("    template: " + JSON.stringify(post.template) + ",");
  }

  if (Object.keys(cleanProps(post.props)).length) {
    lines.push("    props: " + JSON.stringify(cleanProps(post.props)) + ",");
  }

  if (post.cover) {
    lines.push("    cover: " + JSON.stringify(post.cover) + ",");
  }

  if (post.excerpt) {
    lines.push("    excerpt: " + JSON.stringify(post.excerpt) + ",");
  }

  const tags = tagList(post);

  if (tags.length > 0) {
    lines.push("    tags: " + JSON.stringify(tags) + ",");
  }

  if (noteList(post.aliases).length > 0) {
    lines.push("    aliases: " + JSON.stringify(noteList(post.aliases)) + ",");
  }

  if (post.theme) {
    lines.push("    theme: " + JSON.stringify(post.theme) + ",");
  }

  lines.push("    body: `");
  lines.push(escapeForTemplate(post.body.trim()));
  lines.push("    `");
  lines.push("  }");

  return lines.join("\n");
}

function buildPostsFile(list) {
  return POSTS_FILE_HEADER + "const posts = [\n" + list.map(buildPostCode).join(",\n\n") + "\n];\n";
}

// sitemap.xml and robots.txt, for search engines. Only made when siteUrl is set in content.js.
function buildSitemap(list) {
  const base = feedUrl();
  const live = newestFirst(list.filter(function (post) { return !isScheduled(post); }));

  function entry(address, date) {
    const modified = /^\d{4}-\d{2}-\d{2}$/.test(date || "") ? "<lastmod>" + date + "</lastmod>" : "";

    return "  <url><loc>" + escapeHtml(address) + "</loc>" + modified + "</url>";
  }

  const rows = [entry(base + "/", live[0] ? live[0].date : "")].concat(
    live.map(function (post) { return entry(base + "/posts/" + encodeURIComponent(post.slug) + ".html", post.date); })
  );

  return ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    .concat(rows, ["</urlset>", ""]).join("\n");
}

function buildRobots() {
  return "User-agent: *\nAllow: /\n\nSitemap: " + feedUrl() + "/sitemap.xml\n";
}

// The RSS feed (feed.xml). Only made when siteUrl is set in content.js.
function buildFeed(list) {
  const base = feedUrl();

  // A scheduled post is left out until its day.
  const items = newestFirst(list.filter(function (post) { return !isScheduled(post); })).slice(0, 20).map(function (post) {
    const link = base + "/posts/" + encodeURIComponent(post.slug) + ".html";
    const description = post.excerpt || makeExcerpt(post.body || "");
    // With a time, the date is read in your own time zone. Without one, it is midnight UTC.
    let published = post.time
      ? new Date(post.date + "T" + post.time.padStart(5, "0") + ":00")
      : new Date((post.date || "") + "T00:00:00Z");

    if (isNaN(published.getTime())) {
      published = new Date();
    }

    return [
      "    <item>",
      "      <title>" + escapeHtml(post.title) + "</title>",
      "      <link>" + escapeHtml(link) + "</link>",
      '      <guid isPermaLink="true">' + escapeHtml(link) + "</guid>",
      "      <pubDate>" + published.toUTCString() + "</pubDate>",
      "      <description>" + escapeHtml(description) + "</description>",
      "    </item>"
    ].join("\n");
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "  <channel>",
    "    <title>" + escapeHtml(siteName) + "</title>",
    "    <link>" + escapeHtml(base + "/") + "</link>",
    "    <description>" + escapeHtml("Latest posts from " + siteName) + "</description>"
  ].concat(items, ["  </channel>", "</rss>", ""]).join("\n");
}


/* ==========================================================================
   Zip file (for the manual route)
   A small zip writer, so one download holds everything that changed.
   ========================================================================== */

const crcTable = (function () {
  const table = [];

  for (let n = 0; n < 256; n++) {
    let value = n;

    for (let k = 0; k < 8; k++) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }

    table.push(value >>> 0);
  }

  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;

  for (let i = 0; i < bytes.length; i++) {
    crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

// files: a list of { name, text }. Returns a Blob of the zip.
function buildZip(files) {
  const encoder = new TextEncoder();
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();

  const body = [];
  const directory = [];
  let offset = 0;

  files.forEach(function (file) {
    const name = encoder.encode(file.name);
    const data = encoder.encode(file.text);
    const crc = crc32(data);

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true);
    local.setUint16(8, 0, true);
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, data.length, true);
    local.setUint32(22, data.length, true);
    local.setUint16(26, name.length, true);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    entry.setUint16(6, 20, true);
    entry.setUint16(8, 0x0800, true);
    entry.setUint16(10, 0, true);
    entry.setUint16(12, dosTime, true);
    entry.setUint16(14, dosDate, true);
    entry.setUint32(16, crc, true);
    entry.setUint32(20, data.length, true);
    entry.setUint32(24, data.length, true);
    entry.setUint16(28, name.length, true);
    entry.setUint32(42, offset, true);

    body.push(new Uint8Array(local.buffer), name, data);
    directory.push(new Uint8Array(entry.buffer), name);

    offset += 30 + name.length + data.length;
  });

  const directorySize = directory.reduce(function (total, part) {
    return total + part.length;
  }, 0);

  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);

  return new Blob(body.concat(directory, [new Uint8Array(end.buffer)]), { type: "application/zip" });
}

function downloadBlob(name, blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}


/* ==========================================================================
   Publishing to GitHub (the automatic route)
   Your site's files live in a GitHub repository, and your host (GitHub Pages,
   Netlify or Cloudflare Pages) updates the site whenever the repository changes.
   ========================================================================== */

const STATE_KEY = "blog-editor-v2";
const GITHUB_KEY = "blog-github";

function readStorage(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch (error) {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Storage can be blocked. Downloading the zip still works.
  }
}

function removeStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    // Nothing to remove.
  }
}

function loadGithub() {
  const saved = readStorage(GITHUB_KEY) || {};

  return {
    owner: saved.owner || "",
    repo: saved.repo || "",
    branch: saved.branch || "main",
    folder: saved.folder || "",
    token: saved.token || "",
    // Drafts are backed up to GitHub by themselves, unless this is turned off.
    backup: saved.backup !== false
  };
}

/* Draft backups are encrypted in the browser before they go to GitHub, because the repository is public.
   The passphrase is asked once per session and is never stored or sent anywhere. */
const DRAFT_PASS_KEY = "draft-backup-pass";

function b64Bytes(bytes) { let text = ""; bytes.forEach(function (byte) { text += String.fromCharCode(byte); }); return btoa(text); }
function bytesB64(text) { return Uint8Array.from(atob(text), function (char) { return char.charCodeAt(0); }); }

async function draftCryptoKey(pass, salt) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);

  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt, iterations: 250000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function encryptDrafts(text, pass) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await draftCryptoKey(pass, salt);
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv }, key, new TextEncoder().encode(text)));

  return JSON.stringify({ v: 2, salt: b64Bytes(salt), iv: b64Bytes(iv), data: b64Bytes(data) }) + "\n";
}

async function decryptDrafts(text, pass) {
  const file = JSON.parse(text);
  const key = await draftCryptoKey(pass, bytesB64(file.salt));
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytesB64(file.iv) }, key, bytesB64(file.data));

  return new TextDecoder().decode(plain);
}

function draftPassphrase(again) {
  let pass = "";

  try { pass = sessionStorage.getItem(DRAFT_PASS_KEY) || ""; } catch (error) { pass = ""; }

  if (!pass || again) {
    pass = prompt(again ? "That passphrase didn't open the backup. Try again (Cancel skips the restore):" : "Passphrase for your draft backup. Drafts are encrypted with it before they go to GitHub, so choose one you will remember. It is asked once per session and is never stored.") || "";

    try { if (pass) { sessionStorage.setItem(DRAFT_PASS_KEY, pass); } } catch (error) { /* ignore */ }
  }

  return pass;
}

function githubReady(settings) {
  return Boolean(settings.owner && settings.repo && settings.token);
}

function toBase64(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = "";

  bytes.forEach(function (byte) {
    binary += String.fromCharCode(byte);
  });

  return btoa(binary);
}

function fromBase64(encoded) {
  const binary = atob(encoded.replace(/\s/g, ""));
  const bytes = Uint8Array.from(binary, function (character) {
    return character.charCodeAt(0);
  });

  return new TextDecoder().decode(bytes);
}

async function githubRequest(settings, method, path, body) {
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  let url = "https://api.github.com/repos/" + settings.owner + "/" + settings.repo + "/contents/" + encodedPath;

  if (method === "GET") {
    url += "?ref=" + encodeURIComponent(settings.branch);
  }

  const headers = {
    "Accept": "application/vnd.github+json",
    "Authorization": "Bearer " + settings.token
  };

  if (body) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url, {
    method: method,
    headers: headers,
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store"
  });

  // A missing file is normal when something is being created for the first time.
  if (response.status === 404 && method === "GET") {
    return null;
  }

  if (!response.ok) {
    let detail = "";

    try {
      detail = (await response.json()).message;
    } catch (error) {
      detail = "";
    }

    throw new Error((detail || "GitHub answered " + response.status) + " (check the username, repository, branch and token)");
  }

  return response.json();
}

// Creates or updates one file. Skips the upload when nothing has changed.
async function putFile(settings, path, text, message, knownFile) {
  const existing = knownFile === undefined ? await githubRequest(settings, "GET", path) : knownFile;

  if (existing && existing.content && fromBase64(existing.content) === text) {
    return;
  }

  await githubRequest(settings, "PUT", path, {
    message: message,
    content: toBase64(text),
    branch: settings.branch,
    sha: existing ? existing.sha : undefined
  });
}

async function removeFile(settings, path, message) {
  const existing = await githubRequest(settings, "GET", path);

  if (!existing) {
    return;
  }

  await githubRequest(settings, "DELETE", path, {
    message: message,
    sha: existing.sha,
    branch: settings.branch
  });
}

// The page addresses listed inside a posts.js file.
function slugsIn(text) {
  const found = [];

  text.replace(/^\s*slug:\s*"([^"]+)"/gm, function (match, slug) {
    found.push(slug);
    return match;
  });

  return found;
}

// Sends the changed posts, the posts list and any removals to GitHub.
async function publishToGithub(settings, state, report) {
  const used = usedPosts(state.posts);
  const folder = settings.folder.replace(/^\/+|\/+$/g, "");
  const prefix = folder ? folder + "/" : "";

  const changed = used.filter(function (post) { return post.dirty; });

  graphPostList = used;

  // Deleted posts, and posts turned into drafts, are taken off the site.
  const draftSlugs = state.posts
    .filter(function (post) { return post.draft && post.slug; })
    .map(function (post) { return post.slug; });

  const removed = state.deleted.concat(draftSlugs).filter(function (slug, index, all) {
    const isLive = used.some(function (post) { return post.slug === slug; });

    return !isLive && all.indexOf(slug) === index;
  });

  report("Checking the live site…");

  const postsPath = prefix + "posts.js";
  const remote = await githubRequest(settings, "GET", postsPath);

  // Protects against publishing from an out-of-date browser and wiping posts.
  if (remote && remote.content) {
    const missing = slugsIn(fromBase64(remote.content)).filter(function (slug) {
      const known = used.some(function (post) { return post.slug === slug; });

      return !known && removed.indexOf(slug) === -1;
    });

    if (missing.length > 0) {
      const names = missing.join(", ");
      const proceed = confirm("The live site has posts that this editor doesn't have: " + names + ".\n\nPublishing will remove them. Continue?");

      if (!proceed) {
        throw new Error("Cancelled. Nothing was changed.");
      }
    }
  }

  // The posts go first, so the list never points at a page that doesn't exist.
  for (let i = 0; i < changed.length; i++) {
    const post = changed[i];

    report("Publishing " + (i + 1) + " of " + changed.length + "…");
    await putFile(settings, prefix + "posts/" + post.slug + ".html", buildPostPage(post), "Publish: " + post.title);
  }

  report("Updating the posts list…");
  await putFile(settings, postsPath, buildPostsFile(used), "Update posts list", remote);

  if (feedUrl()) {
    report("Updating the feed…");
    await putFile(settings, prefix + "feed.xml", buildFeed(used), "Update feed");

    report("Updating the sitemap…");
    await putFile(settings, prefix + "sitemap.xml", buildSitemap(used), "Update sitemap");
    await putFile(settings, prefix + "robots.txt", buildRobots(), "Update robots.txt");
  }

  for (let i = 0; i < removed.length; i++) {
    report("Removing deleted posts…");
    await removeFile(settings, prefix + "posts/" + removed[i] + ".html", "Delete post: " + removed[i]);
  }
}


/* ==========================================================================
   Picture uploads: a picture goes straight into the "images" folder of your repository
   ========================================================================== */

const IMAGE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "image/svg+xml": "svg" };
const IMAGE_LONGEST_SIDE = 2000;
const IMAGE_MAX_BYTES = 20 * 1024 * 1024;

function bytesToBase64(bytes) {
  let binary = "";

  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }

  return btoa(binary);
}

// Big photos are made smaller first (phone photos can be many megabytes). GIFs and SVGs are left alone.
async function prepareImage(file) {
  const extension = IMAGE_TYPES[file.type];

  if (!extension) {
    throw new Error("only JPG, PNG, WebP, GIF and SVG pictures work");
  }

  let blob = file;

  if (file.type !== "image/gif" && file.type !== "image/svg+xml") {
    try {
      const bitmap = await createImageBitmap(file);
      const longest = Math.max(bitmap.width, bitmap.height);

      if (longest > IMAGE_LONGEST_SIDE) {
        const scale = IMAGE_LONGEST_SIDE / longest;
        const canvas = document.createElement("canvas");

        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);

        const smaller = await new Promise(function (resolve) { canvas.toBlob(resolve, file.type, 0.88); });

        if (smaller && smaller.type === file.type && smaller.size < file.size) {
          blob = smaller;
        }
      }

      if (bitmap.close) {
        bitmap.close();
      }
    } catch (error) {
      // The browser couldn't read it to shrink it. The original is sent as it is.
    }
  }

  if (blob.size > IMAGE_MAX_BYTES) {
    throw new Error("it is bigger than 20 MB");
  }

  return { bytes: new Uint8Array(await blob.arrayBuffer()), extension: extension, blob: blob };
}

// Sends one picture to GitHub. Returns its web address, and a local copy for the preview.
async function uploadImage(settings, file, postName) {
  const prepared = await prepareImage(file);
  const folder = settings.folder.replace(/^\/+|\/+$/g, "");
  const prefix = folder ? folder + "/" : "";

  let stem = slugify(String(file.name || "").replace(/\.[^.]+$/, ""));

  // A picture pasted from the clipboard is always called "image", so give it its own name.
  if (!stem || /^image\d*$/.test(stem)) {
    stem = "image-" + Date.now().toString(36);
  }

  // Folders: images/12/2026/<post name>/picture.jpg
  const today = todayLocal();
  const place = "images/" + today.slice(5, 7) + "/" + today.slice(0, 4) + "/" + (slugify(postName || "") || "no-post") + "/";
  let path = place + stem + "." + prepared.extension;
  let number = 2;

  while (await githubRequest(settings, "GET", prefix + path)) {
    path = place + stem + "-" + number + "." + prepared.extension;
    number += 1;

    if (number > 50) {
      throw new Error("too many pictures with that name");
    }
  }

  await githubRequest(settings, "PUT", prefix + path, {
    message: "Add picture: " + path,
    content: bytesToBase64(prepared.bytes),
    branch: settings.branch
  });

  const address = feedUrl()
    ? feedUrl() + "/" + path
    : "https://raw.githubusercontent.com/" + settings.owner + "/" + settings.repo + "/" + settings.branch + "/" + prefix + path;

  return { url: address, local: URL.createObjectURL(prepared.blob) };
}


/* ==========================================================================
   Views
   ========================================================================== */

const app = document.getElementById("app");

// The page the banner is for. The home page, the editor and "not found" have none.
let bannerPage = "";

// Puts a view on the page. The mode is "home", "wide" (for the editor) or empty.
function show(html, mode) {
  app.className = mode || "";
  app.innerHTML = '<div class="view">' + html + "</div>";

  addPageBanner();
  applyPageApp();
  hydrateEmbeds(app);
}

// Embeds that could not be drawn when the page was written (the note was not loaded) are fetched now.
function hydrateEmbeds(root) {
  Array.prototype.forEach.call(root.querySelectorAll(".embed-pending"), function (box) {
    const key = box.getAttribute("data-embed") || "";
    const chain = (box.getAttribute("data-chain") || key).split(",");
    const heading = box.getAttribute("data-heading") || "";
    const kind = key.split(":")[0];
    const id = key.slice(kind.length + 1);

    box.classList.remove("embed-pending");

    const draw = function (text) {
      if (heading) { text = markdownSection(text, heading); }

      if (text === null) { box.insertAdjacentHTML("beforeend", '<p class="embed-note">That heading no longer exists.</p>'); return; }

      box.insertAdjacentHTML("beforeend", '<div class="embed-body">' + renderMarkdown(text, { embedded: true, chain: chain, depth: chain.length, prefix: "e" + chain.length + "-" + slugify(id) + "-" }) + "</div>");
      hydrateEmbeds(box);
    };

    if (chain.length > EMBED_DEPTH + 1) { return; }

    if (kind === "post") {
      const found = typeof posts !== "undefined" ? posts.filter(function (post) { return post.slug === id; })[0] : null;

      if (found) { draw(found.body || ""); }
      return;
    }

    fetch(notesAddress() + "n/" + encodeURIComponent(id) + ".md", { cache: "no-cache" }).then(function (response) {
      if (!response.ok) { throw new Error("missing"); }

      return response.text();
    }).then(function (text) { draw(noteParse(text).body); }).catch(function () {
      box.insertAdjacentHTML("beforeend", '<p class="embed-note">This note could not be loaded.</p>');
    });
  });
}

/* Wide screens: every page is a card that scrolls by itself, with a breadcrumb bar on top,
   a contents timeline on the left and the whole site on the right. Home and the editor stay as they are. */
let pageAppCollapsed = false;

function leavePageApp() {
  document.body.classList.remove("post-app");

  if (pageAppCollapsed) {
    pageAppCollapsed = false;

    let hidden = "0";

    try { hidden = localStorage.getItem("sidebar-hidden") || "0"; } catch (error) {}

    if (hidden !== "1") { document.body.classList.remove("side-collapsed"); }
  }

  Array.prototype.forEach.call(document.querySelectorAll(".pa-left, .pa-right"), function (node) { node.remove(); });
}

function applyPageApp() {
  const body = document.body;
  const view = app.querySelector(".view");
  const wide = window.matchMedia("(min-width: 1100px)").matches;

  if (!wide || !view || body.classList.contains("is-home") || body.classList.contains("is-editor")) {
    leavePageApp();
    return;
  }

  body.classList.add("post-app");

  if (!body.classList.contains("side-collapsed")) {
    body.classList.add("side-collapsed");
    pageAppCollapsed = true;
  }

  const current = (window.location.hash || "#/").replace(/^#\/?/, "").split("/")[0];
  const heading = view.querySelector("h1");
  const trail = [{ label: "Home", href: "#/" }];

  if (current === "writing" && window.location.hash.split("/")[2]) {
    trail.push({ label: "Writing", href: "#/writing" });
  }

  const folderPath = current === "folder" ? folderPathFromHash() : [];

  if (current === "folder") {
    folderPath.slice(0, -1).forEach(function (name, index) { trail.push({ label: name, href: libHref(folderPath.slice(0, index + 1)) }); });
  }

  if (current === "type" || current === "tag" || current === "tags" || current === "types" || current === "garden") {
    trail.push({ label: "Library", href: libHref([]) });
  }

  if (current === "") {
    trail.length = 0;
    trail.push({ label: "Home" });
  } else {
    trail.push({ label: current === "folder" ? (folderPath.length ? folderPath[folderPath.length - 1] : "Library") : heading ? heading.textContent : document.title });
  }
  view.insertAdjacentHTML("afterbegin", paCrumbsHtml(trail));
  paTheme();

  const left = document.createElement("aside");
  const right = document.createElement("aside");

  left.className = "pa-left";
  right.className = "pa-right";
  app.insertBefore(left, view);
  app.appendChild(right);
  paTimeline(view, left, view);

  // Some pages fill themselves in a moment later (lists, groups). Keep the timeline in step with them.
  let pending = 0;

  new MutationObserver(function () {
    clearTimeout(pending);
    pending = setTimeout(function () { if (view.isConnected) { paTimeline(view, left, view); } }, 250);
  }).observe(view, { childList: true, subtree: true });

  const folder = function (item) {
    const open = item.children.some(function (child) { return child.route === current; });

    return '<details class="pa-folder" open><summary>' + escapeHtml(item.label) + "</summary><ul>" +
      item.children.map(function (child) { return paLink(child, "li"); }).join("") + "</ul></details>";
  };
  const paLink = function (item, tag) {
    const here = item.route === current;
    const href = item.url ? item.url : "#/" + item.route;

    return "<" + tag + (here ? ' class="is-current"' : "") + '><a href="' + escapeHtml(href) + '">' + escapeHtml(item.label) + "</a></" + tag + ">";
  };

  right.insertAdjacentHTML("beforeend", '<nav class="pa-explore pa-site" aria-label="Explore"><h2 class="side-label">explore</h2>' +
    navTree().map(function (item) { return item.children ? folder(item) : '<ul class="pa-top">' + paLink(item, "li") + "</ul>"; }).join("") + "</nav>");

  // The folders of posts and notes.
  libraryLoad().then(function (items) {
    if (!right.isConnected) { return; }

    const tree = libraryTree(items);

    if (current === "") {
      const recent = items.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); }).slice(0, 6);

      right.insertAdjacentHTML("afterbegin", '<nav class="pa-explore pa-recent" aria-label="Recent"><h2 class="side-label">recent</h2><ul>' +
        recent.map(function (item) { return '<li><a href="' + escapeHtml(item.url) + '"' + (item.kind === "note" ? ' class="is-note"' : "") + ">" + escapeHtml(item.title) + "</a></li>"; }).join("") + "</ul></nav>");

      if (left.isConnected && !left.querySelector(".post-graph")) {
        left.insertAdjacentHTML("afterbegin", '<section class="post-graph" aria-label="Neighbourhood"><h2 class="side-label">neighbourhood</h2><canvas id="home-canvas" class="pg-canvas"></canvas></section>');
        libraryGraph(document.getElementById("home-canvas"), tree, items);
      }
    }

    right.insertAdjacentHTML("beforeend", libraryTypesHtml(items) + libraryExploreHtml(tree, "", folderPath));
  });
}

window.matchMedia("(min-width: 1100px)").addEventListener("change", function () { handleRoute(); });

// The banner goes right under the page's title.
function addPageBanner() {
  const url = pageBannerUrl(bannerPage);
  const title = app.querySelector("h1");

  if (url && title && !app.querySelector(".view-banner")) {
    title.insertAdjacentHTML("afterend", bannerHtml(url));
  }
}

function setTitle(part) {
  const author = seoSettings().author;

  document.title = part ? part + " | " + siteName : author ? siteName + " | " + author + "'s personal blog" : siteName;
}

// The picture, GIF or video at the top of the home page.
// A link ending in .mp4, .webm or .mov plays as a quiet looping video. Anything else is a picture.
function homeMediaHtml() {
  if (!homeImage) {
    return "";
  }

  const source = safeUrl(homeImage);

  if (!/\.(mp4|m4v|webm|mov|ogv)(\?|#|$)/i.test(source)) {
    return '<img class="home-image" src="' + escapeHtml(source) + '" alt="' + escapeHtml(siteName) + '">';
  }

  const poster = typeof homePoster !== "undefined" && homePoster
    ? ' poster="' + escapeHtml(safeUrl(homePoster)) + '"'
    : "";

  // People who asked their device for less motion get the still picture, not a moving one.
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return '<video class="home-image" src="' + escapeHtml(source) + '"' + poster +
    ' muted loop playsinline preload="' + (still ? "metadata" : "auto") + '"' + (still ? "" : " autoplay") +
    ' aria-label="' + escapeHtml(siteName) + '"></video>';
}

// Lines for the big text on the home page, from home-quotes.json (one is picked at random on every visit).
let homeQuoteFile = null;
let homeQuoteLoad = null;

function loadHomeQuotes() {
  if (!homeQuoteLoad) {
    homeQuoteLoad = fetch(siteRoot + "home-quotes.json?v=" + siteVersion)
      .then(function (response) { return response.ok ? response.json() : []; })
      .then(function (list) {
        homeQuoteFile = Array.isArray(list) ? list.filter(function (line) { return typeof line === "string" && line.trim(); }) : [];
      })
      .catch(function () { homeQuoteFile = []; });
  }

  return homeQuoteLoad;
}

loadHomeQuotes();

// A random line, never the same one twice in a row.
function pickQuote(list) {
  let last = -1;

  try { last = Number(localStorage.getItem("home-quote-last")); } catch (error) { last = -1; }

  let index = Math.floor(Math.random() * list.length);

  if (list.length > 1 && index === last) { index = (index + 1) % list.length; }

  try { localStorage.setItem("home-quote-last", String(index)); } catch (error) { /* ignore */ }

  return list[index];
}

let stopHomeWave = null;

function removeHomeBackground() {
  if (stopHomeWave) {
    stopHomeWave();
    stopHomeWave = null;
  }

  const old = document.querySelector(".home-bg");

  if (old) {
    old.remove();
  }

  const toggle = document.querySelector(".home-mode");

  if (toggle) {
    toggle.remove();
  }

  document.body.classList.remove("home-video", "home-color", "home-photo", "home-plain");
  ["--bg", "--text", "--muted", "--border", "--quote"].forEach(function (name) { document.body.style.removeProperty(name); });
}

// A colour written any way (name, hex, rgb) as #rrggbb.
function colorToHex(color) {
  const probe = document.createElement("canvas").getContext("2d");

  probe.fillStyle = "#000";
  probe.fillStyle = color;

  return probe.fillStyle;
}

// Water on one side of the page, with a living, wavy edge. Its colours are made from the page colour.
function startHomeWave(layer, base) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const deep = mixHex(base, "#000000", 0.2);
  const mid = mixHex(base, "#000000", 0.11);
  const foam = mixHex(base, "#ffffff", 0.28);
  const SCALE = 0.5;
  let running = true;
  let timer = 0;
  let last = 0;
  let w = 0;
  let h = 0;

  canvas.className = "home-wave";
  layer.appendChild(canvas);

  function size() {
    w = Math.max(2, Math.round(window.innerWidth * SCALE));
    h = Math.max(2, Math.round(window.innerHeight * SCALE));
    canvas.width = w;
    canvas.height = h;
  }

  // Where the water ends: a wavy line down the page (across the page on a phone).
  function edge(t, along, span, phase, depth) {
    const u = along / span;

    return depth +
      Math.sin(u * 6.2 + t * 0.9 + phase) * 0.022 * depth * 6 +
      Math.sin(u * 13.5 - t * 1.3 + phase * 2) * 0.009 * depth * 6 +
      Math.sin(u * 3.1 + t * 0.5) * 0.03 * depth * 4;
  }

  function draw(now) {
    const t = now / 1000;
    const phone = window.innerWidth < 760;

    ctx.clearRect(0, 0, w, h);

    [[mid, 1.7, 1.0, 0.36], [deep, 0.0, 0.9, 0.33]].forEach(function (layerInfo, index) {
      const colour = layerInfo[0];
      const phase = layerInfo[1];
      const reach = layerInfo[2];

      ctx.beginPath();

      if (phone) {
        const depth = h * layerInfo[3] * reach;

        ctx.moveTo(0, 0);

        for (let x = 0; x <= w; x += 4) { ctx.lineTo(x, edge(t, x, w, phase, depth)); }

        ctx.lineTo(w, 0);
      } else {
        const depth = w * layerInfo[3] * reach;

        ctx.moveTo(0, 0);

        for (let y = 0; y <= h; y += 4) { ctx.lineTo(edge(t, y, h, phase, depth), y); }

        ctx.lineTo(0, h);
      }

      ctx.closePath();
      ctx.fillStyle = colour;
      ctx.globalAlpha = index === 1 ? 0.85 : 1;
      ctx.fill();
    });

    // A thin bright line along the front wave.
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = foam;
    ctx.lineWidth = 1.5;
    ctx.beginPath();

    if (phone) {
      const depth = h * 0.36;

      for (let x = 0; x <= w; x += 4) { const y = edge(t, x, w, 1.7, depth); if (x === 0) { ctx.moveTo(x, y); } else { ctx.lineTo(x, y); } }
    } else {
      const depth = w * 0.36;

      for (let y = 0; y <= h; y += 4) { const x = edge(t, y, h, 1.7, depth); if (y === 0) { ctx.moveTo(x, y); } else { ctx.lineTo(x, y); } }
    }

    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    if (!running) { return; }

    timer = requestAnimationFrame(frame);

    if (document.hidden || now - last < 33) { return; }

    last = now;
    draw(now);
  }

  size();
  window.addEventListener("resize", size);
  draw(0);

  if (!calm) { timer = requestAnimationFrame(frame); }

  stopHomeWave = function () {
    running = false;
    cancelAnimationFrame(timer);
    window.removeEventListener("resize", size);
  };
}

// Black or white text, whichever reads better on a colour.
function readableOn(color) {
  const probe = document.createElement("canvas").getContext("2d");

  probe.fillStyle = "#000";
  probe.fillStyle = color;

  const hex = probe.fillStyle;
  const rgb = [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16) / 255; }).map(function (v) {
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];

  return (lum + 0.05) / 0.05 > 1.05 / (lum + 0.05) ? "#111111" : "#ffffff";
}

// Long lines get a smaller size so the big text always fits the screen.
function fitHomeQuote() {
  const quote = document.querySelector(".hs-quote");

  if (!quote) {
    return;
  }

  const phone = window.innerWidth < 760;
  let size = phone ? Math.min(48, window.innerWidth * 0.09) : Math.min(74, window.innerWidth * 0.052);
  const limit = window.innerHeight * (phone ? 0.28 : 0.68);

  quote.style.fontSize = size + "px";

  while (size > 18 && quote.scrollHeight > limit) {
    size -= 2;
    quote.style.fontSize = size + "px";
  }
}

// The links shrink together until they all fit their box, so the layout stays the same however many you add.
function fitHomeLinks() {
  const grid = document.querySelector(".hl-grid");

  if (!grid) {
    return;
  }

  const widest = Math.min(36, Math.max(22, window.innerWidth / 38));
  let size = widest;

  grid.style.height = "";
  grid.style.fontSize = size + "px";

  while (size > 9 && (grid.scrollHeight > grid.clientHeight + 1 || grid.scrollWidth > grid.clientWidth + 1)) {
    size -= 0.5;
    grid.style.fontSize = size + "px";
  }
}

window.addEventListener("resize", function () {
  if (document.body.classList.contains("is-home")) {
    fitHomeLinks();
    fitHomeQuote();
  }
});

function homeIsMinimal() {
  let saved = "";

  try {
    saved = localStorage.getItem("home-minimal") || "";
  } catch (error) {
    saved = "";
  }

  if (saved === "1") {
    return true;
  }

  if (saved === "0") {
    return false;
  }

  // People on data saver, or a slow connection, get the light page unless they chose otherwise.
  const link = navigator.connection;

  if (link && (link.saveData || /(^|-)2g$/.test(link.effectiveType || ""))) {
    return true;
  }

  return typeof homeStyle === "string" && homeStyle === "minimal";
}

function renderHome() {
  removeHomeBackground();

  if (aboutHomeOn()) {
    renderAboutHome();
    return;
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const minimal = homeIsMinimal();

  // The background: red unless you set homeBackground to another colour, or to a picture or video link.
  // homeBackground = "none" (or "") gives the plain page colour (white, or matt black in dark mode) with
  // the picture from homeImage in the middle and the links below it.
  const plain = typeof homeBackground === "string" && /^(|none|plain)$/i.test(homeBackground.trim());
  const wanted = plain ? "" : String(typeof homeBackground === "string" && homeBackground.trim() ? homeBackground : "#ff0000").trim();
  const isColor = wanted !== "" && !/[\/.]/.test(wanted.replace(/^(rgba?|hsla?)\(.*\)$/i, "")) ;
  const source = wanted && !isColor ? safeUrl(wanted) : "";
  const isVideo = /\.(mp4|m4v|webm|mov|ogv)(\?|#|$)/i.test(source);
  const kind = isColor ? "color" : isVideo ? "video" : source ? "photo" : "none";
  const effects = kind === "video" && !minimal && !reduced;

  // The quote: your own homeQuotes if you wrote some, else a random line from home-quotes.json, else your greeting.
  const own = typeof homeQuotes !== "undefined" && Array.isArray(homeQuotes) ? homeQuotes.filter(Boolean) : [];
  const waiting = !own.length && homeQuoteFile === null;

  function quoteLines() {
    if (own.length) { return String(pickQuote(own)).split("\n"); }

    if (homeQuoteFile && homeQuoteFile.length) { return String(pickQuote(homeQuoteFile)).split("\n"); }

    return homeLines;
  }

  const quoteHtml = waiting ? "" : quoteLines().map(function (line) { return "<span>" + escapeHtml(String(line)) + "</span>"; }).join("");

  const pageItems = siteNav().map(function (entry) {
    return { label: entry.label, url: entry.url || "#/" + entry.route };
  });
  const more = sideLinks().concat(feedLinks());

  function big(entry) {
    const href = safeUrl(entry.url);
    const out = /^https?:\/\//i.test(href);

    return '<li><a href="' + escapeHtml(href) + '" data-t="' + escapeHtml(entry.label) + '"' + (out ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" + escapeHtml(entry.label) + "</a></li>";
  }

  function small(entry) {
    return "<li>" + linkHtml(entry.label, entry.url) + "</li>";
  }

  if (plain) {
    document.body.classList.add("home-plain");

    const recent = newestFirst(livePosts()).slice(0, 5);
    const zone = typeof homeTimeZone === "string" && homeTimeZone ? homeTimeZone : "";

    function shortDate(post) {
      const day = post.date ? new Date(post.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

      return (day === "Invalid Date" ? post.date : day).toLowerCase();
    }

    const postsHtml = recent.map(function (post) {
      return '<li><a class="hp-post" href="posts/' + encodeURIComponent(post.slug) + '.html"><span class="hp-post-title">' + escapeHtml(post.title || "Untitled") +
        '</span><span class="hp-post-date">' + escapeHtml(shortDate(post)) + "</span></a>" +
        '<p class="hp-post-excerpt">' + escapeHtml(post.excerpt || makeExcerpt(post.body || "")) + "</p></li>";
    }).join("");

    show(`
      <div class="home-view home-plain-view">
        <div class="hp-wrap">
          <aside class="hp-side">
            ${homeImage ? '<div class="hp-media">' + homeMediaHtml() + "</div>" : ""}
            <h2 class="hp-h">elsewhere</h2>
            <ul class="hp-small">${more.map(small).join("")}</ul>
            ${zone ? '<p class="hp-clock" data-zone="' + escapeHtml(zone) + '"></p>' : ""}
          </aside>
          <section class="hp-main">
            <h1 class="hp-title">${escapeHtml(siteName)}</h1>
            <nav class="hp-nav" aria-label="Site links">${pageItems.map(function (entry) {
              const href = safeUrl(entry.url);
              const out = /^https?:\/\//i.test(href);

              return '<a href="' + escapeHtml(href) + '"' + (out ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" + escapeHtml(entry.label.toLowerCase()) + "</a>";
            }).join("")}</nav>
            <hr class="hp-rule">
            <p class="hp-quote">${quoteHtml}</p>
            ${postsHtml ? '<h2 class="hp-h">latest posts</h2><ul class="hp-posts">' + postsHtml + "</ul>" : ""}
          </section>
        </div>
      </div>
    `, "home");

    // An optional local-time line (set homeTimeZone, such as "Asia/Kolkata", in content.js).
    const clock = document.querySelector(".hp-clock");

    if (clock) {
      const tick = function () {
        if (!clock.isConnected) { return; }

        try {
          clock.textContent = "time here: " + new Date().toLocaleTimeString("en-GB", { timeZone: clock.dataset.zone, hour: "2-digit", minute: "2-digit", second: "2-digit" });
        } catch (error) { clock.textContent = ""; return; }

        setTimeout(tick, 1000);
      };

      tick();
    }

    if (waiting) {
      loadHomeQuotes().then(function () {
        const box = document.querySelector(".hp-quote");

        if (box && !box.children.length) {
          box.innerHTML = quoteLines().map(function (line) { return "<span>" + escapeHtml(String(line)) + "</span>"; }).join("");
        }
      });
    }

    setTitle("");
    return;
  }

  show(`
    <div class="home-view home-split">
      <h1 class="hs-quote">${quoteHtml}</h1>
      <nav class="hs-links" aria-label="Site links">
        <ul class="hl-grid" style="--rows:${Math.ceil(pageItems.length / 2)}">${pageItems.map(big).join("")}</ul>
        <ul class="hl-more">${more.map(small).join("")}</ul>
      </nav>
    </div>
  `, "home");

  const layer = document.createElement("div");

  layer.className = "home-bg";
  layer.setAttribute("aria-hidden", "true");

  if (kind === "color") {
    layer.style.background = wanted;
    document.body.appendChild(layer);
    document.body.classList.add("home-color");
    startHomeWave(layer, colorToHex(wanted));

    const ink = readableOn(wanted);

    document.body.style.setProperty("--bg", wanted);
    document.body.style.setProperty("--quote", ink === "#ffffff" ? "#ffffff" : "#000000");
    document.body.style.setProperty("--text", ink);
    document.body.style.setProperty("--muted", ink);
    document.body.style.setProperty("--border", ink);
  } else if (kind === "photo") {
    layer.innerHTML = '<img class="home-bg-photo" src="' + escapeHtml(source) + '" alt="">';
    document.body.appendChild(layer);
    document.body.classList.add("home-photo");
  } else if (effects) {
    const poster = typeof homePoster !== "undefined" && homePoster
      ? ' poster="' + escapeHtml(safeUrl(homePoster)) + '"'
      : "";

    layer.innerHTML = '<video class="home-bg-video" src="' + escapeHtml(source) + '"' + poster +
      ' muted loop playsinline autoplay disablepictureinpicture preload="auto"></video><div class="home-bg-grid"></div>';
    document.body.appendChild(layer);
    document.body.classList.add("home-video");
  }

  if (kind === "video" && !reduced) {
    const toggle = document.createElement("button");

    toggle.type = "button";
    toggle.className = "home-mode";
    toggle.textContent = minimal ? "Effects" : "Minimal";
    toggle.title = minimal ? "Show the video background" : "Switch to the minimal page";
    toggle.addEventListener("click", function () {
      try {
        localStorage.setItem("home-minimal", minimal ? "0" : "1");
      } catch (error) {
        // The choice just won't be remembered.
      }

      renderHome();
    });
    document.body.appendChild(toggle);
  }

  const video = document.querySelector(".home-bg-video");

  if (video) {
    // A background video that nobody can see shouldn't keep playing.
    document.addEventListener("visibilitychange", function () {
      if (!video.isConnected) { return; }

      if (document.hidden) {
        video.pause();
      } else {
        const resumed = video.play();

        if (resumed && resumed.catch) { resumed.catch(function () {}); }
      }
    });

    video.muted = true;

    const started = video.play();

    if (started && started.catch) {
      started.catch(function () {
        // The browser refused to autoplay. The picture stays on its first frame.
      });
    }
  }

  if (waiting) {
    loadHomeQuotes().then(function () {
      const box = document.querySelector(".hs-quote");

      if (box && !box.children.length) {
        box.innerHTML = quoteLines().map(function (line) { return "<span>" + escapeHtml(String(line)) + "</span>"; }).join("");
        fitHomeQuote();
      }
    });
  }

  fitHomeLinks();
  fitHomeQuote();

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { fitHomeLinks(); fitHomeQuote(); });
  }

  setTitle("");
}

function postItemHtml(post) {
  const address = "posts/" + encodeURIComponent(post.slug) + ".html";
  const day = post.date
    ? new Date(post.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })
    : "";
  const clock = formatTime(post.date, post.time);
  const minutes = readingTime(post.body);
  const excerpt = post.excerpt || makeExcerpt(post.body || "");

  return `
    <li class="post-item">
      <a class="post-row" href="${address}">
        <span class="pr-title">${escapeHtml(post.title)}</span>
        <span class="pr-date">${escapeHtml((day === "Invalid Date" ? post.date : day).toLowerCase())}</span>
        <span class="pr-excerpt">${escapeHtml(excerpt)}</span>
        <span class="pr-meta">${escapeHtml([clock, minutes].filter(Boolean).join(" · "))}</span>
      </a>
    </li>
  `;
}

// A page title, or your own picture in its place: set  const titleArt = { writing: "link-to-picture" };  in content.js.
function viewTitleHtml(key, text) {
  const art = typeof titleArt !== "undefined" && titleArt && typeof titleArt[key] === "string" ? titleArt[key].trim() : "";

  return art
    ? '<h1 class="view-title view-title-art"><img src="' + escapeHtml(safeUrl(art)) + '" alt="' + escapeHtml(text) + '"></h1>'
    : '<h1 class="view-title">' + escapeHtml(text) + "</h1>";
}

// Every post on one page, newest first, grouped by year.
function renderArchive() {
  const sorted = newestFirst(livePosts());

  const years = {};

  sorted.forEach(function (post) {
    const year = (post.date || "").slice(0, 4) || "Undated";
    (years[year] = years[year] || []).push(post);
  });

  const yearNames = Object.keys(years).sort().reverse();
  const first = sorted.length ? sorted[sorted.length - 1] : null;
  const since = first && first.date ? " since " + first.date.slice(0, 4) : "";

  const groups = yearNames.map(function (year) {
    const rows = years[year].map(function (post) {
      const category = post.category && categoryFor(post.category);
      const day = post.date ? new Date(post.date + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "";
      const search = [post.title, post.excerpt, post.body, tagList(post).join(" ")].join(" ").toLowerCase();

      return '<li class="archive-row" data-search="' + escapeHtml(search) + '">' +
        '<time class="archive-date" datetime="' + escapeHtml(post.date || "") + '">' + escapeHtml(day) + "</time>" +
        '<a href="posts/' + encodeURIComponent(post.slug) + '.html">' + escapeHtml(post.title) + "</a>" +
        (category ? '<span class="archive-cat">' + escapeHtml(category.title) + "</span>" : "") +
        "</li>";
    }).join("");

    return '<section class="archive-year"><h2>' + escapeHtml(year) + ' <span class="meta">' + years[year].length + "</span></h2>" +
      '<ul class="archive-list">' + rows + "</ul></section>";
  }).join("");

  show(`
    <h1 class="view-title">Archive</h1>
    <div class="list-intro"><p>${sorted.length} ${sorted.length === 1 ? "post" : "posts"}${since}. Every post, newest first.</p></div>
    <div class="filter">
      <input id="a-search" class="search-field" type="search" placeholder="Search the archive" aria-label="Search the archive" autocomplete="off">
    </div>
    <div id="a-groups">${groups}</div>
    <p class="not-found" id="a-empty" hidden>No posts match.</p>
  `);

  const box = document.getElementById("a-search");

  box.addEventListener("input", function () {
    const query = box.value.trim().toLowerCase();
    let shown = 0;

    document.querySelectorAll("#a-groups .archive-year").forEach(function (section) {
      let inside = 0;

      section.querySelectorAll(".archive-row").forEach(function (row) {
        const match = !query || row.getAttribute("data-search").indexOf(query) !== -1;
        row.hidden = !match;
        inside += match ? 1 : 0;
      });

      section.hidden = inside === 0;
      shown += inside;
    });

    document.getElementById("a-empty").hidden = shown > 0;
  });

  setTitle("Archive");
}

// Writing → All. Keep independent sources distinct even when titles coincide.
function allPublicRecords(rows, key) {
  const yes = v => /^(true|yes|1)$/i.test(String(v).trim());
  const excluded = new Set(), unique = new Map();
  for (const row of rows) {
    if (!row || typeof row[key] !== "string" || !row[key].trim()) continue;
    const id = row[key];
    if ([row.private, row.draft, row.unlisted, row.disabled, row.hidden].some(yes) ||
        [row.enabled, row.published, row.public].some(v => /^(false|no|0)$/i.test(String(v).trim())) ||
        /^(draft|unlisted|private|disabled|scheduled)$/i.test(String(row.status).trim()) || isScheduled(row)) {
      excluded.add(id);
    } else if (!unique.has(id)) unique.set(id, row);
  }
  return Array.from(unique.values()).filter(row => !excluded.has(row[key]));
}

// Keep explicit editorial categories. Folder-only imports need a default destination.
function writingCategoryOf(post) {
  const raw = String(post.category || "").trim();
  if (raw && categoryFor(raw)) return raw;
  const derived = typeFromCategory(raw) || post.type;
  return categoryForType(derived) || "blogs";
}

function renderWriting(category) {
  const heading = category ? category.title : "Writing";
  const hint = category ? "Search posts and folders" : "Search all writing and projects";
  const postsHere = newestFirst(publicRows(livePosts(), "slug")
    .filter(post => !category || writingCategoryOf(post) === category.slug));
  const labels = new Map(contentTypeList().map(t => [t.key, t.label]));
  const local = postsHere.map(p => ({
    // Group by publication source. Editorial labels remain searchable within that tree.
    ...p, section: "Blogs", searchType: labels.get(p.type) || labels.get(typeFromCategory(p.category)) || "",
    path: libParts(p.folder), url: siteRoot + "posts/" + encodeURIComponent(p.slug) + ".html"
  }));
  if (!category) for (const p of allPublicRecords(projects, "name")) {
    local.push({ ...p, title: p.name, section: "Projects", path: libParts(p.folder),
      excerpt: p.description, tags: p.tags || [], project: true,
      url: /^https?:\/\//i.test(p.url || "") ? p.url : "#/projects" });
  }
  show(`
    ${viewTitleHtml(category ? "writing-" + category.slug : "writing", heading)}
    ${category && category.intro ? '<div class="list-intro"><p>'+renderInline(category.intro)+'</p></div>' : ""}
    <div class="w-layout jn-all${category ? " ja-category" : ""}">
      <div class="w-main">
        <div class="filter"><input id="w-search" class="search-field" type="search" placeholder="${hint}" aria-label="${hint}" autocomplete="off"></div>
        <div class="ja-tools"><span role="status" class="ja-total"></span>
          <select aria-label="View writing"><option value="folders">By folder</option><option value="newest">Newest first</option><option value="title">Title A–Z</option><option value="old">Oldest first</option><option value="updated">Recently updated</option></select>
          <button type="button" class="ja-fold">Collapse all</button>
        </div>
        <div class="ja-status" role="status"></div>
        <div class="ja-results"></div>
      </div>
      <aside class="w-side" aria-label="Filters">
        <div class="ja-facets"></div>
        ${postsHere.length > 2 ? '<h2 class="w-label">post neighbourhood</h2><canvas id="w-graph" class="w-graph"></canvas>' : ""}
      </aside>
    </div>`);
  writingExtras(postsHere, category, heading);
  const root = app.querySelector(".jn-all");
  const find = selector => root.querySelector(selector);
  const search = find("#w-search"), view = find("select"), fold = find(".ja-fold");
  const results = find(".ja-results"), status = find(".ja-status"), facets = find(".ja-facets");
  let items = local, tag = "", year = "", collapsed = false;
  const exceptions = new Set();
  const order = ["Blogs", "Notes", "Projects"];
  function filters() {
    const tags = new Map(), years = new Map();
    for (const item of items) {
      for (const t of new Set(tagList(item))) tags.set(t, (tags.get(t) || 0) + 1);
      const y = String(item.date || "").slice(0,4);
      if (/^\d{4}$/.test(y)) years.set(y,(years.get(y) || 0)+1);
    }
    function bar(label, key, counts, value) {
      const keys = Array.from(counts.keys()).sort();
      if (key === "year") keys.reverse();
      if (!keys.length) return "";
      return '<h2 class="w-label">'+label+'</h2><div class="tag-filter" id="w-'+key+'s">'+
        [""].concat(keys).map(k => '<button type="button" data-'+key+'="'+escapeHtml(k)+'" aria-pressed="'+(k===value)+'" class="'+(k===value?"is-active":"")+'">'+
          (k ? escapeHtml(k)+' <i>'+counts.get(k)+'</i>' : "all")+'</button>').join("")+'</div>';
    }
    facets.innerHTML = bar("tags","tag",tags,tag) + bar("archives","year",years,year);
  }
  function row(item, flat) {
    const meta = flat ? [item.section,...item.path].join(" / ") : "";
    return '<li class="ja-row"><a class="fl-title" href="'+escapeHtml(item.url)+'">'+escapeHtml(item.title || "Untitled")+'</a>'+
      '<span>'+escapeHtml(folderDate(item.date) || item.tag || "")+'</span>'+
      (meta ? '<small>'+escapeHtml(meta)+'</small>' : "")+
      (item.project && item.description ? '<p>'+escapeHtml(item.description)+'</p>' : "")+'</li>';
  }
  function rowsHtml(rows,flat) {
    if (!rows.length) return "";
    if (category) return '<ul class="post-list">'+rows.map(postItemHtml).join("")+'</ul>';
    return '<ul>'+rows.map(i=>row(i,flat)).join("")+'</ul>';
  }
  function update() {
    const q = search.value.trim().toLowerCase();
    const filtering = !!(q || tag || year);
    const matched = newestFirst(items.filter(i =>
      (!tag || tagList(i).includes(tag)) && (!year || String(i.date || "").startsWith(year)) &&
      (!q || [i.title,i.section,i.searchType,i.category,i.type,i.path.join("/"),i.aliases,i.excerpt,i.body,i.tag,...tagList(i).map(t=>"#"+t)].join(" ").toLowerCase().includes(q))
    ));
    find(".ja-total").textContent = (filtering ? matched.length+" of " : "")+items.length+(items.length===1?" piece":" pieces");
    fold.hidden = view.value !== "folders" || !matched.some(i => !category || i.path.length);
    fold.textContent = filtering || !collapsed ? "Collapse all" : "Expand all";
    if (!matched.length) { results.textContent = filtering ? "No matches." : "No published items yet."; return; }
    if (view.value !== "folders") {
      if(view.value==="title")matched.sort((a,b)=>String(a.title).localeCompare(b.title));
      if(view.value==="old")matched.reverse();
      if(view.value==="updated")matched.sort((a,b)=>String(b.updated||b.date||"").localeCompare(String(a.updated||a.date||"")));
      results.innerHTML = rowsHtml(matched,true);
      return;
    }
    const tree = new Map(), loose = [];
    for (const item of matched) {
      if (category && !item.path.length) { loose.push(item); continue; }
      let children = tree, node;
      for (const name of (category ? item.path : [item.section,...item.path])) {
        if (!children.has(name)) children.set(name,{name,children:new Map(),rows:[],count:0});
        node = children.get(name);
        node.count++;
        children = node.children;
      }
      node.rows.push(item);
    }
    function branch(children, parents) {
      return Array.from(children.values()).sort((a,b)=>category || parents.length ? a.name.localeCompare(b.name) : order.indexOf(a.name)-order.indexOf(b.name)).map(node=>{
        const parts = parents.concat(node.name), key = JSON.stringify(parts);
        const open = filtering || (collapsed === exceptions.has(key));
        const path = category ? parts : parts.slice(1);
        const url = !category && parts[0] === "Notes"
          ? libNotesBase()+"?folder="+encodeURIComponent(path.join("/")) : libHref(path);
        const index = path.length ? '<a class="ja-index" href="'+escapeHtml(url)+'" aria-label="Open '+escapeHtml(path.join("/"))+' folder index">Index ↗</a>' : "";
        return '<details data-path="'+escapeHtml(key)+'"'+(open?" open":"")+'><summary><span>'+escapeHtml(node.name)+'</span>'+index+'<small>'+node.count+'</small></summary>'+
          branch(node.children,parts)+rowsHtml(node.rows,false)+'</details>';
      }).join("");
    }
    results.innerHTML = branch(tree,[])+rowsHtml(loose,false);
    fold.textContent = results.querySelector("details[open]") ? "Collapse all" : "Expand all";
  }
  results.addEventListener("toggle",e=>{
    const d=e.target;
    if (!d.matches("details[data-path]") || !results.contains(d)) return;
    fold.textContent=results.querySelector("details[open]")?"Collapse all":"Expand all";
    if (search.value.trim() || tag || year) return;
    if (d.open===collapsed) exceptions.add(d.dataset.path); else exceptions.delete(d.dataset.path);
  },true);
  fold.onclick = ()=>{
    const close = !!results.querySelector("details[open]");
    results.querySelectorAll("details").forEach(d=>d.open=!close);
    if (!(search.value.trim() || tag || year)) { collapsed=close; exceptions.clear(); }
    fold.textContent=close?"Expand all":"Collapse all";
  };
  search.oninput = view.onchange = update;
  facets.onclick = e=>{
    const b=e.target.closest("button");
    if (!b) return;
    if (b.dataset.tag !== undefined) tag=b.dataset.tag; else year=b.dataset.year;
    b.parentElement.querySelectorAll("button").forEach(x=>{
      x.classList.toggle("is-active",x===b); x.setAttribute("aria-pressed",String(x===b));
    });
    update();
  };
  filters(); update();
  async function loadNotes() {
    status.textContent="Loading notes…";
    try {
      const response = await fetch(libNotesBase()+"notes.json",{cache:"no-cache"});
      if (!response.ok) throw Error("Unavailable");
      const data = await response.json();
      if (!Array.isArray(data.notes)) throw Error("Invalid index");
      if (!root.isConnected) return;
      const notes = publicRows(data.notes,"id").filter(n=>
        /^[\w-]+$/.test(n.id) && typeof n.folder==="string" && n.folder.length<=400 &&
        n.folder.split("/").length<=12 && n.folder.split("/").every(p=>p.trim() && !/^\.{1,2}$/.test(p.trim()) && !/[\\\x00-\x1f\x7f]/.test(p))
      ).map(n=>({...n,section:"Notes",path:n.folder.split("/"),body:n.text,url:libNotesBase()+encodeURIComponent(n.id)}));
      items=local.concat(notes);
      status.textContent="";
      filters(); update();
    } catch (error) {
      status.innerHTML='Notes unavailable. <button type="button">Retry</button>';
      status.querySelector("button").onclick=loadNotes;
    }
  }
  if (!category) loadNotes();
}

function writingExtras(source, category, heading) {
  // A small map of how the posts link to each other.
  const canvas = document.getElementById("w-graph");

  if (canvas) {
    const nodes = source.map(function (post) {
      return { key: post.slug, kind: "post", label: post.title || "Untitled", url: "posts/" + encodeURIComponent(post.slug) + ".html", degree: 1, post: post };
    });
    const byKey = {};
    const edges = [];
    const seen = {};

    nodes.forEach(function (node) { byKey[node.key] = node; });
    nodes.forEach(function (node) {
      const body = node.post.body || "";
      const pattern = /(?:posts\/([a-z0-9-]+)\.html|\[\[post:([a-z0-9-]+))/gi;
      let match;

      while ((match = pattern.exec(body))) {
        const other = byKey[match[1] || match[2]];
        const id = other ? [node.key, other.key].sort().join("|") : "";

        if (other && other !== node && !seen[id]) {
          seen[id] = true;
          edges.push({ a: node, b: other });
          node.degree += 1;
          other.degree += 1;
        }
      }
    });

    createGraph({
      canvas: canvas,
      zoomWithKey: true,
      open: function (node) { if (node.url) { window.location.href = node.url; } }
    }).setData({ nodes: nodes, edges: edges });
  }

  // The words at the top of the Writing page (edit them in the editor, under "Index page text").
  if (!category) {
    const titleEl = document.querySelector(".view-title") || document.querySelector("main h1");

    fetch(siteRoot + "writing.md?v=" + Date.now(), { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (text) {
        if (text.trim() && !/^\s*<!doctype/i.test(text) && titleEl && titleEl.isConnected) { titleEl.insertAdjacentHTML("afterend", '<div class="list-intro">' + renderMarkdown(text) + "</div>"); }
      })
      .catch(function () {});
  }

  setTitle(heading);
}

function renderAbout() {
  show(`
    <section class="page">
      <h1>About</h1>
      ${renderMarkdown(about)}
    </section>
  `);

  setTitle("About");
}

/* A public graph of the whole blog: every post, and the notes that are in a folder on the notes site.
   Turn it off with  const graphPage = false;  in content.js. */
function graphPageOn() {
  return !(typeof graphPage !== "undefined" && graphPage === false);
}

function graphPrefsLoad(change) {
  let prefs = { color: "type", size: "links", orphans: true, similar: false, threshold: 0.2, repulsion: 1400, distance: 80, gravity: 0.004 };

  try { prefs = Object.assign(prefs, JSON.parse(localStorage.getItem("global-graph") || "{}")); } catch (error) { /* private mode */ }

  if (change) {
    Object.assign(prefs, change);

    try { localStorage.setItem("global-graph", JSON.stringify(prefs)); } catch (error) { /* ignore */ }
  }

  return prefs;
}

const GRAPH_TYPE_COLORS = { blog: "#d9822b", writing: "#8a5cc2", thought: "#2f9e8f", note: "#4f6df0", project: "#c94f6d", library: "#7a9a2f", photography: "#c2a02f", "": "#8a8a8a" };
const GRAPH_MATURITY_COLORS = { seedling: "#7a9a2f", budding: "#d9a52b", evergreen: "#2f7d4f", archived: "#8a8a8a", "": "#b0b0b0" };

function graphColorOf(item, mode) {
  if (mode === "maturity") { return GRAPH_MATURITY_COLORS[item.maturity || ""] || "#b0b0b0"; }

  if (mode === "folder") {
    const name = item.path && item.path.length ? item.path[0] : "";
    let h = 0;

    for (let i = 0; i < name.length; i += 1) { h = (h * 31 + name.charCodeAt(i)) % 360; }

    return name ? "hsl(" + h + ",52%,50%)" : "#8a8a8a";
  }

  return GRAPH_TYPE_COLORS[item.kind === "note" ? "note" : (item.type || "")] || "#8a8a8a";
}

function renderGraphPage() {
  show('<h1 class="view-title">Graph</h1>' +
    '<div class="gx">' +
    '<div class="gx-bar">' +
    '<input type="search" class="gx-search" placeholder="Find a title" aria-label="Find a title">' +
    '<select class="gx-type" aria-label="Type"><option value="">all types</option></select>' +
    '<select class="gx-folder" aria-label="Folder"><option value="">all folders</option></select>' +
    '<select class="gx-tag" aria-label="Tag"><option value="">all tags</option></select>' +
    '<label class="gx-date">from <input type="date" class="gx-from"></label><label class="gx-date">to <input type="date" class="gx-to"></label>' +
    '<label class="gx-pick">colour <select class="gx-color"><option value="type">type</option><option value="maturity">maturity</option><option value="folder">folder</option></select></label>' +
    '<label class="gx-pick">size <select class="gx-size"><option value="links">links</option><option value="words">length</option><option value="flat">equal</option></select></label>' +
    '<label class="gx-check"><input type="checkbox" class="gx-orphans" checked> orphans</label>' +
    '<label class="gx-check"><input type="checkbox" class="gx-similar"> similar</label>' +
    '<label class="gx-pick gx-thr" hidden>min <input type="range" class="gx-threshold" min="0.1" max="0.6" step="0.05"></label>' +
    '<span class="gx-tools"><button type="button" class="gx-btn gx-phys-btn" aria-expanded="false">physics</button><button type="button" class="gx-btn gx-reset">reset</button><button type="button" class="gx-btn gx-full">fullscreen</button></span>' +
    '</div>' +
    '<div class="gx-phys" hidden>' +
    '<label>repel <input type="range" data-phys="repulsion" min="200" max="4000" step="100"></label>' +
    '<label>distance <input type="range" data-phys="distance" min="30" max="200" step="5"></label>' +
    '<label>centre pull <input type="range" data-phys="gravity" min="0" max="0.02" step="0.001"></label>' +
    '<button type="button" class="gx-btn gx-phys-reset">defaults</button></div>' +
    '<canvas id="site-graph" class="pg-canvas site-graph"></canvas>' +
    '<p class="gx-info" aria-live="polite"></p><p class="gx-legend"></p>' +
    '<p class="pg-note">Posts are squares, notes are dots. Solid lines are links (thicker when both link to each other), dashed lines are similar wording. Drag a dot, click one to open it. Hold Ctrl and scroll to zoom.</p>' +
    '</div>');

  setTitle("Graph");

  const root = document.querySelector(".gx");
  const $ = function (sel) { return root.querySelector(sel); };
  const prefs = graphPrefsLoad();

  $(".gx-color").value = prefs.color;
  $(".gx-size").value = prefs.size;
  $(".gx-orphans").checked = prefs.orphans;
  $(".gx-similar").checked = prefs.similar;
  $(".gx-threshold").value = prefs.threshold;
  $(".gx-thr").hidden = !prefs.similar;
  Array.prototype.forEach.call(root.querySelectorAll("[data-phys]"), function (input) { input.value = prefs[input.dataset.phys]; });

  const canvas = $("#site-graph");
  const graph = createGraph({
    canvas: canvas,
    zoomWithKey: true,
    arrows: false,
    search: $(".gx-search"),
    loose: $(".gx-orphans"),
    info: null,
    physics: { repulsion: prefs.repulsion, distance: prefs.distance, gravity: prefs.gravity },
    open: function (node) {
      if (node.url) {
        if (/^https?:/i.test(node.url) && node.url.indexOf(location.origin) !== 0) { window.location.href = node.url; } else { window.location.href = node.url; }
      }
    }
  });

  let items = [];
  let model = null;
  let sim = null;
  let simKey = "";

  function fill(select, values, label) {
    select.innerHTML = '<option value="">' + label + "</option>" + values.map(function (v) { return '<option value="' + escapeHtml(v) + '">' + escapeHtml(v) + "</option>"; }).join("");
  }

  function similarEdges(visible, threshold) {
    const key = visible.map(function (i) { return i.key; }).join(",") + "|" + threshold;

    if (key === simKey && sim) { return sim; }

    simKey = key;
    sim = [];

    if (visible.length > 1200) { return null; }

    const docs = relModel(visible.map(function (item) { return { key: item.key, title: item.title, body: item.body, tags: item.tags, excerpt: item.excerpt }; }));
    const best = {};

    for (let i = 0; i < docs.length; i += 1) {
      for (let j = i + 1; j < docs.length; j += 1) {
        const score = relCompare(docs[i], docs[j]).score;

        if (score >= threshold) {
          (best[i] = best[i] || []).push({ to: j, score: score });
          (best[j] = best[j] || []).push({ to: i, score: score });
        }
      }
    }

    const seen = {};

    Object.keys(best).forEach(function (i) {
      best[i].sort(function (x, y) { return y.score - x.score; }).slice(0, 3).forEach(function (hit) {
        const id = Math.min(i, hit.to) + "|" + Math.max(i, hit.to);

        if (!seen[id]) { seen[id] = true; sim.push({ a: visible[i].key, b: visible[hit.to].key, score: hit.score }); }
      });
    });

    return sim;
  }

  function build() {
    const type = $(".gx-type").value;
    const folder = $(".gx-folder").value;
    const tag = $(".gx-tag").value;
    const from = $(".gx-from").value;
    const to = $(".gx-to").value;
    const color = $(".gx-color").value;
    const size = $(".gx-size").value;
    const visible = items.filter(function (item) {
      const day = String(item.date || "").slice(0, 10);

      return (!type || (item.kind === "note" ? "note" : (item.type || "none")) === type) &&
        (!folder || (item.path && item.path[0] === folder) || (folder === "(none)" && !(item.path && item.path.length))) &&
        (!tag || (item.tags || []).some(function (t) { return tagWithin(t, tag); })) &&
        (!from || (day && day >= from)) && (!to || (day && day <= to));
    });
    const byKey = {};
    const nodes = visible.map(function (item) {
      const node = { key: item.key, kind: item.kind === "post" ? "post" : "note", label: item.title, url: item.url, degree: 0, color: graphColorOf(item, color), item: item };

      byKey[item.key] = node;

      return node;
    });
    const edges = [];

    nodes.forEach(function (node) {
      Object.keys(model.out[node.key] || {}).forEach(function (target) {
        if (!byKey[target]) { return; }

        const mutual = model.out[target] && model.out[target][node.key];

        if (mutual && node.key > target) { return; }

        edges.push({ a: node, b: byKey[target], w: mutual ? 0.6 : 0.2 });
        node.degree += 1;
        byKey[target].degree += 1;
      });
    });

    let note = "";

    if ($(".gx-similar").checked) {
      const found = similarEdges(visible, Number($(".gx-threshold").value));

      if (found === null) {
        note = " Similar-wording lines need 1,200 dots or fewer: narrow the filters.";
      } else {
        found.forEach(function (hit) {
          edges.push({ a: byKey[hit.a], b: byKey[hit.b], dashed: true, w: hit.score * 2 });
          byKey[hit.a].degree += 1;
          byKey[hit.b].degree += 1;
        });
      }
    }

    nodes.forEach(function (node) {
      node.size = size === "flat" ? 6 : size === "words" ? 4 + 1.6 * Math.sqrt(Math.min(4000, node.item.words || String(node.item.body || "").split(/\s+/).length) / 40) : 0;
    });

    graph.setData({ nodes: nodes, edges: edges });

    const orphans = nodes.filter(function (n) { return n.degree === 0; }).length;
    const shownCount = $(".gx-orphans").checked ? nodes.length : nodes.length - orphans;

    $(".gx-info").textContent = shownCount + " shown of " + items.length + ", " + edges.length + (edges.length === 1 ? " line" : " lines") + ", " + orphans + " with no connections" + (items.length - nodes.length ? ", " + (items.length - nodes.length) + " filtered out" : "") + "." + note;

    // Legend of the colours in use.
    const counts = {};

    nodes.forEach(function (n) { counts[n.color] = counts[n.color] || { n: 0, label: "" }; counts[n.color].n += 1; counts[n.color].label = counts[n.color].label || (color === "type" ? (n.item.kind === "note" ? "note" : (n.item.type || "unsorted")) : color === "maturity" ? (n.item.maturity || "none") : (n.item.path && n.item.path[0]) || "no folder"); });
    $(".gx-legend").innerHTML = Object.keys(counts).slice(0, 14).map(function (c) { return '<span><i style="background:' + c + '"></i>' + escapeHtml(counts[c].label) + " " + counts[c].n + "</span>"; }).join("");
  }

  function saveAndBuild() {
    graphPrefsLoad({ color: $(".gx-color").value, size: $(".gx-size").value, orphans: $(".gx-orphans").checked, similar: $(".gx-similar").checked, threshold: Number($(".gx-threshold").value) });
    $(".gx-thr").hidden = !$(".gx-similar").checked;
    build();
  }

  Array.prototype.forEach.call(root.querySelectorAll(".gx-type, .gx-folder, .gx-tag, .gx-from, .gx-to, .gx-color, .gx-size, .gx-similar, .gx-threshold"), function (el) {
    el.addEventListener(el.type === "range" ? "change" : "input", saveAndBuild);
  });
  $(".gx-orphans").addEventListener("change", function () { graphPrefsLoad({ orphans: this.checked }); setTimeout(build, 0); });

  root.addEventListener("click", function (event) {
    const button = event.target.closest && event.target.closest("button");

    if (!button) { return; }

    if (button.classList.contains("gx-reset")) {
      Array.prototype.forEach.call(root.querySelectorAll(".gx-type, .gx-folder, .gx-tag, .gx-from, .gx-to, .gx-search"), function (el) { el.value = ""; });
      $(".gx-orphans").checked = true;
      saveAndBuild();
      graph.refit();
    } else if (button.classList.contains("gx-full")) {
      const on = !root.classList.contains("is-full");

      root.classList.toggle("is-full", on);
      document.body.classList.toggle("lg-open", on);
      button.textContent = on ? "exit" : "fullscreen";
      graph.refit();
    } else if (button.classList.contains("gx-phys-btn")) {
      const box = $(".gx-phys");

      box.hidden = !box.hidden;
      button.setAttribute("aria-expanded", String(!box.hidden));
    } else if (button.classList.contains("gx-phys-reset")) {
      const d = { repulsion: 1400, distance: 80, gravity: 0.004 };

      Object.assign(graph.physics, d);
      graphPrefsLoad(d);
      Array.prototype.forEach.call(root.querySelectorAll("[data-phys]"), function (input) { input.value = d[input.dataset.phys]; });
      graph.reheat();
    }
  });

  Array.prototype.forEach.call(root.querySelectorAll("[data-phys]"), function (input) {
    input.addEventListener("input", function () {
      graph.physics[input.dataset.phys] = Number(input.value);
      graphPrefsLoad((function (o) { o[input.dataset.phys] = Number(input.value); return o; })({}));
      graph.reheat();
    });
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && root.classList.contains("is-full")) { $(".gx-full").click(); }
  });

  // Only published posts and notes (drafts and unlisted notes never reach the library).
  libraryLoad().then(function (list) {
    items = list;
    model = libLinkMap(items);

    const types = {};
    const folders = {};
    const tags = {};

    items.forEach(function (item) {
      types[item.kind === "note" ? "note" : (item.type || "none")] = true;
      folders[item.path && item.path.length ? item.path[0] : "(none)"] = true;
      (item.tags || []).forEach(function (t) { tags[t.split("/")[0]] = true; (function (parts) { for (let i = 1; i <= parts.length; i += 1) { tags[parts.slice(0, i).join("/")] = true; } })(t.split("/")); });
    });

    fill($(".gx-type"), Object.keys(types).sort(), "all types");
    fill($(".gx-folder"), Object.keys(folders).sort(), "all folders");
    fill($(".gx-tag"), Object.keys(tags).sort(), "all tags");
    build();
  });
}

function renderProjects() {
  const items = projects.map(function (project) {
    const name = project.url ? linkHtml(project.name, project.url) : escapeHtml(project.name);

    const image = project.image
      ? '<div class="post-cover">' + imageHtml(project.name, project.image) + "</div>"
      : "";

    const tag = project.tag ? '<span class="meta">' + escapeHtml(project.tag) + "</span>" : "";
    const description = project.description ? "<p>" + renderInline(project.description) + "</p>" : "";

    return `
      <li class="post-item proj">
        <div class="proj-head"><h2>${name}</h2>${tag}</div>
        ${description}
        ${image}
      </li>
    `;
  });

  show('<h1 class="view-title">Projects</h1><h2 class="w-label">all projects</h2><ul class="post-list project-list">' + items.join("") + "</ul>");

  setTitle("Projects");
}

// One of the extra pages from content.js.
function renderPage(page) {
  const updated = page.updated ? '<span class="meta">Updated ' + formatDate(page.updated) + "</span>" : "";

  show(`
    <section class="page">
      <h1>${escapeHtml(page.title)}</h1>
      ${updated}
      ${renderMarkdown(page.body || "")}
    </section>
  `);

  setTitle(page.title);
}

/* Photos page and its viewer */

let lightboxIndex = 0;
let lightboxItems = [];
let lightboxBase = "";      // "photos" when the open picture has its own web address
let lightboxPushed = false; // true when opening it added a step to the browser history

// Every photo gets a short, steady address like #/photos/1k3f9a. It comes from the picture's
// link, so it doesn't change when you add or reorder photos. Give a photo an "id" in content.js
// if you'd rather choose the address yourself.
function photoKeys() {
  const used = {};

  return photoList().map(function (photo) {
    let key = "";

    if (photo.id) {
      key = String(photo.id).trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
    }

    if (!key) {
      let hash = 5381;
      const text = String(photo.url);

      for (let i = 0; i < text.length; i++) {
        hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
      }

      key = hash.toString(36);
    }

    // Two photos should never share an address.
    const base = key;
    let number = 2;

    while (used[key]) {
      key = base + "-" + number;
      number += 1;
    }

    used[key] = true;

    return key;
  });
}

function photoHash(index) {
  return "#/photos/" + encodeURIComponent(photoKeys()[index]);
}

function ensureLightbox() {
  let box = document.getElementById("lightbox");

  if (box) {
    return box;
  }

  document.body.insertAdjacentHTML("beforeend", `
    <div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Photo viewer" hidden>
      <button type="button" class="lightbox-close" data-close>Close</button>
      <button type="button" class="lightbox-share" data-share hidden>Share</button>
      <button type="button" class="lightbox-step prev" data-step="-1" aria-label="Previous photo">Prev</button>

      <figure class="lightbox-figure">
        <img id="lightbox-image" alt="">
        <figcaption id="lightbox-caption"></figcaption>
      </figure>

      <button type="button" class="lightbox-step next" data-step="1" aria-label="Next photo">Next</button>
    </div>
  `);

  box = document.getElementById("lightbox");

  box.addEventListener("click", function (event) {
    if (event.target === box || event.target.hasAttribute("data-close")) {
      dismissLightbox();
    } else if (event.target.hasAttribute("data-share")) {
      shareLightboxPhoto(event.target);
    } else if (event.target.dataset.step) {
      stepLightbox(Number(event.target.dataset.step));
    }
  });

  return box;
}

function showLightboxPhoto() {
  const photo = lightboxItems[lightboxIndex];
  const image = document.getElementById("lightbox-image");
  const caption = document.getElementById("lightbox-caption");

  const text = [photo.caption, formatDate(photo.date)].filter(Boolean).join(" · ");
  const label = /instagram\.com/i.test(photo.link || "") ? "View on Instagram" : "Open link";
  const link = photo.link ? linkHtml(label, photo.link) : "";

  image.src = safeUrl(photo.url);
  image.alt = photo.caption || "";
  caption.innerHTML = escapeHtml(text) + (text && link ? " · " : "") + link;

  // Only pictures with their own address can be shared.
  const share = document.querySelector("#lightbox [data-share]");

  share.hidden = lightboxBase !== "photos";
  share.textContent = "Share";
}

function openLightbox(index, items, base) {
  const box = ensureLightbox();

  lightboxItems = items || photoList();
  lightboxIndex = index;
  lightboxBase = base || "";
  showLightboxPhoto();

  box.hidden = false;
  document.body.classList.add("lightbox-open");
  box.querySelector(".lightbox-close").focus();
}

function closeLightbox() {
  const box = document.getElementById("lightbox");

  if (box) {
    box.hidden = true;
  }

  document.body.classList.remove("lightbox-open");
  lightboxPushed = false;
}

// Closing by hand (button, backdrop, Esc) also puts the address back to the photo grid.
function dismissLightbox() {
  const box = document.getElementById("lightbox");

  if (box && !box.hidden && lightboxBase === "photos") {
    if (lightboxPushed) {
      // Opening the photo added a step to the history, so go back over it. The router closes the viewer.
      lightboxPushed = false;
      history.back();
      return;
    }

    const home = lightboxItems[lightboxIndex] ? albumOfIndex(lightboxItems[lightboxIndex]._i) : null;

    history.replaceState(null, "", home ? albumHash(home.key) : "#/photos");
  }

  closeLightbox();
}

function stepLightbox(step) {
  const total = lightboxItems.length;

  lightboxIndex = (lightboxIndex + step + total) % total;
  showLightboxPhoto();

  if (lightboxBase === "photos") {
    history.replaceState(null, "", photoHash(lightboxItems[lightboxIndex]._i));
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    // Older browsers, or a page that isn't secure: fall back to a hidden text box.
  }

  const area = document.createElement("textarea");
  let copied = false;

  area.value = text;
  area.setAttribute("readonly", "");
  area.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
  document.body.appendChild(area);
  area.select();

  try {
    copied = document.execCommand("copy");
  } catch (error) {
    copied = false;
  }

  area.remove();

  return copied;
}

// Share sheet on phones, copied link on computers.
async function shareLightboxPhoto(button) {
  const photo = lightboxItems[lightboxIndex];
  const url = window.location.href.split("#")[0] + photoHash(photo._i);
  const title = (photo.caption || "Photo") + " | " + siteName;

  if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
    try {
      await navigator.share({ title: title, url: url });
      return;
    } catch (error) {
      if (error && error.name === "AbortError") {
        return;
      }
    }
  }

  const copied = await copyText(url);

  if (!copied) {
    window.prompt("Copy this link", url);
    return;
  }

  button.textContent = "Link copied";

  setTimeout(function () {
    if (button.textContent === "Link copied") {
      button.textContent = "Share";
    }
  }, 1800);
}

// Called by the router when the address is #/photos/<id>.
function openPhotoFromHash(raw) {
  if (!raw) {
    return;
  }

  let id = raw;

  try {
    id = decodeURIComponent(raw);
  } catch (error) {
    // A broken address just won't match any photo.
  }

  const index = photoKeys().indexOf(id);

  if (index === -1) {
    history.replaceState(null, "", "#/photos");
    return;
  }

  const album = albumOfIndex(index);
  const items = album ? album.photos : photoList().map(function (p, n) { return Object.assign({}, p, { _i: n }); });

  openLightbox(Math.max(0, items.map(function (p) { return p._i; }).indexOf(index)), items, "photos");
}

function openPhotoFromGrid(index) {
  history.pushState(null, "", photoHash(index));

  const album = albumOfIndex(index);
  const items = album.photos;

  openLightbox(items.map(function (p) { return p._i; }).indexOf(index), items, "photos");
  lightboxPushed = true;
}

document.addEventListener("keydown", function (event) {
  const box = document.getElementById("lightbox");

  if (!box || box.hidden) {
    return;
  }

  if (event.key === "Escape") {
    dismissLightbox();
  } else if (event.key === "ArrowLeft") {
    stepLightbox(-1);
  } else if (event.key === "ArrowRight") {
    stepLightbox(1);
  }
});

/* Albums. A picture belongs to the album named in its "album" field in content.js. Pictures that add
   themselves are sorted by their folder: images/12/2026/<post name>/x.jpg is the album "<post name>". */
const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function prettyAlbumName(text) {
  const clean = String(text || "").replace(/[-_]+/g, " ").trim();

  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : "Other";
}

// Older uploads only recorded the month. Preserve the original associations
// from the post pages even if another post later embeds the same URL.
const legacyAlbumOwners = new Map([
  ...["02","03","05","07","09","10","13","15","17"].map(n =>
    ["2026-12/p10200" + n + ".jpg", "doomsday-damnday"]),
  ["2026-12/image-mx9zo5jj.png", "radiohead-and-cigarettes"],
  ["2026-12/image-mxj3i1kt.png", "yasb-config-updated"],
  ["2026-12/screenshot-2026-12-11-194957.png", "yasb-config-updated"]
]);

function albumTitles() {
  const titles = new Map([["yasb-config-updated", "yasb config - updated"]]);
  for (const post of livePosts()) {
    if (post.title && post.slug) titles.set(post.slug, post.title);
  }
  return titles;
}

function photoAlbumOf(photo, titles = albumTitles()) {
  if (photo.album) {
    const title = String(photo.album).trim();

    return { key: slugify(title) || "other", title: title, sub: "" };
  }

  let dir = "";
  let relative = "";
  try {
    const path = "/" + decodeURIComponent(new URL(photo.url, document.baseURI).pathname).replace(/^\/+/, "");
    const folder = autoPhotoSettings()?.folder || "images";
    const at = path.indexOf("/" + folder + "/");
    if (at !== -1) {
      relative = path.slice(at + folder.length + 2);
      dir = relative.split("/").slice(0, -1).join("/");
    }
  } catch (error) {
    return { key: "other", title: "Other", sub: "" };
  }

  const current = dir.match(/^(\d{2})\/(\d{4})(?:\/(.+))?$/);
  const old = dir.match(/^(\d{4})-(\d{2})(?:\/(.+))?$/);
  if (current || old) {
    const owner = (current || old)[3] || legacyAlbumOwners.get(relative);
    if (!owner || owner === "no-post") return { key: "other", title: "Other", sub: "" };
    const key = slugify(owner) || "other";
    const month = current ? current[1] : old[2];
    const year = current ? current[2] : old[1];
    return { key, title: titles.get(key) || prettyAlbumName(owner.split("/").pop()),
      sub: MONTH_NAMES[Number(month) - 1] + " " + year };
  }

  if (dir) {
    return { key: slugify(dir) || "other", title: prettyAlbumName(dir.split("/").pop()), sub: "" };
  }

  return { key: "other", title: "Other", sub: "" };
}

// All albums, in the order their first picture appears (newest first), "Other" last.
function photoAlbums() {
  const titles = albumTitles();
  const byKey = Object.create(null);
  const order = [];

  photoList().forEach(function (photo, index) {
    const info = photoAlbumOf(photo, titles);

    if (!byKey[info.key]) {
      byKey[info.key] = { key: info.key, title: info.title, sub: info.sub, photos: [] };
      order.push(info.key);
    }

    byKey[info.key].photos.push(Object.assign({}, photo, { _i: index }));
  });

  return order.map(function (key) { return byKey[key]; }).sort(function (a, b) {
    return (a.key === "other") - (b.key === "other");
  });
}

function albumHash(key) {
  return "#/photos/album/" + encodeURIComponent(key);
}

function albumOfIndex(index) {
  return photoAlbums().filter(function (album) {
    return album.photos.some(function (photo) { return photo._i === index; });
  })[0] || null;
}

function renderPhotos(albumKey) {
  const albums = photoAlbums();
  const album = albumKey ? albums.filter(function (a) { return a.key === albumKey; })[0] : null;

  if (album) {
    const figures = album.photos.map(function (photo, position) {
      return (
        '<figure class="photo">' +
          '<a href="' + photoHash(photo._i) + '" data-index="' + photo._i + '" aria-label="Open photo ' + (position + 1) + '">' +
            imageHtml(photo.caption || "", photo.url) +
          "</a>" +
        "</figure>"
      );
    });

    show(
      '<p class="phalbum-back"><a href="#/photos">&larr; all albums</a></p>' +
      '<h1 class="view-title">' + escapeHtml(album.title) + "</h1>" +
      '<p class="phalbum-sub">' + escapeHtml([album.sub, album.photos.length + (album.photos.length === 1 ? " photo" : " photos")].filter(Boolean).join(" · ")) + "</p>" +
      '<div class="photo-grid" id="photo-grid" data-album="' + escapeHtml(album.key) + '">' + figures.join("") + "</div>", "wide");

    document.getElementById("photo-grid").addEventListener("click", function (event) {
      const link = event.target.closest("a");

      // A click with Ctrl, Cmd or Shift is left alone, so "open in a new tab" still works.
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }

      event.preventDefault();
      openPhotoFromGrid(Number(link.dataset.index));
    });

    setTitle(album.title + " | Photos");
    return;
  }

  const cards = albums.map(function (a) {
    const cover = a.photos[0];
    const stack = a.photos.slice(1, 3).map(function (photo, n) {
      return '<span class="phalbum-peek p' + (n + 1) + '"><img src="' + escapeHtml(safeUrl(photo.url)) + '" alt="" loading="lazy"></span>';
    }).join("");

    return (
      '<li class="phalbum"><a href="' + albumHash(a.key) + '">' +
        '<span class="phalbum-cover">' + stack + '<img src="' + escapeHtml(safeUrl(cover.url)) + '" alt="' + escapeHtml(cover.caption || a.title) + '" loading="lazy"></span>' +
        '<span class="phalbum-title">' + escapeHtml(a.title) + "</span>" +
        '<span class="phalbum-meta">' + escapeHtml([a.sub, a.photos.length + (a.photos.length === 1 ? " photo" : " photos")].filter(Boolean).join(" · ")) + "</span>" +
      "</a></li>"
    );
  });

  show('<h1 class="view-title">Photos</h1><ul class="phalbum-grid" id="photo-albums" data-album="">' + cards.join("") + "</ul>", "wide");
  setTitle("Photos");
}


/* Lists (wishlist, books, music and so on) */

function listPage(slug) {
  return listPages().find(function (list) {
    return list.slug === slug;
  });
}

function renderList(list) {
  // Wishlist, books and gears have their own layouts (see pages.js).
  const layout = typeof listLayouts === "undefined"
    ? null
    : listLayouts[String(list.type || list.slug || "").toLowerCase()];

  if (layout) {
    layout(list);
    setTitle(list.title);
    return;
  }

  const intro = list.intro ? '<div class="list-intro">' + renderMarkdown(list.intro) + "</div>" : "";

  const items = (list.items || []).map(function (item) {
    const name = item.url ? linkHtml(item.title, item.url) : escapeHtml(item.title);
    const note = item.note ? "<p>" + renderInline(item.note) + "</p>" : "";
    const label = [item.tag, formatDate(item.date)].filter(Boolean).join(" · ");

    const image = item.image
      ? '<div class="list-image">' + imageHtml(item.title, item.image) + "</div>"
      : "";

    return `
      <li class="list-item">
        ${image}
        <div class="list-body">
          <h2>${name}</h2>
          ${note}
        </div>
        ${label ? '<span class="meta list-label">' + escapeHtml(label) + "</span>" : ""}
      </li>
    `;
  });

  show(`
    <h1 class="view-title">${escapeHtml(list.title)}</h1>
    ${intro}
    <ul class="list-items">${items.join("")}</ul>
  `);

  setTitle(list.title);
}


/* Music page (needs the ListenBrainz username from content.js) */

// ListenBrainz works out its statistics by week, month, year and all time.
const MUSIC_PERIODS = [
  { value: "this_week", label: "This week" },
  { value: "this_month", label: "This month" },
  { value: "this_year", label: "This year" },
  { value: "all_time", label: "All time" }
];

let musicTimer = null;

function stopMusic() {
  clearInterval(musicTimer);
  musicTimer = null;
}

function nowPlayingHtml(track) {
  const label = track.playing
    ? '<span class="eq" aria-hidden="true"><i></i><i></i><i></i></span>Now playing'
    : "Last played" + (track.time ? " " + escapeHtml(timeAgo(track.time)) : "");

  const meta = [track.artist, track.album].filter(Boolean).map(escapeHtml).join(" · ");

  const cover = track.image
    ? '<div class="np-cover">' + imageHtml(track.title, track.image) + "</div>"
    : '<div class="np-cover is-empty">' + escapeHtml(track.title.slice(0, 2)) + "</div>";

  return `
    ${cover}
    <div class="np-text">
      <span class="np-label">${label}</span>
      <span class="np-title">${linkHtml(track.title, track.url)}</span>
      <span class="np-meta">${meta}</span>
    </div>
  `;
}

// The tracks after the first one (the first is shown above as now playing or last played).
function recentHtml(tracks) {
  return tracks.slice(1, 9).map(function (track) {
    const artist = track.artist ? ' <span class="recent-artist">' + escapeHtml(track.artist) + "</span>" : "";
    const when = track.time ? '<span class="meta">' + escapeHtml(timeAgo(track.time)) + "</span>" : "";

    return `
      <li class="recent-item">
        <span class="recent-main">${linkHtml(track.title, track.url)}${artist}</span>
        ${when}
      </li>
    `;
  }).join("");
}

function albumHtml(release) {
  const name = release.release_name || "Unknown album";
  const link = release.release_mbid ? "https://musicbrainz.org/release/" + release.release_mbid : listenbrainzProfile();
  const image = listenbrainzCover(release);

  const cover = image
    ? imageHtml(name, image)
    : '<span class="album-empty">' + escapeHtml(name.slice(0, 2)) + "</span>";

  return (
    '<a class="album" href="' + escapeHtml(safeUrl(link)) + '" target="_blank" rel="noopener noreferrer">' +
      cover +
      '<span class="album-name">' + escapeHtml(name) + "</span>" +
      '<span class="album-artist">' + escapeHtml(release.artist_name || "") + "</span>" +
    "</a>"
  );
}

function artistHtml(artist) {
  const plays = Number(artist.listen_count) || 0;
  const name = artist.artist_name || "Unknown artist";
  const label = artist.artist_mbid ? linkHtml(name, "https://musicbrainz.org/artist/" + artist.artist_mbid) : escapeHtml(name);

  return `
    <li class="recent-item">
      <span class="recent-main">${label}</span>
      <span class="meta">${plays} ${plays === 1 ? "play" : "plays"}</span>
    </li>
  `;
}

function renderMusic() {
  const settings = musicSettings();
  const page = customPage(settings.page);
  const heading = page ? page.title : "Music";
  const intro = page && page.body ? '<div class="list-intro">' + renderMarkdown(page.body) + "</div>" : "";
  const profile = listenbrainzProfile();

  const periodButtons = MUSIC_PERIODS.map(function (period) {
    const active = period.value === "this_month" ? ' class="is-active"' : "";

    return '<button type="button" data-period="' + period.value + '"' + active + ">" + period.label + "</button>";
  }).join("");

  show(`
    <h1 class="view-title">${escapeHtml(heading)}</h1>
    ${intro}

    <section class="music">
      <div class="now-playing" id="m-now">Loading…</div>

      <h2 class="music-heading">Recently played</h2>
      <ul class="recent-list" id="m-recent"></ul>

      <div class="music-top">
        <h2 class="music-heading">Top albums</h2>
        <div class="period" id="m-period">${periodButtons}</div>
      </div>
      <div class="album-grid" id="m-albums"></div>

      <h2 class="music-heading">Top artists</h2>
      <ul class="recent-list" id="m-artists"></ul>

      <p class="music-credit">Listening data from <a href="${profile}" target="_blank" rel="noopener noreferrer">ListenBrainz</a></p>
    </section>
  `);

  const now = document.getElementById("m-now");
  const recent = document.getElementById("m-recent");
  const period = document.getElementById("m-period");
  const albums = document.getElementById("m-albums");
  const artists = document.getElementById("m-artists");

  // If a cover can't load, show the first letters of the title instead.
  document.querySelector(".music").addEventListener("error", function (event) {
    const image = event.target;

    if (image.tagName !== "IMG") {
      return;
    }

    const cover = image.closest(".np-cover");
    const album = image.closest(".album");
    const label = album ? (album.querySelector(".album-name") || {}).textContent || "" : (document.querySelector(".np-title") || {}).textContent || "";

    if (cover) {
      cover.classList.add("is-empty");
      cover.textContent = label.slice(0, 2);
    } else if (album) {
      image.outerHTML = '<span class="album-empty">' + escapeHtml(label.slice(0, 2)) + "</span>";
    }
  }, true);

  let topRequest = 0;

  async function loadListening() {
    try {
      const tracks = await recentTracks(10);

      if (tracks.length === 0) {
        now.textContent = "Nothing played yet.";
        recent.innerHTML = "";
        return;
      }

      now.innerHTML = nowPlayingHtml(tracks[0]);
      recent.innerHTML = recentHtml(tracks);
    } catch (error) {
      now.textContent = "Couldn't reach ListenBrainz. Check the username in content.js. Your ListenBrainz profile must be public.";
    }
  }

  async function loadTop(value) {
    const request = ++topRequest;

    albums.innerHTML = "";
    artists.innerHTML = "";

    try {
      const answers = await Promise.all([
        listenbrainz("/stats/user/{user}/releases", { range: value, count: 9 }),
        listenbrainz("/stats/user/{user}/artists", { range: value, count: 8 })
      ]);

      // A newer choice was made while waiting, so this answer is out of date.
      if (request !== topRequest) {
        return;
      }

      const albumList = answers[0] && answers[0].payload ? answers[0].payload.releases || [] : [];
      const artistList = answers[1] && answers[1].payload ? answers[1].payload.artists || [] : [];
      const empty = '<p class="not-found">Nothing here yet. ListenBrainz fills these in once it has worked out your listens.</p>';

      albums.innerHTML = albumList.length > 0 ? albumList.map(albumHtml).join("") : empty;
      artists.innerHTML = artistList.length > 0 ? artistList.map(artistHtml).join("") : empty;
    } catch (error) {
      albums.innerHTML = '<p class="not-found">Couldn\'t load this right now.</p>';
    }
  }

  period.addEventListener("click", function (event) {
    const value = event.target.dataset.period;

    if (!value) {
      return;
    }

    period.querySelectorAll("button").forEach(function (button) {
      button.classList.toggle("is-active", button === event.target);
    });

    loadTop(value);
  });

  loadListening();
  loadTop("this_month");

  // Refreshes now playing every 30 seconds while the page is open.
  stopMusic();
  musicTimer = setInterval(function () {
    if (!document.hidden) {
      loadListening();
    }
  }, 30000);

  setTitle(heading);
}

function renderNotFound() {
  show(notFoundHtml());

  setTitle("Not found");
}


/* ==========================================================================
   Editor (index.html#/write)
   Write, edit and delete posts. Then either publish straight to your site
   (needs the publishing settings) or download a zip and upload it yourself.
   ========================================================================== */

// A short random name that stays with a post for good, so a draft backed up from one
// device finds the same post on another.
function newUid() {
  return "d-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function blankPost() {
  return { uid: newUid(), edited: new Date().toISOString(), slug: "", linkName: "", title: "", date: "", time: "", cover: "", excerpt: "", tags: "", aliases: "", category: "", folder: "", type: "", maturity: "", updated: "", template: "", props: {}, theme: null, draft: false, body: "", dirty: true };
}

// A published post (as written in posts.js) as the editor holds it.
function liveItem(post) {
  const item = {
    uid: post.slug || newUid(),
    edited: "",
    slug: post.slug || "",
    title: post.title || "",
    date: post.date || "",
    time: post.time || "",
    cover: post.cover || "",
    excerpt: post.excerpt || "",
    tags: tagList(post).join(", "),
    aliases: noteList(post.aliases).join(", "),
    category: post.category || "",
    folder: post.folder || "",
    type: post.type || "",
    maturity: post.maturity || "",
    updated: post.updated || "",
    template: post.template || "",
    props: post.props || {},
    theme: post.theme || null,
    draft: false,
    body: (post.body || "").trim(),
    dirty: false,
    live: true
  };

  item.base = postPrint(item);
  return item;
}

function freshState() {
  return { deleted: [], posts: posts.map(liveItem) };
}

// A short fingerprint of everything about a post that goes into posts.js.
function postPrint(item) {
  const text = buildPostCode(Object.assign({}, item, { body: String(item.body || "").trim() }));
  let hash = 0x811c9dc5;

  for (let i = 0; i < text.length; i++) { hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193) >>> 0; }

  return hash.toString(16) + "-" + text.length;
}

// Brings in what changed somewhere else (Obsidian, another computer) since this browser loaded it,
// so publishing from here doesn't undo it. "base" is how a post looked the last time the two matched.
// Posts changed in both places are returned, and nothing is decided for them.
function refreshFromLive(state, remoteText) {
  const remote = (new Function(remoteText + "\n;return posts;"))().map(liveItem);
  const there = {};
  const conflicts = [];

  remote.forEach(function (post) {
    there[post.slug] = true;

    const now = post.base;

    if (state.deleted.indexOf(post.slug) !== -1) {
      // Deleted here: only go ahead quietly if it is still as it was when you deleted it.
      if ((state.deletedBase || {})[post.slug] !== now) { conflicts.push({ item: { title: post.title, slug: post.slug }, now: now, gone: true }); }

      return;
    }
    const item = state.posts.filter(function (entry) { return entry.slug === post.slug; })[0];

    if (!item) {
      state.posts.push(Object.assign(post, { base: now }));
      return;
    }

    const mine = postPrint(item);

    if (mine === now) {
      item.base = now;
      item.live = true;
      if (!item.draft) { item.dirty = false; }
    } else if (item.base !== now) {
      if (!item.draft && (item.base ? item.base === mine : !item.dirty)) {
        Object.assign(item, post, { uid: item.uid, base: now });
      } else {
        conflicts.push({ item: item, now: now });
      }
    }
  });

  state.posts = state.posts.filter(function (item) {
    if (!item.slug || there[item.slug] || item.draft || !(item.base || item.live)) { return true; }

    // Taken off the site elsewhere. Keep it only if it was also being edited here.
    if (item.base ? item.base === postPrint(item) : !item.dirty) { return false; }

    conflicts.push({ item: item, now: "" });
    return true;
  });

  return conflicts;
}

// Keeps how the post looked when you removed it, so a change made elsewhere since then is noticed.
function rememberDeleted(store, post) {
  store.deleted.push(post.slug);
  store.deletedBase = store.deletedBase || {};
  store.deletedBase[post.slug] = post.base || (post.dirty ? "" : postPrint(post));
}

function loadState() {
  const saved = readStorage(STATE_KEY);

  if (saved && Array.isArray(saved.posts) && saved.posts.length > 0) {
    saved.posts.forEach(function (post) {
      post.uid = post.uid || post.slug || newUid();
      post.edited = post.edited || "";
    });

    return { posts: saved.posts, deleted: saved.deleted || [], deletedBase: saved.deletedBase || {} };
  }

  return freshState();
}

function postLabel(post) {
  const name = (post.title.trim() || "Untitled") + (post.draft ? " [draft]" : isScheduled(post) ? " [scheduled]" : "");

  return post.date ? name + " (" + post.date + ")" : name;
}

function insertText(textarea, text) {
  textarea.setRangeText(text, textarea.selectionStart, textarea.selectionEnd, "end");
  textarea.focus();
}

// Set by the editor while it is open. Sends a waiting draft backup right away.
let editorBackupNow = null;

document.addEventListener("visibilitychange", function () {
  if (document.hidden && editorBackupNow) {
    editorBackupNow();
  }
});


/* ==========================================================================
   Editor login. The password is never stored: content.js keeps only a salted hash,
   and the sign-in is remembered for this browser tab (or this device, if asked).
   ========================================================================== */

const EDITOR_AUTH_KEY = "editorSignedIn";

function editorLoginConfig() {
  return typeof editorLogin !== "undefined" && editorLogin && editorLogin.hash && editorLogin.salt ? editorLogin : null;
}

function editorSignedIn() {
  const config = editorLoginConfig();

  if (!config) {
    return true;
  }

  try {
    return sessionStorage.getItem(EDITOR_AUTH_KEY) === config.hash || localStorage.getItem(EDITOR_AUTH_KEY) === config.hash;
  } catch (error) {
    return false;
  }
}

function editorSignOut() {
  try {
    sessionStorage.removeItem(EDITOR_AUTH_KEY);
    localStorage.removeItem(EDITOR_AUTH_KEY);
  } catch (error) {}
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);

  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }

  return bytes;
}

async function editorHash(user, password, config) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(user.trim() + "\n" + password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: hexToBytes(config.salt), iterations: config.iterations || 200000, hash: "SHA-256" }, key, 256);

  return Array.prototype.map.call(new Uint8Array(bits), function (byte) { return byte.toString(16).padStart(2, "0"); }).join("");
}

function renderEditorGate() {
  const config = editorLoginConfig();

  if (!config || editorSignedIn()) {
    renderEditor();
    return;
  }

  show(`
    <section class="editor-login editor">
      <h1>Editor</h1>
      <form id="login-form" autocomplete="on">
        <label>Username <input id="login-user" type="text" autocomplete="username" required></label>
        <label>Password <input id="login-pass" type="password" autocomplete="current-password" required></label>
        <label class="check"><input id="login-keep" type="checkbox"> Keep me signed in on this device</label>
        <button type="submit" class="primary">Sign in</button>
        <p id="login-note" class="status" role="status"></p>
      </form>
    </section>
  `);
  setTitle("Editor");

  const form = document.getElementById("login-form");
  const note = document.getElementById("login-note");

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    note.textContent = "Checking…";

    try {
      const attempt = await editorHash(document.getElementById("login-user").value, document.getElementById("login-pass").value, config);

      if (attempt !== config.hash) {
        note.textContent = "That username or password is not right.";
        return;
      }

      try {
        (document.getElementById("login-keep").checked ? localStorage : sessionStorage).setItem(EDITOR_AUTH_KEY, config.hash);
      } catch (error) {}

      renderEditor();
    } catch (error) {
      note.textContent = "Sign-in needs a secure page (https) and a recent browser.";
    }
  });

  document.getElementById("login-user").focus();
}


/* ==========================================================================
   Analytics tab: visit counts from GoatCounter's public counters (no key needed).
   Needs "Allow adding visitor counts on your website" turned on in GoatCounter's settings.
   ========================================================================== */

function isoDay(date) {
  return date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") + "-" + String(date.getDate()).padStart(2, "0");
}

async function goatCount(code, path, range) {
  const query = range ? "?start=" + range.start + "&end=" + range.end : "";

  try {
    const response = await fetch("https://" + code + ".goatcounter.com/counter/" + encodeURIComponent(path) + ".json" + query, { headers: { "Accept": "application/json" } });

    if (response.status === 404) {
      return 0;
    }

    if (!response.ok) {
      return null;
    }

    const data = await response.json();

    return Number(String(data.count || "0").replace(/[^0-9]/g, ""));
  } catch (error) {
    return null;
  }
}

async function loadEditorStats(box, editorPosts) {
  const code = analyticsCode();

  if (!code) {
    box.innerHTML = '<p class="hint">Visit counts are off. Put your GoatCounter code in "analytics" in content.js.</p>';
    return;
  }

  const dashboard = "https://" + code + ".goatcounter.com/";
  const today = new Date();
  const ago = function (days) { const d = new Date(today); d.setDate(d.getDate() - days); return isoDay(d); };
  const periods = [
    { label: "Today", range: { start: isoDay(today), end: isoDay(today) } },
    { label: "Last 7 days", range: { start: ago(6), end: isoDay(today) } },
    { label: "Last 30 days", range: { start: ago(29), end: isoDay(today) } },
    { label: "All time", range: null }
  ];

  box.innerHTML = '<p class="hint">Loading visit counts…</p>';

  const totals = await Promise.all(periods.map(function (period) { return goatCount(code, "TOTAL", period.range); }));

  if (totals.every(function (value) { return value === null; })) {
    box.innerHTML = '<p class="hint">Could not read the counters. In GoatCounter open <strong>Settings &gt; Site</strong> and turn on <strong>Allow adding visitor counts on your website</strong>, then reopen this tab.</p>' +
      '<p><a href="' + dashboard + '" target="_blank" rel="noopener noreferrer">Open the full GoatCounter dashboard</a></p>';
    return;
  }

  const cards = periods.map(function (period, index) {
    return '<div class="stat-card"><span class="stat-number">' + (totals[index] === null ? "–" : totals[index].toLocaleString("en-IN")) + '</span><span class="stat-label">' + escapeHtml(period.label) + "</span></div>";
  }).join("");

  const published = (editorPosts || []).filter(function (post) { return post.slug && isUsed(post) && !post.draft; });

  box.innerHTML = '<div class="stat-cards">' + cards + "</div>" +
    '<h2 class="stat-title">Posts</h2><div id="stat-posts"><p class="hint">Counting each post…</p></div>' +
    '<p class="hint">Views are page loads counted by <a href="' + dashboard + '" target="_blank" rel="noopener noreferrer">GoatCounter</a>. Referrers, countries and devices are on the full dashboard.</p>';

  const month = periods[2].range;
  const rows = await Promise.all(published.map(async function (post) {
    const path = "/posts/" + post.slug + ".html";
    const counts = await Promise.all([goatCount(code, path, null), goatCount(code, path, month)]);

    return { post: post, all: counts[0], month: counts[1] };
  }));

  rows.sort(function (a, b) { return (b.all || 0) - (a.all || 0); });

  const table = rows.length === 0
    ? '<p class="hint">No published posts yet.</p>'
    : '<table class="stat-table"><thead><tr><th>Post</th><th>30 days</th><th>All time</th></tr></thead><tbody>' +
      rows.map(function (row) {
        return "<tr><td>" + escapeHtml(row.post.title || row.post.slug) + "</td><td>" + (row.month === null ? "–" : row.month) + "</td><td>" + (row.all === null ? "–" : row.all) + "</td></tr>";
      }).join("") + "</tbody></table>";

  const target = document.getElementById("stat-posts");

  if (target) {
    target.innerHTML = table;
  }
}

/* ==========================================================================
   Notes (notes.jeffnet.blog) inside the editor. Same token as the blog, another repository.
   Each note is one file, n/<link name>.md, in the notes repository.
   ========================================================================== */

let editorNotes = [];
let editorNotesLoaded = false;

// The notes repository (the "notesRepo" line in content.js), with the same token as the blog.
function notesSettings() {
  const base = loadGithub();
  const wanted = typeof notesRepo === "string" && notesRepo.trim() ? notesRepo.trim() : (base.owner ? base.owner + "/notes" : "");
  const parts = wanted.split("/");

  return Object.assign({}, base, { owner: parts[0] || "", repo: parts[1] || "", branch: "main", folder: "" });
}

function notesReady() {
  return githubReady(notesSettings());
}

// "a, b", "[a, b]" or "#a #b" become a clean list.
function noteList(value) {
  return (Array.isArray(value) ? value : String(value || "").replace(/^\[|\]$/g, "").split(/[,\n]/)).map(function (item) { return String(item).trim().replace(/^["']|["']$/g, "").replace(/^#/, "").trim(); }).filter(Boolean);
}

// Front matter keys the editors manage themselves. Every other key is kept as a custom property ("props").
const NOTE_KNOWN_KEYS = ["title", "date", "updated", "tags", "aliases", "folder", "time", "maturity", "type", "cover", "excerpt", "template", "category", "theme"];

function yamlScalar(raw) {
  const text = String(raw).trim();

  if (/^".*"$/.test(text)) { try { return JSON.parse(text); } catch (error) { return text.slice(1, -1); } }
  if (/^'.*'$/.test(text)) { return text.slice(1, -1).replace(/''/g, "'"); }
  if (/^(true|false)$/i.test(text)) { return text.toLowerCase() === "true"; }
  if (/^-?\d+(\.\d+)?$/.test(text)) { return Number(text); }

  return text;
}

function yamlFlow(raw) {
  const inner = String(raw).trim().replace(/^\[|\]$/g, "");
  const out = [];
  let cur = "";
  let quote = "";

  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];

    if (quote) { cur += ch; if (ch === quote && inner[i - 1] !== "\\") { quote = ""; } } else if (ch === '"' || ch === "'") { quote = ch; cur += ch; } else if (ch === ",") { out.push(cur); cur = ""; } else { cur += ch; }
  }

  if (cur.trim()) { out.push(cur); }

  return out.map(function (item) { return String(yamlScalar(item)); }).filter(function (item) { return item !== ""; });
}

function yamlEmit(key, value) {
  if (Array.isArray(value)) { return key + ": [" + value.map(function (item) { return JSON.stringify(String(item)); }).join(", ") + "]"; }
  if (typeof value === "boolean" || typeof value === "number") { return key + ": " + value; }

  const text = String(value);

  return key + ": " + (/^\d{4}-\d{2}-\d{2}$/.test(text) ? text : JSON.stringify(text));
}

function noteParse(text) {
  const meta = {};
  const props = {};
  const raws = {};
  let body = String(text).replace(/\r\n?/g, "\n");
  const head = body.match(/^---\n([\s\S]*?)\n---\n?/);

  if (head) {
    const rows = head[1].split("\n");

    for (let i = 0; i < rows.length; i += 1) {
      const pair = rows[i].match(/^([A-Za-z_][\w-]*):\s*(.*)$/);

      if (!pair) { continue; }

      // Lines that belong to this key: indented lines, or a block list written at the left edge.
      const block = [];

      while (i + 1 < rows.length && (/^\s+\S/.test(rows[i + 1]) || /^-\s/.test(rows[i + 1]))) { block.push(rows[i + 1]); i += 1; }

      const key = pair[1];
      const rest = pair[2];
      let value;

      if (rest && !/^[|>][+-]?$/.test(rest.trim())) {
        value = /^\[.*\]$/.test(rest.trim()) ? yamlFlow(rest) : yamlScalar(rest);
      } else if (block.length && block.every(function (line) { return /^\s*-\s/.test(line); })) {
        value = block.map(function (line) { return String(yamlScalar(line.replace(/^\s*-\s+/, ""))); });
      } else if (!rest && !block.length) {
        value = "";
      } else {
        raws[key] = [rows[i - block.length]].concat(block).join("\n");
        value = { raw: true };
      }

      if (NOTE_KNOWN_KEYS.indexOf(key) !== -1) {
        meta[key] = Array.isArray(value) ? value : (value && value.raw ? "" : (typeof value === "string" ? value : String(value)));
      } else {
        props[key] = value;
      }
    }

    body = body.slice(head[0].length);
  }

  return { meta: meta, props: props, raws: raws, body: body.replace(/^\n/, "") };
}

function noteSerialize(note) {
  const head = ["title: " + JSON.stringify(note.title || "Untitled"), "date: " + note.date];

  if (note.updated && note.updated !== note.date) { head.push("updated: " + note.updated); }
  if (noteList(note.tags).length) { head.push("tags: [" + noteList(note.tags).map(function (tag) { return JSON.stringify(tag); }).join(", ") + "]"); }
  if (noteList(note.aliases).length) { head.push("aliases: [" + noteList(note.aliases).map(function (tag) { return JSON.stringify(tag); }).join(", ") + "]"); }
  if (note.folder) { head.push("folder: " + JSON.stringify(note.folder)); }
  if (note.time) { head.push('time: "' + note.time + '"'); }
  if (note.maturity) { head.push("maturity: " + JSON.stringify(note.maturity)); }
  if (note.type) { head.push("type: " + JSON.stringify(note.type)); }
  if (note.cover) { head.push("cover: " + JSON.stringify(note.cover)); }
  if (note.excerpt) { head.push("excerpt: " + JSON.stringify(note.excerpt)); }
  if (note.template) { head.push("template: " + JSON.stringify(note.template)); }
  if (note.category) { head.push("category: " + JSON.stringify(note.category)); }
  if (note.theme) { head.push('theme: "' + packNoteTheme(note.theme) + '"'); }

  // Custom properties: written back as they were found. Complex ones (nested, multi-line) are kept word for word.
  const props = note.props || {};
  const raws = note.raws || {};

  Object.keys(props).forEach(function (key) {
    if (NOTE_KNOWN_KEYS.indexOf(key) !== -1) { return; }

    const value = props[key];

    if (value && value.raw && raws[key]) { head.push(raws[key]); } else if (value !== undefined && value !== null && value !== "") { head.push(yamlEmit(key, value)); }
  });

  return "---\n" + head.join("\n") + "\n---\n" + String(note.body).replace(/\s+$/, "") + "\n";
}

function noteRandomId() {
  const letters = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(8));

  return Array.prototype.map.call(bytes, function (byte) { return letters[byte % letters.length]; }).join("");
}

// A note by its link name or its title (capitals don't matter).
function noteResolve(target) {
  const wanted = String(target).trim();
  const lower = wanted.toLowerCase();

  return editorNotes.filter(function (note) { return note.id === wanted; })[0] ||
    editorNotes.filter(function (note) { return note.title.trim().toLowerCase() === lower; })[0] ||
    editorNotes.filter(function (note) { return noteList(note.aliases).some(function (alias) { return alias.toLowerCase() === lower; }); })[0] || null;
}

// Used by the writing format: null means "there is no such note", undefined means "can't tell".
window.noteResolver = function (target) {
  const found = noteResolve(target);

  if (found) {
    return found;
  }

  return editorNotesLoaded || !/^[a-z0-9_-]{4,}$/i.test(String(target).trim()) ? null : undefined;
};

const NOTE_LINK = /(!?)\[\[((?:(?!\[\[)[^\]\n])+)\]\]/g;

// [[Some title]] becomes [[linkname|Some title]] (and [[Title#Heading]] becomes [[linkname#Heading|Title]]),
// so the link keeps working when the article is renamed, and the public page doesn't need a list of notes.
function normalizeNoteLinks(text) {
  return String(text).replace(NOTE_LINK, function (match, bang, inner) {
    const part = wikiParse(inner);

    if (!part.target) { return match; }

    const result = wikiLookup(part.target);

    if (result.status !== "ok") { return match; }

    const item = result.item;
    let id = item.id;

    // A post that has not been published yet gets its address now.
    if (item.kind === "post" && typeof window.postFinder === "function") {
      const post = window.postFinder(item.title);

      if (post && post.slug) { id = post.slug; }
    }

    const typed = part.target === id || part.target === "post:" + id ? item.title : part.target.replace(/^.*\/(?=[^/]+$)/, "");
    const label = bang ? "" : (part.label || typed);

    return bang + "[[" + (item.kind === "post" ? "post:" : "") + id + (part.heading ? "#" + part.heading : "") + (label ? "|" + label : "") + "]]";
  });
}

// The link targets in a text (without headings and labels). [[#Heading]] has none.
function noteTargets(text) {
  const found = [];
  const pattern = new RegExp(NOTE_LINK.source, "g");
  let match;

  while ((match = pattern.exec(text))) {
    const part = wikiParse(match[2]);

    if (part.target) { found.push(part.target); }
  }

  return found;
}

// Every problem with the links of a text: missing, ambiguous, or pointing at a heading that is not there.
function wikiScan(text, ownText) {
  const problems = [];
  const seen = {};
  const pattern = new RegExp(NOTE_LINK.source, "g");
  let match;

  while ((match = pattern.exec(text))) {
    const part = wikiParse(match[2]);
    const key = (match[1] || "") + match[2];

    if (seen[key]) { continue; }

    seen[key] = true;

    if (!part.target) {
      if (part.heading && !part.heading.startsWith("^") && !wikiHeadings(ownText !== undefined ? ownText : text).some(function (h) { return slugify(h.text) === jnJump(part.heading); })) {
        problems.push({ kind: "heading", target: "", heading: part.heading, raw: match[0] });
      }

      continue;
    }

    const result = wikiLookup(part.target);

    if (result.status === "missing") {
      problems.push({ kind: "missing", target: part.target, heading: part.heading, raw: match[0], embed: !!match[1] });
    } else if (result.status === "ambiguous") {
      problems.push({ kind: "ambiguous", target: part.target, heading: part.heading, raw: match[0], candidates: result.candidates });
    } else if (result.status === "ok" && part.heading && !part.heading.startsWith("^") && result.item.body && !wikiHeadings(result.item.body).some(function (h) { return slugify(h.text) === jnJump(part.heading); })) {
      problems.push({ kind: "heading", target: part.target, heading: part.heading, raw: match[0], title: result.item.title });
    }
  }

  return problems;
}

// The list of problems as a small panel. "create" makes a real note from a missing title.
function wikiPanel(box, problems, create) {
  box.innerHTML = "";

  if (!problems.length) { return; }

  const panel = document.createElement("div");

  panel.className = "ed-panel wiki-panel";
  panel.innerHTML = "<h3>Links to check</h3>";

  problems.forEach(function (problem) {
    const row = document.createElement("div");
    const name = document.createElement("span");

    row.className = "ed-miss";

    if (problem.kind === "missing") {
      name.textContent = "No article called \u201c" + problem.target + "\u201d" + (problem.embed ? " (embed)" : "");
      row.appendChild(name);

      if (create) {
        const make = document.createElement("button");

        make.type = "button";
        make.textContent = "Create note";
        make.addEventListener("click", function () { create(problem.target); });
        row.appendChild(make);
      }
    } else if (problem.kind === "ambiguous") {
      name.textContent = "\u201c" + problem.target + "\u201d is the name of " + problem.candidates.length + " articles: " + problem.candidates.map(function (c) { return (c.kind === "post" ? "post" : "note") + (c.folder ? " in " + c.folder : "") ; }).join(", ") + ". Write Folder/" + problem.target + " or pick one when you type [[.";
      row.appendChild(name);
    } else {
      name.textContent = (problem.title ? "\u201c" + problem.title + "\u201d" : "This article") + " has no heading called \u201c" + problem.heading + "\u201d.";
      row.appendChild(name);
    }

    panel.appendChild(row);
  });

  box.appendChild(panel);
}

/* The notes index: notes.json lists the notes that are in a folder (with what they link to), so the
   public index page and its graph can be drawn without GitHub. Notes with no folder stay unlisted. */
function cleanFolder(text) {
  return String(text || "").replace(/[\r\n"\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60);
}

// The text of a note as visitors read it: no code blocks, pictures or markup.
function notePublicText(body) {
  return relPlain(String(body || "").replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, " ").replace(/^---+$/gm, " ")).slice(0, 30000);
}

function noteHeadings(body) {
  const out = [];

  String(body || "").replace(/```[\s\S]*?```|~~~[\s\S]*?~~~/g, "").split("\n").forEach(function (line) {
    const m = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);

    if (m) { out.push({ level: m[1].length, text: relPlain(m[2]) }); }
  });

  return out;
}

// Properties as they appear in the public index: no nested blocks, no names of unpublished posts.
function publicProps(props) {
  const out = {};
  const clean = cleanProps(props);

  Object.keys(clean).forEach(function (key) {
    let value = clean[key];

    if (value && value.raw) { return; }

    const link = typeof value === "string" && value.match(/^\[\[post:([^\]|#]+)/);

    if (link && typeof window.postPublic === "function" && !window.postPublic(link[1].trim())) { return; }

    out[key] = value;
  });

  return out;
}

function notesIndexJson() {
  const listed = editorNotes.filter(function (note) { return note.folder; });
  // notes.json is public: it may only name posts that are published (not drafts, not waiting for their date).
  const publicPost = function (slug) { return typeof window.postPublic !== "function" || window.postPublic(slug); };

  return JSON.stringify({
    version: 2,
    notes: listed.map(function (note0) {
      // A link to a draft or a post waiting for its date becomes plain words in the public index.
      const note = Object.assign({}, note0, { body: String(note0.body || "").replace(/(!?)\[\[post:([^\]|#\n]+)([^\]\n]*)\]\]/g, function (whole, bang, slug, rest) {
        if (publicPost(slug.trim())) { return whole; }

        const label = (rest.split("|")[1] || "").trim();

        return label || "an unpublished post";
      }) });
      const links = [];
      const posts = [];

      noteTargets(note.body).forEach(function (target) {
        if (/^post:/i.test(target)) {
          const slug = target.slice(5).replace(/\|.*$/, "");

          if (posts.indexOf(slug) === -1 && publicPost(slug)) { posts.push(slug); }
          return;
        }

        const found = noteResolve(target.replace(/#.*$/, ""));

        if (found && found.id !== note.id && links.indexOf(found.id) === -1) {
          links.push(found.id);
        }
      });

      // The sentences in which this note links to a post, so the post can quote them.
      const quotes = {};

      posts.forEach(function (slug) {
        const found = relQuotesRaw(note.body, slug);

        if (found.length) { quotes[slug] = found; }
      });

      const text = notePublicText(note.body);

      return {
        id: note.id, title: note.title, aliases: noteList(note.aliases), folder: note.folder, tags: noteList(note.tags),
        maturity: note.maturity || "", cover: note.cover || "",
        template: note.template || "", props: publicProps(note.props), category: note.category || "",
        date: note.date, updated: note.updated || note.date, excerpt: note.excerpt || (text.length > 180 ? text.slice(0, 180).replace(/\s+\S*$/, "") + "\u2026" : text),
        headings: noteHeadings(note.body), words: text ? text.split(/\s+/).length : 0, text: text,
        links: links, posts: posts, quotes: quotes, url: notesAddress() + note.id
      };
    })
  }, null, 1) + "\n";
}

async function syncNotesIndex() {
  const settings = notesSettings();

  if (!githubReady(settings)) { return false; }

  await putFile(settings, "notes.json", notesIndexJson(), "Notes index");

  return true;
}

async function fetchNotes() {
  const settings = notesSettings();

  if (!githubReady(settings)) {
    throw new Error("Fill in the publishing settings first.");
  }

  const files = await githubRequest(settings, "GET", "n");
  const names = Array.isArray(files) ? files.filter(function (file) { return /\.md$/.test(file.name); }) : [];

  const list = await Promise.all(names.map(async function (file) {
    const full = await githubRequest(settings, "GET", file.path);
    const note = noteParse(fromBase64(full.content));

    return { id: file.name.replace(/\.md$/, ""), sha: full.sha, title: note.meta.title || "Untitled", folder: note.meta.folder || "", date: note.meta.date || "", updated: note.meta.updated || "", tags: noteList(note.meta.tags).join(", "), aliases: noteList(note.meta.aliases).join(", "), time: note.meta.time || "", maturity: note.meta.maturity || "", type: note.meta.type || "", cover: note.meta.cover || "", excerpt: note.meta.excerpt || "", template: note.meta.template || "", category: note.meta.category || "", theme: note.meta.theme ? unpackNoteTheme(note.meta.theme) : null, props: note.props, raws: note.raws, body: note.body };
  }));

  list.sort(function (a, b) { return entryStamp(b) < entryStamp(a) ? -1 : entryStamp(b) > entryStamp(a) ? 1 : 0; });
  editorNotes = list;
  editorNotesLoaded = true;

  return list;
}

// Replaces text inside a box the way typing would, so Undo (Ctrl+Z) keeps working.
function boxReplace(box, start, end, text) {
  box.focus();
  box.setSelectionRange(start, end);

  if (!document.execCommand || !document.execCommand("insertText", false, text)) {
    box.setRangeText(text, start, end, "end");
    box.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

/* Suggestions while typing [[ in a writing box: pick a note and it becomes [[linkname|Title]]. */

let notePopup = null;

function attachNoteSuggest(box, options) {
  options = options || {};

  if (!notePopup) {
    notePopup = document.createElement("div");
    notePopup.className = "pop";
    notePopup.hidden = true;
    document.body.appendChild(notePopup);
  }

  let items = [];
  let index = 0;

  function context() {
    const at = box.selectionStart;

    if (at !== box.selectionEnd) {
      return null;
    }

    const before = box.value.slice(0, at);
    const open = before.lastIndexOf("[[");

    if (open < 0) {
      return null;
    }

    const typed = before.slice(open + 2);

    if (/[\]\n|]/.test(typed)) { return null; }

    // ![[ is an embed; [[Title#he is a link to a heading (the part after # picks the heading).
    const embed = before.charAt(open - 1) === "!";
    const hash = typed.indexOf("#");

    return { start: embed ? open - 1 : open, query: hash === -1 ? typed : typed.slice(0, hash), heading: hash === -1 ? null : typed.slice(hash + 1), embed: embed, at: at };
  }

  function caretPoint(position) {
    const mirror = document.createElement("div");
    const style = getComputedStyle(box);

    ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "borderTopWidth", "borderRightWidth", "borderBottomWidth", "borderLeftWidth", "boxSizing", "tabSize"].forEach(function (name) {
      mirror.style[name] = style[name];
    });

    mirror.style.cssText += ";-webkit-text-size-adjust:100%;text-size-adjust:100%;position:absolute;visibility:hidden;top:0;left:0;white-space:pre-wrap;overflow-wrap:break-word;width:" + box.offsetWidth + "px";
    mirror.textContent = box.value.slice(0, position);

    const marker = document.createElement("span");

    marker.textContent = "​";
    mirror.appendChild(marker);
    document.body.appendChild(mirror);

    const rect = box.getBoundingClientRect();
    const line = parseFloat(style.lineHeight) || 22;
    const point = { x: rect.left + marker.offsetLeft - box.scrollLeft, y: rect.top + marker.offsetTop - box.scrollTop + line };

    mirror.remove();

    return point;
  }

  function hide() {
    notePopup.hidden = true;
    items = [];
  }

  function show() {
    const place = context();

    if (!place) {
      hide();
      return;
    }

    const query = place.query.trim().toLowerCase();
    const skip = options.exclude ? options.exclude() : "";

    if (place.heading !== null) {
      // After the #: the headings of the article that was named (or of this text, for [[#).
      const found = query ? wikiLookup(place.query) : null;
      const text = query ? (found && found.status === "ok" ? found.item.body : "") : box.value;
      const wanted = place.heading.trim().toLowerCase();

      items = wikiHeadings(text || "").filter(function (h) { return !wanted || h.text.toLowerCase().indexOf(wanted) !== -1; }).slice(0, 12).map(function (h) {
        return { heading: h.text, level: h.level, title: h.text, date: "h" + h.level, found: found };
      });
    } else {
      // Notes (by title or alias) and posts, together. Duplicates show where they live, and the choice is always saved by its permanent address.
      const rank = function (title) { return title.toLowerCase().indexOf(query) === 0 ? 0 : 1; };

      items = editorNotes
        .filter(function (note) {
          return note.id !== skip && (!query || note.title.toLowerCase().indexOf(query) !== -1 || noteList(note.aliases).some(function (alias) { return alias.toLowerCase().indexOf(query) !== -1; }));
        })
        .map(function (note) {
          const alias = query ? noteList(note.aliases).filter(function (a) { return a.toLowerCase().indexOf(query) !== -1; })[0] : "";

          return { id: note.id, title: note.title, date: "note" + (note.folder ? " \u00b7 " + note.folder : "") + (alias && note.title.toLowerCase().indexOf(query) === -1 ? " \u00b7 alias " + alias : "") };
        });

      // Posts can be linked too, in posts and in notes.
      (options.posts ? options.posts() : [])
        .filter(function (post) { return !query || post.title.toLowerCase().indexOf(query) !== -1; })
        .forEach(function (post) {
          const info = typeof typeInfo === "function" ? typeInfo(post.type) : null;

          items.push({ post: post, title: post.title.trim() || "Untitled", date: (info ? info.one.toLowerCase() : "post") + (post.folder ? " \u00b7 " + post.folder : "") });
        });

      items.sort(function (a, b) { return rank(a.title) - rank(b.title); });
      items = items.slice(0, 9);

      if (options.create && query && !items.some(function (item) { return item.title.toLowerCase() === query; })) {
        items.push({ create: true, title: place.query.trim() });
      }
    }

    if (!items.length) {
      hide();
      return;
    }

    index = Math.min(index, items.length - 1);
    notePopup.innerHTML = "";

    items.forEach(function (item, position) {
      const button = document.createElement("button");

      button.type = "button";
      button.className = position === index ? "on" : "";

      if (item.heading) {
        button.appendChild(document.createTextNode("\u00a0".repeat(Math.max(0, item.level - 1) * 2) + item.title + " "));
        const small = document.createElement("small");

        small.textContent = item.date;
        button.appendChild(small);
      } else if (item.create) {
        button.appendChild(document.createTextNode("Create and link a new note: "));
        const strong = document.createElement("b");

        strong.textContent = item.title;
        button.appendChild(strong);
      } else {
        button.appendChild(document.createTextNode(item.title + " "));
        const small = document.createElement("small");

        small.textContent = item.date;
        button.appendChild(small);
      }

      button.addEventListener("mousedown", function (event) {
        event.preventDefault();
        accept(position);
      });

      notePopup.appendChild(button);
    });

    const point = caretPoint(place.at);

    notePopup.hidden = false;
    notePopup.style.left = Math.max(8, Math.min(point.x, window.innerWidth - notePopup.offsetWidth - 8)) + "px";

    // Under the line being written, or above it when there is no room below (small screens).
    const height = notePopup.offsetHeight;
    const line = parseFloat(getComputedStyle(box).lineHeight) || 22;
    const below = point.y + 4;

    const wanted = below + height > window.innerHeight - 8 ? point.y - line - height - 4 : below;

    notePopup.style.top = Math.min(Math.max(8, wanted), Math.max(8, window.innerHeight - height - 8)) + "px";
  }

  function accept(position) {
    const place = context();
    const item = items[position];

    if (!place || !item) {
      return;
    }

    let end = place.at;

    if (box.value.slice(end, end + 2) === "]]") {
      end += 2;
    }

    if (item.post && options.choosePost) {
      options.choosePost(item.post);
    }

    let text;

    if (item.heading) {
      const hit = item.found && item.found.status === "ok" ? item.found.item : null;
      const address = hit ? (hit.kind === "post" ? "post:" : "") + hit.id : "";

      text = !hit ? "[[#" + item.heading + "]]" :
        place.embed ? "![[" + address + "#" + item.heading + "]]" :
        "[[" + address + "#" + item.heading + "|" + hit.title + " \u203a " + item.heading + "]]";
    } else if (item.create) {
      text = "[[" + item.title + "]]";
    } else if (item.post) {
      text = place.embed ? "![[post:" + item.post.slug + "]]" : "[[post:" + item.post.slug + "|" + item.title + "]]";
    } else {
      text = place.embed ? "![[" + item.id + "]]" : "[[" + item.id + "|" + item.title + "]]";
    }

    boxReplace(box, place.start, end, text);
    box.setSelectionRange(place.start + text.length, place.start + text.length);
    hide();
  }

  box.addEventListener("input", function () { index = 0; show(); });
  box.addEventListener("click", show);
  box.addEventListener("blur", function () { setTimeout(hide, 120); });

  box.addEventListener("keydown", function (event) {
    if (notePopup.hidden || !items.length) {
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      index = (index + (event.key === "ArrowDown" ? 1 : items.length - 1)) % items.length;
      show();
    } else if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      event.stopImmediatePropagation();
      accept(index);
    } else if (event.key === "Escape") {
      event.preventDefault();
      hide();
    }
  }, true);

  return { show: show, hide: hide };
}

// Enter keeps a list, a task list or a quote going. Enter on an empty item ends it.
function continueListOnEnter(box) {
  box.addEventListener("keydown", function (event) {
    if (event.key !== "Enter" || event.shiftKey || event.ctrlKey || event.metaKey || event.isComposing || box.selectionStart !== box.selectionEnd) {
      return;
    }

    const at = box.selectionStart;
    const start = box.value.lastIndexOf("\n", at - 1) + 1;
    const line = box.value.slice(start, at);
    const found = line.match(/^(\s*)(?:([-*+])\s+(\[[ xX]\]\s+)?|(\d+)[.)]\s+|(>)\s?)(.*)$/);

    if (!found) {
      return;
    }

    event.preventDefault();

    if (!found[6].trim()) {
      boxReplace(box, start, at, "");
      box.setSelectionRange(start, start);
      return;
    }

    const next = found[1] + (found[2] ? found[2] + " " + (found[3] ? "[ ] " : "") : found[4] ? (Number(found[4]) + 1) + ". " : "> ");

    boxReplace(box, at, at, "\n" + next);
  });
}





/* Obsidian-style editing for a writing box:
   - brackets, quotes and backticks close themselves; with text selected they wrap it; typing the closing one steps over it
   - Backspace between an empty pair removes both
   - Tab / Shift+Tab indent and un-indent the line (or every selected line)
   - Ctrl+Enter ticks a task ("- [ ]" / "- [x]"), or turns the line into a task
   - Alt+Up / Alt+Down move the line (or selected lines) up and down
   - Alt+1, Alt+2, Alt+3 make the line a heading (again to take it off)
   - Ctrl+E switches between writing with the preview and writing alone (notes) */
// Highlight colours (the Obsidian set). Plain ==text== is yellow, ==red:text== and so on are the others.
const HL_COLORS = ["yellow", "red", "orange", "green", "cyan", "blue", "purple", "pink", "grey"];

function hlPickerHtml() {
  return '<span class="hl-picker" role="group" aria-label="Highlight colour">' + HL_COLORS.map(function (color) {
    return '<button type="button" data-hl="' + color + '" title="Highlight ' + color + '" aria-label="Highlight ' + color + '" style="--hl: var(--hl-' + color + ')"></button>';
  }).join("") + "</span>";
}

function highlightSelection(box, color) {
  const open = color === "yellow" ? "==" : "==" + color + ":";
  const from = box.selectionStart;
  const to = box.selectionEnd;
  const text = box.value.slice(from, to) || "highlighted";
  const plain = text.replace(/^==(?:(?:red|orange|yellow|green|cyan|blue|purple|pink|grey|gray):)?([\s\S]*?)==$/, "$1");

  box.focus();
  box.setRangeText(open + plain + "==", from, to, "end");
  box.setSelectionRange(from + open.length, from + open.length + plain.length);
  box.dispatchEvent(new Event("input", { bubbles: true }));
}

function obsidianKeys(box, options) {
  const PAIRS = { "(": ")", "[": "]", "{": "}", '"': '"', "`": "`", "*": "*", "_": "_", "~": "~" };
  const WRAP_ONLY = { "*": true, "_": true, "~": true };

  function lineRange() {
    const start = box.value.lastIndexOf("\n", box.selectionStart - 1) + 1;
    let end = box.value.indexOf("\n", box.selectionEnd);

    if (end === -1) { end = box.value.length; }

    return { start: start, end: end };
  }

  function replaceLines(transform, keepSelection) {
    const range = lineRange();
    const before = box.value.slice(range.start, range.end);
    const after = transform(before);
    const from = box.selectionStart;
    const to = box.selectionEnd;
    const shift = after.length - before.length;

    boxReplace(box, range.start, range.end, after);

    if (keepSelection) {
      const lines = before.split("\n").length;

      box.setSelectionRange(from + (lines === 1 ? shift : 0), to + shift);
    }
  }

  box.addEventListener("keydown", function (event) {
    if (event.isComposing) { return; }

    const key = event.key;
    const mod = event.ctrlKey || event.metaKey;

    // Ctrl+E: writing with the preview, or writing alone.
    if (mod && !event.altKey && key.toLowerCase() === "e" && options && options.togglePreview) {
      event.preventDefault();
      options.togglePreview();
      return;
    }

    // Ctrl+Enter: tick or untick a task.
    if (mod && key === "Enter") {
      event.preventDefault();
      replaceLines(function (text) {
        return text.split("\n").map(function (line) {
          if (/^\s*[-*+]\s+\[ \]\s/.test(line)) { return line.replace("[ ]", "[x]"); }
          if (/^\s*[-*+]\s+\[[xX]\]\s/.test(line)) { return line.replace(/\[[xX]\]/, "[ ]"); }
          if (/^\s*[-*+]\s+/.test(line)) { return line.replace(/^(\s*[-*+]\s+)/, "$1[ ] "); }

          return line.replace(/^(\s*)/, "$1- [ ] ");
        }).join("\n");
      }, true);
      return;
    }

    // Ctrl+Shift+H: highlight the selection (yellow).
    if (mod && event.shiftKey && key.toLowerCase() === "h") {
      event.preventDefault();
      highlightSelection(box, "yellow");
      return;
    }

    // Alt+Up / Alt+Down: move lines.
    if (event.altKey && !mod && (key === "ArrowUp" || key === "ArrowDown")) {
      const range = lineRange();
      const lines = box.value.split("\n");
      const first = box.value.slice(0, range.start).split("\n").length - 1;
      const count = box.value.slice(range.start, range.end).split("\n").length;
      const target = key === "ArrowUp" ? first - 1 : first + 1;

      if (target < 0 || target + count > lines.length) { return; }

      event.preventDefault();

      const moved = lines.splice(first, count);

      lines.splice(target, 0, ...moved);

      const offset = lines.slice(0, target).join("\n").length + (target > 0 ? 1 : 0);
      const length = moved.join("\n").length;
      const from = box.selectionStart - range.start;
      const to = box.selectionEnd - range.start;

      box.value = lines.join("\n");
      box.setSelectionRange(offset + Math.min(from, length), offset + Math.min(to, length));
      box.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }

    // Alt+1..3: headings.
    if (event.altKey && !mod && /^[1-3]$/.test(key)) {
      event.preventDefault();

      const marks = "#".repeat(Number(key)) + " ";

      replaceLines(function (text) {
        return text.split("\n").map(function (line) {
          const plain = line.replace(/^#{1,6}\s+/, "");

          return line.indexOf(marks) === 0 ? plain : marks + plain;
        }).join("\n");
      }, false);
      return;
    }

    // Tab and Shift+Tab: indent. (A suggestion popup that is open handles Tab first.)
    if (key === "Tab" && !mod && !event.altKey) {
      event.preventDefault();

      const range = lineRange();
      const multi = box.selectionStart !== box.selectionEnd || event.shiftKey;

      const here = box.value.slice(range.start, range.end);

      // In a list item, Tab indents the whole item; elsewhere it types two spaces.
      if (!event.shiftKey && !multi && !/^\s*(?:[-*+]|\d+[.)])\s/.test(here)) {
        boxReplace(box, box.selectionStart, box.selectionEnd, "  ");
        return;
      }

      replaceLines(function (text) {
        return text.split("\n").map(function (line) {
          return event.shiftKey ? line.replace(/^( {1,2}|\t)/, "") : "  " + line;
        }).join("\n");
      }, true);

      return;
    }

    // Brackets, quotes, backticks.
    if (!mod && !event.altKey && PAIRS[key] !== undefined) {
      const from = box.selectionStart;
      const to = box.selectionEnd;
      const selected = box.value.slice(from, to);
      const close = PAIRS[key];
      const next = box.value.charAt(to);

      if (selected) {
        event.preventDefault();
        boxReplace(box, from, to, key + selected + close);
        box.setSelectionRange(from + 1, to + 1);
        return;
      }

      if (WRAP_ONLY[key]) { return; }

      // Typing the closing character right in front of the same one steps over it.
      if (next === close && (key === close)) {
        event.preventDefault();
        box.setSelectionRange(from + 1, from + 1);
        return;
      }

      // No pair after a letter (it is an apostrophe or a quote mark in a word).
      if (key === '"' && /[\w]/.test(box.value.charAt(from - 1))) { return; }
      if (key === "`" && box.value.slice(from - 2, from) === "``") { return; }

      event.preventDefault();
      boxReplace(box, from, to, key + close);
      box.setSelectionRange(from + 1, from + 1);
      return;
    }

    if (!mod && !event.altKey && (key === "]" || key === ")" || key === "}") && box.selectionStart === box.selectionEnd && box.value.charAt(box.selectionStart) === key) {
      event.preventDefault();
      box.setSelectionRange(box.selectionStart + 1, box.selectionStart + 1);
      return;
    }

    // Backspace inside an empty pair removes both.
    if (key === "Backspace" && !mod && box.selectionStart === box.selectionEnd) {
      const at = box.selectionStart;
      const left = box.value.charAt(at - 1);
      const right = box.value.charAt(at);

      if (left && PAIRS[left] === right && !WRAP_ONLY[left]) {
        event.preventDefault();
        boxReplace(box, at - 1, at + 1, "");
      }
    }
  });
}

/* The notes writing pane: list of notes on the left (see renderEditor), writing and live preview here. */
/* ==========================================================================
   Structured templates, shared by both editors. A template is a set of metadata fields, a starting
   body and default properties. Articles never need one. Custom templates are kept in this browser and,
   when you press "Save templates to GitHub", in templates.json (which the Obsidian plugin also reads).
   ========================================================================== */
const TEMPLATE_KEY = "editor-templates-v1";
const FIELD_TYPES = [["text", "Text"], ["longtext", "Long text"], ["number", "Number"], ["date", "Date"], ["checkbox", "Checkbox"], ["url", "URL"], ["dropdown", "Dropdown"], ["tags", "Tags"], ["ref", "Article reference"]];

// "Label" or "Label:type" or "Label:dropdown:a/b/c"
function tplFields(list) {
  return list.map(function (spec) {
    const parts = spec.split(":");
    const field = { key: parts[0].toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, ""), label: parts[0], type: parts[1] || "text" };

    if (parts[2]) { field.options = parts[2].split("/"); }

    return field;
  });
}

function tpl(id, name, fields, sections, defaults) {
  return { id: id, name: name, fields: tplFields(fields), body: sections.length ? sections.map(function (s) { return "## " + s + "\n"; }).join("\n") : "", defaults: defaults || {}, builtin: true };
}

const BUILTIN_TEMPLATES = [
  tpl("general", "General note", ["Source:url"], [], { maturity: "seedling" }),
  tpl("blog", "Blog", ["Mood", "Place"], [], { type: "blog" }),
  tpl("essay", "Essay", ["Question", "Status:dropdown:draft/revising/done"], ["Argument", "Objections", "Conclusion"], { type: "writing", maturity: "budding" }),
  tpl("thought", "Thought", ["Prompted by:ref"], [], { type: "thought", maturity: "seedling" }),
  tpl("book", "Book", ["Author", "Year:number", "Pages:number", "Finished:date", "Rating:dropdown:1/2/3/4/5", "Genre:tags", "Link:url"], ["Summary", "Ideas worth keeping", "Quotes", "What I think"], { type: "library", tags: "books" }),
  tpl("film", "Film", ["Director", "Year:number", "Watched:date", "Rating:dropdown:1/2/3/4/5", "Rewatch:checkbox", "Genre:tags", "Link:url"], ["Story", "What stayed with me"], { type: "library", tags: "films" }),
  tpl("camera", "Camera", ["Brand", "Model", "Year:number", "Format", "Lens mount", "Acquired:date", "Working:checkbox"], ["About it", "Shooting with it", "Sample pictures"], { type: "photography", tags: "cameras" }),
  tpl("paper", "Research paper", ["Authors", "Year:number", "Venue", "DOI", "Link:url", "Read:checkbox", "Related:ref"], ["Question", "Method", "Findings", "Limitations", "My notes"], { type: "note", tags: "papers" }),
  tpl("software", "Software", ["Developer", "Version", "Platform:tags", "Licence", "Website:url", "In use:checkbox"], ["What it does", "Setup", "Notes"], { type: "note", tags: "software" }),
  tpl("person", "Person", ["Born:date", "Died:date", "Field", "Known for:longtext", "Link:url"], ["Who", "Ideas and work", "Connections"], { type: "note", tags: "people" }),
  tpl("concept", "Academic concept", ["Field", "Introduced by", "Year:number", "Builds on:ref"], ["Definition", "Intuition", "Example", "Related ideas"], { type: "note", maturity: "seedling" }),
  tpl("project", "Project", ["Status:dropdown:idea/active/paused/finished", "Started:date", "Repository:url", "Stack:tags"], ["Goal", "Log", "Next"], { type: "project" }),
  tpl("event", "Historical event", ["Date:date", "Place", "People involved:longtext", "Source:url"], ["Background", "What happened", "Consequences"], { type: "note", tags: "history" }),
  tpl("quote", "Quotation", ["Author", "Source", "Year:number", "About:ref"], ["Quotation", "Why it matters"], { type: "thought", tags: "quotes" }),
  tpl("resource", "Website or resource", ["URL:url", "Kind:dropdown:website/article/video/tool/dataset", "Visited:date", "Useful:checkbox"], ["What it is", "Why I saved it"], { type: "library", tags: "resources" })
];

let remoteTemplates = [];

function templateStore(change) {
  const saved = readStorage(TEMPLATE_KEY);
  const store = saved && typeof saved === "object" ? saved : { own: {} };

  if (change) { change(store.own); writeStorage(TEMPLATE_KEY, store); }

  return store;
}

// Built-ins, then templates.json, then what you changed here (null = deleted here).
function templateList() {
  const map = {};
  const order = [];
  const put = function (t) { if (!map[t.id]) { order.push(t.id); } map[t.id] = t; };

  BUILTIN_TEMPLATES.forEach(put);
  remoteTemplates.forEach(function (t) { if (t && t.id) { put(Object.assign({}, t, { builtin: false })); } });

  const own = templateStore().own;

  Object.keys(own).forEach(function (id) {
    if (own[id]) { put(own[id]); return; }

    const original = BUILTIN_TEMPLATES.filter(function (t) { return t.id === id; })[0];

    if (original) { map[id] = original; } else { delete map[id]; }
  });

  return order.map(function (id) { return map[id]; }).filter(Boolean);
}

function templateById(id) {
  return templateList().filter(function (t) { return t.id === id; })[0] || null;
}

function loadRemoteTemplates() {
  return fetch((typeof siteRoot === "string" ? siteRoot : "") + "templates.json?v=" + Date.now(), { cache: "no-cache" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (data) { if (data && Array.isArray(data.templates)) { remoteTemplates = data.templates; } })
    .catch(function () {});
}

function templatesJson() {
  const own = templateList().filter(function (t) { return !t.builtin; });

  return JSON.stringify({ version: 1, templates: own }, null, 1) + "\n";
}

const PROP_RESERVED = ["title", "date", "updated", "tags", "aliases", "folder", "time", "maturity", "type", "cover", "excerpt", "template", "slug", "body", "draft", "category", "theme", "uid", "id", "__proto__", "constructor", "prototype"];

// Keeps only values that can be written to front matter and posts.js.
function cleanProps(props) {
  const out = {};

  Object.keys(props || {}).forEach(function (key) {
    const value = props[key];

    if (PROP_RESERVED.indexOf(key) !== -1 || value === "" || value === null || value === undefined || (Array.isArray(value) && !value.length)) { return; }

    out[key] = value;
  });

  return out;
}

function propText(value) {
  if (value && value.raw) { return "(kept as written)"; }
  if (Array.isArray(value)) { return value.join(", "); }
  if (value === true) { return "yes"; }
  if (value === false) { return "no"; }

  return String(value);
}

// The table of properties under an article's title.
function propsHtml(templateId, props) {
  const clean = cleanProps(props);
  const template = templateById(templateId);
  const fields = template ? template.fields : [];
  const keys = fields.map(function (f) { return f.key; }).filter(function (k) { return clean[k] !== undefined; })
    .concat(Object.keys(clean).filter(function (k) { return !fields.some(function (f) { return f.key === k; }); }))
    .filter(function (k) { return !(clean[k] && clean[k].raw); });

  if (!keys.length) { return ""; }

  return '<dl class="props"' + (templateId ? ' data-template="' + escapeHtml(templateId) + '"' : "") + ">" + keys.map(function (key) {
    const field = fields.filter(function (f) { return f.key === key; })[0];
    const label = field ? field.label : key.replace(/_/g, " ");
    const value = clean[key];
    const text = propText(value);
    let html;

    if (/^\[\[[^\]]+\]\]$/.test(text)) { html = wikiLinkHtml(text.slice(2, -2)); }
    else if (/^https?:\/\/\S+$/.test(text)) { html = linkHtml(text.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""), text); }
    else { html = escapeHtml(text); }

    return "<div><dt>" + escapeHtml(label) + "</dt><dd>" + html + "</dd></div>";
  }).join("") + "</dl>";
}

// Reference fields: a title typed by hand becomes a permanent [[link]].
function refValue(text) {
  const value = String(text).trim();

  if (!value || /^\[\[[^\]]+\]\]$/.test(value)) { return value; }

  const found = wikiLookup(value);

  return found.status === "ok" ? "[[" + (found.item.kind === "post" ? "post:" : "") + found.item.id + "|" + found.item.title + "]]" : value;
}

function otherLines(props, known) {
  return Object.keys(props).filter(function (k) { return known.indexOf(k) === -1 && !(props[k] && props[k].raw); }).map(function (k) { return yamlEmit(k, props[k]); }).join("\n");
}

/* The "Template and properties" box. host gives: get() -> {template, props, raws, body, ...},
   set(patch), changed(). Both editors use this one function. */
function propsPanel(holder, host) {
  let drawnFor = null;

  function draw() {
    const now = host.get();
    const list = templateList();
    const template = templateById(now.template);
    const fields = template ? template.fields : [];
    const known = fields.map(function (f) { return f.key; });
    const props = now.props || {};
    const titles = wikiSources().map(function (a) { return a.title; }).filter(Boolean);
    const listId = holder.id + "-refs";

    drawnFor = now.template;

    const input = function (f) {
      const value = props[f.key];
      const text = value === undefined ? "" : (Array.isArray(value) ? value.join(", ") : String(value));
      const attr = ' data-prop="' + escapeHtml(f.key) + '" data-type="' + f.type + '"';

      if (f.type === "longtext") { return "<textarea rows=\"3\"" + attr + ">" + escapeHtml(text) + "</textarea>"; }
      if (f.type === "checkbox") { return '<input type="checkbox"' + attr + (value === true ? " checked" : "") + ">"; }
      if (f.type === "dropdown") { return "<select" + attr + '><option value=""></option>' + (f.options || []).concat(text && (f.options || []).indexOf(text) === -1 ? [text] : []).map(function (o) { return "<option" + (o === text ? " selected" : "") + ">" + escapeHtml(o) + "</option>"; }).join("") + "</select>"; }
      if (f.type === "ref") { return '<input type="text" list="' + listId + '"' + attr + ' value="' + escapeHtml(text) + '" placeholder="Title of a note or post">'; }

      return '<input type="' + (f.type === "number" || f.type === "date" || f.type === "url" ? f.type : "text") + '"' + (f.type === "number" ? ' step="any"' : "") + attr + ' value="' + escapeHtml(text) + '">';
    };
    const raws = Object.keys(props).filter(function (k) { return props[k] && props[k].raw; });

    holder.innerHTML = '<div class="pp-head"><label>Template <select class="pp-template"><option value="">None</option>' + list.map(function (t) { return '<option value="' + escapeHtml(t.id) + '"' + (t.id === now.template ? " selected" : "") + ">" + escapeHtml(t.name) + "</option>"; }).join("") + "</select></label>" +
      '<button type="button" class="pp-apply"' + (template ? "" : " disabled") + ">Apply body and defaults</button></div>" +
      (fields.length ? '<div class="pp-fields">' + fields.map(function (f) { return '<label class="pp-' + f.type + '">' + escapeHtml(f.label) + " " + input(f) + "</label>"; }).join("") + "</div>" : "") +
      '<datalist id="' + listId + '">' + titles.map(function (t) { return '<option value="' + escapeHtml(t) + '"></option>'; }).join("") + "</datalist>" +
      '<label>Other properties (one "name: value" per line)<textarea class="pp-other" rows="3">' + escapeHtml(otherLines(props, known)) + "</textarea></label>" +
      (raws.length ? '<p class="hint">Also kept exactly as written: ' + escapeHtml(raws.join(", ")) + "</p>" : "") +
      '<div class="pp-actions"><button type="button" class="pp-import">Import Markdown file</button><button type="button" class="pp-export">Export Markdown</button><button type="button" class="pp-manage">Manage templates</button>' +
      '<input type="file" class="pp-file" accept=".md,.markdown,text/markdown,text/plain" hidden></div><p class="hint pp-msg" aria-live="polite"></p>';
  }

  function collect() {
    const now = host.get();
    const props = {};

    Object.keys(now.props || {}).forEach(function (k) { if (now.props[k] && now.props[k].raw) { props[k] = now.props[k]; } });

    const other = holder.querySelector(".pp-other").value;
    const parsed = noteParse("---\n" + other + "\n---\n");

    Object.keys(parsed.props).forEach(function (k) { props[k] = parsed.props[k]; });

    Array.prototype.forEach.call(holder.querySelectorAll("[data-prop]"), function (el) {
      const type = el.dataset.type;
      let value = el.value;

      if (type === "checkbox") {
        value = el.checked ? true : (now.props && now.props[el.dataset.prop] !== undefined ? false : "");
      } else if (type === "number") {
        value = el.value === "" ? "" : Number(el.value);
      } else if (type === "tags") {
        value = noteList(el.value);
      } else if (type === "ref") {
        value = refValue(el.value);
      }

      if (value === "" || (Array.isArray(value) && !value.length)) { delete props[el.dataset.prop]; } else { props[el.dataset.prop] = value; }
    });

    return props;
  }

  function save() {
    host.set({ props: cleanProps(collect()) });
    host.changed();
  }

  function say(text) { holder.querySelector(".pp-msg").textContent = text; }

  holder.addEventListener("input", function (event) {
    event.stopPropagation();

    if (event.target.matches("[data-prop]")) { save(); }
  });

  holder.addEventListener("change", function (event) {
    event.stopPropagation();

    const el = event.target;

    if (el.matches(".pp-template")) {
      host.set({ template: el.value });
      applyTemplate(false);
      host.changed();
      draw();
    } else if (el.matches(".pp-other, [data-prop]")) {
      save();
    } else if (el.matches(".pp-file") && el.files[0]) {
      el.files[0].text().then(function (text) {
        const parsed = noteParse(text);
        const now = host.get();

        if (now.body.trim() && !confirm("Replace what is in the editor with this file?")) { return; }

        const patch = { body: parsed.body, props: cleanProps(parsed.props), raws: parsed.raws };

        ["title", "date", "folder", "maturity", "type", "cover", "excerpt", "template", "time"].forEach(function (k) { if (parsed.meta[k]) { patch[k] = String(parsed.meta[k]); } });
        ["tags", "aliases"].forEach(function (k) { if (parsed.meta[k]) { patch[k] = noteList(parsed.meta[k]).join(", "); } });
        host.set(patch);
        host.changed();
        draw();
        say("Imported " + el.files[0].name + ".");
      });
    }
  });

  // Fills empty properties from the template and, when the body is empty (or you agree), adds its sections.
  function applyTemplate(asked) {
    const now = host.get();
    const template = templateById(now.template);

    if (!template) { return; }

    const patch = {};
    const d = template.defaults || {};

    ["type", "maturity", "folder"].forEach(function (k) { if (d[k] && !now[k]) { patch[k] = d[k]; } });

    if (d.tags) {
      const tags = noteList(now.tags);

      noteList(d.tags).forEach(function (tag) { if (tags.indexOf(tag) === -1) { tags.push(tag); } });
      patch.tags = tags.join(", ");
    }

    if (template.body) {
      if (!now.body.trim()) { patch.body = template.body; }
      else if (asked && confirm("Add the template's sections below what you have written?")) { patch.body = now.body.replace(/\s+$/, "") + "\n\n" + template.body; }
    }

    host.set(patch);
  }

  holder.addEventListener("click", function (event) {
    const button = event.target.closest("button");

    if (!button) { return; }

    if (button.matches(".pp-apply")) { applyTemplate(true); host.changed(); draw(); }
    else if (button.matches(".pp-import")) { holder.querySelector(".pp-file").click(); }
    else if (button.matches(".pp-manage")) { host.manage(); }
    else if (button.matches(".pp-export")) {
      const now = host.get();
      const text = noteSerialize(Object.assign({}, now, { date: now.date || todayLocal(), props: cleanProps(now.props) }));
      const link = document.createElement("a");

      link.href = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
      link.download = (slugify(now.title || "") || "untitled") + ".md";
      document.body.appendChild(link);
      link.click();
      link.remove();
      say("Downloaded " + link.download + ".");
    }
  });

  loadRemoteTemplates().then(function () { if (holder.isConnected) { draw(); } });

  return { draw: draw };
}

/* ==========================================================================
   Notes in the editor. A note is edited in exactly the same form as a post: this is only the part
   that differs, which is where it is kept and how it is published.
   ========================================================================== */

const NOTE_STATE_KEY = "blog-notes-v1";
const OLD_NOTE_DRAFTS_KEY = "note-drafts-v1";

// A note as GitHub has it -> an item of the editor (the same shape as a post).
function noteItem(note) {
  return {
    uid: note.id, slug: note.id, sha: note.sha, edited: "", title: note.title || "", date: note.date || "", time: note.time || "", cover: note.cover || "", excerpt: note.excerpt || "",
    tags: noteList(note.tags).join(", "), aliases: noteList(note.aliases).join(", "), category: note.category || "", folder: note.folder || "", type: note.type || "", maturity: note.maturity || "",
    updated: note.updated || "", template: note.template || "", props: note.props || {}, raws: note.raws || {}, theme: note.theme || null, draft: false, body: note.body || "", dirty: false, live: true
  };
}

// An item of the editor -> a note file.
function itemNote(item) {
  return {
    id: item.slug, sha: item.sha || "", title: String(item.title || "").trim() || "Untitled", folder: cleanFolder(item.folder || ""), date: item.date || todayLocal(), time: item.time || "",
    updated: item.updated || "", tags: noteList(item.tags).join(", "), aliases: noteList(item.aliases).join(", "), category: item.category || "", type: item.type || "", maturity: item.maturity || "",
    cover: item.cover || "", excerpt: item.excerpt || "", theme: item.theme || null, template: item.template || "", props: cleanProps(item.props), raws: item.raws || {}, body: item.body || ""
  };
}

// Unsaved note edits from the earlier editor become ordinary drafts.
function oldNoteDraft(draft) {
  const id = draft.key === "new" ? "" : draft.key;

  return Object.assign(blankPost(), draft, { uid: id || newUid(), slug: id, linkName: id ? "" : draft.slug || "", dirty: true, live: Boolean(id), dateSet: Boolean(draft.date) && Boolean(id) });
}

function loadNoteState() {
  const saved = readStorage(NOTE_STATE_KEY);
  const store = saved && Array.isArray(saved.posts) ? { posts: saved.posts, deleted: saved.deleted || [] } : { posts: [], deleted: [] };
  const old = readStorage(OLD_NOTE_DRAFTS_KEY);

  if (old && typeof old === "object") {
    Object.keys(old).forEach(function (key) { store.posts.push(oldNoteDraft(old[key])); });
    writeStorage(NOTE_STATE_KEY, store);
    removeStorage(OLD_NOTE_DRAFTS_KEY);
  }

  return store;
}

// Puts what GitHub has next to what is being written here. Changes not published yet are never overwritten.
function mergeNotes(store) {
  const remote = {};

  editorNotes.forEach(function (note) { remote[note.id] = note; });
  store.posts = store.posts.filter(function (item) { return !(item.sha && !item.dirty && !item.draft && !remote[item.slug]); });

  editorNotes.forEach(function (note) {
    if (store.deleted.indexOf(note.id) !== -1) { return; }

    const item = store.posts.filter(function (entry) { return entry.slug === note.id; })[0];

    if (!item) { store.posts.push(noteItem(note)); }
    else if (!item.dirty && !item.draft) { Object.assign(item, noteItem(note), { uid: item.uid }); }
    else if (!item.sha && !item.draft) { item.sha = note.sha; }
  });

  const local = store.posts.filter(function (item) { return !item.sha; });
  const saved = store.posts.filter(function (item) { return item.sha; }).sort(function (a, b) { return entryStamp(b) < entryStamp(a) ? -1 : entryStamp(b) > entryStamp(a) ? 1 : 0; });

  store.posts = local.concat(saved);
}

// Something that was never published takes the date and time of this moment, unless you chose them yourself.
function stampForPublish(item, live) {
  if (live || item.dateSet || (item.date && item.date > todayLocal())) { return; }

  item.date = todayLocal();
  item.time = nowTime();
  item.updated = "";
  item.dirty = true;
}

function newNoteId(item, store) {
  const taken = {};

  editorNotes.forEach(function (note) { taken[note.id] = true; });
  store.posts.forEach(function (other) { if (other !== item && other.slug) { taken[other.slug] = true; } });

  const wanted = slugify(item.linkName || "");

  if (!wanted) { return noteRandomId(); }

  let id = wanted;

  for (let n = 2; taken[id]; n += 1) { id = wanted + "-" + n; }

  return id;
}

// Like publishing posts: everything changed goes up, drafts come down, deleted ones are removed.
async function publishNotes(settings, store, report) {
  const going = store.posts.filter(function (item) { return isUsed(item) && !item.draft && item.dirty; });
  const down = store.posts.filter(function (item) { return item.draft && item.sha; });

  if (down.length && !confirm("Take " + down.length + (down.length === 1 ? " note" : " notes") + " off the notes site? As a draft the text is kept only in this browser and its encrypted backup.")) {
    throw new Error("Cancelled. Nothing was changed.");
  }

  const forget = function (id) { editorNotes = editorNotes.filter(function (note) { return note.id !== id; }); };

  for (let i = 0; i < going.length; i += 1) {
    const item = going[i];

    report("Publishing " + (i + 1) + " of " + going.length + "\u2026");
    stampForPublish(item, item.live);

    if (!item.slug) { item.slug = newNoteId(item, store); }

    const before = editorNotes.filter(function (note) { return note.id === item.slug; })[0];
    const name = String(item.title || "").trim();

    // Renamed? The old title stays as an alias, so links typed with it keep working.
    if (before && before.title && before.title.trim() !== name && noteList(item.aliases).map(function (a) { return a.toLowerCase(); }).indexOf(before.title.trim().toLowerCase()) === -1) {
      item.aliases = noteList(item.aliases).concat(before.title.trim()).join(", ");
    }

    item.body = normalizeNoteLinks(item.body);

    const note = itemNote(item);

    await putNote(note, (item.sha ? "Note (edit): " : "Note: ") + note.title);

    item.sha = note.sha;
    item.date = note.date;
    item.live = true;
    item.dirty = false;
    forget(note.id);
    editorNotes.unshift(note);
    writeStorage(NOTE_STATE_KEY, store);
  }

  for (let i = 0; i < down.length; i += 1) {
    report("Taking a draft off the site\u2026");
    await removeFile(settings, "n/" + down[i].slug + ".md", "Unpublish note");
    forget(down[i].slug);
    down[i].sha = "";
    down[i].dirty = false;
  }

  for (let i = 0; i < store.deleted.length; i += 1) {
    report("Removing deleted notes\u2026");
    await removeFile(settings, "n/" + store.deleted[i] + ".md", "Delete note: " + store.deleted[i]);
    forget(store.deleted[i]);
  }

  store.deleted = [];
  writeStorage(NOTE_STATE_KEY, store);
  editorNotes.sort(function (a, b) { return entryStamp(b) < entryStamp(a) ? -1 : entryStamp(b) > entryStamp(a) ? 1 : 0; });
  report("Updating the index\u2026");
  await syncNotesIndex();
}

// Note pictures stay in the notes repository, apart from the blog's.
async function uploadNoteImage(settings, file, noteName) {
  const prepared = await prepareImage(file);
  const stem = slugify(String(file.name || "").replace(/\.[^.]+$/, "")) || "image";
  const today = todayLocal();
  const path = "img/" + today.slice(5, 7) + "/" + today.slice(0, 4) + "/" + (slugify(noteName || "") || "no-note") + "/" + Date.now().toString(36) + "-" + stem + "." + prepared.extension;

  await githubRequest(settings, "PUT", path, { message: "Note picture: " + path, content: bytesToBase64(prepared.bytes), branch: settings.branch });

  return { url: notesAddress() + path, local: URL.createObjectURL(prepared.blob) };
}

// A note's own colours and fonts, written into its file so the notes site can use them.
function packNoteTheme(theme) {
  return encodeURIComponent(JSON.stringify({ theme: theme, css: typeof siteThemeCss === "function" ? siteThemeCss(theme) : "", fonts: typeof themeFontHref === "function" ? themeFontHref(theme) : "" }));
}

function unpackNoteTheme(text) {
  try { return JSON.parse(decodeURIComponent(text)).theme || null; } catch (error) { return null; }
}

async function putNote(note, message) {
  const settings = notesSettings();
  const result = await githubRequest(settings, "PUT", "n/" + note.id + ".md", { message: message, content: toBase64(noteSerialize(note)), branch: settings.branch, sha: note.sha || undefined });

  note.sha = result.content.sha;

  return note;
}

/* ==========================================================================
   Shared editor kit. The post editor and the note editor are built from this one module:
   the same toolbar, formatting, keyboard shortcuts, pasting and dropping pictures, preview toggle
   and word count, so a change here reaches both. Each editor only says where its own pieces are.
   ========================================================================== */
const EDITOR_TOOLS = [
  ["bold", "Bold"], ["italic", "Italic"], ["strike", "Strike"], ["mark", "Mark"], ["@hl"], ["code", "Code"], ["codeblock", "Code block"],
  ["link", "Link"], ["wiki", "[[ ]]"], ["h", "Heading"], ["quote", "Quote"], ["ul", "List"], ["ol", "1. List"], ["task", "Tasks"],
  ["table", "Table"], ["hr", "Divider"], ["image", "Image"], ["upload", "Upload image"], ["video", "Video"]
];

function editorToolbarHtml(id) {
  return '<div class="toolbar" id="' + id + '" role="toolbar" aria-label="Formatting">' + EDITOR_TOOLS.map(function (tool) {
    return tool[0] === "@hl" ? hlPickerHtml() : '<button type="button" data-act="' + tool[0] + '">' + tool[1] + "</button>";
  }).join("") + "</div>";
}

// options: body (textarea), toolbar (element), suggest (object with show()), upload (function(files)),
//          pick (function that opens the file chooser), togglePreview, save (Ctrl+S), onAction (after each button)
function editorKit(options) {
  const body = options.body;

  function wrap(before, after, placeholder) {
    const start = body.selectionStart;
    const end = body.selectionEnd;
    const chosen = body.value.slice(start, end) || placeholder;

    boxReplace(body, start, end, before + chosen + after);
    body.setSelectionRange(start + before.length, start + before.length + chosen.length);
  }

  // Adds or removes a mark at the front of each selected line.
  function lines(toggle) {
    const value = body.value;
    const start = value.lastIndexOf("\n", body.selectionStart - 1) + 1;
    let end = value.indexOf("\n", body.selectionEnd);

    if (end === -1) { end = value.length; }

    let number = 0;
    const out = value.slice(start, end).split("\n").map(function (line) { number += 1; return toggle(line, number); }).join("\n");

    boxReplace(body, start, end, out);
    body.setSelectionRange(start, start + out.length);
  }

  function block(text) {
    boxReplace(body, body.selectionStart, body.selectionEnd, "\n\n" + text + "\n\n");
  }

  const actions = {
    h: function () { lines(function (line) { return /^#{1,4}\s/.test(line) ? line.replace(/^#{1,4}\s/, "") : "## " + line; }); },
    bold: function () { wrap("**", "**", "bold text"); },
    italic: function () { wrap("*", "*", "italic text"); },
    strike: function () { wrap("~~", "~~", "crossed out"); },
    mark: function () { wrap("==", "==", "highlighted"); },
    code: function () { wrap("`", "`", "code"); },
    wiki: function () {
      const start = body.selectionStart;
      const end = body.selectionEnd;
      const chosen = body.value.slice(start, end);

      boxReplace(body, start, end, "[[" + chosen);
      body.setSelectionRange(start + 2 + chosen.length, start + 2 + chosen.length);
      if (options.suggest) { options.suggest.show(); }
    },
    link: function () {
      const url = prompt("Paste the link:");

      if (url) { wrap("[", "](" + url.trim() + ")", "link text"); }
    },
    quote: function () { lines(function (line) { return /^>\s?/.test(line) ? line.replace(/^>\s?/, "") : "> " + line; }); },
    ul: function () { lines(function (line) { return /^[-*]\s/.test(line) ? line.replace(/^[-*]\s/, "") : "- " + line; }); },
    ol: function () { lines(function (line, n) { return /^\d+\.\s/.test(line) ? line.replace(/^\d+\.\s/, "") : n + ". " + line; }); },
    task: function () { lines(function (line) { return /^- \[[ xX]\]\s/.test(line) ? line.replace(/^- \[[ xX]\]\s/, "") : "- [ ] " + line; }); },
    codeblock: function () {
      const chosen = body.value.slice(body.selectionStart, body.selectionEnd);
      const language = chosen ? "" : (prompt("Language (optional, like js, python or bash):") || "").replace(/[^\w+#.-]/g, "");

      block("```" + language + "\n" + (chosen || "your code here") + "\n```");
    },
    table: function () { block("| Name | Detail |\n| --- | --- |\n| First | Something |\n| Second | Something else |"); },
    hr: function () { block("---"); },
    image: function () {
      const url = prompt("Paste the image link:");

      if (!url) { return; }

      const caption = (prompt("Caption (optional):") || "").replace(/[\[\]]/g, "");

      block(caption ? "![" + caption + "](" + url.trim() + ")" : url.trim());
    },
    video: function () {
      const url = prompt("Paste the YouTube link (unlisted videos work too):");

      if (!url) { return; }

      if (!youtubeId(url)) { alert("That doesn't look like a YouTube link."); return; }

      block(url.trim());
    },
    upload: function () { if (options.pick) { options.pick(); } }
  };

  continueListOnEnter(body);
  obsidianKeys(body, { togglePreview: options.togglePreview });

  options.toolbar.addEventListener("click", function (event) {
    const dot = event.target.closest("[data-hl]");

    if (dot) { highlightSelection(body, dot.dataset.hl); body.dispatchEvent(new Event("input", { bubbles: true })); return; }

    const button = event.target.closest("[data-act]");

    if (button && actions[button.dataset.act]) {
      actions[button.dataset.act]();
      body.dispatchEvent(new Event("input", { bubbles: true }));
      if (options.onAction) { options.onAction(button.dataset.act); }
    }
  });

  body.addEventListener("keydown", function (event) {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey) {
      const map = { b: "bold", i: "italic", k: "link" };
      const key = event.key.toLowerCase();

      if (map[key]) {
        event.preventDefault();
        actions[map[key]]();
        body.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }
  });

  if (options.upload) {
    body.addEventListener("paste", function (event) {
      const files = event.clipboardData ? Array.prototype.slice.call(event.clipboardData.files).filter(function (file) { return /^image\//.test(file.type); }) : [];

      if (files.length) { event.preventDefault(); options.upload(files); }
    });
    body.addEventListener("dragover", function (event) {
      if (event.dataTransfer && Array.prototype.indexOf.call(event.dataTransfer.types, "Files") !== -1) { event.preventDefault(); body.classList.add("is-drop"); }
    });
    body.addEventListener("dragleave", function () { body.classList.remove("is-drop"); });
    body.addEventListener("drop", function (event) {
      body.classList.remove("is-drop");

      if (event.dataTransfer && event.dataTransfer.files.length) { event.preventDefault(); options.upload(event.dataTransfer.files); }
    });
  }

  if (options.save) {
    document.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s" && body.isConnected && options.active()) { event.preventDefault(); options.save(); }
    });
  }

  return { actions: actions, wrap: wrap, lines: lines, block: block };
}

/* ==========================================================================
   Graph: every post and note as a dot, with a line for each link between them.
   Private to the editor. Drag a dot, drag the background to move, scroll to zoom, click to open.
   ========================================================================== */

function buildGraphData(posts, notes) {
  const nodes = [];
  const byKey = {};
  const edges = [];
  const seen = {};

  posts.forEach(function (post, index) {
    if (isUsed(post)) {
      const node = { key: "p" + index, kind: "post", label: post.title.trim() || "Untitled", ref: index, body: post.body || "", slug: post.slug || "" };

      nodes.push(node);
      byKey[node.key] = node;
    }
  });

  notes.forEach(function (note) {
    const node = { key: "n" + note.id, kind: "note", label: note.title, ref: note.id, body: note.body || "", slug: "" };

    nodes.push(node);
    byKey[node.key] = node;
  });

  function connect(a, b) {
    const id = a < b ? a + "|" + b : b + "|" + a;

    if (a !== b && byKey[a] && byKey[b] && !seen[id]) {
      seen[id] = true;
      edges.push({ a: byKey[a], b: byKey[b] });
    }
  }

  nodes.forEach(function (node) {
    noteTargets(node.body).forEach(function (target) {
      if (/^post:/i.test(target)) {
        const slug = target.slice(5);
        const other = nodes.filter(function (item) { return item.kind === "post" && item.slug === slug; })[0];

        if (other) {
          connect(node.key, other.key);
        }

        return;
      }

      const found = noteResolve(target);

      if (found) {
        connect(node.key, "n" + found.id);
      }
    });

    if (node.kind === "post") {
      const pattern = /posts\/([a-z0-9-]+)\.html/gi;
      let match;

      while ((match = pattern.exec(node.body))) {
        const other = nodes.filter(function (item) { return item.kind === "post" && item.slug === match[1]; })[0];

        if (other) {
          connect(node.key, other.key);
        }
      }
    }
  });

  edges.forEach(function (edge) {
    edge.a.degree = (edge.a.degree || 0) + 1;
    edge.b.degree = (edge.b.degree || 0) + 1;
  });

  nodes.forEach(function (node) { node.degree = node.degree || 0; });

  return { nodes: nodes, edges: edges };
}

/* One "Type" for everything. The blog's categories (Blogs, Review, Articles) are types too, and
   "Note" is the type that lives on the notes site. */
function categoryForType(type) {
  const found = categoryList().filter(function (item) { return item.slug === type || item.slug === type + "s"; })[0];

  return found ? found.slug : "";
}

function editorTypes() {
  const list = [];
  const add = function (key, one) {
    if (!list.some(function (type) { return type.key === key; })) { const info = typeInfo(key); list.push({ key: key, one: info ? info.one : one }); }
  };

  add("blog", "Blog");
  categoryList().forEach(function (item) { add(typeInfo(item.slug.replace(/s$/, "")) ? item.slug.replace(/s$/, "") : item.slug, item.title); });
  add("note", "Note");
  ["thought", "project", "library", "photography"].forEach(function (key) { add(key, key); });

  return list;
}

function typeOf(item, mode) {
  if (mode === "notes") { return "note"; }

  const category = String(item.category || "");
  const fromCategory = category ? (typeInfo(category.replace(/s$/, "")) ? category.replace(/s$/, "") : category) : "";

  if (fromCategory && fromCategory !== "blog") { return fromCategory; }

  return ["", "note", "writing"].indexOf(item.type || "") === -1 ? item.type : "blog";
}

function renderEditor() {
  // Lets the editor be installed on a phone ("Add to Home Screen") and open like an app.
  if (!document.querySelector('link[rel="manifest"]')) {
    document.head.insertAdjacentHTML("beforeend",
      '<link rel="manifest" href="' + siteRoot + 'manifest.webmanifest">' +
      '<link rel="apple-touch-icon" href="' + siteRoot + 'apple-touch-icon.png">' +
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
            <label>Time (optional) <input id="e-time" type="time"></label>
          </div>
          <p class="slug-hint">Leave date and time empty and they are set at the moment you press Publish.</p>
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
    document.getElementById("e-revision").textContent = post.date ? "Created " + formatDate(post.date) + (post.updated && post.updated !== post.date ? " \u00b7 revised " + formatDate(post.updated) : "") : "";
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

    if (!post.draft && post.date && post.slug && isLive(post)) {
      post.updated = todayLocal() > post.date ? todayLocal() : "";
    }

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

      state.posts.forEach(function (post) { if (isUsed(post) && !post.draft) { stampForPublish(post, post.live || livePost(post)); } });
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

      const waiting = usedPosts(state.posts).filter(isScheduled).length;

      status.textContent = "Published. Your site updates in about a minute." +
        (waiting > 0 ? " " + waiting + (waiting === 1 ? " post is" : " posts are") + " scheduled, and will show on " + (waiting === 1 ? "its" : "their") + " day." : "");
      scheduleBackup(1000);
    } catch (error) {
      status.textContent = "Couldn't publish: " + error.message;
    } finally {
      publishButton.disabled = false;
    }
  }

  function downloadZip() {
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

    state.posts.forEach(function (post) { if (isUsed(post) && !post.draft) { stampForPublish(post, post.live || livePost(post)); } });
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

        if (next.date && next.date < todayLocal()) { next.updated = todayLocal(); }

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
}


/* ==========================================================================
   Router
   ========================================================================== */

function customPage(slug) {
  return pages.find(function (page) {
    return page.slug === slug;
  });
}

/* The Buttons page: a wall of 88x31 web buttons, and your own button with code to copy. */

function buttonWallItemHtml(item) {
  const name = escapeHtml(item.name || item.alt || "");
  const href = escapeHtml(safeUrl(item.url || "#"));
  const inner = item.image
    ? '<img class="web-button" src="' + escapeHtml(safeUrl(item.image)) + '" alt="' + name + '" width="88" height="31" loading="lazy">'
    : '<span class="web-button is-text">' + name + "</span>";

  return '<li><a href="' + href + '" target="_blank" rel="noopener noreferrer" title="' + name + '">' + inner + "</a></li>";
}

function buttonSnippet(settings, mine) {
  const base = feedUrl() + "/";

  return '<a href="' + base + '"><img src="' + base + mine.image + '" alt="' + escapeHtml(siteName) + '" width="88" height="31" style="image-rendering: pixelated;"></a>';
}

function renderButtons() {
  const settings = buttonsSettings();

  if (!settings) {
    renderNotFound();
    return;
  }

  const mine = settings.mine.map(function (item) {
    return '<li><a href="' + escapeHtml(feedUrl() + "/") + '">' +
      '<img class="web-button" src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(siteName) + '" width="88" height="31"></a></li>';
  }).join("");

  const snippet = settings.mine.length > 0 && feedUrl()
    ? '<h2 class="media-heading">Link to me</h2>' +
      "<p>Want to put jeffnet on your own site? Copy the code under the button you like.</p>" +
      settings.mine.map(function (item) {
        return '<ul class="button-wall">' + '<li><img class="web-button" src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(siteName) + '" width="88" height="31"></li></ul>' +
          codeBlockHtml("html", buttonSnippet(settings, item));
      }).join("")
    : "";

  const wall = settings.items.length > 0
    ? '<h2 class="media-heading">The wall <span class="count">' + settings.items.length + "</span></h2>" +
      '<ul class="button-wall">' + settings.items.map(buttonWallItemHtml).join("") + "</ul>"
    : "";

  const intro = settings.intro ? '<div class="list-intro"><p>' + renderInline(settings.intro) + "</p></div>" : "";

  show('<h1 class="view-title">' + escapeHtml(settings.title) + "</h1>" + intro + wall + snippet, "wide");
  setTitle(settings.title);
}


/* ==========================================================================
   Colophon (#/colophon): how the site is made. The words live in colophon.md (edit them in the editor,
   "Colophon" tab). {{stats}}, {{palette}}, {{typography}}, {{changelog}} and {{related}} fill themselves in.
   A section that only holds a <!-- note to yourself --> is not shown to visitors.
   ========================================================================== */
const COLOPHON_DRAFT_KEY = "colophon-draft-v1";

const COLOPHON_DEFAULT = `How jeffnet is put together.

## History
The site changes often, and every change is written down in the [changelog](#/changelog).

{{changelog}}

## Design philosophy
<!-- Write here, in your own words. -->
I keep it simple and straight forward, cause i respect your time.

## Technology
Plain HTML, CSS and JavaScript, with no framework and no build step. Pages are chosen by the part of the address after \`#\`, and each post also has its own static page.

{{stats}}

## Architecture
- The blog keeps its posts in \`posts.js\` and writes a page for each one, plus a feed and a sitemap.
- The notes site keeps each note as a Markdown file and builds an index for search, backlinks and the graph.
- The editor runs in the browser and saves through the GitHub API.
- Drafts are only backed up in encrypted form.

## Typography
{{typography}}

## Colour palette
These are the colours of the theme you are looking at now.

{{palette}}

## Writing workflow
Writing happens in the site's own editor or in Obsidian. Both use Markdown, \`[[wiki links]]\`, templates and the same publishing code.

## Digital garden
Notes carry a maturity (seedling, budding or evergreen) and link to each other. Wander through them in the [garden](#/garden) or on the [notes site](https://notes.jeffnet.blog/).

## Obsidian integration
A small plugin, jeffnet Publisher, publishes a file from an Obsidian vault as a post or a note, and keeps its properties.

## Publishing infrastructure
The files live in GitHub repositories and are served by GitHub Pages. Comments use giscus, which stores them in GitHub discussions.

## Credits and inspirations
Fonts come from Google Fonts. Comments are by giscus. Writing is often done in Obsidian.

<!-- Add the people and sites that inspired you. -->

## Related reading
{{related}}
`;

// Sections holding nothing but comments are left out.
function colophonVisible(text) {
  return String(text).replace(/\r\n?/g, "\n").split(/^(?=## )/m).filter(function (part) {
    return !/^## /.test(part) || part.replace(/^## .*$/m, "").replace(/<!--[\s\S]*?-->/g, "").trim() !== "";
  }).join("").replace(/<!--[\s\S]*?-->/g, "");
}

function colophonHtml(text) {
  return renderMarkdown(colophonVisible(text)).replace(/<p>\s*\{\{(stats|palette|typography|changelog|related)\}\}\s*<\/p>/g, '<div class="colo-auto" data-auto="$1"></div>');
}

function colophonFill(holder) {
  const slot = function (name) { return holder.querySelector('[data-auto="' + name + '"]'); };
  const list = function (rows) { return '<dl class="props">' + rows.map(function (r) { return "<div><dt>" + escapeHtml(r[0]) + "</dt><dd>" + escapeHtml(String(r[1])) + "</dd></div>"; }).join("") + "</dl>"; };
  const style = getComputedStyle(document.body);

  if (slot("palette")) {
    slot("palette").innerHTML = '<ul class="colo-swatches">' + [["Background", "--bg"], ["Text", "--text"], ["Muted", "--muted"], ["Border", "--border"], ["Accent", "--accent"]].map(function (pair) {
      const value = style.getPropertyValue(pair[1]).trim();

      return value ? '<li><span style="background:' + escapeHtml(value) + '"></span>' + pair[0] + " <code>" + escapeHtml(value) + "</code></li>" : "";
    }).join("") + "</ul>";
  }

  if (slot("typography")) {
    const first = function (value) { return String(value).split(",")[0].replace(/["']/g, "").trim(); };
    const probe = function (selector) { const el = holder.querySelector(selector); return el ? first(getComputedStyle(el).fontFamily) : ""; };

    slot("typography").innerHTML = list([["Headings", probe("h2") || first(style.getPropertyValue("--head-font"))], ["Body", probe("p") || first(style.fontFamily)], ["Code", probe("code") || "Fira Code"]].filter(function (r) { return r[1]; }));
  }

  if (slot("changelog")) {
    const log = typeof changelogSettings === "function" ? changelogSettings() : null;
    const entries = log ? log.entries : [];
    const dated = entries.filter(function (e) { return e && e.date; }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });

    slot("changelog").innerHTML = dated.length ? list([["First entry", formatDate(dated[0].date)], ["Latest change", formatDate(dated[dated.length - 1].date)], ["Entries", dated.length]]) : "";
  }

  libraryLoad().then(function (items) {
    const posts = items.filter(function (i) { return i.kind === "post"; });
    const notes = items.filter(function (i) { return i.kind === "note"; });
    const words = items.reduce(function (sum, i) { return sum + (i.words || (i.body || "").split(/\s+/).filter(Boolean).length); }, 0);
    const tags = {};
    let links = 0;

    items.forEach(function (i) {
      (i.tags || []).forEach(function (t) { tags[t] = true; });
      links += i.kind === "note" ? (i.links || []).length + (i.posts || []).length : (String(i.body).match(/\[\[[^\]\n]+\]\]/g) || []).length;
    });

    const dates = items.map(function (i) { return i.date; }).filter(Boolean).sort();
    const rows = [["Posts", posts.length], ["Notes", notes.length], ["Words", words.toLocaleString("en-US")], ["Tags", Object.keys(tags).length], ["Wiki links", links]];

    if (dates.length) { rows.push(["Writing since", formatDate(dates[0])]); }

    if (slot("stats")) { slot("stats").innerHTML = list(rows); }

    if (slot("related")) {
      const about = /colophon|jeffnet|this (web)?site|obsidian|digital garden/i;
      const found = items.filter(function (i) { return about.test(i.title) || (i.tags || []).some(function (t) { return /^(colophon|website|jeffnet|obsidian)$/i.test(t); }); }).slice(0, 10);

      slot("related").innerHTML = "<ul>" + found.map(function (i) { return '<li><a href="' + escapeHtml(i.url) + '">' + escapeHtml(i.title) + "</a></li>"; }).join("") +
        '<li><a href="#/changelog">Changelog</a></li><li><a href="#/about">About</a></li></ul>';
    }

    // The code itself, measured from the files the site is served from.
    if (slot("stats")) {
      Promise.all(["site.js", "common.js", "style.css"].map(function (name) {
        return fetch(siteRoot + name).then(function (r) { return r.ok ? r.text() : ""; }).then(function (t) { return t.split("\n").length - 1; }).catch(function () { return 0; });
      })).then(function (counts) {
        const total = counts.reduce(function (a, b) { return a + b; }, 0);

        if (total && slot("stats")) { slot("stats").querySelector("dl").insertAdjacentHTML("beforeend", "<div><dt>Lines of code</dt><dd>" + total.toLocaleString("en-US") + "</dd></div>"); }
      });
    }
  });
}

function loadColophon() {
  return fetch(siteRoot + "colophon.md?v=" + Date.now(), { cache: "no-cache" })
    .then(function (r) { return r.ok ? r.text() : ""; })
    .catch(function () { return ""; })
    .then(function (text) { return text.trim() && !/^\s*</.test(text.replace(/^\s*<!--[\s\S]*?-->/g, "")) ? text : COLOPHON_DEFAULT; });
}

function renderColophon() {
  show('<h1 class="view-title">Colophon</h1><div class="colo"></div>');
  setTitle("Colophon");

  loadColophon().then(function (text) {
    const holder = document.querySelector(".colo");

    if (!holder) { return; }

    holder.innerHTML = colophonHtml(text);
    hydrateEmbeds(holder);
    colophonFill(holder);
  });
}


function handleRoute() {
  const hash = window.location.hash || "#/";
  const parts = hash.replace("#/", "").split("/");
  const page = parts[0];

  closeMenu();
  closeLightbox();
  stopMusic();

  bannerPage = page === "write" ? "" : page;

  // The home page has no sidebar, unless it is the "about" home (homeAbout in content.js).
  const aboutHome = page === "" && aboutHomeOn();

  document.body.classList.toggle("is-home", page === "" && !aboutHome);

  if (page !== "") {
    removeHomeBackground();
  }
  document.body.classList.toggle("is-editor", page === "write");

  if ((page === "" && !aboutHome) || page === "write") {
    leavePageApp();
  }

  if (page === "") {
    renderHome();
    setActiveLink("home");
  } else if (page === "writing") {
    const category = parts[1] ? categoryFor(parts[1]) : null;

    if (parts[1] && !category) {
      bannerPage = "";
      renderNotFound();
      setActiveLink("");
    } else {
      if (category) {
        bannerPage = "writing/" + category.slug;
      }

      renderWriting(category);
      setActiveLink(category ? "writing/" + category.slug : "writing");
    }
  } else if (page === "garden") {
    renderGarden();
    setActiveLink("writing");
  } else if (page === "types") {
    renderTypes();
    setActiveLink("writing");
  } else if (page === "type") {
    renderType(folderPathFromHash()[0] || "");
    setActiveLink("writing");
  } else if (page === "tags" || page === "tag") {
    renderTags(page === "tag" ? (folderPathFromHash().join("/")).split("+").filter(Boolean) : []);
    setActiveLink("writing");
  } else if (page === "folder" || page === "library") {
    renderFolder(folderPathFromHash());
    setActiveLink("writing");
  } else if (page === "archive") {
    renderArchive();
    setActiveLink("archive");
  } else if (page === "about") {
    renderAbout();
    setActiveLink("about");
  } else if (page === "colophon") {
    renderColophon();
    setActiveLink("colophon");
  } else if (page === "write") {
    renderEditorGate();
    setActiveLink("write");
  } else if (page === "graph" && graphPageOn()) {
    renderGraphPage();
    setActiveLink("graph");
  } else if (page === "projects" && projects.length > 0) {
    renderProjects();
    setActiveLink("projects");
  } else if (page === "photos" && (photoList().length > 0 || autoPhotoSettings())) {
    // Going between a photo and its album leaves the album where it is.
    let wanted = "";
    let openId = "";

    if (parts[1] === "album") {
      try { wanted = decodeURIComponent(parts[2] || ""); } catch (error) { wanted = ""; }
    } else if (parts[1]) {
      let id = parts[1];

      try { id = decodeURIComponent(id); } catch (error) { /* a broken address matches nothing */ }

      const found = photoKeys().indexOf(id);
      const home = found === -1 ? null : albumOfIndex(found);

      wanted = home ? home.key : "";
      openId = parts[1];
    }

    const shown = document.getElementById("photo-grid") || document.getElementById("photo-albums");
    const same = Boolean(shown) && shown.dataset.album === wanted;

    if (!same) {
      renderPhotos(wanted);
    }

    setActiveLink("photos");
    openPhotoFromHash(openId);

    if (same) {
      return;
    }
  } else if (mediaSettings() && mediaRoute(page)) {
    renderMedia(mediaStartTab(page, parts[1]));
    setActiveLink(mediaSettings().page);
  } else if (listPage(page)) {
    renderList(listPage(page));
    setActiveLink(page);
  } else if (musicSettings() && page === musicSettings().page) {
    renderMusic();
    setActiveLink(page);
  } else if (artSettings() && page === artSettings().page) {
    renderArt();
    setActiveLink(page);
  } else if (newsletterSettings() && page === newsletterSettings().page) {
    renderNewsletter();
    setActiveLink(page);
  } else if (contactSettings() && page === contactSettings().page) {
    renderContact();
    setActiveLink(page);
  } else if (bookmarkSettings() && page === bookmarkSettings().page) {
    renderBookmarks();
    setActiveLink(page);
  } else if (changelogSettings() && page === changelogSettings().page) {
    const shown = Boolean(document.getElementById("thread-changelog"));

    if (!shown) {
      renderChangelog();
    }

    setActiveLink(page);

    // A link to one entry scrolls to it. Moving between entries leaves the page where it is.
    if (focusThreadEntry(parts[1]) && shown) {
      return;
    }
  } else if (nowSettings() && nowSettings().url && page === nowSettings().page) {
    // Now has its own site. Old links like #/now/exam-season go to the same entry there.
    location.replace(nowSettings().url + (parts[1] ? "#" + parts[1] : ""));
    return;
  } else if (nowSettings() && page === nowSettings().page) {
    const shown = Boolean(document.getElementById("thread-now"));

    if (!shown) {
      renderNow();
    }

    setActiveLink(page);

    if (focusThreadEntry(parts[1]) && shown) {
      return;
    }
  } else if (friendsSettings() && page === friendsSettings().page) {
    renderFriends();
    setActiveLink(page);
  } else if (buttonsSettings() && page === buttonsSettings().page) {
    renderButtons();
    setActiveLink(page);
  } else if (guestbookSettings() && page === guestbookSettings().page) {
    renderGuestbook();
    setActiveLink(page);
  } else if (customPage(page)) {
    renderPage(customPage(page));
    setActiveLink(page);
  } else {
    bannerPage = "";
    renderNotFound();
    setActiveLink("");
  }

  // Jump straight to the top. Smooth scrolling would make every page slide up slowly.
  window.scrollTo({ top: 0, left: 0, behavior: "instant" });

  // One visit counted for the page that opened. The editor is never counted.
  if (page !== "write") {
    trackPage("/" + parts.join("/"));
  }
}

window.addEventListener("hashchange", handleRoute);

// Photos from the repository's photos folder. A saved copy is used at once, then the list is
// refreshed in the background and the Photos page redraws if something new turned up.
const hadPhotoCache = useAutoPhotoCache();

function refreshAutoPhotos() {
  loadAutoPhotos().then(function (changed) {
    if (!changed || window.location.hash.indexOf("#/photos") !== 0) {
      return;
    }

    ["photo-grid", "photo-albums"].forEach(function (name) {
      const grid = document.getElementById(name);

      if (grid) {
        grid.removeAttribute("id");
      }
    });

    handleRoute();
  });
}

// The changelog's automatic entries (commit messages): saved copy now, fresh copy in the background.
function refreshAutoChangelog() {
  loadAutoChangelog().then(function (changed) {
    const log = changelogSettings();

    if (changed && log && window.location.hash === "#/" + log.page) {
      handleRoute();
    }
  });
}

/* ==========================================================================
   Google Sheets: your movies, wishlist, gears and bookmarks can live in a sheet.
   content.js has a  sheets  block with each tab's "published CSV" link. Rows from the sheet go in front of
   the ones written in content.js (same title = the sheet wins). The last copy is kept in this browser,
   so the pages show at once and update a moment later.
   ========================================================================== */
const SHEET_NUMBERS = { year: 1, rating: 1, progress: 1, total: 1, tmdb: 1 };
const SHEET_KEY = "jeffnet-sheets-v1";
let sheetOriginals = null;

// One sheet is enough: give its id (the long part of its address between /d/ and /edit) and share it as
// "Anyone with the link can view". Each tab is then found by name. A full published link for a tab,
// if you set one, is used instead.
const SHEET_TABS = { media: "Media", wishlist: "Wishlist", gears: "Gears", bookmarks: "Bookmarks" };

function sheetLinks() {
  const cfg = typeof sheets === "undefined" || !sheets ? {} : sheets;
  const links = {};

  Object.keys(SHEET_TABS).forEach(function (key) {
    if (cfg[key]) {
      links[key] = cfg[key];
    } else if (cfg.id) {
      const tab = (cfg.tabs && cfg.tabs[key]) || SHEET_TABS[key];

      links[key] = "https://docs.google.com/spreadsheets/d/" + encodeURIComponent(cfg.id) + "/gviz/tq?tqx=out:csv&headers=1&sheet=" + encodeURIComponent(tab);
    }
  });

  return links;
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i += 1; }
      else if (ch === '"') { quoted = false; }
      else { cell += ch; }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === ",") {
      row.push(cell); cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") { i += 1; }
      row.push(cell); cell = "";
      rows.push(row); row = [];
    } else {
      cell += ch;
    }
  }

  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }

  return rows;
}

function sheetItems(csv, key) {
  const rows = parseCsv(String(csv || "").replace(/^\ufeff/, "")).filter(function (r) {
    return r.some(function (c) { return c.trim() !== ""; });
  });

  if (rows.length < 2) { return []; }

  const head = rows[0].map(function (h) { return h.trim().toLowerCase(); });

  return rows.slice(1).map(function (r) {
    const item = {};

    head.forEach(function (name, n) {
      const value = (r[n] || "").trim();

      if (!name || value === "") { return; }

      if (name === "specs") {
        item.specs = value.split(/[;,]/).map(function (x) { return x.trim(); }).filter(Boolean);
      } else if (SHEET_NUMBERS[name] && key === "media" && isFinite(Number(value))) {
        item[name] = Number(value);
      } else {
        item[name] = value;
      }
    });

    if (key === "media" && !item.type) { item.type = "movie"; }
    if (key === "media" && item.type) { item.type = item.type.toLowerCase(); }

    return item;
  }).filter(function (item) { return item.title; });
}

function sheetTarget(key) {
  if (key === "media" && typeof media !== "undefined") { return media; }
  if (key === "bookmarks" && typeof bookmarks !== "undefined") { return bookmarks; }

  return typeof lists === "undefined" ? null : lists.filter(function (l) { return l.slug === key; })[0] || null;
}

function applySheets(saved) {
  Object.keys(sheetLinks()).forEach(function (key) {
    const target = sheetTarget(key);

    if (!target) { return; }

    if (!sheetOriginals) { sheetOriginals = {}; }
    if (!sheetOriginals[key]) { sheetOriginals[key] = (target.items || []).slice(); }

    const added = sheetItems((saved || {})[key], key);

    if (!added.length) { target.items = sheetOriginals[key].slice(); return; }

    const same = function (a, b) {
      return String(a.title).toLowerCase() === String(b.title).toLowerCase() && (key !== "media" || !a.type || !b.type || a.type === b.type);
    };

    target.items = added.concat(sheetOriginals[key].filter(function (old) {
      return !added.some(function (n) { return same(n, old); });
    }));
  });
}

function loadSheets() {
  const links = sheetLinks();
  const keys = Object.keys(links).filter(function (k) { return links[k]; });

  if (!keys.length) { return Promise.resolve(false); }

  return Promise.all(keys.map(function (key) {
    return fetch(links[key], { cache: "no-store" })
      .then(function (r) { return r.ok ? r.text() : ""; })
      .then(function (text) { return [key, text]; })
      .catch(function () { return [key, ""]; });
  })).then(function (pairs) {
    let before = {};
    let after = {};

    try { before = JSON.parse(localStorage.getItem(SHEET_KEY) || "{}"); } catch (error) { before = {}; }

    pairs.forEach(function (p) { after[p[0]] = p[1] || before[p[0]] || ""; });

    const changed = JSON.stringify(before) !== JSON.stringify(after);

    if (changed) {
      try { localStorage.setItem(SHEET_KEY, JSON.stringify(after)); } catch (error) { /* storage is full or off */ }
      applySheets(after);
    }

    return changed;
  });
}

(function startSheets() {
  let saved = {};

  try { saved = JSON.parse(localStorage.getItem(SHEET_KEY) || "{}"); } catch (error) { saved = {}; }

  applySheets(saved);

  loadSheets().then(function (changed) {
    if (changed && typeof handleRoute === "function" && !document.body.classList.contains("is-editor")) {
      handleRoute();
    }
  });
})();

// A link straight to one photo needs the list first, if this browser has never seen it.
if (autoPhotoSettings() && !hadPhotoCache && window.location.hash.indexOf("#/photos/") === 0) {
  loadAutoPhotos().then(handleRoute);
} else {
  handleRoute();
  refreshAutoPhotos();
}

refreshAutoChangelog();

/* ==========================================================================
   Folders: every folder has an index page listing its sub-folders, posts and notes.
   ========================================================================== */

function folderPathFromHash() {
  const parts = (window.location.hash || "").replace(/^#\/?/, "").split("/").slice(1);

  return parts.map(function (part) { try { return decodeURIComponent(part); } catch (error) { return part; } }).filter(Boolean);
}

function folderDate(value) {
  if (!value) { return ""; }

  const day = new Date(value + "T00:00:00");

  return isNaN(day.getTime()) ? String(value) : day.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" });
}

function folderRowsHtml(node) {
  const folders = node.folders.map(function (folder) {
    return '<li class="fl-row fl-folder"><a class="fl-title" href="' + escapeHtml(libHref(folder.path)) + '">' + escapeHtml(folder.name) + '</a><span class="fl-count">' + folder.count + (folder.count === 1 ? " item" : " items") + "</span></li>";
  });
  const items = node.items.map(function (item) {
    const out = item.kind === "note";
    const tags = item.tags.length ? '<ul class="fl-tags">' + item.tags.map(function (tag) { return "<li>#" + escapeHtml(tag) + "</li>"; }).join("") + "</ul>" : "";

    return '<li class="fl-row"><span class="fl-date">' + escapeHtml(folderDate(item.date)) + '</span><a class="fl-title' + (out ? " is-note" : "") + '" href="' + escapeHtml(item.url) + '">' + escapeHtml(item.title) + "</a>" +
      (out ? '<span class="fl-kind">note</span>' : "") + tags + "</li>";
  });

  return '<ul class="fl-list">' + folders.concat(items).join("") + "</ul>";
}

function renderFolder(parts) {
  const name = parts.length ? parts[parts.length - 1] : "Library";
  const intros = typeof folderIntros === "object" && folderIntros ? folderIntros : {};
  const intro = intros[parts.join("/")] || (parts.length ? "" : (typeof libraryIntro === "string" ? libraryIntro : "Everything I have written, in folders: posts here and notes from the notes site."));

  show('<h1 class="view-title">' + escapeHtml(name) + "</h1>" +
    (intro ? '<div class="fl-intro">' + renderMarkdown(intro) + "</div>" : "") +
    '<div id="fl-body"><p class="muted">Loading…</p></div>');

  setTitle(name);

  libraryLoad().then(function (items) {
    const holder = document.getElementById("fl-body");

    if (!holder) { return; }

    const node = libraryFind(libraryTree(items), parts);

    if (!node) {
      holder.innerHTML = "<p>There is no folder with this name.</p>";
      return;
    }

    const noun = node.count === 1 ? "item" : "items";

    holder.innerHTML = '<p class="fl-meta"><span>' + node.count + " " + noun + " under this folder.</span></p>" + folderRowsHtml(node);
  });
}

/* The "about" home page: a few paragraphs about you (homeAbout in content.js, written in markdown),
   with the neighbourhood graph on the left and recent writing and the folders on the right. */
function aboutHomeOn() {
  return typeof homeAbout === "string" && homeAbout.trim() !== "";
}

function renderAboutHome() {
  document.body.classList.remove("home-plain");

  // The engraving banner above the title. homeBanner in content.js can point at another picture, or be "" for none.
  const banner = typeof homeBanner === "string" ? homeBanner.trim() : "home-banner.png";

  show((banner ? '<img class="ah-banner" src="' + escapeHtml(banner) + '" alt="" onerror="this.remove()">' : "") +
    '<h1 class="view-title ah-title">' + escapeHtml(typeof homeAboutTitle === "string" && homeAboutTitle ? homeAboutTitle : siteName) + "</h1>" +
    '<div class="ah-text">' + renderMarkdown(homeAbout) + "</div>", "about-home");

  setTitle("");
}


/* ==========================================================================
   Suggestions while writing: type a word you already wrote about (or [[ ) and a small list of your
   posts and notes appears. Enter or a click turns what you typed into a link; Esc closes it.
   ========================================================================== */

function attachLinkSuggest(area, ownKey, extraItems) {
  if (!area || area.dataset.suggest) { return; }

  area.dataset.suggest = "1";

  const box = document.createElement("div");
  let items = [];
  let shown = [];
  let pick = 0;
  let range = null;

  box.className = "suggest-box";
  box.hidden = true;
  document.body.appendChild(box);

  libraryLoad().then(function (list) { items = list; });

  function close() { box.hidden = true; shown = []; range = null; }

  function caretPoint() {
    const mirror = document.createElement("div");
    const style = getComputedStyle(area);

    ["fontFamily", "fontSize", "fontWeight", "lineHeight", "letterSpacing", "paddingTop", "paddingLeft", "paddingRight", "paddingBottom", "borderLeftWidth", "borderTopWidth", "boxSizing", "tabSize"].forEach(function (name) { mirror.style[name] = style[name]; });
    mirror.style.position = "absolute";
    mirror.style.visibility = "hidden";
    mirror.style.whiteSpace = "pre-wrap";
    mirror.style.wordWrap = "break-word";
    mirror.style.width = area.clientWidth + "px";
    mirror.textContent = area.value.slice(0, area.selectionStart);

    const mark = document.createElement("span");

    mark.textContent = "\u200b";
    mirror.appendChild(mark);
    document.body.appendChild(mirror);

    const box2 = area.getBoundingClientRect();
    const x = box2.left + mark.offsetLeft - area.scrollLeft;
    const y = box2.top + mark.offsetTop - area.scrollTop + (parseFloat(style.lineHeight) || 20);

    mirror.remove();

    return { x: x, y: y };
  }

  function find() {
    const caret = area.selectionStart;

    if (caret !== area.selectionEnd) { return null; }

    const before = area.value.slice(0, caret);
    const line = before.slice(before.lastIndexOf("\n") + 1);
    const bracket = /\[\[([^\]\n|]*)$/.exec(line);
    let query;
    let from;
    let label;

    if (bracket) {
      query = bracket[1].trim();
      from = caret - bracket[0].length;
      label = "";
    } else {
      // The last one to three words, but never inside a link or a code span that is already open.
      if (/(\]\([^)]*|`[^`]*|<[^>]*)$/.test(line)) { return null; }

      const words = /((?:[\p{L}\p{N}.+#-]+ ){0,2}[\p{L}\p{N}.+#-]+)$/u.exec(line);

      if (!words) { return null; }

      query = null;
      from = caret - words[1].length;
      label = words[1];
    }

    const lookups = bracket ? [query] : (function () {
      const parts = label.split(" ");
      const out = [];

      for (let i = 0; i < parts.length; i += 1) { out.push(parts.slice(i).join(" ")); }

      return out;
    })();

    for (let i = 0; i < lookups.length; i += 1) {
      const text = lookups[i].toLowerCase();

      if (!bracket && text.length < 3) { continue; }

      const found = items.concat(extraItems ? extraItems() : []).filter(function (item) {
        if (item.key === ownKey || !item.title) { return false; }

        const title = item.title.toLowerCase();

        return !text ? true : bracket ? title.indexOf(text) !== -1 : (title === text || title.indexOf(text) === 0 || title.split(/[\s-]+/).some(function (word) { return word.indexOf(text) === 0 && text.length >= 4; }) || (text.length >= 4 && title.indexOf(text) !== -1));
      }).sort(function (a, b) {
        const at = a.title.toLowerCase();
        const bt = b.title.toLowerCase();

        return (at.indexOf(text) === 0 ? 0 : 1) - (bt.indexOf(text) === 0 ? 0 : 1) || at.length - bt.length;
      }).slice(0, 5);

      if (found.length) {
        const typed = bracket ? "" : lookups[i];

        return { list: found, from: caret - (bracket ? bracket[0].length : typed.length), to: caret, typed: typed, bracket: Boolean(bracket) };
      }
    }

    return null;
  }

  function draw() {
    box.innerHTML = shown.map(function (item, index) {
      return '<button type="button" class="suggest-item' + (index === pick ? " is-on" : "") + '" data-i="' + index + '"><span class="suggest-kind">' + (item.kind === "note" ? "note" : "post") + '</span><span class="suggest-title">' + escapeHtml(item.title) + "</span>" +
        (item.path && item.path.length ? '<span class="suggest-path">' + escapeHtml(item.path.join(" / ")) + "</span>" : "") + "</button>";
    }).join("") + '<p class="suggest-hint">Enter to link, Esc to ignore</p>';
  }

  function open() {
    const hit = find();

    if (!hit) { close(); return; }

    shown = hit.list;
    range = hit;
    pick = 0;
    draw();

    const point = caretPoint();

    box.hidden = false;
    box.style.left = Math.max(8, Math.min(point.x, window.innerWidth - box.offsetWidth - 8)) + "px";
    box.style.top = Math.min(point.y + 4, window.innerHeight - box.offsetHeight - 8) + "px";
  }

  function accept(index) {
    const item = shown[index];

    if (!item || !range) { return; }

    const target = item.kind === "post" ? "post:" + item.id : item.id;
    const label = range.typed && range.typed.toLowerCase() !== item.title.toLowerCase() ? range.typed : "";
    const clean = function (text) { return String(text).replace(/[\[\]|]/g, "").trim(); };
    const link = "[[" + target + "|" + clean(label || item.title) + "]]";

    area.focus();
    area.setSelectionRange(range.from, range.to);

    if (!document.execCommand || !document.execCommand("insertText", false, link)) {
      area.setRangeText(link, range.from, range.to, "end");
      area.dispatchEvent(new Event("input", { bubbles: true }));
    }

    close();
  }

  area.addEventListener("input", function () { open(); });
  area.addEventListener("click", close);
  area.addEventListener("blur", function () { setTimeout(close, 150); });
  area.addEventListener("keydown", function (event) {
    if (box.hidden) { return; }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      pick = (pick + (event.key === "ArrowDown" ? 1 : shown.length - 1)) % shown.length;
      draw();
    } else if (event.key === "Enter" || event.key === "Tab") {
      event.preventDefault();
      accept(pick);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  });
  box.addEventListener("mousedown", function (event) {
    const button = event.target.closest(".suggest-item");

    if (button) { event.preventDefault(); accept(Number(button.dataset.i)); }
  });
}


/* ==========================================================================
   Types and tags: #/types, #/type/<key>, #/tags, #/tag/<a/b>[+<c>]
   ========================================================================== */

function typeRowsHtml(items) {
  return '<ul class="fl-list">' + items.map(function (item) {
    const mat = maturityInfo(item.maturity);
    const where = item.path && item.path.length ? item.path.join(" / ") : "";

    return '<li class="fl-row"><span class="fl-date">' + escapeHtml(folderDate(item.date)) + '</span><a class="fl-title' + (item.kind === "note" ? " is-note" : "") + '" href="' + escapeHtml(item.url) + '">' + escapeHtml(item.title) + "</a>" +
      (mat ? '<span class="fl-kind mat-' + mat.key + '" title="' + escapeHtml(mat.desc) + '">' + mat.glyph + " " + mat.label + "</span>" : "") +
      (where ? '<span class="fl-kind">' + escapeHtml(where) + "</span>" : "") +
      (item.tags.length ? '<ul class="fl-tags">' + item.tags.map(function (tag) { return '<li><a href="' + escapeHtml(libTagsHref([tagParts(tag).join("/")])) + '">#' + escapeHtml(tag) + "</a></li>"; }).join("") + "</ul>" : "") + "</li>";
  }).join("") + "</ul>";
}

function renderTypes() {
  show('<h1 class="view-title">Types</h1><div class="fl-intro"><p>What kind of writing each piece is. Pieces with no type yet stay under Unsorted.</p></div><div id="fl-body"><p class="muted">Loading…</p></div>');
  setTitle("Types");

  libraryLoad().then(function (items) {
    const holder = document.getElementById("fl-body");

    if (!holder) { return; }

    const rows = contentTypeList().map(function (type) {
      const count = items.filter(function (item) { return item.type === type.key; }).length;

      return count ? '<li class="fl-row fl-folder"><a class="fl-title" href="' + escapeHtml(libTypeHref(type.key)) + '">' + escapeHtml(type.label) + '</a><span class="fl-desc">' + escapeHtml(type.desc) + '</span><span class="fl-count">' + count + "</span></li>" : "";
    });
    const unsorted = items.filter(function (item) { return !item.type; }).length;

    if (unsorted) { rows.push('<li class="fl-row fl-folder"><a class="fl-title" href="' + escapeHtml(libTypeHref("unsorted")) + '">Unsorted</a><span class="fl-desc">Not given a type yet.</span><span class="fl-count">' + unsorted + "</span></li>"); }

    holder.innerHTML = '<ul class="fl-list">' + rows.join("") + '</ul><p class="fl-meta"><a href="' + escapeHtml(libTagsHref()) + '">Browse all tags</a></p>';
  });
}

function renderType(key) {
  const info = typeInfo(key);
  const name = key === "unsorted" ? "Unsorted" : info ? info.label : "Type";

  show('<h1 class="view-title">' + escapeHtml(name) + '</h1><div class="fl-intro"><p>' + escapeHtml(key === "unsorted" ? "Pieces that have not been given a type yet." : info ? info.desc : "There is no type with this name.") + '</p></div><div id="fl-body"><p class="muted">Loading…</p></div>');
  setTitle(name);

  libraryLoad().then(function (all) {
    const holder = document.getElementById("fl-body");

    if (!holder) { return; }

    const items = all.filter(function (item) { return key === "unsorted" ? !item.type : item.type === key; });
    const view = { q: "", sort: "new", mat: "" };

    function draw() {
      const q = view.q.trim().toLowerCase();
      let list = items.filter(function (item) {
        return (!view.mat || item.maturity === view.mat) && (!q || (item.title + " " + item.tags.join(" ") + " " + item.path.join(" ")).toLowerCase().indexOf(q) !== -1);
      });

      list = list.slice().sort(function (a, b) {
        if (view.sort === "az") { return a.title.localeCompare(b.title); }
        if (view.sort === "old") { return String(a.date).localeCompare(String(b.date)); }
        if (view.sort === "rev") { return String(b.updated).localeCompare(String(a.updated)); }

        return String(b.date).localeCompare(String(a.date));
      });

      const tagCounts = {};

      items.forEach(function (item) { item.tags.forEach(function (tag) { const top = tagParts(tag)[0]; if (top) { tagCounts[top] = (tagCounts[top] || 0) + 1; } }); });

      holder.innerHTML = '<p class="fl-meta"><span>' + items.length + (items.length === 1 ? " piece" : " pieces") + (list.length !== items.length ? ", " + list.length + " shown" : "") + '</span></p>' +
        '<div class="org-bar"><input id="t-q" type="search" placeholder="Search this type" value="' + escapeHtml(view.q) + '">' +
        '<select id="t-sort">' + [["new", "Newest first"], ["old", "Oldest first"], ["rev", "Recently revised"], ["az", "A to Z"]].map(function (o) { return '<option value="' + o[0] + '"' + (view.sort === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>" +
        '<select id="t-mat"><option value="">Any maturity</option>' + MATURITY_STAGES.map(function (st) { return '<option value="' + st.key + '"' + (view.mat === st.key ? " selected" : "") + ">" + st.label + "</option>"; }).join("") + "</select></div>" +
        (Object.keys(tagCounts).length ? '<ul class="tag-chips">' + Object.keys(tagCounts).sort().map(function (tag) { return '<li><a href="' + escapeHtml(libTagsHref([tag])) + '">#' + escapeHtml(tag) + " <i>" + tagCounts[tag] + "</i></a></li>"; }).join("") + "</ul>" : "") +
        (list.length ? typeRowsHtml(list) : "<p>Nothing here.</p>");

      const q2 = document.getElementById("t-q");

      q2.addEventListener("input", function () { view.q = q2.value; const at = q2.selectionStart; draw(); const again = document.getElementById("t-q"); again.focus(); again.setSelectionRange(at, at); });
      document.getElementById("t-sort").addEventListener("change", function (event) { view.sort = event.target.value; draw(); });
      document.getElementById("t-mat").addEventListener("change", function (event) { view.mat = event.target.value; draw(); });
    }

    draw();
  });
}

function tagTreeHtml(node, depth) {
  return '<ul class="tag-tree">' + node.children.map(function (child) {
    return '<li><a href="' + escapeHtml(libTagsHref([child.path.join("/")])) + '">' + escapeHtml(child.name) + " <i>" + child.count + "</i></a>" + (child.children.length ? tagTreeHtml(child, depth + 1) : "") + "</li>";
  }).join("") + "</ul>";
}

function renderTags(wanted) {
  const title = wanted.length ? wanted.map(function (tag) { return "#" + tag; }).join(" + ") : "Tags";

  show('<h1 class="view-title">' + escapeHtml(title) + '</h1><div id="fl-body"><p class="muted">Loading…</p></div>');
  setTitle(title);

  libraryLoad().then(function (items) {
    const holder = document.getElementById("fl-body");

    if (!holder) { return; }

    const tree = tagTree(items);

    if (!wanted.length) {
      holder.innerHTML = tree.children.length ? '<p class="fl-meta"><span>Sub-tags sit inside their parent: technology/linux counts under technology.</span></p>' + tagTreeHtml(tree, 0) : "<p>No tags yet.</p>";
      return;
    }

    // Pieces that carry every wanted tag (or a sub-tag of it).
    const hits = items.filter(function (item) {
      return wanted.every(function (tag) { return item.tags.some(function (own) { return tagWithin(own, tag); }); });
    }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    const last = wanted[wanted.length - 1];
    let node = tree;

    tagParts(last).forEach(function (part) { node = node && node.children.filter(function (c) { return c.name.toLowerCase() === part.toLowerCase(); })[0]; });

    const subs = node && node.children.length ? '<h2 class="fl-sub">Sub-tags</h2>' + tagTreeHtml(node, 0) : "";
    const related = {};

    hits.forEach(function (item) { item.tags.forEach(function (tag) { if (!wanted.some(function (w) { return tagWithin(tag, w); })) { related[tagParts(tag).join("/")] = (related[tagParts(tag).join("/")] || 0) + 1; } }); });

    const relatedKeys = Object.keys(related).sort(function (a, b) { return related[b] - related[a] || a.localeCompare(b); }).slice(0, 12);

    holder.innerHTML = '<p class="fl-meta"><span>' + hits.length + (hits.length === 1 ? " piece" : " pieces") + '</span> <a href="' + escapeHtml(libTagsHref()) + '">All tags</a></p>' + subs +
      (relatedKeys.length ? '<h2 class="fl-sub">Often together with</h2><ul class="tag-chips">' + relatedKeys.map(function (tag) { return '<li><a href="' + escapeHtml(libTagsHref(wanted.concat([tag]))) + '">+ #' + escapeHtml(tag) + " <i>" + related[tag] + "</i></a></li>"; }).join("") + "</ul>" : "") +
      (hits.length ? typeRowsHtml(hits) : "<p>Nothing carries all of these tags.</p>");
  });
}


/* ==========================================================================
   Garden: #/garden. Numbers and lists worked out from what is published.
   ========================================================================== */

function gardenBars(rows, total) {
  return '<ul class="gd-bars">' + rows.map(function (row) {
    return '<li><span class="gd-label">' + escapeHtml(row.label) + '</span><span class="gd-bar"><i style="width:' + Math.max(2, Math.round(row.count / Math.max(1, total) * 100)) + '%"></i></span><span class="gd-num">' + row.count + "</span></li>";
  }).join("") + "</ul>";
}

function gardenList(items, extra) {
  return '<ul class="gd-list">' + items.map(function (item) {
    return '<li><a href="' + escapeHtml(item.url) + '">' + escapeHtml(item.title) + "</a>" + (extra ? '<span class="gd-note">' + escapeHtml(extra(item)) + "</span>" : "") + "</li>";
  }).join("") + "</ul>";
}

function renderGarden() {
  show('<h1 class="view-title">Garden</h1><div class="fl-intro"><p>The state of everything published here, worked out from the posts and notes themselves.</p></div><div id="fl-body"><p class="muted">Loading…</p></div>');
  setTitle("Garden");

  libraryLoad().then(function (items) {
    const holder = document.getElementById("fl-body");

    if (!holder) { return; }

    const posts = items.filter(function (item) { return item.kind === "post"; });
    const notes = items.filter(function (item) { return item.kind === "note"; });
    const words = items.reduce(function (sum, item) { return sum + (item.kind === "note" ? item.words || 0 : relPlain(item.body).split(/\s+/).filter(Boolean).length); }, 0);
    const tagSet = {};

    items.forEach(function (item) { item.tags.forEach(function (tag) { tagSet[tagKey(tag)] = true; }); });

    const folders = {};

    items.forEach(function (item) { for (let i = 1; i <= item.path.length; i += 1) { folders[item.path.slice(0, i).join("/").toLowerCase()] = true; } });

    const typeRows = contentTypeList().map(function (type) { return { label: type.label, count: items.filter(function (item) { return item.type === type.key; }).length }; });
    const unsorted = items.filter(function (item) { return !item.type; }).length;

    if (unsorted) { typeRows.push({ label: "Unsorted", count: unsorted }); }

    const matRows = MATURITY_STAGES.map(function (stage) { return { label: stage.glyph + " " + stage.label, count: posts.filter(function (item) { return item.maturity === stage.key; }).length }; });
    const unset = posts.filter(function (item) { return !item.maturity; }).length;

    if (unset) { matRows.push({ label: "not set", count: unset }); }

    // Posts per month, the last 12 months.
    const months = [];
    const now = new Date();

    for (let i = 11; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");

      months.push({ label: d.toLocaleDateString("en-US", { month: "short", year: "2-digit" }), count: items.filter(function (item) { return String(item.date).slice(0, 7) === key; }).length });
    }

    const topTags = tagTree(items).children.slice(0, 12);
    const ranks = relRanks(posts, function (a, b) { return relLinksTo(a.body, b.id); });
    const incoming = {};
    const outgoing = {};

    posts.forEach(function (a) { posts.forEach(function (b) { if (a !== b && relLinksTo(a.body, b.id)) { outgoing[a.id] = (outgoing[a.id] || 0) + 1; incoming[b.id] = (incoming[b.id] || 0) + 1; } }); });
    notes.forEach(function (note) { (note.posts || []).forEach(function (slug) { incoming[slug] = (incoming[slug] || 0) + 1; }); });

    const linkedPosts = posts.filter(function (item) { return incoming[item.id] || outgoing[item.id]; });
    const central = linkedPosts.slice().sort(function (a, b) { return ranks[b.id] - ranks[a.id]; }).slice(0, 5);
    const orphans = posts.filter(function (item) { return !incoming[item.id] && !outgoing[item.id]; });
    const seedlings = posts.filter(function (item) { return item.maturity === "seedling"; }).sort(function (a, b) { return String(a.updated).localeCompare(String(b.updated)); }).slice(0, 5);
    const revised = posts.filter(function (item) { return item.updated && item.updated !== item.date; }).sort(function (a, b) { return String(b.updated).localeCompare(String(a.updated)); }).slice(0, 5);
    const stat = function (n, label) { return '<div class="gd-stat"><b>' + n.toLocaleString("en-US") + "</b><span>" + label + "</span></div>"; };
    const section = function (title, body) { return body ? '<section class="gd-sec"><h2 class="fl-sub">' + title + "</h2>" + body + "</section>" : ""; };

    holder.innerHTML = '<div class="gd-stats">' + stat(posts.length, "posts") + stat(notes.length, "notes") + stat(words, "words") + stat(Object.keys(tagSet).length, "tags") + stat(Object.keys(folders).length, "folders") + stat(linkedPosts.length, "linked posts") + "</div>" +
      '<p class="gd-actions"><a href="#" data-random>Surprise me</a>' + (seedlings.length ? ' <a href="#" data-random="seedling">Random seedling</a>' : "") + ' <a href="' + escapeHtml(libTypeHref("unsorted")) + '">Unsorted</a> <a href="' + escapeHtml(libTagsHref()) + '">All tags</a></p>' +
      '<div class="gd-grid">' +
      section("By type", gardenBars(typeRows, items.length)) +
      section("By maturity", gardenBars(matRows, posts.length)) +
      section("Written per month", gardenBars(months, Math.max.apply(null, months.map(function (m) { return m.count; })))) +
      section("Top tags", topTags.length ? '<ul class="tag-chips">' + topTags.map(function (node) { return '<li><a href="' + escapeHtml(libTagsHref([node.name])) + '">#' + escapeHtml(node.name) + " <i>" + node.count + "</i></a></li>"; }).join("") + "</ul>" : "") +
      section("Most central", central.length ? gardenList(central, function (item) { return (incoming[item.id] || 0) + " in, " + (outgoing[item.id] || 0) + " out"; }) : "") +
      section("Seedlings to tend", gardenList(seedlings, function (item) { return "since " + folderDate(item.date); })) +
      section("Recently revised", gardenList(revised, function (item) { return folderDate(item.updated); })) +
      section("Not linked to anything", orphans.length ? gardenList(orphans.slice(0, 8)) : "") +
      "</div>";

    holder.addEventListener("click", function (event) {
      const link = event.target.closest("[data-random]");

      if (!link) { return; }

      event.preventDefault();

      const pool = link.dataset.random ? posts.filter(function (item) { return item.maturity === link.dataset.random; }) : posts;

      if (pool.length) { window.location.href = pool[Math.floor(Math.random() * pool.length)].url; }
    });
  });
}