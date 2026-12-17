# routeboard-site

The public website for Route Board, at routeboardapp.com. The product itself lives
in a separate repo. Each customer has its own address, NAME.routeboardapp.com.

`public/signin/` asks which company a person is with and sends them to its address. It
holds no list of customers, because anyone can read it.

Plain HTML, CSS and JavaScript. Each tab is its own page.

- `src/pages/`: the words on each page, with its title and description at the top
- `src/layout.html`: the header, menu and footer every page shares
- `public/site.css`: the styling
- `public/map.js`: the sample day on the home page (made-up county, three kinds of business)

After changing anything in `src/`, run `python3 build.py` and commit `public/` as well.
That also rewrites `sitemap.xml`, the list of pages for Google.

## Render settings

New > Static Site, then pick this repo.

- Build command: leave blank
- Publish directory: `public`

## Edit mode

The "Edit this site" button on the test address comes from `public/review.js`. It never
runs on routeboardapp.com. To remove it, set `REVIEW = False` in `build.py`, build, and
delete `public/review.js`.

## Before launch

- Replace "Email address goes here" in `src/pages/contact.html`, then run `python3 build.py`
- After the domain moves: add the site in Google Search Console and submit `sitemap.xml`
- Check `/signin/` sends people to a working customer address

## Look at it locally

    cd public && python3 -m http.server 8000
