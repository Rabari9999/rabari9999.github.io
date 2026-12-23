# Krish Rabari — portfolio

A responsive static portfolio with selected engineering projects, direct links to verified upstream pull requests, and a Codeforces activity calendar built from public API records.

## Run locally

```sh
python3 -m http.server 8080
```

Open <http://localhost:8080>. The site needs no package manager or third-party runtime services. All chart data is served with the page.

## Deploy

Publish the contents of this repository through GitHub Pages at the root of the default branch. The intended user-site repository is `Rabari9999/Rabari9999.github.io`, with URL <https://rabari9999.github.io/>. Configure Pages in repository settings, or with the GitHub Pages API. There is no build step.

## Evidence and data

- Twelve merged upstream PRs across six parent repositories, confirmed via the GitHub issue search API on December 22, 2026. All twelve PRs are linked individually in the portfolio.
- The Codeforces solved count and longest streak are transcribed from the [profile's All activity view](assets/codeforces-profile-snapshot.png). The [public API snapshot](assets/codeforces.json) supplies rating history and the public submission calendar. The calendar uses India Standard Time. The snapshot includes separate public-only calendars and streak calculations for Asia/Kolkata and UTC.
- Kaggle Notebooks Expert and notebook medals were corroborated against [the public Kaggle profile](https://www.kaggle.com/rabari9999).
- Education and project selection are drawn from the latest resume; source repository documentation supplies implementation details. No grades or private contact information are published.
- [SatLab](work/satlab/) and [TraceRelay](work/tracerelay/) have case studies with recorded outcomes, scope, and links pinned to their released implementations and CI checks.

Update the Codeforces snapshot from public APIs:

```sh
python3 scripts/refresh_codeforces.py
```

The published date and numeric copy in `index.html` should be reviewed and updated with each changed snapshot. To regenerate the profile calendar image (requires Pillow), use `python3 scripts/render_profile_chart.py` with the sibling `github-profile` directory available.
