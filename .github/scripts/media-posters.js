// Looks up movie posters on TMDB and saves them in media-auto.json, so visitors' browsers
// never have to talk to TMDB (some internet providers block it).
// The key comes from the TMDB_KEY secret, or from "tmdb" in content.js if there is no secret.
const fs = require("fs");
const vm = require("vm");

const OUT = "media-auto.json";
const code = fs.readFileSync("content.js", "utf8");
const media = vm.runInNewContext(code + "\n;(typeof media === 'undefined' ? null : media)", {});
const apiKey = String(process.env.TMDB_KEY || (media && media.tmdb) || "").trim();

function keyOf(item) {
  return item.tmdb ? "id:" + item.tmdb : String(item.title).trim().toLowerCase() + "|" + (item.year || "");
}

async function request(path, params) {
  const query = new URLSearchParams(params);
  const headers = { Accept: "application/json" };

  if (/^eyJ/.test(apiKey)) { headers.Authorization = "Bearer " + apiKey; } else { query.set("api_key", apiKey); }

  const response = await fetch("https://api.themoviedb.org/3" + path + "?" + query, { headers: headers });

  if (response.status === 404) { return null; }
  if (!response.ok) { throw new Error("TMDB answered " + response.status); }

  return response.json();
}

async function main() {
  const items = media && Array.isArray(media.items) ? media.items : [];
  const wanted = items.filter(function (item) { return /^(movie|film)/i.test(String(item.type || "")) && !item.image; });
  let old = {};

  try { old = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch (error) { old = {}; }

  const result = {};

  if (!apiKey) {
    console.log("No TMDB key. Skipping.");
    return;
  }

  for (const item of wanted) {
    const key = keyOf(item);

    if (old[key] && old[key].image) { result[key] = old[key]; continue; }

    try {
      let movie = null;

      if (item.tmdb) {
        movie = await request("/movie/" + encodeURIComponent(item.tmdb), {});
      } else {
        const params = { query: item.title, include_adult: "false" };

        if (item.year) { params.year = String(item.year); }

        const data = await request("/search/movie", params);

        movie = ((data && data.results) || []).filter(function (r) { return r.poster_path; })[0] || null;
      }

      if (movie && movie.poster_path) {
        result[key] = {
          image: "https://image.tmdb.org/t/p/w342" + movie.poster_path,
          year: movie.release_date ? movie.release_date.slice(0, 4) : "",
          url: movie.id ? "https://www.themoviedb.org/movie/" + movie.id : ""
        };
      } else {
        console.log("No poster found for " + item.title);
      }
    } catch (error) {
      console.log("Lookup failed for " + item.title + ": " + error.message);
      if (old[key]) { result[key] = old[key]; }
    }
  }

  const text = JSON.stringify(result, null, 2) + "\n";

  if (!fs.existsSync(OUT) || fs.readFileSync(OUT, "utf8") !== text) { fs.writeFileSync(OUT, text); }
  console.log("Posters saved: " + Object.keys(result).length);
}

main().catch(function (error) { console.log(error.message); });