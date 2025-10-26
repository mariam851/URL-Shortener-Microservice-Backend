require('dotenv').config();
const express = require('express');
const cors = require('cors');
const dns = require('dns');
const { URL } = require('url');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use('/public', express.static(`${process.cwd()}/public`));

app.get('/', (req, res) => {
  res.sendFile(process.cwd() + '/views/index.html');
});

app.get('/api/hello', (req, res) => {
  res.json({ greeting: 'hello API' });
});

// In-memory store for shortened URLs
// array where index 1 => first short_url = 1
const urlDatabase = [null];

// Helper to validate URL and return hostname for DNS lookup
function getHostnameIfValid(urlString) {
  try {
    const parsed = new URL(urlString);
    // only allow http or https
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.hostname;
  } catch (err) {
    return null;
  }
}

// POST endpoint to create short URL
app.post('/api/shorturl', (req, res) => {
  const originalUrl = req.body.url;
  const hostname = getHostnameIfValid(originalUrl);

  if (!hostname) {
    return res.json({ error: 'invalid url' });
  }

  dns.lookup(hostname, (err) => {
    if (err) {
      return res.json({ error: 'invalid url' });
    }

    // if URL already exists, return existing short_url
    const existingIndex = urlDatabase.indexOf(originalUrl);
    if (existingIndex !== -1) {
      return res.json({ original_url: originalUrl, short_url: existingIndex });
    }

    // otherwise add and return new id
    urlDatabase.push(originalUrl);
    const id = urlDatabase.length - 1;
    res.json({ original_url: originalUrl, short_url: id });
  });
});

// GET endpoint to redirect to original URL
app.get('/api/shorturl/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0 || id >= urlDatabase.length) {
    return res.status(404).json({ error: 'No short URL found for the given input' });
  }
  const original = urlDatabase[id];
  res.redirect(original);
});

app.listen(port, () => {
  console.log(`Listening on port ${port}`);
});
