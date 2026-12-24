LIFE — Samsung Tizen TV application
Version 1.1.2

WHAT'S NEW
- Reworked television-first interface with larger type, controls and channel cards.
- Refined monochrome black-and-white design with subtle gradients and layered surfaces.
- Player controls appear when a channel opens, remain visible for five seconds, then fade away.
- Player controls reappear when the viewer moves or uses the remote; channel switching refreshes the five-second timer.
- Improved playback-state labels, stale playback-request handling and safer local preference loading.
- Added a player fullscreen / exit-fullscreen control where supported by the browser.
- Fixed Backspace handling so it edits text in search fields instead of navigating back.
- Refined the dark interface with a restrained teal accent and fewer heavy gradients.
- Added clearer stream playback error feedback.
- Photographic home-screen feature image.
- Remote navigation with D-pad arrows, OK/Enter, Back and media keys.
- Focus movement between menus, rows, cards and controls.
- Same Tizen application ID as the original LIFE package; widget version raised to 1.1.1.

CHANNEL SOURCE
The app loads the public iptv-org M3U channel index:
https://iptv-org.github.io/iptv/index.m3u
The Free-Codecs IPTV Finder page points to this public directory. LIFE does not host streams, grant broadcast rights or guarantee that any stream works. Channel availability, regional restrictions and playback compatibility vary.

INSTALLATION / UPDATE
The WGT file supplied with this project is unsigned. Samsung Tizen normally requires a WGT signed with a certificate profile accepted by the TV. To update an already-installed Tizen app in place, the new WGT generally must use the same signing identity as the installed version, as well as the same application ID. The app ID is retained here and the widget version is 1.1.1, but this project does not contain the user's private signing certificate.

If the TV/TizenBrew reports "Update failed", do not uninstall the working LIFE app. The likely issue is package signing identity or installer compatibility. Use the same TizenBrew installation route and signing profile used for the original installation. If that route cannot update unsigned WGTs, sign the project in Tizen Studio with the same certificate profile as the original app.

BUILDING
1. Install Tizen Studio with Samsung TV Extensions and Certificate Extension.
2. Open/import this directory as a Tizen Web Application.
3. Select the Samsung TV certificate profile used for the original LIFE installation.
4. Build/package the project as a WGT.
5. Install/update it through the same method used for the original package.

NOTES
The home screen uses a photographic background image hosted by Unsplash and therefore requires internet access for that image. Channel logos and streams are supplied by their respective sources.
