/* ==========================================================================
   Your blog posts
   This file is written by the editor (open index.html#/write), so it is
   best not to edit it by hand. Write and publish your posts in the editor.

   Inside a post's body you can use:

     Leave a blank line between paragraphs.

     ## A heading
     > A quote
     - A bullet point (start each line with "- ")
     **bold**   *italic*   `code`

     [link text](https://example.com)      a hyperlink
     https://example.com                   a bare link also works
     ![Caption](https://site.com/pic)      an image with a caption
     https://site.com/photo.jpg            an image link on its own line

     Several image lines together (no blank line between) become a photo grid.
   ========================================================================== */

const posts = [
  {
    slug: "test",
    title: "test",
    date: "2026-11-28",
    cover: "https://i.pinimg.com/1200x/b1/1f/cb/b11fcb1cdeedf5f476944f741fb90e14.jpg",
    body: `
![this is me](https://i.pinimg.com/1200x/b1/1f/cb/b11fcb1cdeedf5f476944f741fb90e14.jpg)
    `
  },

  {
    slug: "a-walk-by-the-river",
    title: "A walk by the river",
    date: "2026-11-27",
    cover: "https://picsum.photos/id/1018/1200/800",
    body: `
Photos from this morning.

![Early light on the hills](https://picsum.photos/id/1015/1200/800)
![The quiet bend in the river](https://picsum.photos/id/1016/1200/800)
https://picsum.photos/id/1039/1200/800
    `
  },

  {
    slug: "hello-world",
    title: "Hello, world",
    date: "2026-11-26",
    body: `
This is my first post. I wanted a quiet place of my own, with no feeds and no noise.

## What to expect

Short notes, longer essays, and the occasional project write-up. Nothing on a schedule.

> A small site that you own is worth more than a big one that you rent.

If you want to see how sites like this are made, [MDN](https://developer.mozilla.org) is a good place to start.
    `
  },

  {
    slug: "writing-in-plain-html",
    title: "Writing in plain HTML",
    date: "2026-11-20",
    body: `
There is no framework here, no build step and no database. Just HTML, CSS and a little JavaScript.

## Why it works

- Plain files load fast
- They never break after an update
- They can be hosted almost anywhere for free
    `
  }
];
