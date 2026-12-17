# routeboard-site

The public website for Route Board, at routeboardapp.com. The product itself lives
in a separate repo. Each customer has its own address, NAME.routeboardapp.com.

`public/signin/` asks which company a person is with and sends them to its address. It
holds no list of customers, because anyone can read it.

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
- Check `/signin/` sends people to a working customer address

## Look at it locally

    cd public && python3 -m http.server 8000
