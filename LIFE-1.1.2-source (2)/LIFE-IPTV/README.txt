LIFE — Samsung Tizen TV application
Version 2.1.0 — Christmas Edition

LIFE 2.0 REDESIGN
- New cinematic, television-first home screen with a live sports/stadium feature banner.
- Cleaner Apple TV-inspired layout, dark charcoal surfaces, crisp typography and restrained teal accents.
- Home sections for Continue Watching, recommended live channels, category browsing, countries and channel discovery.
- Simplified navigation focused on Home, Live TV, Sports, News, Music and My List.
- Existing iptv-org playlist source, stream URLs, channel parsing, favourites and recently watched storage are preserved.
- Remote-friendly spatial D-pad navigation, Enter/OK activation and Back handling retained.
- Player controls remain visible on entry and interaction, then fade after five seconds.
- Fullscreen toggle, playback state, channel switching and clearer playback error feedback retained.
- Responsive layouts for Samsung TV, desktop and mobile screens.
- Movies and TV series are intentionally out of scope for this release.

CHANNEL SOURCE
The app loads the public iptv-org M3U channel index:
https://iptv-org.github.io/iptv/index.m3u
LIFE does not host streams or grant broadcast rights. Availability, regional restrictions and playback compatibility vary by channel.

INSTALLATION / UPDATE
The Tizen application ID and package identity are retained to support updating the existing LIFE installation. The widget version is now 2.0.0.
Samsung Tizen normally requires the new WGT to be signed with the same certificate profile as the installed app. This repository does not contain your private signing certificate. Build and sign in Tizen Studio using the certificate profile used for your current LIFE installation.

BUILDING
1. Open this directory as a Tizen Web Application in Tizen Studio.
2. Select the Samsung TV certificate profile used for the existing LIFE installation.
3. Build/package the project as a WGT.
4. Install/update it through your usual Tizen installation route.

NOTES
The home feature image is hosted by Unsplash. Channel logos and streams are supplied by their respective sources. Internet access is required.


LIFE 2.1 — CHRISTMAS EDITION
- Seasonal Christmas home treatment with a snowy winter landscape, warm lights and restrained frosted-glass styling.
- Optional snowfall, winter wallpapers, gentle festive page transitions and a seasonal loading treatment.
- Optional Christmas ambient audio and music controls; audio remains off until manually enabled.
- Christmas screensaver after two minutes of inactivity.
- Seasonal presentation automatically ends on January 7, 2027.
- Existing channel guide, IPTV-org source, playback, favourites, recent channels, search and remote navigation are retained.
- No Christmas countdown.
