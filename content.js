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

// The round picture in the middle of the home page. Paste any image link.
// Leave it as "" to hide it.
const homeImage = "https://i.pinimg.com/736x/8b/76/fe/8b76feb327f04925b8891d93e51eaab7.jpg";

// The few lines under the picture. One line per item.
const homeLines = [
  "Hi, I'm Juman.",
  "welcome to jeffnet bwahahahah."
];


// The About page. Leave a blank line between paragraphs.
const about = `
![im likely to be ascii](https://i.ibb.co/fYXHMHw7/Untitled-Design.jpg)

I am Juman, a 12th standard student. I love to code and explore new technologies. This blog is my personal space where i share my thoughts, experiences, personal life and projects. 

There is nothing much, i will keep it simple and straight forward cause i respect your time. 

Hobbies: Coding, photography, editing, cinematography, music.

*Will soon update my social links, so that you can reach me easily.*

I write here whenever I have something worth saying. You can reach me at [deepjuman@gmail.com](https://mail.google.com/mail/u/0/#inbox?compose=DmwnWrRtsNPfjvnmWlLdxlHzHBTdJfjQMnVlPSgBwvwpdtGXFPXNTXslFmLBJQCrvXXwgZRXhncg).
`;

// Shown in the sidebar and on the home page. Add or remove lines as you like.
const socialLinks = [
  { label: "GitHub", url: "https://github.com/emsuregot/" },
  { label: "Email", url: "https://mail.google.com/mail/u/0/#inbox?compose=DmwnWrRtsNPfjvnmWlLdxlHzHBTdJfjQMnVlPSgBwvwpdtGXFPXNTXslFmLBJQCrvXXwgZRXhncg" }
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
    updated: "2026-11-29",
    body:  `

    ![](https://i.ibb.co/7JtY2mYb/Untitled-Artwork-6.png)
    `
  
  },
  {
    slug: "now",
    title: "Now",
    updated: "2026-11-29",
    body: `
## Working on

- Working on illustrations and newsletter. 
- Added the [rss](feed.xml) feed to the website, so that you can subscribe to it.
- I finally completed the [music](#/music) page. I have connected the lastfm so that you guys can see what im listening to.


![](https://i.ibb.co/m5QJNbLz/Untitled-Artwork-7.png)

## What's next?
I will probably complete the [contact](#/contact) page *(will add my socials too.)* and then work on the [wishlist](#/wishlist) page. I am figuring out how i can creatively write the [books](#/books) page. I will also try to add a few more projects to the [projects](#/projects) page.

I have added most of the illustrations i did in minutes, tho in [photos](#/photos), the pictures are **not mine**. I have saved all the links of the pictures i have used in the website, will probably look after some fast image hosting website and then put the images i clicked. I will try to add more of my illustrations in the future.

![unknown](https://i.pinimg.com/736x/a1/d3/f9/a1d3f9ecc8ed1fce033e33c0a5e11382.jpg)

## Just chilling

Sitting idle or probably listening to [music](#/music)

https://i.ibb.co/JWPR3qPf/Untitled-Artwork-8.png
`
  },
  {
    slug: "contact",
    title: "Contact",
    body: `
The best way to reach me is by email: [deepjuman@gmail.com](mailto:deepjuman@gmail.com).

You can also find me on [GitHub](https://github.com/emsuregot/).

![](https://i.ibb.co/Gfb2BbcJ/Untitled-Artwork-3.png)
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

const photos = [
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
      intro: "underconstruction.\n\n![Wishlist](https://i.pinimg.com/736x/04/65/3c/04653c6ae76250b154e2b839ca255efd.jpg)",
      items: [
      //   { 
      //     title: "First item", 
      //     note: "Why I want it.", 
      //     tag: "Want",
      //     image: "https://picsum.photos/id/1015/700/1000" // Local path
      //   },
      //   { 
      //     title: "Second item", 
      //     url: "https://jeffnet.blog", 
      //     note: "A link to where I saw it.",
      //     image: "https://example.com/photo.jpg" // External URL
      //   }
      ]
    },
  {
    slug: "books",
    title: "Books",
    intro: "underconstruction.\n\n![I dont read much books. I have to manage something >_<](https://i.ibb.co/rGJf9wP1/Untitled-Artwork-5.png)",
    items: [
//      { title: "A book I'm reading", note: "What I think so far.", tag: "Reading", date: "2026-11-28" }
    ]
  },
  {
    slug: "gears",
    title: "Gears",
    intro: "underconstruction.\n\n![I will list all my devices, gears, products here.](https://i.pinimg.com/1200x/0e/93/34/0e9334fa21c14bdef0bd014bbb8d68b3.jpg)",
  }
];


// RSS FEED
// Set your site's address to get a feed.xml that people can subscribe to.
// An RSS link then appears in the sidebar and on the home page.
// The editor writes feed.xml for you when you Publish or Download zip.
// Use "" to turn it off.
const siteUrl = "https://jeffnet.blog";

/* ==========================================================================
   Music: show what you're listening to.
   Paste this at the BOTTOM of your content.js.

   How it works: Spotify sends what you play to Last.fm (a free service),
   and your site reads it from there. Setup, once:

   1. Make a free account at last.fm.
   2. On last.fm go to Settings > Applications and connect Spotify.
      From then on, everything you play on Spotify appears on Last.fm.
   3. On last.fm go to Settings > Privacy and make sure "Hide recent
      listening information" is NOT ticked, so your site is allowed to read it.
   4. Create an API key at https://www.last.fm/api/account/create
      (any name and description; leave the callback address empty).
   5. Fill in your username and the key below.

   The API key can be seen by anyone who views your site's code. That is fine
   here, because it can only read public listening data. Don't reuse it elsewhere.
   ========================================================================== */

const music = {
  username: "emsuregot",
  apiKey: "94ce1f221b591ca9337bdc601b81e8bd",

  // The address of your music page, for example "music" opens index.html#/music.
  // If you already have a Music page in "pages", its text is kept and the
  // listening sections are added underneath it.
  page: "music",

  // Show a small "Now playing" line in the sidebar of every page.
  sidebar: true
};