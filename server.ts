import { serve } from "bun";
import { Client } from "disconnect";

// Configuration from environment variables
const DISCOGS_TOKEN = process.env.DISCOGS_TOKEN;
const DISCOGS_USER = process.env.DISCOGS_USER;

if (!DISCOGS_TOKEN || !DISCOGS_USER) {
  console.error("Please set DISCOGS_TOKEN and DISCOGS_USER in your environment.");
  process.exit(1);
}

const db = new Client("DiscogsPoC/1.0", { userToken: DISCOGS_TOKEN });
const col = db.user().collection();

serve({
  port: 3000,
  async fetch(req) {
    const url = new URL(req.url);

    try {
      // Fetch the most recent addition to the collection
      const data = await col.getReleases(DISCOGS_USER, 0, {
        sort: "added",
        sort_order: "desc",
        per_page: 1,
      });
      console.log(data);
      if (!data.releases || data.releases.length === 0) {
        return new Response("No releases found in your collection.", { status: 404 });
      }

      const latest = data.releases[0].basic_information;
      console.log(latest);
      const albumArt = latest.cover_image || latest.thumb;
      const artist = latest.artists.map((a: any) => a.name).join(", ");
      const title = latest.title;
      const year = latest.year;
      const genre = latest.genres;
      const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Recent Addition - ${title}</title>
    <style>
        body {
            background-color: #f4f4f9;
            color: #333;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            margin: 0;
        }
        .card {
            background: #fff;
            padding: 2rem;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            text-align: center;
            max-width: 400px;
            transition: transform 0.3s ease;
        }
        .card:hover {
            transform: translateY(-5px);
        }
        img {
            width: 100%;
            height: auto;
            border-radius: 8px;
            box-shadow: 0 4px 10px rgba(0,0,0,0.1);
            margin-bottom: 1.5rem;
        }
        h1 {
            font-size: 1.5rem;
            margin: 0.5rem 0;
            font-weight: 700;
        }
        p {
            font-size: 1.1rem;
            color: #666;
            margin: 0;
        }
    </style>
</head>
<body>
    <div class="card">
        <img src="${albumArt}" alt="${title} Art">
        <h1>${title}</h1>
        <p>${artist} | ${year}</p>
        <p> ${genre} </p>
    </div>
</body>
</html>`;

      return new Response(html, {
        headers: { "Content-Type": "text/html" },
      });
    } catch (error: any) {
      console.error(error);
      return new Response(`Error: ${error.message}`, { status: 500 });
    }
  },
});

console.log("Server running at http://localhost:3000");
