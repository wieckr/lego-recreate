# Brick Night

A game-night host for a family playing with Recreate activity card packs, one pack per builder.
The physical cards supply the build ideas; this app runs the night around them.

## Games

- **Pack Rotation**: every pack moves one seat as a closed box, then everyone builds a Create card from a new theme.
- **Same Card, Different Bricks**: one Create card is read aloud and everyone builds it from their own pack.
- **Guess the Build**: draw in secret, build, and the table guesses. Stars for good guesses and guessable builds.
- **Boost Showdown**: everyone takes a Boost card and the grown-ups get a handicap.
- **Twist Story Circle**: a quick build, then each builder's Twist card continues one shared story.

Every round ends with an award vote and a pack check, so all 25 pieces go back in the right box before packs move.

## Running it

It is a static site with no build step. Open `index.html` through any web server:

```bash
python3 -m http.server 8000
```

On GitHub Pages, serve the repository root from the `main` branch.

## Data

Players, scores and settings are saved in the browser's local storage, and photos in IndexedDB.
Nothing leaves the device, and nothing syncs between devices.

To keep a copy, use the Save buttons: each photo (or all of them) goes to the share sheet or downloads
as a JPEG, and the Trophies screen saves a single recap file with the night's results and photos.

## Notes

This is a fan-made helper. LEGO® is a trademark of the LEGO Group, which does not sponsor,
authorize or endorse this site. The app does not reproduce any card text.
