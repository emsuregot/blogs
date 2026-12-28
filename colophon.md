How jeffnet is put together.
## History
The site changes often, and every change is written down in the [changelog](#/changelog).

{{changelog}}
---
## Design philosophy
<!-- Write here, in your own words. -->
I keep it simple and straight forward, cause i respect your time.
I kept the vibe very quite and calm.
---
## Technology
Plain HTML, CSS and JavaScript, with no framework and no build step. Pages are chosen by the part of the address after `#`, and each post also has its own static page.

{{stats}}
---
## Architecture
- The blog keeps its posts in `posts.js` and writes a page for each one, plus a feed and a sitemap.
- The notes site keeps each note as a Markdown file and builds an index for search, backlinks and the graph.
- The editor runs in the browser and saves through the GitHub API.
- Drafts are only backed up in encrypted form.
---
## Typography
{{typography}}
---
## Colour palette
These are the colours of the theme you are looking at now.

{{palette}}
---
## Writing workflow
Writing happens in the site's own editor or in Obsidian. Both use Markdown, `[[wiki links]]`, templates and the same publishing code.
---
## Digital garden
Notes carry a maturity (seedling, budding or evergreen) and link to each other. Wander through them in the [garden](#/garden) or on the [notes site](https://notes.jeffnet.blog/).
---
## Obsidian integration
A small plugin, jeffnet Publisher, publishes a file from an Obsidian vault as a post or a note, and keeps its properties.
---
## Publishing infrastructure
The files live in GitHub repositories and are served by GitHub Pages. Comments use giscus, which stores them in GitHub discussions.
---
## Credits and inspirations
Fonts come from Google Fonts. Comments are by giscus. Writing is often done in Obsidian.

Also I am heavily inspired by [the site of Ewan](https://ewan.my/); you can already see it.

<!-- Add the people and sites that inspired you. -->

## Related reading
{{related}}
