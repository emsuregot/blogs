# Your personal blog

Open `index.html` in a browser to see the site. No install or build step.

## Folder

    index.html     the main page (home, writing list, about, editor)
    content.js     your name, home image and lines, About text, links
    posts.js       your posts (written by the editor, best not edited by hand)
    posts/         one HTML page per blog post (written by the editor)
    common.js      sidebar, theme and helpers shared by every page
    site.js        home, writing list, About page and the editor
    style.css      the look of the site

## Writing a post

Open `index.html#/write`. Write, then either:

- press **Publish** (automatic, needs the one-time setup below), or
- press **Download zip**, delete your old `posts` folder, unzip the download
  into your site folder, and upload everything.

Writing format: blank line between paragraphs, `## Heading`, `> Quote`,
`- Bullet`, `**bold**`, `*italic*`, `[text](link)`, `![Caption](image-link)`,
or an image link on its own line. Image lines in a row become a photo grid.

## One-time setup for automatic publishing

1. Create a GitHub repository and upload this folder's contents to it.
2. Host it from that repository: GitHub Pages (Settings > Pages > deploy from
   the main branch), or connect the repository to Netlify or Cloudflare Pages.
3. On GitHub, create a fine-grained personal access token for that one
   repository, with Contents set to read and write.
4. In the editor, open "Publishing settings", enter your username, repository
   name, branch and token, and press Save.

After that, Publish uploads your changes and the host updates the site in
about a minute.
