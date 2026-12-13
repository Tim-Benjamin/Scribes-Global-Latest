# Automatic daily rebuild and upload

GitHub now builds the site and uploads it to Hostinger for you:

- **every day at 04:17** (Ghana time), so events, stories and chapters you add
  in the admin reach Google within a day,
- **every time you push** to the `main` branch,
- **whenever you like**: GitHub → your repository → **Actions** →
  **Build and deploy** → **Run workflow**.

You no longer need to run `npm run build` and upload `dist` by hand.

The instructions live in `.github/workflows/deploy.yml`. It only needs to know
your Supabase address and your Hostinger FTP login, which you give it once as
"secrets" (GitHub stores them encrypted; nobody can read them back, not even on
a public repository).

## 1. Get your Hostinger FTP details

1. Log in to Hostinger → **Websites** → **Manage** next to scribesglobal.org.
2. Search for **FTP Accounts** (under Files).
3. Note the **FTP IP / hostname** (for example `ftp.scribesglobal.org` or an IP
   address) and the **FTP username** (often like `u691168412.scribesglobal.org`).
4. If you don't know the password, click **Change FTP password** and set a new
   one.

## 2. Add the secrets on GitHub

GitHub → your repository → **Settings** → **Secrets and variables** →
**Actions** → **New repository secret**. Add each of these (name exactly as
written, then the value):

| Name | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Same as in your `.env.local` (https://gtvfdtydvwmlcgnckobj.supabase.co) |
| `VITE_SUPABASE_ANON_KEY` | Same as in your `.env.local` (the anon key, **not** the service_role key) |
| `FTP_SERVER` | The FTP hostname from step 1 |
| `FTP_USERNAME` | The FTP username from step 1 |
| `FTP_PASSWORD` | The FTP password |
| `FTP_SERVER_DIR` | Only if needed, see below. Leave it out to use `public_html/` |

## 3. Push and run it once

```bash
git add .
git commit -m "Daily automatic deploy"
git push
```

The push starts the first run. Watch it under **Actions**: a green tick means
the site is live. The first upload sends every file, so it can take a few
minutes; later runs only send what changed.

## If something goes wrong

- **Red cross at "Build"** saying it can't reach Supabase: check the two
  `VITE_` secrets. The run stops before uploading, so the live site is never
  replaced with one that's missing events.
- **Red cross at "Upload"** with a login error: check `FTP_SERVER`,
  `FTP_USERNAME` and `FTP_PASSWORD`.
- **It worked, but the site didn't change**: the files went into the wrong
  folder. In Hostinger's **File Manager**, see where `public_html` sits
  relative to where your FTP account opens. If it's inside
  `domains/scribesglobal.org/`, add the secret `FTP_SERVER_DIR` with the value
  `domains/scribesglobal.org/public_html/` and run the workflow again.

GitHub emails you if a run fails.
