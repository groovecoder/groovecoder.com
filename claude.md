# groovecoder.com

Luke Crouch's personal blog. Jekyll static site on classic GitHub Pages (Jekyll 3.10).

## Quick Start

```bash
sh tool-bakeoff/build.sh  # offline Docker build into _site/
python3 -m http.server 4000 --directory _site  # http://localhost:4000
```

## Writing voice

- Plain and natural, for readers without Luke's context or jargon.
- Short sentences. Explain a term the first time it appears.
- First person for Luke's opinions. Say what's uncertain or untested.
- Never invent facts, quotes, sources or opinions.

## Structure

- `_posts/` - Blog posts (2004 to now), many migrated from WordPress
- `_layouts/` - base.html and post.html (both HTML5)
- `_config.yml` - Jekyll config, 5 posts per page pagination
- `index.html` - Home page with pagination
- `uploads/` - Media assets organized by year
- `testpages/` - Experimental pages

## Key Facts

- **Branch**: gh-pages (main and deployment)
- **URL**: https://groovecoder.com
- **License**: Creative Commons BY-SA 4.0
- **Tagline**: "203 Non-Authoritative Information"

## Recent Changes

- Modernized base.html layout (HTML5, responsive)
- Cleaned WordPress frontmatter from posts
- Updated _config.yml with full site settings
- Added README.md

## Quirks

- Legacy WordPress metadata in post frontmatter (wordpress_id, etc)
- Both base.html and post.html load Umami analytics (cloud.umami.is); there is no Google Analytics
- Old zBench theme files preserved in /zbench
- OpenAttribute plugin files in /openattribute-for-wordpress
