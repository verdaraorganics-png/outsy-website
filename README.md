# The Outsy website (outsyapp.com)

A plain website: HTML, one CSS file and a little JavaScript. No build tools, nothing to install.

| File | What it is | Edit it? |
| --- | --- | --- |
| `index.html` | The home page | Yes, by hand |
| `style.css` | Colours, fonts and layout for every page | Yes, by hand |
| `site.js` | Sends the waitlist form to Supabase | Rarely |
| `pages.js` | Makes switching between the home, privacy and terms pages quick | Rarely |
| `motion.js` | The movement on the pages: things rising in, the map drawing, buttons that follow the mouse | Rarely |
| `faq-figure.js` | The question mark drawing beside the FAQ (from Hairline, MIT licence) | No |
| `privacy.html`, `terms.html` | Privacy policy and terms | **No.** Made from `src/lib/legal.ts` |
| `config.js` | Supabase address + public key for the waitlist | **No.** Made from `.env` |
| `CNAME` | Tells GitHub Pages the site lives at outsyapp.com | No |
| `fonts/` | Poppins (free font, licence in `fonts/OFL.txt`), so we don't load Google | No |
| `images/` | App icon, the picture shown when someone shares the link, and the app screens (`app-*.jpg`) | Swap when the logo or the app changes |

## After changing the privacy policy or terms

1. Edit `src/lib/legal.ts` and update `LEGAL_UPDATED`.
2. In Terminal, in the project folder: `node scripts/make-website.mjs`
3. Upload the website again (below).

## Seeing it on your Mac

In Terminal, in the project folder: `npx serve website`, then open the link it prints.
(The waitlist form only saves for real once the site is online and fix-08 has been run.)

## The waitlist

- Run `supabase/fix-08-waitlist.sql` once in Supabase (SQL Editor > New query > paste > Run).
- People's emails land in Supabase > Table Editor > **waitlist**. Only you can see them there.
- When the app launches: send them one email, then delete the list. That's what the
  privacy policy promises.
- Before switching to the launch Supabase project, export the table to CSV and import it there.

## Putting it online (GitHub Pages, free)

The app's repository is private, and free GitHub Pages needs a public one, so the website
gets its own small public repository holding only this folder. Nothing secret is in here.

1. github.com > **+ > New repository**. Name `outsy-website`, **Public**, tick **Add a README file**, **Create**.
2. Copy this folder's files into it (Claude can do this for you once the repository exists).
3. In the new repository: **Settings > Pages**. Source **Deploy from a branch**, Branch **main**,
   folder **/ (root)**, **Save**. Then under **Custom domain** type `outsyapp.com`, **Save**.
4. Squarespace DNS (Domains > outsyapp.com > DNS):
   - Delete only Squarespace's own website records: the **Squarespace Defaults** preset
     (A records pointing at Squarespace and the `www` CNAME to `ext-cust.squarespace.com`).
   - **Do not touch** the Google Workspace records (MX, and the `google-site-verification` TXT),
     the SPF / DKIM / DMARC TXT records, or anything for `mail.outsyapp.com` (Resend).
     Deleting those breaks your email.
   - Add four **A** records, Host `@`: `185.199.108.153`, `185.199.109.153`,
     `185.199.110.153`, `185.199.111.153`.
   - Add one **CNAME** record, Host `www`, Data `verdaraorganics-png.github.io`.
5. Wait (minutes to a few hours). Back in **Settings > Pages**, once the DNS check is green,
   tick **Enforce HTTPS**.
6. Stop anyone else claiming your domain on GitHub: your GitHub profile picture >
   **Settings > Pages > Add a domain**, `outsyapp.com`, and add the TXT record it shows at Squarespace.

GitHub's own guide: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site
