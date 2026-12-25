# Developer notes

Static Jekyll site. GitHub Pages builds `main` itself (Jekyll 3.10, no Actions), so only GitHub Pages' supported plugins work.

- `_trips/<year>-<name>.md`: one file per trip. Photos are in `photos/<same name>/`.
- `_data/home.yml`: home page text and family list.
- `admin/config.yml`: the Sveltia CMS form George uses. If you add or rename a field in the templates, change it here too.
- `old/`: the original hand-made site. Keep it unchanged, because its URLs are still live.

## Things to know

- The CMS saves empty optional fields as `''`, which Liquid treats as true. Check `{% if x and x != '' %}`.
- `admin/index.html` pins the CMS version with an integrity hash because the page handles a GitHub token. Update both together.
- The CMS commits straight to `main`. Pull before starting work.
- This repo is public. Do not add phone numbers, email addresses or tokens.

## Preview locally

    bundle install
    bundle exec jekyll serve

Open http://localhost:4000. In Chrome, `/admin/` also offers "Work with Local Repository", which edits your local files without touching GitHub.
