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
![A photo of me](https://picsum.photos/id/1025/900/600)

I am Juman, a 12th standard student. I love to code and explore new technologies. This blog is my personal space where i share my thoughts, experiences, personal life and projects. 

There is nothing much, i will keep it simple and straight forward cause i respect your time. 

Hobbies: Coding, photography, editing, cinematography, music.

I write here whenever I have something worth saying. You can reach me at [hello@example.com](mailto:hello@example.com).
`;

// Shown in the sidebar and on the home page. Add or remove lines as you like.
const socialLinks = [
  { label: "GitHub", url: "https://github.com/emsuregot/" },
  { label: "Email", url: "mailto:deepjuman@gmail.com" }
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
    updated: "2026-11-28",
    body:  `
    # I will include something later, will figure out later.
    `
  
  },
  {
    slug: "now",
    title: "Now",
    updated: "2026-11-28",
    body: `
What I'm focused on at the moment.

## Working on

- This website, and the apps listed on the [Projects](#/projects) page

## Reading and watching

Write what you're reading, watching or listening to here.
`
  },
  {
    slug: "contact",
    title: "Contact",
    body: `
The best way to reach me is by email: [deepjuman@gmail.com](mailto:deepjuman@gmail.com).

You can also find me on [GitHub](https://github.com/emsuregot/).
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

// Show an "Editor" link in the sidebar. Keep this false on the live site,
// and open the editor yourself at  index.html#/write
const showEditorLink = false;

const photos = [
  { url: "https://picsum.photos/id/1018/1000/700", caption: "Morning in the hills", date: "2026-11-27" },
  { url: "https://picsum.photos/id/1015/700/1000", caption: "The river bend", date: "2026-11-26" },
  { url: "https://picsum.photos/id/1039/1000/700" }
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
    intro: "Things I'd like to own someday.",
    items: [
      { title: "First item", note: "Why I want it.", tag: "Want" },
      { title: "Second item", url: "https://jeffnet.blog", note: "A link to where I saw it." }
    ]
  },
  {
    slug: "books",
    title: "Books",
    items: [
      { title: "A book I'm reading", note: "What I think so far.", tag: "Reading", date: "2026-11-28" }
    ]
  }
];


// RSS FEED
// Set your site's address to get a feed.xml that people can subscribe to.
// An RSS link then appears in the sidebar and on the home page.
// The editor writes feed.xml for you when you Publish or Download zip.
// Use "" to turn it off.
const siteUrl = "https://jeffnet.blog";