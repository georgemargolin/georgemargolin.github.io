# Developer notes

Static Jekyll site. GitHub Pages builds `main` itself (Jekyll 3.10, no Actions), so only GitHub Pages' supported plugins work.

- `_memories/<year>-<name>.md`: one file per memory (trip, birthday, reunion). A longer trip lists its `stops`, each with its own photos and videos, and they all show on one page. Cruises imported from the old site instead have one file per stop, with `part_of: <main trip's file name>` and `stop: <number>`.
- Their photos live in the S3 bucket `georgemargolin-photos`, not in git. `photos/family/` holds only the home page pictures.
- `infra/setup.sh`: creates the bucket, the thumbnail Lambda (`photos/x` to `thumbs/x`) and George's bucket-only key. Safe to rerun.
- `_data/home.yml`: home page text and family list.
- `MISSING.md`: photos and videos that could not be copied from the old site. Delete a line once its originals are uploaded.
- `admin/config.yml`: the Sveltia CMS form George uses. If you add or rename a field in the templates, change it here too.
- The original hand-made pages (`old/`) were removed. They are in git history before the redesign, and the full old site is at https://georgemargolin.x10host.com.

## Things to know

- A date of January 1 means only the year is known (`_includes/when.html`).
- The CMS saves empty optional fields as `''`, which Liquid treats as true. Check `{% if x and x != '' %}`.
- `admin/index.html` pins the CMS version with an integrity hash because the page handles a GitHub token. Update both together.
- Removing a photo from a memory does not delete it from S3.
- The S3 key ID in `admin/config.yml` is meant to be public. The secret key must never be committed.
- The bucket only accepts browser uploads from the live site and `http://localhost:4000`.
- `where_exp` has no `or` in GitHub Pages' Jekyll, and `blank` is a reserved word in Liquid.
- The CMS commits straight to `main`. Pull before starting work.
- This repo is public. Do not add phone numbers, email addresses or tokens.

## Preview locally

    bundle install
    bundle exec jekyll serve

Open http://localhost:4000. In Chrome, `/admin/` also offers "Work with Local Repository", which edits your local files without touching GitHub.
