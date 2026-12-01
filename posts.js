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
    slug: "i-made-my-own-mp3-player",
    title: "I made my own Mp3 player",
    date: "2026-11-20",
    time: "21:56",
    category: "tech",
    cover: "https://i.ibb.co/Q7dCNKGb/image.png",
    tags: ["programming","project","mp3"],
    body: `
## Prelude
How does it feel to pay some corporation to hear the music that doesn't belong to you, or it's something that you rent but don't own?
In this age, Most of the people lost their patience, They want everything asap, rush hours.
Music is something you want to feel and listen to without those fucking ads that are heavily dragged into the beautiful songs. You give money, the music stays; you stop giving money and the music leaves.
I find these things very ugly about this generation, as I believe in manually setting up and downloading a song in its highest quality and then listening. 

## Introduction
\`18.11.2026, 20:00\`
Due to a huge transformer in between the electricity that reaches my room, my current isn't stable; it just goes off and comes back again within a few seconds. (I know it can be solved by using a personal UPS for my pc but yeah)
I have to turn my Spotify on again and again. And that's how my problem comes to the surface.
Most of the time, I don't know what songs are playing in my background, as it just runs by the algorithm. Few songs are ever recommended by the algorithm, and because of that, I thought, how about I discover the songs and then download them on my PC so that whenever I feel like listening to music, I can get the ones that I own on my PC and so that I can't mindlessly listen to some genre I don't like. 
\`[21:00]\`
I started off with the simple idea; now the task is how to design it?
Throughout my life till now, I have been using Linux since I was 12, so I decided that I will go with the CLI look.
I first made the prototype using Claude,
NOOWWW
WHY CLAUDE???

- I already knew the core thing: how it should be done, so I preferred to design the JS and test it out, and then giving the code to Claude and telling it how to create the appearance is something that can make my job faster and very clear.

\`[19.11.2026, 8:00]\`
By this time, I am done with the first version of it.
Now, I should stop calling it IT and actually give it a name :\\


![](https://i.ibb.co/0NnBZKG/797378-Desktop-Wallpaper-4.png)

I liked how it is till now. It is very light. It holds the songs perfectly, adds features like visualisers, and most importantly, you can use the mouse. You can only use KEYBOARD

But...

## The First version Sucks.
\`19.11.2026, 10:00]\`
So there are a lot of tools available online that help you convert YouTube music/video to MP3, but there's one that runs on your command prompt- I mean, on your computer, not in your browser. Those are yt-dlp and ffmpeg. Both help with downloading and running the music properly on your pc (locally).

So the process was like
COPY THE LINK FROM YOUTUBE -> WRITE THE COMMAND IN POWERSHELL -> DOWNLOAD THE SONG -> LOAD THE SONG ON THE PLAYER -> BOOM, LISTEN.

After some time, this feels very hectic,
The process is so damn longggg 😶

## New Light
\`[19.11.2026, 12:00]\`
I built the second version with more visualizers and more things, I am listing the features below...

## Features.


- Playlist from any folder (subfolders included), with shuffle and repeat (off / all / one)

- Album covers and full track details read from the file tags: title, artist, album, year, genre, track, codec, bitrate, sample rate, size

- Ten visualizers: bars, waveform, matrix, radial, spectrogram,particles, joy (ridgelines), tunnel, stars, radar

- Fullscreen visualizer mode

- Crossfade between tracks, with the next track preloaded

- Monochrome home screen with a pulsing icon, recent and most played tracks

- Listening stats: totals, last 7 days, top tracks and artists

- Four color themes: green, amber, cyan, white

- Search, remembers your folder, volume, and settings

- **No mouse needed**

- BIGGEST FEATURE : download audio from a link to mp3 (see below)

- Single song: saved as Title.mp3 in your music folder.

- Playlist: paste a playlist link and press Enter, or paste a song link that is inside a playlist and press p for the whole playlist. Songs go into a folder named after the playlist, numbered like 001 - Title.mp3. Songs that fail are skipped.

\`Cookies\`: Light uses your Firefox cookies by default, which avoids most "sign in / not a bot" blocks. Press Tab in the download screen to switch to Chrome, Edge, Brave or no cookies. If the chosen browser fails, Light automatically retries without cookies.

\`Update\`: if downloads stop working, open the download screen with an empty link and press u to update yt-dlp.

This needs two free tools that are not bundled:

\`yt-dlp (yt-dlp.exe)\`
\`ffmpeg (ffmpeg.exe, from a Windows build)\`
Press d, then b to open the folder Light looks in, and drop both .exe files there. Or install them so they are on your PATH (for example, \`winget install yt-dlp.yt-dlp\` and \`winget install Gyan.FFmpeg)\`.

You can view the repo (It's fully open-source)
[GITHUB REPO](https://github.com/emsuregot/light)
[VISUALS](https://github.com/emsuregot/light#light)
[HOW TO DOWNLOAD?](https://github.com/emsuregot/light#Download)
    `
  },

  {
    slug: "demoooooo",
    title: "DEMOOOOOO",
    date: "2026-12-01",
    category: "tech",
    time: "12:34",
    cover: "https://ik.imagekit.io/rhs5tvh3k/bikim.png?updatedAt=1796104248477",
    tags: ["test","demo","fun"],
    body: `
https://youtu.be/enlu4af_zEA

nothing else. watch the video
    `
  },

  {
    slug: "yashica-electro-35-cc",
    title: "Yashica Electro 35 CC",
    date: "2026-11-28",
    category: "review",
    cover: "https://cdn.shopify.com/s/files/1/0633/0793/9943/files/f410860098b241a8a29f7d350f9bec87.jpg?v=1795700124&width=1200&height=1037&crop=center",
    excerpt: "wishlist 1",
    body: `
## The hunger of vintage cameras will eat me someday.
There's a dude on Discord who is like older than me and is like a crazy person collecting all the retro cameras with all the film rolls and stuff. He is one of my friends from Germany and is helping me out to choose the cameras for my collection. He is into SLR cameras. By stalking, I found that he had a club or a studio in Germany. He is such a cool dude with all the knowledge and suggestions about the cameras. 

## Starting off.
We all know how Peter Parker was a victim of photography. He makes his livelihood by selling the Spider-Man photos to the press named *The daily Buggle*. He used the **Yashica Electro 35cc**. It almost looks the same as it does; another possibility could be a Pentax, but the most likely is the Yashica one. I will share a bit of the history of the camera, so drink water so that you don't get bored.


![peter parker holding the camera frame 1](https://i.pinimg.com/736x/1e/5b/47/1e5b47deeb766d2a1fc39e2115037376.jpg)



![peter parker holding the camera 2](https://i.pinimg.com/736x/9f/92/13/9f9213c559011dd5d7eff8446c392ef9.jpg)

i will continue.
    `
  },

  {
    slug: "hello-world",
    category: "personal",
    title: "Hello, world",
    date: "2026-11-26",
    excerpt: "bot post",
    body: `
This is my first post. I wanted a quiet place of my own, with no feeds and no noise.

## What to expect

Short notes, longer essays, and the occasional project write-up. Nothing on a schedule.

> A small site that you own is worth more than a big one that you rent.

If you want to see how sites like this are made, [MDN](https://developer.mozilla.org) is a good place to start.
    `
  }
];