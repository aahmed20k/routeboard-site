# routeboard-site

The public website for Route Board, at routeboardapp.com. The product itself lives
in a separate repo and is served from app.routeboardapp.com.

Plain HTML, CSS and JavaScript. No build step.

- `public/index.html`: all the words on the page
- `public/site.css`: the styling
- `public/map.js`: the sample day planner in the hero (made-up county, shown for three kinds of business)

## Render settings

New > Static Site, then pick this repo.

- Build command: leave blank
- Publish directory: `public`

## Before launch

- Replace "Email address goes here" in `public/index.html`
- Check the Sign in links work (app.routeboardapp.com)

## Look at it locally

    cd public && python3 -m http.server 8000
