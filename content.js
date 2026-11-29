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

- Working on illustrations.
- The [Gears](#/gears) page is almost there, i will add more items to it.

## New!
- Added the [art page](#/art), so that you can see my illustrations and artworks. (linked )
- Added the [newsletter](#/newsletter) page, so that you can subscribe to it.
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

## Reach me OUT.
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
      /*items: [
         { 
           title: "First item", 
           note: "Why I want it.", 
           tag: "Want",
           image: "https://picsum.photos/id/1015/700/1000" // Local path
         },
      //   { 
      //     title: "Second item", 
      //     url: "https://jeffnet.blog", 
      //     note: "A link to where I saw it.",
      //     image: "https://example.com/photo.jpg" // External URL
      //   }
      ]*/
    },
{
    slug: "books",
    title: "Books",
      intro: "Books I'm reading or recommend. Will update soon.\n\n![Hello books, I am under the water.](https://i.ibb.co/rGJf9wP1/Untitled-Artwork-5.png)",
    // items: [
    //   {
    //     title: "Structure and Interpretation of Computer Programs",
    //     author: "Abelson and Sussman",
    //     tag: "Reading",
    //     progress: 40,
    //     isbn: "9780262510875",
    //     note: "Slow going, worth it."
    //   }
    // ]
  },
  {
    slug: "gears",
    title: "Gears",
    intro: "Devices and tools I use daily. Will update soon.\n\n![magnificientsetups.com](https://i.ibb.co/67XcBxH7/Your-paragraph-text.png)",
    /*items: [
      {
        title: "Yashica Electro 35 CC",
        category: "Camera",
        specs: ["35mm", "Rangefinder", "f/1.8"],
        since: "2025",
        note: "Compact film rangefinder."
      },
      {
        title: "Iphone 12 mini",
        category: "Phone",
        specs: ["iOS", "small size"],
        since: "2026",
        note: "Compact smartphone."
      }
    ]*/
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
