# Listen block markup (r45)

Put `<link rel="stylesheet" href="../shared/listen.css">` in the head and this section as the last thing in `<body>` before the scripts, after the page's own experience. It is a normal-flow section, always reachable by scrolling, never hidden behind a "landed" state.

Use the page's existing link URLs (they came from the r28 pages). Icons: i-spotify, i-applemusic, i-youtubemusic, i-youtube, i-amazon, i-tidal, i-deezer, i-soundcloud, i-itunes, i-tiktok, i-instagram, i-note (Anghami, Boomplay, iHeartRadio and anything else without its own icon). Order: Spotify as the lead, then Apple Music, YouTube Music, YouTube, Amazon Music, TIDAL, Deezer, SoundCloud, Anghami, Boomplay, iHeartRadio (only those the page already has).

```html
<section class="listen" aria-label="Listen to RECORD">
 <div class="in">
  <div class="top">
   <div class="rec"><img src="cover-300.jpg or the page's cover" alt="" width="64" height="64"><div><b>RECORD</b><span>SanderSax, DATE</span></div></div>
   <a class="lead" href="SPOTIFY" aria-label="Listen to RECORD on Spotify"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="../shared/icons.svg#i-spotify"/></svg><span>Spotify</span></a>
  </div>
  <ul class="ways">
   <li><a href="APPLE" aria-label="Listen to RECORD on Apple Music"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="../shared/icons.svg#i-applemusic"/></svg><span>Apple Music</span></a></li>
   ...
  </ul>
  <p class="buy">Buy on <a href="ITUNES">iTunes</a> or <a href="AMAZON">Amazon</a></p>
  <div class="foot">
   <ul class="follow">
    <li><a href="https://www.tiktok.com/@sandersax_create" aria-label="SanderSax on TikTok"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="../shared/icons.svg#i-tiktok"/></svg><span>TikTok</span></a></li>
    <li><a href="https://www.instagram.com/sandersax_character/" aria-label="SanderSax on Instagram"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="../shared/icons.svg#i-instagram"/></svg><span>Instagram</span></a></li>
    <li><a href="https://www.youtube.com/@sandersax4337" aria-label="SanderSax on YouTube"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="../shared/icons.svg#i-youtube"/></svg><span>YouTube</span></a></li>
    <li><a href="https://open.spotify.com/artist/3oVtU3dTk11pApcAzKdjXL" aria-label="SanderSax on Spotify"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="../shared/icons.svg#i-spotify"/></svg><span>Spotify</span></a></li>
   </ul>
   <a class="all" href="../">All SanderSax releases</a>
  </div>
 </div>
</section>
```

Tone it to the page with CSS variables on `.listen`: --l-bg, --l-ink, --l-dim, --l-mark, --l-rule, --l-hover. Colours come from the page's own world, nothing new.
