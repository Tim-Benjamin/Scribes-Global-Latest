# Applying the December 2026 updates

After you update the code, three things happen on your side. They take about
five minutes.

## 1. Update the database

1. Open your project on supabase.com → **SQL Editor** → **New query**.
2. Open `supabase/APPLY-UPDATES.sql` from this project, copy all of it, paste it in.
3. Click **Run**. You should see "Success. No rows returned".

Run it again even if you ran an earlier version: it's safe to run more than
once, and it only adds things. No data is deleted.

What it sets up:

- **Ministries**: the `ministry-media` storage bucket, the new ministry fields,
  full text for Poetry, Worship and Khoros, and admin permission to edit them.
- **Share your creative work**: the private `media-submissions` bucket (up to
  50 MB per file) and admin review permissions.
- **Media page admin**: editing the featured video, hashtags, Instagram and
  TikTok posts.
- **Page backgrounds** (new): the photo/video behind each signature event on
  the Events page and behind the Media page hero.
- **Scribes Moments**: groups and items, disappearing after 1–7 days or
  pinned, with anonymous view counts.
- **Notices** (new, 13 December): the pop-up notices that rise into the corner
  of every page on a fresh visit.
- **Blog boosts** (new, 13 December): extra views and likes an admin adds on
  top of the real counts.
- **Story likes** (fixed, 13 December): likes are saved by the database
  itself, so they no longer depend on the like-post function's secret.
- **Registrations & RSVPs** (13 December): staff can see, check in and remove
  sign-ups in the admin.
- **Story views** (fixed, 13 December): a safe counter visitors can use, so
  each visit to a story adds a view.

The same SQL is also in `supabase/migrations/` if you use the Supabase CLI
(`supabase db push`).

## 2. Deploy the server functions

Only needed if you haven't already (you did this on 9 December):

```bash
supabase functions deploy media-upload-url
supabase functions deploy media-submit
```

## 3. Build and upload the site

Once you've set up the automatic deploy (see `DEPLOY-AUTOMATICALLY.md`),
pushing to GitHub does this for you, and it also runs every day.
To do it by hand instead:

```bash
npm run build
```

Then upload the contents of the `dist` folder to Hostinger as usual.

**Build again whenever you add or change an event.** The build writes each
event's date and place into the pages Google reads. Until you rebuild and
upload, Google only sees the events that existed at the last build. The site
itself shows new events straight away either way.

## 4. Tell Google about the new pages (once)

1. Go to https://search.google.com/search-console and add `scribesglobal.org`
   (choose "Domain" and follow the steps, or "URL prefix" with
   `https://scribesglobal.org/`).
2. **Sitemaps** → enter `sitemap.xml` → **Submit**.
3. **URL inspection** → paste `https://scribesglobal.org/events` →
   **Request indexing**. Do the same for each upcoming event's page.

Google usually picks up the changes within a few days to a couple of weeks.

## Where things are in the admin

| To do this | Go to |
| --- | --- |
| Post a pop-up notice (event, chapter registration, heads-up) | **Notices** → New notice |
| See who registered or RSVP'd, check people in, download the list | **Registrations & RSVPs** (or **Sign-ups** on an event's row) |
| Boost a story's views or likes | **Blog posts** → **Boost** on the story's row |
| Post a status | **Moments** → New group → add photos, videos or text |
| Choose the Events page backgrounds | **Events hero** |
| Choose the Media page hero, Instagram/TikTok posts, hashtags, featured video | **Media page** |
| Review work people send in | **Creative work** |

The sidebar is a slim icon rail by default; hover an icon to see its name, or
use the button at the top to expand it. It remembers your choice.

## Quick checks afterwards

- **Admin → Moments**: create a group, add a photo and a text status, then open
  /media and tap the circle at the top.
- **Admin → Events hero**: upload a photo for Rekindle and check /events.
- **Admin → Media page**: paste an Instagram post link, press **Preview**, save,
  then tap it on /media.
- **/media → Share your creative work**: send a short piece and approve it in
  **Creative work**.

If something shows an error in the admin, it says what's wrong. For example,
"The database is missing a table…" means step 1 hasn't been run.

## Notes

- **Instagram/TikTok** posts must be public. TikTok needs the full link from a
  browser (`tiktok.com/@…/video/123…`); short `vm.tiktok.com` links can't be
  played on the site.
- **Videos**: uploaded backgrounds and Moments videos can be up to 50 MB (MP4).
  Short clips (10–20 seconds) load fastest.
- **View counts** count each device once per item, with no names attached.
- **File size limit**: the Supabase Free plan allows 50 MB per file. If you
  upgrade to Pro and want bigger uploads, raise the limit in Supabase (Storage →
  Settings), then change `MAX_UPLOAD_BYTES` in both
  `supabase/functions/_shared/media.ts` and `src/lib/media/submission.ts`.
