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
const homeStyle = "minimal";
const homeBackground = "none";
const homeImage = "https://ik.imagekit.io/rhs5tvh3k/videos/From%20Klickpin.com-%2018%20Stylish%20rustic%20wedding%20sign%20ideas%20that%20instantly%20upgrade%20your%20space%20style%20or%20celebration%20without%20much%20effort%20for%20anyone%20plan%20(1).mp4";

// Optional, only for a video: a picture shown while it loads, and to people who have asked
// their device for less motion. Leave it as "" for none.
const homePoster = "https://i.pinimg.com/736x/8b/76/fe/8b76feb327f04925b8891d93e51eaab7.jpg";

// The few lines under the picture. One line per item.
const homeLines = [
  "Hi, I'm Juman.",
  "welcome to jeffnet bwahahahah."
];


// The About page. Leave a blank line between paragraphs.
const about = `
I am Juman, a 12th standard student who loves to code and explore new technologies. This blog is my personal space, where i share my thoughts, my projects and bits of my life.

There is nothing fancy here. I keep it simple and straight forward, cause i respect your time.

## At a glance
- **Name:** Juman (jeffnet online)
- **Studying:** 12th standard
- **Into:** coding, photography, editing, cinematography and music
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

// Shown in the sidebar and on the home page. Add or remove lines as you like.
const socialLinks = [
  { label: "GitHub", url: "https://github.com/emsuregot/" },
  { label: "LinkedIn", url: "https://www.linkedin.com/in/jumandeep" },
  { label: "Instagram", url: "https://www.instagram.com/emsuregot/" },
  { label: "Discord Server", url: "https://discord.gg/5DxXADgf2N"},
];

// Extra pages. Each one gets its own address, a link in the sidebar and a link
// on the home page. Add as many as you like by copying a block.
//
//   slug     the address, for example "now" opens index.html#/now (letters, no spaces)
//   title    the page heading and link name
//   updated  optional date shown under the heading, written year-month-day
//   body     the text, written the same way as a blog post
//
// Please don't use these as a slug: writing, projects, about, write.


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

// The Projects page. Delete the page by making the list empty: const projects = [];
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

// The editor's short address. write.jeffnet.blog opens the editor on this site.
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

// PHOTOS THAT ADD THEMSELVES
// Every picture inside the "images" folder of your repository appears on the Photos page by
// itself, before the pictures listed below. That includes the folders the editor makes
// (images/2026-12/...), so pictures you upload for a post show up here too.
//
// A small job on GitHub (.github/workflows/site-data.yml) keeps the list in photos-auto.json
// after every push. It reads the folder named in .github/scripts/site-data.js (also "images").
//
//   folder      the folder to show (jpg, png, gif, webp and avif are picked up)
//   subfolders  false = only pictures directly in the folder, not the ones inside its folders
//
// Name a file like  2026-12-05-sunset-over-the-river.jpg  to give it a date and the caption
// "sunset over the river". Camera names (IMG_2041) and random upload names get no caption.
// Delete this block to turn it off.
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


// LISTS
// Each list becomes its own page, with a sidebar link and a home page link.
// Good for a wishlist, books, albums, tools, updates, anything in a list.
//
//   slug   the address, for example "wishlist" opens index.html#/wishlist
//          (please don't use: writing, projects, photos, about, write)
//   title  the page heading and link name
//   intro  optional, a few lines under the heading
//   items  each item has:
//            title  required
//            url    optional, makes the title a link
//            note   optional, a short line
//            tag    optional, a small label such as "Reading" or "Want"
//            date   optional, year-month-day
//            image  optional, an image link shown as a small square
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


// RSS FEED
// Set your site's address to get a feed.xml that people can subscribe to.
// An RSS link then appears in the sidebar and on the home page.
// The editor writes feed.xml for you when you Publish or Download zip.
// Use "" to turn it off.
const siteUrl = "https://jeffnet.blog";

/* ==========================================================================
   Music: show what you're listening to, through ListenBrainz.
   ListenBrainz is free and open source. It needs no API key. Setup, once:

   1. Make an account at listenbrainz.org and verify your email.
   2. Under Settings > Connect services, connect Spotify (or another source).
      From then on, what you play is added to your ListenBrainz listens.
   3. Put your ListenBrainz username below. Your profile is public by default,
      which is what lets your site read it.

   ListenBrainz brings in Spotify plays every so often, so this page can be a few
   minutes behind, and the "Now playing" line may stay empty.
   ========================================================================== */

const music = {
  // Your ListenBrainz username (the name in your profile address: listenbrainz.org/user/<name>).
  username: "emsuregot",

  // The address of your music page, for example "music" opens index.html#/music.
  // If you already have a Music page in "pages", its text is kept and the
  // listening sections are added underneath it.
  page: "music",

  // Show a small "Now playing" line in the sidebar of every page.
  sidebar: true
};

/* ==========================================================================
   Paste everything you want from below at the BOTTOM of your content.js.
   (Your own text in content.js stays exactly as it is.)

   Every part is optional. Leave one out and that page simply doesn't appear.
   ========================================================================== */


// NEWSLETTER (Buttondown)
// Adds a Newsletter page and a small sign-up box at the end of every post.
// Your Buttondown username is the last part of your Buttondown address.
// If you already have a "newsletter" page in "pages", your own text is kept
// and the sign-up form is added under it.
  const newsletter = {
    username: "jeffnet",
    title: "Newsletter",
    text: "I may send few updates about my site or life update kinda stuff, so if you want to subscribe, you can do it here.",
    page: "newsletter",

    // false = no sign-up box at the end of posts.
    posts: true,

    // false = hide the "Read past issues" link.
    archive: true
  };


// CONTACT FORM
// Turns your Contact page into a working form. Your own text stays on top.
// A form service receives the message and emails it to you.
//
// Pick one (both are free for a small site):
//   Formspree  formspree.io. Create a form, then use its address as the endpoint:
//              "https://formspree.io/f/yourformid"   (50 messages a month)
//   Web3Forms  web3forms.com. Get an access key by email, then use:
//              endpoint: "https://api.web3forms.com/submit"
//              extra: { access_key: "your-key" }     (250 messages a month)
const contact = {
  endpoint: "https://api.web3forms.com/submit",
  extra: {
    access_key: "d62799a5-4d37-4f1e-95b3-eb730424dec6"
  }
};


// ART
// Adds an Art page with a grid of your artwork. Click one to see it large.
//
//   instagram  your Instagram address, shown as a "Follow on Instagram" link
//   behold     optional. Your newest Instagram posts appear by themselves.
//              Make a free account at behold.so, connect Instagram (it must be
//              a Creator or Business account), create a JSON feed and paste its
//              address here. The free plan shows your latest 6 posts.
//   items      artwork you add by hand, newest first. Add every piece here if
//              you want the full collection, because Instagram only gives the
//              latest few.
//                url      an image link (use your own copy of the picture)
//                caption  optional
//                date     optional, year-month-day
//                link     optional, the Instagram post for this piece
const art = {
  instagram: "https://www.instagram.com/emsuregot/",
  behold: "https://feeds.behold.so/mu4VZJ4BWtT3CRP6O8GI",
  items: [
    { url: "https://ik.imagekit.io/rhs5tvh3k/radiohead.png?updatedAt=1791742477629", caption: "Radiohead", date: "2026-11-20", link: "" },
    { url: "https://ik.imagekit.io/rhs5tvh3k/localtrain.png?updatedAt=1791742474014", caption: "Local train", date: "2026-11-10" }
  ]
};


/* ==========================================================================
   YOUR WISHLIST, BOOKS AND GEARS now have their own layouts automatically.
   The lists you already have keep working. These optional extras give them
   more detail. Add them to the items inside your existing lists.

   WISHLIST (slug "wishlist")
     title, url, note, image, as before
     tag     use a status such as "Want", "Saving" or "Got it". Items that start
             with "Got" are crossed out and marked, and buttons appear to filter
     price   optional, shown in small text, for example "Rs 12,000"

   BOOKS (slug "books")
     title, url, note, date, as before
     author    optional
     tag       "Reading", "Read" or "Want to read" groups the books into shelves
     image     a cover picture link, or give an isbn and the cover is found for you
     isbn      optional, for example "9780262510875"
     rating    optional, 1 to 5, shown as small dots
     progress  optional, 0 to 100, a thin bar for books you are reading
     A book with no picture gets a plain typographic cover.

   GEARS (slug "gears")
     title, url, note, image, as before
     category  groups items, for example "Camera", "Audio", "Computer"
     specs     optional small tags, for example ["35mm", "Rangefinder"]
     since     optional, for example "2024" (or give a date)

   A list can also pick a layout by name with  type: "books",  "wishlist"  or
   "gears". Example of a richer book:

     { title: "Structure and Interpretation of Computer Programs",
       author: "Abelson and Sussman", tag: "Reading", progress: 40,
       isbn: "9780262510875", note: "Slow going, worth it." }
   ========================================================================== */

   /* ==========================================================================
   Media: anime, movies and books on one page.
   Paste this at the BOTTOM of your content.js.

   It replaces the Books page. If your "lists" still has a list called "books",
   it is hidden automatically (you can delete it). Old links to #/books still
   work and open the Books tab of this page.
   ========================================================================== */

const media = {
  // The address of the page: "media" opens index.html#/media
  page: "media",
  title: "Media",

  // Optional line under the heading. If you add a page called "media" in "pages",
  // your own text is used instead.
  intro: "What I'm watching and reading, and what I've loved.",

  // Optional. Your AniList username. Your anime list then appears by itself:
  // what you're watching, completed, planned and dropped, with posters and ratings.
  // Make an account at anilist.co. Your list must be public (it is by default).
  // Anything you add by hand below wins over AniList if the title is the same.
  anilist: "z4dsu",

  // Optional. Finds posters for your movies by title, so you don't paste picture links.
  // Make a free account at themoviedb.org, open Settings > API, and paste either the
  // "API Key" or the long "API Read Access Token" here. Leave it empty to turn this off.
  // A movie that has its own image keeps it. If the wrong poster is picked, add the
  // year, or add the movie's number from its themoviedb.org address, like  tmdb: 603
  tmdb: "ff2161e7c4ffc8c1ca9d5b0a7084714c",

  // Add things by hand. Newest first.
  //
  //   type      "anime", "movie" or "book"
  //   title     required
  //   status    "Watching" / "Reading" (shows in the Now strip at the top),
  //             "Completed" / "Watched" / "Read",
  //             "Plan to watch" / "Want to read",
  //             "On hold", "Dropped"
  //   image     a poster or cover picture link
  //   url       optional link, for example the MyAnimeList, IMDb or Goodreads page
  //   year      optional
  //   author    optional, for books (or the director for a movie)
  //   rating    optional, 1 to 10, shown as a small number on the poster
  //   progress  optional, for things you're in the middle of
  //   total     optional. With a total, progress counts episodes or pages
  //             (Episode 8 of 12). Without it, progress is a percent.
  //   isbn      optional, for books. The cover is found for you if you give no image.
  //   tmdb      optional, for movies. The number in the movie's themoviedb.org address.
  items: [
{ type: "movie", title: "Sex Drive", status: "Watched", year: 2008, rating: 9},
{ type: "movie", title: "Accepted", status: "Watched", year: 2006, rating: 9},
{ type: "movie", title: "The girl next door", status: "Watched", year: 2004, rating: 9},
{ type: "movie", title: "Orange County", status: "Watched", year: 2002, rating: 9},
{ type: "movie", title: "The perfect score", year:2004, status: "On hold"},
{ type: "movie", title: "Road Trip", year: 2000, status: "Watched", rating: 9},
{ type: "movie", title: "EuroTrip", year: 2004, status: "Watched", rating: 9},
{ type: "movie", title: "Superbad", year: 2007, status: "Watched", rating: 9},
    // With a TMDB key above, no image is needed: { type: "movie", title: "Spider-Man 2", year: 2004, status: "Watched", rating: 9 },
{ type: "book", title: "Three Days of Happiness", author: "Sugaru Miaki", status: "Reading", progress: 0, isbn: "", image:"https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx97553-vqJj5DFS8v2p.jpg" },
    // { type: "book", title: "A book I finished", author: "Someone", status: "Read", rating: 8 }
  ]
};


/* ==========================================================================
   BOOKMARKS
   Adds a Bookmarks page: sites you like, grouped into folders, with search.

     page      the address: "bookmarks" opens index.html#/bookmarks
     title     the page heading and link name
     intro     optional line under the heading
     items     newest first. Each one has:
                 title     required
                 url       the site
                 category  the folder it goes in (no category goes in "More")
                 note      optional, a short line (links and **bold** work)
                 date      optional, year-month-day
                 icon      optional, an image link, if the automatic icon is wrong

   The little site icons come from Google's favicon service. If one can't load,
   the first letter of the title is shown instead. The ones below are examples,
   so replace them with your own.
   ========================================================================== */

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


/* ==========================================================================
   SIDEBAR FOLDERS
   The sidebar groups pages into folders that open and close. Each folder
   lists the addresses of its pages (the part after #/). A page that is in no
   folder stays a plain link, and a folder that ends up with one page is shown
   as that page. Delete this block to use the built-in folders instead.
   ========================================================================== */

const navGroups = [
  { label: "Gallery", routes: ["art", "photos"] },
  { label: "Library", routes: ["media", "music", "bookmarks"] },
  { label: "Stuff", routes: ["wishlist", "gears"] },
  { label: "Me", routes: ["now", "changelog", "about", "friends", "buttons", "guestbook", "contact", "newsletter"] }
];


/* ==========================================================================
   CHANGELOG
   A thread of site updates, newest first. To log an update, copy a block and
   put it at the TOP of "entries".

     date   year-month-day
     time   optional, like "14:30"
     title  required, a short headline
     tag    optional, a small label such as "New", "Fix" or "Design"
     body   what changed. Written like a blog post: "- " makes a bullet,
            and links, **bold** and ![](image links) work too.
     id     optional, a name for the entry's own link. Without one, the date is used,
            so this entry opens at #/changelog/2026-12-01. Two entries on the same day
            become 2026-12-01 and 2026-12-01-2.

   Each entry has a "Copy link" button, and the newest one is always on top
   (entries are sorted by date and time, so the order you write them in doesn't matter).
   ========================================================================== */

const changelog = {
  page: "changelog",
  title: "Changelog",
  intro: "Everything I change on this site, newest first.",

  // AUTOMATIC ENTRIES: no need to write the changelog by hand any more. Every day you push
  // changes to GitHub, the commit messages of that day become one entry (tagged "Commits").
  // So write clear commit messages, like "Added the Articles category".
  //
  // A small job on GitHub (.github/workflows/site-data.yml) saves the commit list in
  // changelog-auto.json after every push, and this page reads that file.
  //
  //   ignore           optional words to hide, for example ["typo", "wip"] (any part of a message)
  //   skipWrittenDays  true = a day you wrote an entry for below doesn't also get an automatic one
  //   tag, title       the small label and the heading of those entries ("" tag = no label)
  //
  // Merges, and the editor's own saves ("Publish: ...", "Update feed", "Save drafts"),
  // are always hidden. The sidebar dot only follows entries you write yourself.
  // Delete the "auto" block to turn this off.
  auto: {
    ignore: [],
    skipWrittenDays: true,
    tag: "Commits",
    title: "Updates"
  },

  entries: [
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


/* ==========================================================================
   NOW PAGE (with a history)
   The newest entry is the Now page. Older ones are kept underneath as "Earlier",
   each one in a box that opens on click, so you can look back at how things changed.

   To update Now: copy a block, put it at the TOP of "entries", and write what is
   true now. You don't need to move or copy the old text, it drops into "Earlier" by itself.

     date   year-month-day (the newest date is shown as "Updated ...")
     time   optional, like "14:30"
     title  optional. Shown on older entries, for example "Exam season".
            Without one they are called "What I was up to".
     body   written like a blog post: ## headings, - bullets, links, images
     id     optional, a name for the entry's own link (#/now/exam-season).
            Without one, the date is used (#/now/2026-12-01).

   Delete this whole block to use a plain "Now" page in "pages" instead.
   ========================================================================== */

// Now lives on its own site. Edit the entries in the "now" repo (now.js), not here.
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


/* ==========================================================================
   UPDATE DOTS
   A small dot beside a sidebar link when that page has something new since the
   visitor last looked. Each visitor's browser remembers what they have seen.
   List the addresses that should get one. Add "writing" to also mark new posts.
   (A first-time visitor isn't shown dots for what is already there. Only newer updates.)
   ========================================================================== */

const updateBadges = ["changelog", "now"];


/* ==========================================================================
   COMMENTS
   Adds comments under every post, stored as GitHub Discussions in your repository
   (through giscus, which is free and has no ads). Readers comment with a GitHub account.

   Set it up once:
     1. Your repository must be public.
     2. On GitHub, open the repository's Settings, then General, and turn on Discussions.
     3. Install the giscus app on the repository: github.com/apps/giscus
     4. Open giscus.app, type your repository (owner/name), and pick a category.
        "Announcements" is a good one, because only you can start new discussions in it.
     5. At the bottom of that page, under "Enable giscus", copy the values of
        data-repo-id and data-category-id into the lines below.

   Until repoId and categoryId are filled in, no comments are shown.
   Each post gets its own discussion, named after its address (posts/<name>.html).
   Comments appear on the post's own page, so posts published before this keep working.
   ========================================================================== */

const comments = {
  repo: "emsuregot/blogs",
  repoId: "R_kgDOV_Un6w",
  category: "Announcements",
  categoryId: "DIC_kwDOV_Un684DMXQv",

  // Likes and other reactions under each post. Use false to turn them off.
  reactions: true
};


/* ==========================================================================
   BANNERS
   A picture under the title of each page.

     default   used by every page that has no line of its own below. "" means none.
     <page>    a picture for just that page. The page is its address, the part after #/
               (writing, projects, photos, media, wishlist, gears, music, art, newsletter,
               contact, bookmarks, changelog, now, about, or a page you added).
               An empty "" turns the banner off for that page.
     post      optional. Posts already have a cover picture, so they get no banner
               unless you set one here.

   Any image link works. The home page and the editor never have a banner.
   A wide picture about three times as wide as it is tall looks best. It is
   cropped to fit, and a very tall picture shows only its middle.
   ========================================================================== */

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

  // Give a page its own picture by adding a line (and a comma after the line above):
  // projects: "https://example.com/projects-banner.png",
  // photos: "",
  // post: "https://example.com/post-banner.png"
};

/* ==========================================================================
   TABLE OF CONTENTS
   Posts with at least "minHeadings" headings ("## ...") start with a list of them.
   Each item jumps to its part of the post. It works for old posts too.
   Use  const tableOfContents = false;  to turn it off.
   ========================================================================== */

const tableOfContents = {
  minHeadings: 2,
  title: "Contents"
};


/* ==========================================================================
   GUESTBOOK
   A page where visitors leave a message with a GitHub account. It uses the same
   giscus setup as the post comments (the "comments" block above must be filled in),
   with one discussion of its own, so messages from posts and the guestbook never mix.

     page   the address: "guestbook" opens index.html#/guestbook
     title  the page heading and link name
     intro  optional line under the heading
     term   the name of the discussion in GitHub. Leave it as it is, and don't give
            a post the same address. Change it to start a fresh guestbook.

   Delete this block to remove the page.
   ========================================================================== */

const guestbook = {
  page: "guestbook",
  title: "Guestbook",
  intro: "Say hi, leave a note, or tell me what you think of the site.",
  term: "guestbook"
};


/* ==========================================================================
   FRIENDS
   People you know and where to find them. Newest first, or in any order you like.

     page   the address: "friends" opens index.html#/friends
     title  the page heading and link name
     intro  optional line under the heading
     items  each friend has:
              name   required
              url    optional, their website (makes the name a link)
              note   optional, a line about them (links and **bold** work)
              image  optional, a small picture of them. Without one, their first letter is shown.
              links  optional, their socials: [{ label: "Instagram", url: "https://..." }, ...]

   The first one below is an example. Replace it with a real friend, and copy the
   block for each new one.
   ========================================================================== */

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
      image: "https://instagram.fgau1-3.fna.fbcdn.net/v/t51.82787-19/902157326_18109564469528074_2966368733784600651_n.jpg?stp=dst-jpg_s150x150_tt6&_nc_cat=110&_nc_map=urlgen_bucketless&ig_cache_key=GA7UxTUKRj6NjVZAAEtwDpqlqCopbmNDAQAB1501500j-ccb7-5&ccb=7-5&_nc_sid=669407&efg=eyJ2ZW5jb2RlX3RhZyI6InByb2ZpbGVfcGljLnd3dy4xMDgwLkMzIn0%3D&_nc_ohc=PjndXt4KJi4Q7kNvwHsjeJi&_nc_oc=Adp94PfMY2b7CigtjZhMefPJI_KQOEbQ3UPGxNgwSm8hswmoyHvJE5jeutZeTgpWwg8&_nc_zt=24&_nc_ht=instagram.fgau1-3.fna&_nc_gid=6K8pzgEewK_h3umgkn2SXQ&_nc_ss=7bbaf&_nc_ct=RQosPBUCFQIAAAA&oh=00_AQXp-v25-bOgVCinicnnpRK9sXBSQeCln10D6qV0UDeIMw&oe=6B14C814",
      links: [
        { label: "Instagram", url: "https://www.instagram.com/myfibersmucks/" }
      ]
    }
  ]
};


/* ==========================================================================
   WRITING CATEGORIES
   Writing becomes a folder in the sidebar: "All", then one page for each category here.
   A category page lists only its own posts, and opens at index.html#/writing/<slug>.

     slug   the address (letters and numbers, no spaces), for example "tech"
     title  the name in the sidebar and the page heading
     intro  optional line under the heading

   To put a post in a category, give it  category: "tech",  next to its date in posts.js
   (or pick it in the editor's new Category box). A post with no category is only in "All".
   A category can have its own banner: add  "writing/tech": "https://..."  to "banners".
   Delete this block to bring back a plain Writing link.
   ========================================================================== */

const writingCategories = [
  { slug: "blogs", title: "Blogs", intro: "Life, thoughts, codes, happening" },
  { slug: "review", title: "Review", intro: "Products and services I've tried." },
  { slug: "articles", title: "Articles", intro: "Shorter pieces and quick notes." },
];


/* ==========================================================================
   VISIT COUNTS (GoatCounter)
   Shows you how many people visit and which pages they read. It is free for a
   personal site, uses no cookies and doesn't follow people around.

   Set it up once:
     1. Make an account at goatcounter.com and choose a site code, for example "jeffnet".
        Your dashboard is then at https://emsuregot.goatcounter.com
     2. Put that code below, between the quotes.
     3. To stop counting your own visits, open your site once as  https://jeffnet.blog/?nocount
        in each browser you use. (The editor is never counted.)

   Leave it as "" to turn visit counts off.
   ========================================================================== */

const analytics = {
  goatcounter: "emsuregot"
  // The editor's Analytics tab reads the public counters from GoatCounter. Turn them on once:
  // GoatCounter > Settings > Site > "Allow adding visitor counts on your website".
};


/* ==========================================================================
   SEARCH ENGINES (SEO)
   Used in the tags each post page carries for Google and for link previews.

     author       your name, shown to search engines as the writer of each post
     description  what the blog is about, in one sentence (the home page's own
                  description is written in index.html)

   Posts get the new tags when you publish them, or when you press "Rebuild all pages".
   ========================================================================== */

const seo = {
  author: "Juman",
  description: "Juman's personal blog about code, small desktop apps, photography, art and music."
};

/* ==========================================================================
   BUTTONS
   A page with a wall of tiny 88x31 web buttons, like the ones on old websites.

     mine   your own buttons. Each gets a "Link to me" box with code to copy.
            image is the file in your repository (put the file next to index.html).
     items  the wall. Each one has:
              name   required if there is no image (it is printed on a plain button)
              url    required, where the button goes
              image  optional, the button picture (88x31, a link or a file in the repository)

   Add a button by copying one line. Delete this block to remove the page.
   ========================================================================== */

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
    // Add a button you like without a picture: it is drawn as a plain text button.
    { name: "Neocities", url: "https://neocities.org/", image: "buttons/neocites.png" },
    { name: "Wiby", url: "https://wiby.me/", image: "buttons/wiby.png" }
  ]
};

/* ==========================================================================
   NOTES
   Notes are written in this same editor (switch to "Notes" in its left list) and
   saved in the notes repository. A [[note]] link in a post goes to its page on notesSite.
   ========================================================================== */

const notesRepo = "emsuregot/notes";
const notesSite = "https://notes.jeffnet.blog/";

/* ==========================================================================
   GOOGLE SHEET
   Your movies, wishlist, gears and bookmarks can live in one Google Sheet with the tabs
   Media, Wishlist, Gears and Bookmarks. Share it as "Anyone with the link can view".
   Rows from the sheet go in front of the ones written in this file (same title = the sheet wins).

     id        the long part of the sheet's address, between /d/ and /edit
     media, wishlist, gears, bookmarks
               optional: a tab's "published CSV" link, used instead of the id for that tab
   ========================================================================== */
const sheets = {
  id: "1VIrCawo-zot6EP7q8JXmhCw4pQhIi0jZAHe5alzxOvk"
};
