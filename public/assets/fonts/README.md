No font files yet. The page uses IBM Plex Sans (headlines and italics), Geist (body, buttons, the big video headline)
and Inter Semi Bold (the source line on the video panel), as the Figma frame does. They load from Google Fonts for now.

Before launch, save the .woff2 files here and replace the Google Fonts link in index.html with @font-face rules in
assets/css/scale.css. All three families are open licence.

The universe viewer still asks for Aeonik (Aeonik-Regular.woff2, Aeonik-Mono-Regular.woff2, Aeonik-Medium.woff2) and
falls back to Host Grotesk or Arial without them.
