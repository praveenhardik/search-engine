const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");

let PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "127.0.0.1";
const ROOT_DIR = __dirname;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/opensearchdescription+xml; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".md": "text/markdown; charset=utf-8"
};

function buildTargetSearchUrl(query, provider = "google", category = "all") {
  const trimmed = String(query || "").trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }

  const q = encodeURIComponent(trimmed);
  const routes = {
    google: {
      all: `https://www.google.com/search?q=${q}`,
      images: `https://www.google.com/search?tbm=isch&q=${q}`,
      videos: `https://www.google.com/search?tbm=vid&q=${q}`,
      news: `https://www.google.com/search?tbm=nws&q=${q}`,
      maps: `https://www.google.com/maps/search/${q}`
    },
    duckduckgo: {
      all: `https://duckduckgo.com/?q=${q}`,
      images: `https://duckduckgo.com/?q=${q}&iax=images&ia=images`,
      videos: `https://duckduckgo.com/?q=${q}&iax=videos&ia=videos`,
      news: `https://duckduckgo.com/?q=${q}&iar=news&ia=news`,
      maps: `https://duckduckgo.com/?q=${q}&iaxm=maps`
    },
    bing: {
      all: `https://www.bing.com/search?q=${q}`,
      images: `https://www.bing.com/images/search?q=${q}`,
      videos: `https://www.bing.com/videos/search?q=${q}`,
      news: `https://www.bing.com/news/search?q=${q}`,
      maps: `https://www.bing.com/maps?q=${q}`
    },
    brave: {
      all: `https://search.brave.com/search?q=${q}`,
      images: `https://search.brave.com/images?q=${q}`,
      videos: `https://search.brave.com/videos?q=${q}`,
      news: `https://search.brave.com/news?q=${q}`,
      maps: `https://www.google.com/maps/search/${q}`
    },
    wikipedia: {
      all: `https://en.wikipedia.org/w/index.php?search=${q}`
    },
    youtube: {
      all: `https://www.youtube.com/results?search_query=${q}`
    }
  };

  const providerRoutes = routes[provider] || routes.google;
  return providerRoutes[category] || providerRoutes.all;
}

function sendNotFound(res) {
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end("404 Not Found");
}

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url, `http://${req.headers.host || `${HOST}:${PORT}`}`);
  const pathname = reqUrl.pathname;

  if (pathname === "/search") {
    const query = reqUrl.searchParams.get("q") || "";
    if (!query.trim()) {
      res.writeHead(302, { Location: "/" });
      res.end();
      return;
    }

    const provider = reqUrl.searchParams.get("provider") || "google";
    const category = reqUrl.searchParams.get("category") || "all";
    const destination = buildTargetSearchUrl(query, provider, category);

    res.writeHead(302, { Location: destination });
    res.end();
    return;
  }

  if (pathname === "/opensearch.xml") {
    const origin = `http://${req.headers.host || `localhost:${PORT}`}`;
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/">
  <ShortName>INPAND</ShortName>
  <Description>Search the web using the INPAND Search Engine</Description>
  <InputEncoding>UTF-8</InputEncoding>
  <Url type="text/html" template="${origin}/search?q={searchTerms}" />
</OpenSearchDescription>
`;
    res.writeHead(200, { "Content-Type": "application/opensearchdescription+xml; charset=utf-8" });
    res.end(xml);
    return;
  }

  const relativePath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const safePath = path.normalize(relativePath).replace(/^(\.\.[/\\])+/, "");
  const fullPath = path.join(ROOT_DIR, safePath);

  if (!fullPath.startsWith(ROOT_DIR)) {
    sendNotFound(res);
    return;
  }

  fs.stat(fullPath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      sendNotFound(res);
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    fs.readFile(fullPath, (readErr, data) => {
      if (readErr) {
        res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Internal Server Error");
        return;
      }
      res.writeHead(200, { "Content-Type": contentType });
      res.end(data);
    });
  });
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.log(`Port ${PORT} is in use, trying port ${PORT + 1}...`);
    PORT += 1;
    server.listen(PORT, HOST);
  } else {
    console.error("Server error:", err.message);
    process.exit(1);
  }
});

server.listen(PORT, HOST, () => {
  console.log(`\nINPAND Search Engine is running successfully!`);
  console.log(`Web Portal:        http://localhost:${PORT}`);
  console.log(`Chrome Search URL: http://localhost:${PORT}/search?q=%s`);
  console.log(`Extension Folder:  ${ROOT_DIR}\n`);
});