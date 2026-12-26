/* ==========================================================================
  Your site settings
  Edit the values below. Your blog posts live in posts.js, which the
  editor writes for you (open index.html#/write).

  Text in this file can use links and formatting:

    [link text](https://jeffnet.blog)      a hyperlink
    https://jeffnet.blog                   a bare link also works
    **bold**   *italic*
    ![Caption](https://site.com/pic)      an image (About page only)
  ========================================================================== */

const siteName = "jeffnet";

// The picture at the top of the home page. Paste any image or GIF link.
// A link ending in .mp4, .webm or .mov plays as a quiet looping video instead
// (no sound, starts by itself). Keep a video small, a few megabytes at most.
// A video file is far smaller than the same clip as a GIF, so convert GIFs if you can.
// Leave it as "" to hide it.
// (older home picture, now replaced by the one below)
// const homeImage = "https://ik.imagekit.io/rhs5tvh3k/videos/From%20Klickpin.com-%2018%20Stylish%20rustic%20wedding%20sign%20ideas%20that%20instantly%20upgrade%20your%20space%20style%20or%20celebration%20without%20much%20effort%20for%20anyone%20plan%20(1).mp4";

// const homeImage = "https://ik.imagekit.io/rhs5tvh3k/videos/From%20Klickpin.com-%2018%20Stylish%20rustic%20wedding%20sign%20ideas%20that%20instantly%20upgrade%20your%20space%20style%20or%20celebration%20without%20much%20effort%20for%20anyone%20plan%20(1).mp4";

const homeImage = "https://w.wallhaven.cc/full/76/wallhaven-76de9y.jpg";
const homePoster = "";

const homeTimeZone = "Asia/Kolkata";
const notesLink = true;

// Add these to your content.js (any of them is optional).

// The home page background. A colour, or a link to a picture or a video.
//   colour  -> flat colour, text turns black or white by itself
//   picture -> shown as it is, no effect
//   video   -> plays with the VHS / dotted effect (and the Minimal button)
// const homeBackground = "#131212";
const homeBackground = "none";
// const homeBackground = "#131212";
// const homeBackground = "https://ik.imagekit.io/rhs5tvh3k/videos/From%20Klickpin.com-%2018%20Stylish%20rustic%20wedding%20sign%20ideas%20that%20instantly%20upgrade%20your%20space%20style%20or%20celebration%20without%20much%20effort%20for%20anyone%20plan%20(1).mp4";
// const homeBackground = "https://ik.imagekit.io/rhs5tvh3k/videos/spiderman.mp4?updatedAt=1797515828232"; //spiderman
// const homeBackground = "https://ik.imagekit.io/rhs5tvh3k/videos/cherry.mp4"; //blackhole
//const homeBackground = "https://w.wallhaven.cc/full/76/wallhaven-76de9y.jpg"; 

// Your own big lines on the left. One is picked at random on each visit.
// Use \n inside a line to break it.
const homeQuotes = [
];
// const homeQuotes = [];

const homeLines = [
  "But gravity",
  "always wins,",
  "It wears",
  "him out.",
"Math "
];  


const about = `
I am Juman, a 12th standard student who loves to code and explore new technologies. This blog is my personal space, where i share my thoughts, my projects and bits of my life.

There is nothing fancy here. I keep it simple and straight forward, cause i respect your time.

## At a glance
- **Name:** Juman (jeffnet online)
- **Studying:** 12th standard
- **Into:** coding, photography, editing, cinematography, music, and writing about philosophy, art and physics
- **Setup:** on Linux since I was 12, with a pile of [gears](#/gears) I use daily
- **Find me:** [GitHub](https://github.com/emsuregot/), [Instagram](https://www.instagram.com/emsuregot/) and [LinkedIn](https://www.linkedin.com/in/jumandeep)
- **Join our community on discord:** [discord.gg/5DxXADgf2N](https://discord.gg/5DxXADgf2N)

## What I make
I build small desktop apps for myself, mostly black and terminal-style: a task manager with a water tracker, a music player, a YouTube player, and an ASCII art generator. They are all on the [projects](#/projects) page.

The one i am proudest of is Light, my own mp3 player. I wrote about how it started in [I made my own Mp3 player](posts/i-made-my-own-mp3-player.html).

## What I like
- Coding and trying out new tech, even when it breaks.
- Photography and old film cameras, which is why my [wishlist](#/wishlist) looks the way it does.
- Editing, cinematography and drawing. Most of the illustrations on this site are mine.
- Music, anime and movies. See what i am watching and reading on the [media](#/media) page.

## About this blog
I wanted a quiet place of my own, with no feeds and no noise. So this site is plain HTML, CSS and JavaScript, with no framework and no database, hosted on GitHub, and i keep tweaking it myself.

> A small site that you own is worth more than a big one that you rent.

You can follow every change on the [changelog](#/changelog), and see what i am up to right now on the [now](#/now) page.

## Say hi
- Leave a note in the [guestbook](#/guestbook).
- Meet the people i hang out with on the [friends](#/friends) page.
- Send me a message from the [contact](#/contact) page.
- Or email me at [deepjuman@gmail.com](mailto:deepjuman@gmail.com).

I write here whenever i have something worth saying.
`;

const socialLinks = [
{ label: "GitHub", url: "https://github.com/emsuregot/" },
{ label: "LinkedIn", url: "https://www.linkedin.com/in/jumandeep" },
{ label: "Instagram", url: "https://www.instagram.com/emsuregot/" },
{ label: "Discord Server", url: "https://discord.gg/5DxXADgf2N"},
];




const pages = [
{
slug: "music",
title: "Music",
updated: "2026-12-02",
body:  `

What I'm listening to, straight from [ListenBrainz](https://listenbrainz.org/).

   `
},
{
slug: "contact",
title: "Contact",
body: `
The best way to reach me is by email: [deepjuman@gmail.com](mailto:deepjuman@gmail.com).

You can also find me on [GitHub](https://github.com/emsuregot/).


## Reach me OUT. 
*for any grammatical mistakes, or if any link is not working, or if you have any suggestions for the website, or if you want to send message to me just drop it below* >_<
`
}
];


//
//   name         required
//   url          optional, where to open or download it
//   image        optional, an image link
//   tag          optional, a short label such as "Windows app"
//   description  a sentence or two (links and **bold** work here too)
const projectsImage = "https://i.ibb.co/m5QJNbLz/Untitled-Artwork-7.png";
const projects = [


{
name: "Hyoku",
tag: "Windows app",
description: "A black, terminal-style task manager with a water tracker and a pomodoro timer.",
},
{
name: "Light",
tag: "Desktop app",
description: "A black, terminal-style music player for the mp3 files on your computer, with covers and visualizers.",
url: "https://github.com/emsuregot/light"

},
{
name: "youn",
tag: "Desktop app",
description: "A black, terminal-style YouTube player. Paste a link to watch, keep saved videos and playlists, and play at up to 3x speed."
},
{
name: "ASCII art generator",
tag: "Desktop app",
description: "Turns images, text and video into ASCII art in more than ten styles."
}
];

const showEditorLink = false;

const writeSite = "https://write.jeffnet.blog/";

// EDITOR LOGIN
// The editor asks for a username and password before it opens. Only a scrambled copy of them
// (a salted hash) is kept here, never the password itself. To change the password, ask Claude
// for a new block, or delete this block to open the editor without a login.
// Note: this is a door for convenience. The real lock is the GitHub token, because nothing can
// be published without it.
const editorLogin = {
salt: "393605f60d02d15d42c7ae14df1fe569",
iterations: 200000,
hash: "405cad3eee089617fc3b89639829c48c9739480e8a554c628498c2567eb0838f"
};


const autoPhotos = {
folder: "images",
subfolders: true
};

const photos = [
{ url: "https://w.wallhaven.cc/full/q2/wallhaven-q2r82d.png", caption: "My current wallpaper", date: "2026-11-29" },
{ url: "https://i.pinimg.com/736x/27/23/ce/2723cec406448d942291e1f17863f011.jpg", caption: "pinterest image", date: "2026-11-27" },
{ url: "https://i.pinimg.com/736x/d6/64/35/d6643594eb62156a631eb60685b72a16.jpg", caption: "pinterest image", date: "2026-11-26" },
{ url: "https://i.pinimg.com/736x/31/1f/62/311f62f99e0ed3d6a39ed58a6010f5a8.jpg", caption: "pinterest image" },
{ url: "https://i.pinimg.com/736x/8b/76/fe/8b76feb327f04925b8891d93e51eaab7.jpg", caption: "pinterest image" },
{ url: "https://i.pinimg.com/736x/a1/d3/f9/a1d3f9ecc8ed1fce033e33c0a5e11382.jpg", caption: "pinterest image" },
{ url: "https://i.pinimg.com/1200x/ea/85/29/ea85290f2da8c03b972516485175e1e2.jpg", caption: "pinterest image" },
{ url: "https://i.pinimg.com/736x/a1/c9/8c/a1c98c193a1fec791030d0780113c598.jpg", caption: "pinterest image" },  
];


// lists
const lists = [
{
slug: "wishlist",
title: "Wishlist",
intro: "one day soon.",
items: [
{
title: "Samsung SMX C10",
note: "The Samsung SMX-C10 is a compact, standard-defination flash-memory camrecorder released in 2009.",
tag: "Camera",
image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSQdWNEUcj3W5HxnDDGCyr-9lg0Fkrp3aQKJirR7S0SIJcFekzPqMMdbsk&s=10",
url: "posts/samsung-smx-c10.html"
},
{
title: "Yashica Electro 35 CC",
note: "Vintage 35mm film rangefinder camera with a beautiful retro design.",
tag: "Camera",
image: "https://natural-camera.com/cdn/shop/products/s-DSC05677_1024x1024%402x.jpg?v=1692316186",
url: "posts/yashica-electro-35-cc.html"
},
{
title: "Sony Handycam DCR-SR47E Silver",
note: "Vintage silver HDD camcorder with a nostalgic Y2K aesthetic, will probably get this before yashica, by this december",
tag: "Camera",
image: "https://d17bck4wpaw2mg.cloudfront.net/att/a/2/7/u/a27u08/l5b6.jpg"
},
]
},
{
slug: "books",
title: "Books",
intro: "Books I'm reading or recommend. \n\n![](https://i.ibb.co/rGJf9wP1/Untitled-Artwork-5.png)",
items: [
{
title: "Structure and Interpretation of Computer Programs",
author: "Abelson and Sussman",
tag: "Reading",
progress: 40,
isbn: "9780262510875",
note: "Slow going, worth it."
},

]
},
{
slug: "gears",
title: "Gears",
intro: "Devices and tools I use daily.\n\n![](https://i.ibb.co/67XcBxH7/Your-paragraph-text.png)",
items: [
{
title: "iPhone 12 mini",
category: "Phone",
specs: ["iOS", "Small size"],
since: "2026",
note: "Compact smartphone.",
image: "https://www.designinfo.in/wp-content/uploads/2022/09/Apple-IPhone-12-Mini-Black-6-485x485.jpg"
},
{
title: "iPad Air M1",
category: "iPad",
specs: ["iPadOS", "M1 chip"],
since: "2024",
note: "Tablet.",
image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRWosf_EaWMeJ-_eNPcycEt3bcdynOM60Q6WSuNZOUMttRHhddND2kUQtu1&s=10"
},
{
title: "realme 9i",
category: "Phone",
specs: ["Android", "Large display"],
since: "2024",
note: "Android smartphone.",
image: "https://rukminim3.flixcart.com/image/480/480/xif0q/mobile/o/b/a/-original-imaghbequzj25wy2.jpeg?q=90"
},
{
title: "Nokia 2660 Flip",
category: "Phone",
specs: ["KaiOS", "Flip phone"],
since: "2025",
note: "Classic flip phone.",
image: "https://image-cdn.ubuy.com/500_500_100/6a6d1c1ba96bd5867707c040-ubuy-online-shopping.jpg"
},
{
title: "HP Old Office",
category: "Laptop",
specs: ["Arch Linux", "Windows"],
since: "2023",
note: "Old office laptop. Arch and windows.",
image: "https://rukmini1.flixcart.com/image/1500/1500/xif0q/computer/6/k/x/-original-imahg4utufuguhnn.jpeg?q=70"
},
{
title: "Casio F-91W",
category: "Watch",
specs: ["Digital", "Resin strap"],
since: "2024",
note: "Classic digital watch.",
image: "https://www.casio.com/content/dam/casio/product-info/locales/in/en/timepiece/product/watch/F/F9/F91/f-91w-3/assets/F-91W-3.png.transform/main-visual-sp/image.png"
},
{
title: "Casio F-91W Chain",
category: "Watch",
specs: ["Digital", "Metal chain strap"],
since: "2024",
note: "F-91W with a metal chain strap.",
image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcR_CYfImxMeNTgE9gHv9-It6X7i0ICqSp91DyQx5YXNa6AQUdXBYw56Vrc&s=10"
},
{
title: "Apple Wired EarPods",
category: "Headphones",
specs: ["Wired", "Apple"],
since: "2025",
note: "Apple wired earphones.",
image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT07vhZJddMwjnRvPPc2yYaH19S9I3pS1NILsJ8cQ3TLtcYjKShErhw1GQw&s=10"
},
{
title: "Tangzu Wan'er SG2 RedLion Edition",
category: "Headphones",
specs: ["Wired", "In-ear monitors", "RedLion Edition"],
since: "2026",
note: "Wired in-ear monitors.",
image: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS5kFGHzb8GsiVuLH9D1aqsryhDbiUZpeG-Jf3l_zSVmw&s=10"
},
{
title: "realme Buds T310",
category: "Headphones",
specs: ["Bluetooth", "Wireless", "ANC"],
since: "2025",
note: "True wireless earbuds.",
image: "https://rukmini1.flixcart.com/image/1500/1500/xif0q/headphone/p/6/n/buds-t310-realme-enriched-transparent-original-imahe6hbc29h58rk.png?q=70"
}

]
}
];


const siteUrl = "https://jeffnet.blog";



const music = {
// Your ListenBrainz username (the name in your profile address: listenbrainz.org/user/<name>).
username: "emsuregot",

page: "music",


sidebar: true
};


const newsletter = {
username: "jeffnet",
title: "Newsletter",
text: "I may send few updates about my site or life update kinda stuff, so if you want to subscribe, you can do it here.",
page: "newsletter",
posts: false,
archive: true
};



const contact = {
endpoint: "https://api.web3forms.com/submit",
extra: {
access_key: "d62799a5-4d37-4f1e-95b3-eb730424dec6"
}
};


const art = {
instagram: "https://www.instagram.com/emsuregot/",
behold: "https://feeds.behold.so/mu4VZJ4BWtT3CRP6O8GI",
items: [
{ url: "https://ik.imagekit.io/rhs5tvh3k/radiohead.png?updatedAt=1791742477629", caption: "Radiohead", date: "2026-11-20", link: "" },
{ url: "https://ik.imagekit.io/rhs5tvh3k/localtrain.png?updatedAt=1791742474014", caption: "Local train", date: "2026-11-10" }
]
};



const media = {
page: "media",
title: "Media",

intro: "What I'm watching and reading, and what I've loved.",


anilist: "z4dsu",


tmdb: "ff2161e7c4ffc8c1ca9d5b0a7084714c",


items: [
{ type: "movie", title: "Sex Drive", status: "Watched", year: 2008, rating: 9},
{ type: "movie", title: "Accepted", status: "Watched", year: 2006, rating: 9},
{ type: "movie", title: "The girl next door", status: "Watched", year: 2004, rating: 9},
{ type: "movie", title: "Orange County", status: "Watched", year: 2002, rating: 9},
{ type: "movie", title: "The perfect score", year:2004, status: "On hold"},
{ type: "movie", title: "Road Trip", year: 2000, status: "Watched", rating: 9},
{ type: "movie", title: "EuroTrip", year: 2004, status: "Watched", rating: 9},
{ type: "movie", title: "Superbad", year: 2007, status: "Watched", rating: 9},

{ type: "book", title: "Three Days of Happiness", author: "Sugaru Miaki", status: "Reading", progress: 0, isbn: "", image:"https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx97553-vqJj5DFS8v2p.jpg" },
]
};




const bookmarks = {
page: "bookmarks",
title: "Bookmarks",
intro: "Sites and tools I keep coming back to.",
items: [
{ title: "Film cam India", url: "https://www.filmcam.in/", category: "Photography", note: "Film cameras, film and accessories in India." },
{ title: "MDN Web Docs", url: "https://developer.mozilla.org", category: "Code", note: "Where I look things up when I forget how the web works." },
{ title: "Can I use", url: "https://caniuse.com", category: "Code", note: "Checks whether a browser feature is safe to use." },
{ title: "Coolors", url: "https://coolors.co", category: "Design", note: "Colour palettes in a few seconds." },
{ title: "Wallhaven", url: "https://wallhaven.cc", category: "Design", note: "Where my wallpapers come from." },
{ title: "35mmc", url: "https://35mmc.com", category: "Photography", note: "Film cameras, reviews and stories." },
{ title: "AniList", url: "https://anilist.co", category: "Watch and listen", note: "My anime list lives here." },
{ title: "Last.fm", url: "https://www.last.fm", category: "Watch and listen", note: "Keeps track of what I listen to." },
{ title: "Letterboxd", url: "https://letterboxd.com", category: "Watch and listen", note: "A diary for films." }
]
};




const navGroups = [
{ label: "Gallery", routes: ["art", "photos"] },
{ label: "Library", routes: ["media", "music", "bookmarks"] },
{ label: "Stuff", routes: ["wishlist", "gears"] },
{ label: "Me", routes: ["now", "changelog", "about", "friends", "buttons", "guestbook", "contact", "newsletter"] }
];



const changelog = {
page: "changelog",
title: "Changelog",
intro: "Everything I change on this site, newest first.",


auto: {
ignore: [],
skipWrittenDays: true,
tag: "Commits",
title: "Updates"
},

entries: [
{
date: "2026-12-11",
time: "23:59",
tag: "commits",
id: "favicons",
title: "Favicons, a new logo and a few fixes",
body: `

- Added favicons for the site.
- you can read more about it [here]("https://notes.jeffnet.blog/biu443yh")

`
},
{
date: "2026-12-04",
time: "09:00",
tag: "New",
id: "share-schedule-uploads",
title: "Share buttons, scheduled posts, picture uploads and more",
body: `
- Every post now has **share** buttons (copy link, X and WhatsApp) and a thin reading progress line at the top.
- A post dated in the future now stays hidden until its day. Nice for writing ahead.
- The editor can upload pictures straight to this site: drop one in, paste one, or press Upload image.
- A new "page not found" page, with a doodle, for addresses that don't exist.
- Added a sitemap and a robots file, so search engines can find the posts.
`
},
{
date: "2026-12-03",
time: "09:00",
tag: "Update",
id: "code-tables-sorting",
title: "Code blocks, tables and a tidier Writing page",
body: `
- Posts can now have code blocks, with a Copy button, and tables.
- Writing now lists posts by their date, newest first, even if they were added in a different order.
`
},
{
date: "2026-12-02",
time: "18:30",
tag: "New",
id: "music-is-back",
title: "Music is back, with ListenBrainz",
body: `
- The [music](#/music) page is working again. It now reads from [ListenBrainz](https://listenbrainz.org/), which is free and open source.
- It shows what i played last, my recent listens, and my top albums and artists.
- The editor now saves drafts by itself, in the browser and on GitHub, so they don't get lost.
`
},
{
date: "2026-12-02",
time: "08:30",
tag: "New",
id: "archive-page",
title: "An archive of every post",
body: `
- New [archive](#/archive) page, found under Writing in the sidebar. It lists every post by year, newest first, and you can search it.
`
},
{
date: "2026-12-02",
time: "08:10",
tag: "Update",
id: "better-about",
title: "A better About page",
body: `
- The [about](#/about) page now has sections: a quick summary, what i make, what i like, and why this blog exists.
- The banner on it is the illustration that used to sit inside the text.
`
},
{
date: "2026-12-02",
time: "07:35",
tag: "Update",
id: "removing-music-page",
title: "Removing Music page",
body: `- The Music page is now removed, as it was not working properly and was not being used.
     
- The lastfm API is now deprecated since it asked for a paid plan to use it, so i have removed the music page and the lastfm API from the site. I have found an alternative called [ListenBrainz](https://listenbrainz.org/) which is free and open source, but they also going through some email verification issues, so i will be adding it later when it is fixed.
`
},
{
date: "2026-12-01",
time: "22:10",
tag: "New",
id: "writing-categories",
title: "Categories in Writing",
body: `
- Writing is now a folder in the sidebar, with a page for each category, like Personal and Tech.
`
},
{
date: "2026-12-01",
time: "16:40",
tag: "New",
id: "contents-guestbook-friends",
title: "Table of contents, a guestbook and friends",
body: `
- Longer posts now start with a table of **contents**, made from their headings, so you can jump to a part.
- Added a [guestbook](#/guestbook), where you can leave a message with a GitHub account.
- Added a [friends](#/friends) page, with people I know and where to find them.
`
},
{
date: "2026-12-01",
time: "14:11",
tag: "Update",
id: "banners",
title: "Added banners to the pages",
body: `

- added few banners to the pages. Cooking more.`

},
{
date: "2026-12-01",
time: "11:40",
tag: "New",
body: `
     - Added comments on [blog posts](#/writing) using GitHub accounts.
     `
},
{
date: "2026-12-01",
title: "Update dots, shareable links and a Now history",
tag: "Recent",
body: `
- A small dot in the sidebar now shows when the changelog or [Now](#/now) has something new since your last visit.
- Every changelog entry has its own link. Use "Copy link" under its date to share it.
- The Now page keeps a history of my older snapshots, so you can see how things changed.
`
},
{
date: "2026-12-01",
title: "Changelog page",
tag: "",
body: `
- Added this changelog, written as a thread.
- Posts, pages and photos are linked from the sidebar under **Me**.
`
},
{
date: "2026-11-30",
title: "Bookmarks, wishlist and home video",
tag: "",
body: `
- Added a [bookmarks](#/bookmarks) page for sites I use often.
- Added a [wishlist](#/wishlist) page.
- A looping mp4 video now plays on the home page.
- Posts can now be commented on with a GitHub account.
`
}
]
};



const nowSite = "https://now.jeffnet.blog/";

const nowFeed = {
page: "now",
title: "Now",
updated: "2026-12-01",
entries: [
{
date: "2026-12-03",
time: "14:33",
title: "idle",
id: "idle",
body: `Writing blogs and making it more smoother.`},
{
date: "2026-12-01",
time: "11:40",
title: "Working on illustrations and banners",
id: "illustrations and banners",
body: `

- Writing a [blog](#/writing) post about the website, and how it is made.
- Working on banners and illustrations for each page.
- changed the [now](#/now) page to a feed of updates, so that you can see what i am working on and what i have done.
- The [changelog](#/changelog) page is now live, where you can see all the updates i have made to the website.
`
},
{
date: "2026-12-01",
title: "New features and updates",
id: "new-features",
body: `


## Working on
- changelog page.
- Working on illustrations.

## New!
- Check out blog posts, you can comment on them using github account.
- You can check out my [wallpaper](https://jeffnet.blog/index.html#/photos/hmg2hl) now.
- Added a [bookmarks](#/bookmarks) page, where i will be adding the sites i like and use frequently.
- Added a beautiful mp4 video on the home page.
- Check out the [wishlist](#/wishlist) page, where i will be adding the things i want to buy in the future.



![](https://i.ibb.co/m5QJNbLz/Untitled-Artwork-7.png)

## What's next?
- adding a changelog page, so that you can see the updates i make to the website.

I have added most of the illustrations i did in minutes, tho in [photos](#/photos), the pictures are **not mine**. I have saved all the links of the pictures i have used in the website, will probably look after some fast image hosting website and then put the images i clicked. I will try to add more of my illustrations in the future.

![unknown](https://i.pinimg.com/736x/a1/d3/f9/a1d3f9ecc8ed1fce033e33c0a5e11382.jpg)

## Just chilling

Sitting idle or probably listening to [music](#/music)

https://i.ibb.co/JWPR3qPf/Untitled-Artwork-8.png
`
}
]
};




const updateBadges = ["changelog", "now"];




const comments = {
repo: "emsuregot/blogs",
repoId: "R_kgDOV_Un6w",
category: "Announcements",
categoryId: "DIC_kwDOV_Un684DMXQv",

reactions: true
};


const banners = {
default: "https://ik.imagekit.io/rhs5tvh3k/artphotosmediabookmarks(2).png",
art: "https://ik.imagekit.io/rhs5tvh3k/Art,_Photos,_media,bookmarks.png",
music: "https://ik.imagekit.io/rhs5tvh3k/general%20page.png",
wishlist: "https://i.ibb.co/Y4kJxB46/Untitled-Artwork-3.png",
about: "https://i.ibb.co/fYXHMHw7/Untitled-Design.jpg",
archive: "",
friends: "https://i.ibb.co/2YYTmYcH/friends-banner.png",
photos: "https://i.ibb.co/LDVxBc25/photos-banner.png",
media: "https://i.ibb.co/FbgX5TwR/media-banner.png",
bookmarks: "https://i.ibb.co/gcshb34/bookmarks-banner.png",
gears: "https://i.ibb.co/b58fGQww/gears-banner.png",
now: "https://i.ibb.co/xtgYfws9/now-banner.png",

writing: "https://i.ibb.co/yFZK8qNz/Untitled-Artwork-4-1.png"


};



const tableOfContents = {
minHeadings: 2,
title: "Contents"
};




const guestbook = {
page: "guestbook",
title: "Guestbook",
intro: "Say hi, leave a note, or tell me what you think of the site.",
term: "guestbook"
};



const friends = {
page: "friends",
title: "Friends",
intro: "People I know on the internet, and where you can find them.",
items: [
{
name: "Harshita Baruah",
url: "https://www.linkedin.com/in/harshita-baruah-81ab7b453/",
note: "My best friend and my go-to person. She is currently a student at Handique Girls' College pursuing philosophy.",
image: "https://media.licdn.com/dms/image/v2/D4D03AQH2cQPR1Ft78w/profile-displayphoto-scale_400_400/B4DaI7TysTJUAg-/0/1796291374889?e=1798070400&v=beta&t=I7Vu_Uu0k5ox-2OUsRSsstaiuc0EB5a8seKYcr7Yf64",
links: [
{ label: "Instagram", url: "https://www.instagram.com/hiyaoexcw" },
{ label: "LinkedIn", url: "https://www.linkedin.com/in/harshita-baruah-81ab7b453/" }
]
},
{
name: "Arka Prabha Dey",
url: "https://github.com/arkaprabhadey11",
note: "My working collegue and a friend. He is a data science student.",
image: "https://instagram.fgau1-2.fna.fbcdn.net/v/t51.82787-19/670487983_18154644679456910_361819735978587600_n.jpg?stp=dst-jpg_s150x150_tt6&_nc_cat=103&_nc_map=urlgen_bucketless&ig_cache_key=GK-V9ieOeCSbjX9AANC1ugMicQUFbmNDAQAB1501500j-ccb7-5&ccb=7-5&_nc_sid=669407&efg=eyJ2ZW5jb2RlX3RhZyI6InByb2ZpbGVfcGljLnd3dy4xMDgwLkMzIn0%3D&_nc_ohc=d7nde_g48QYQ7kNvwGZjr71&_nc_oc=AdrXfPkZ7lQm_yZ0TBicTwdBqYcF91dUtR078Z-5O84vXZlZRrkPlyc1Z8vf_JiX5iU&_nc_zt=24&_nc_ht=instagram.fgau1-2.fna&_nc_gid=R96TtGEsiyfRysNgXhYBzQ&_nc_ss=7bbaf&_nc_ct=RQosPBUCFQIAAAA&oh=00_AQVr7GX-EAfphV5QVPFTk3uB8YuQIx9zeRZuT_pEmpvNxg&oe=6B14B5B3",
links: [
{ label: "GitHub", url: "https://github.com/arkaprabhadey11" },
{ label: "Instagram", url: "https://www.instagram.com/adi_ark_____/" }
]
},
{
name: "Binit Baro",
url: "https://www.linkedin.com/in/b-jordan-a3b605453/",
note: "My working collegue and a friend. He is currently studying MBBS.",
image: "https://media.licdn.com/dms/image/v2/D4E03AQEwXuzIV0Xefw/profile-displayphoto-scale_400_400/B4EaIx9bg9JwAg-/0/1796134518764?e=1797465600&v=beta&t=WgwOU0B_dUr5sBFyEert1cRwZ1RMhA_N0ZuNsWnTu8M",
links: [
{ label: "Instagram", url: "https://www.instagram.com/ig_jordxn/" },
{ label: "LinkedIn", url: "https://www.linkedin.com/in/b-jordan-a3b605453/" },
{ label: "X", url: "https://x.com/Janardhan_433"}
]
},
{
name: "Mishil",
url: "https://www.linkedin.com/in/ozashwita-bharadwaj-32393a298/",
note: "One of my friends. Currently working at Reuters as a Desk Editor. Glad to have her in my little corner of the internet!",
image: "https://media.licdn.com/dms/image/v2/D5603AQHgfS11EaSWEA/profile-displayphoto-scale_400_400/B56Z6tVg00JMAk-/0/1781024559532?e=1797465600&v=beta&t=eV2e9TJfjRu94x8QR8sDAs8TBL4lfDdrjQpMOHYwz3Q",
links: [
{ label: "LinkedIn", url: "https://www.linkedin.com/in/ozashwita-bharadwaj-32393a298/" }
]
},
{
name: "Raj Shekhar",
url: "https://www.instagram.com/myfibersmucks/",
note: "Currently studying at Cotton University. Has a lovely taste in art, illustrations, and music.",
image: "https://instagram.fgau1-1.fna.fbcdn.net/v/t51.82787-15/573211691_18065849996528074_4470136211743880037_n.heic?stp=dst-jpg_e35_tt6&_nc_cat=106&_nc_map=urlgen_bucketless&ig_cache_key=Mzc1NzQ5NjE3MDkxMDQwNTAwMg%3D%3D.3-ccb7-5&ccb=7-5&_nc_sid=58cdad&efg=eyJ2ZW5jb2RlX3RhZyI6IkZFRUQueHBpZHIuMTQ0MC5zZHIucmVndWxhcl9waG90by5DMy5EOSJ9&_nc_ohc=-NH3IJ-mPpIQ7kNvwGs3Kr-&_nc_oc=Adroboy9-t0TkZyOnuqbcJj1Y2VUHnp4BI-e6hgIeruQHbhhWU-HNQkFtEc-a-YZc8tB8Kqox0Z5gaQ3TUb9X1UB&_nc_zt=23&_nc_ht=instagram.fgau1-1.fna&_nc_gid=C9yOasJsUaMu_INEHAAw1A&_nc_ss=7b7a8&_nc_ct=FQQlAhUKLDwVCBUCJQQAAAA&oh=00_AQVpz17Uz1pNWjZjGOBc0pZnXKQ7JTNhYW3TdGjcge0Q_Q&oe=6B22884B",
links: [
{ label: "Instagram", url: "https://www.instagram.com/myfibersmucks/" }
]
}
]
};




const writingCategories = [
{ slug: "blogs", title: "Blogs", intro: "Life, thoughts, codes, happening" },
{ slug: "review", title: "Review", intro: "Products and services I've tried." },
{ slug: "articles", title: "Articles", intro: "Shorter pieces and quick notes." },
];



const analytics = {
goatcounter: "emsuregot"

};




const seo = {
author: "Juman",
description: "Juman's personal blog about code, small desktop apps, photography, art and music."
};


const buttons = {
page: "buttons",
title: "Buttons",
intro: "Tiny 88x31 buttons, the way the old web did it. Here is mine, and the ones i like.",
mine: [
{ image: "jeffnet-button.gif" },
{ image: "jeffnet-button-light.gif" }
],
items: [
{ name: "GitHub", url: "https://github.com/emsuregot/", image: "buttons/github.png" },
{ name: "Instagram", url: "https://www.instagram.com/emsuregot/", image: "buttons/instagram.png" },
{ name: "LinkedIn", url: "https://www.linkedin.com/in/jumandeep", image: "buttons/linkedin.png" },
{ name: "RSS feed", url: "https://jeffnet.blog/feed.xml", image: "buttons/rss.png" },
{ name: "Light, my mp3 player", url: "https://github.com/emsuregot/light", image: "buttons/light.png" },
{ name: "ListenBrainz", url: "https://listenbrainz.org/user/emsuregot/", image: "buttons/listenbrainz.png" },
{ name: "AniList", url: "https://anilist.co/user/z4dsu", image: "buttons/anilist.png" },
{ name: "Arch Linux", url: "https://archlinux.org/", image: "buttons/arch.png" },
{ name: "Plain HTML", url: "https://developer.mozilla.org/", image: "buttons/plainhtml.png" },
{ name: "No ads", url: "https://jeffnet.blog/", image: "buttons/noads.png" },
{ name: "Guestbook", url: "https://jeffnet.blog/index.html#/guestbook", image: "buttons/guestbook.png" },
{ name: "Film lives", url: "https://35mmc.com", image: "buttons/film.png" },
{ name: "Neocities", url: "https://neocities.org/", image: "buttons/neocites.png" },
{ name: "Wiby", url: "https://wiby.me/", image: "buttons/wiby.png" }
]
};



const notesRepo = "emsuregot/notes";
const notesSite = "https://notes.jeffnet.blog/";

const pond = { fish: 3, gold: 1 };
const postArt = false;


/* ==========================================================================
   GOOGLE SHEET
   Media, Wishlist, Gears and Bookmarks can also come from one Google Sheet with the tabs
   Media, Wishlist, Gears and Bookmarks (shared as "Anyone with the link can view").
   Rows from the sheet go in front of the ones written in this file (same title = the sheet wins).
   ========================================================================== */
const sheets = {
  id: "1VIrCawo-zot6EP7q8JXmhCw4pQhIi0jZAHe5alzxOvk"
};

// The home page text (markdown). Delete this block (or set it to "") to get the old home page back.
const homeAbout = `

---
Hi, my name is Juman Deep Bharati, although I've spent a considerable amount of my life on the internet going by Jeff. I'm an 18-year-old high school student from India, currently studying Mathematics, Physics and Chemistry. I'm still figuring out what I'd like to pursue academically, somewhere around Computer Science, Artificial Intelligence and Data Science, with an equally unreasonable affection for literature, history and cinema.

I'm particularly interested in how people make decisions and how seemingly insignificant choices alter the course of an individual's life. There's something fascinating about the sheer number of lives a person could potentially live, each separated by a series of decisions, circumstances and encounters, some of which we barely acknowledge at the time. I often wonder how much of who we become is deliberate, how much is ==circumstantial==, and how much of it we could have predicted had we understood ourselves a little better. This extends into my relatively recent interest in neuroscience, philosophy and human behaviour. I'm particularly curious about the origins of my own interests, considering I have very little understanding of how I develop half of them in the first place.

I enjoy Mathematics for its ability to derive the unknown from what is already known, Physics for its explanation of the underlying principles we're unknowingly dependent on, and Computer Science for the rather amusing prospect of humans engineering machines capable of eventually making themselves redundant. I'm interested in the extent to which computers can augment human intelligence and somewhat concerned about our willingness to delegate the development of our own intelligence to them. My rather arbitrary philosophy surrounding AI is that if you've performed something 99 times and would like to take the hundredth off, by all means, have a machine do it. I'm less enthusiastic about what happens when we skip the first 99.

A considerable amount of my free time goes into taking apart (occasionally breaking) software I use every day, understanding its underlying components and attempting to reconstruct the parts I find useful. I'm interested in personal computing, software design, local-first applications, self-hosting and the infrastructure behind the internet, particularly data centres. Given enough time and resources, I'd probably attempt to build and host my own versions of most things I interact with on the internet. Partly out of concerns surrounding privacy and the increasing commercialisation of practically everything, and partly because I'd quite like to know how they work.

One such ongoing experiment is [Raybear](https://notes.jeffnet.blog/raybear), a keyboard-driven application launcher I've been working on in the little pockets of time I find between studying. It's also an excuse to experiment with desktop interfaces, local language models, automation and my occasionally excessive interest in typography and the behaviour of individual UI elements. I have a habit of spending several hours engineering a solution to an inconvenience that costs me approximately three seconds a day. I generally enjoy the entire process until my eyes, neck and lower back collectively decide otherwise.

I've recently taken an interest in Personal Knowledge Management, largely through spending an unhealthy amount of time browsing the [Obsidian subreddit](https://www.reddit.com/r/ObsidianMD/) and observing the rather elaborate systems people have constructed to store their entire intellectual lives locally in Markdown files. I'm still experimenting with my own. This website is partly a consequence of that interest and partly an attempt to develop a habit of writing, documenting my life and occasionally sitting down with my own thoughts long enough to understand them. I write primarily for myself, although the fact that you're currently reading this makes you something of an intended audience as well.

Outside of computing, I spend a considerable amount of time watching [films](#/media), drawing, experimenting with graphic design, photography, cinematography and editing. Programming gives me somewhere to exercise the way I think. Filmmaking gives me somewhere to explore the way I feel. My interest in documentary filmmaking developed through watching independently produced shorts and film festival submissions on YouTube, initially two or three a day, mostly in an attempt to understand how people were making them. This eventually led me to direct, edit and colour grade Man of the Soil, a documentary exploring the life of a farmer and his relationship with the land despite the losses he endures.

I'm particularly fond of older digital cameras and consumer camcorders. There's an interesting correspondence between the way these devices reproduce an image and the way I remember things. Memories gradually lose their resolution, details become increasingly difficult to reconstruct, yet the atmosphere of a particular afternoon can remain remarkably intact. I find that older cameras reproduce something close to this quality. My current collection includes a Samsung SMX-C10 and a Panasonic Lumix DMC-LS5 I acquired from a friend for ₹800 (the display is a little foggy, otherwise perfectly functional).

A large part of my interest in photography comes from wanting to freeze time. Ideally, looking at a photograph years later should cause an entire sequence of events to start playing somewhere in my head, including everything that happened before and after the shutter was pressed.

I also experience a fairly persistent nostalgia for a period of time I barely existed in. I'm particularly fascinated by the internet, consumer electronics and popular culture of the late 1990s and early 2000s. I have a peculiar affection for films depicting American high school and university life during this period, especially those involving computers, digital cameras, college applications and an unreasonable amount of socialising. I like the idea of technology being something you'd use to arrange an evening with your friends, after which you'd leave the computer at home and go spend the evening with them. I find our increasing dependence on algorithmically curated entertainment and the amount of waking life we're willing to surrender to it considerably less appealing.

Further out, I'd like to explore neuroscience, intelligent systems, computational infrastructure and independent filmmaking. I'd also quite like to spend some portion of my life living abroad, pursuing whichever of these interests survives the next several years. My ambitions outside of these are relatively ordinary. Financial independence, a happy family, good company and enough time to continue indulging whatever happens to interest me.

For the foreseeable future, however, I have my final school examinations in February, several unfinished software projects and an ever-growing list of films I've convinced myself I need to watch.
This is my creation on the internet, an evolving collection of things I've learned, things I've made, things I've experienced and things I'm yet to understand.

Feel free to look around. Come back sometime.
---
If you'd like more, the [notes](https://notes.jeffnet.blog/) are where the half-finished thoughts live, and [the folders](#/folder) hold the rest.
Also, checkout the [media](#/media)
`;

// Optional intro lines for folder pages, by folder path.
const folderIntros = {
  // "Tech": "Things about my computers and tools.",
};