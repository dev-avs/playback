import type { UpdateState } from "./types/player";

// What changed in each version, newest first, shown by the changelog window
// after an update and from Settings → What's new. Written for the person using
// the widget, not for whoever reads the code: what they will notice.

/** The sections a version's changes are filed under, in the order shown. */
export const CHANGE_KINDS = {
  new: "New",
  appearance: "Appearance",
  qol: "Quality of life",
  performance: "Performance",
  fixes: "Fixes",
} as const;
export type ChangeKind = keyof typeof CHANGE_KINDS;

/** Playback's builds. A flavor revision (1.6.0-a) is one flavor's build only. */
export const FLAVORS = { tauri: "Tauri", electron: "Electron", gpui: "GPUI" } as const;
export type Flavor = keyof typeof FLAVORS;

export interface ChangelogEntry {
  version: string;
  date: string;
  /** set on a flavor revision: the one flavor it was built for */
  flavor?: Flavor;
  changes: Partial<Record<ChangeKind, string[]>>;
}

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "1.7.1",
    date: "2026-12-12",
    changes: {
      appearance: [
        "Redesigned the Spotify DJ screen: its own animated cover and background, and a note in place of the lyrics",
        "Redesigned the album mode controls: larger title and artist straight on the cover, a full-width seek bar and the times under it",
      ],
    },
  },
  {
    version: "1.7.0",
    date: "2026-12-11",
    changes: {
      fixes: [
        "Fixed lyrics running about a second early in Spotify DJ mixes. With the Spotify bridge enabled, restart Spotify once after updating.",
        "Fixed \"Up next\" by DJ X flashing before and after the Spotify DJ screen",
        "Fixed the DJ screen not showing for DJ X without the Spotify bridge, or before Spotify was restarted",
      ],
    },
  },
  {
    version: "1.6.9",
    date: "2026-12-11",
    changes: {
      new: [
        "Spotify DJ now has its own screen while speaking. Your usual view returns when the music starts. With the Spotify bridge enabled, restart Spotify once after updating.",
      ],
    },
  },
  {
    version: "1.6.8",
    date: "2026-12-11",
    changes: {
      appearance: [
        "Added Snow, Frost and Frosted lyrics to album mode",
        "Changed Snow to follow the size: fullscreen gets far more flakes than the widget",
      ],
      fixes: ["Fixed snow vanishing for a moment when hovering the widget"],
    },
  },
  {
    version: "1.6.7",
    date: "2026-12-09",
    changes: {
      new: [
        "Added Snow in Settings → Fun: snow behind the widget and fullscreen, with Snow amount and Frost around the edges",
        "Added Frosted lyrics in Settings → Fun: the glow on the words being sung turns icy",
        "Added Romaji as written in Settings → Languages: Spicy Lyrics' Japanese romaji (wo, itai kara, doki-doki, a capital first)",
        "Added Background in Settings → Fullscreen: Animated, Cover, Cover colours or None, with Background blur",
        "Added Fade away previous lines in Settings → Fullscreen",
      ],
      fixes: ["Fixed Ctrl+F opening a find bar in the Tauri build"],
    },
  },
  {
    version: "1.6.6-a",
    date: "2026-12-06",
    flavor: "tauri",
    changes: {
      fixes: [
        "Fixed getting a Spicy Lyrics key ignoring the copied key when the clipboard was empty, held an image, or already had the same key",
      ],
    },
  },
  {
    version: "1.6.6",
    date: "2026-12-04",
    changes: {
      fixes: [
        "Fixed italic lyrics clipping the slanted edges of letters on the active line and in Settings preview",
        "Fixed switching between Playback and Spicy word animation mid-line leaving words unlit or misaligned",
      ],
    },
  },
  {
    version: "1.6.5",
    date: "2026-11-22",
    changes: {
      appearance: [
        "Album mode and fullscreen now morph in and out: the cover, title, lyrics and controls glide to their new places",
      ],
    },
  },
  {
    version: "1.6.4-a",
    date: "2026-11-21",
    flavor: "tauri",
    changes: {
      fixes: [
        "Fixed right-click around the widget opening a browser menu (Back, Refresh, Print)",
      ],
    },
  },
  {
    version: "1.6.4",
    date: "2026-11-21",
    changes: {
      fixes: [
        "Fixed Version control offering every flavor for a one-flavor revision, e.g. Tauri, Electron and GPUI for Tauri 1.6.3-a",
      ],
    },
  },
  {
    version: "1.6.3-a",
    date: "2026-11-20",
    flavor: "tauri",
    changes: {
      fixes: [
        "Fixed the album blur in Settings and the update prompt taking a few seconds to appear",
        "Fixed closing Playback from the taskbar leaving Settings, Version control and other windows open",
      ],
    },
  },
  {
    version: "1.6.3",
    date: "2026-11-20",
    changes: {
      appearance: [
        "Version control's flavor-switch warning matches the installer's gate: a 5.00 countdown before Switch to unlocks, then a 5-second hold with a timer and fill",
        "The warning shows a warning badge and which flavor you're switching from and to",
      ],
    },
  },
  {
    version: "1.6.2",
    date: "2026-11-20",
    changes: {
      new: [
        "Version control warns before an install changes the flavor (e.g. Tauri → Electron 1.6.1-a), like the installer's GPUI warning",
      ],
      appearance: [
        "Flavor revisions show their flavor on Tauri too, e.g. \"Electron 1.6.1-a\", and Version control offers only that flavor for them",
      ],
    },
  },
  {
    version: "1.6.1-a",
    date: "2026-11-20",
    flavor: "electron",
    changes: {
      new: [
        "Version control on Electron lets you pick the flavor (Tauri, Electron, GPUI), like on Tauri",
      ],
      appearance: [
        "Flavor revisions are labelled with their flavor, e.g. \"Electron 1.6.1-a\", and Version control offers only that flavor for them",
      ],
      fixes: [
        "Fixed Version control and updates failing on Electron 1.6.1 with \"ENOENT … app-update.yml\"",
      ],
    },
  },
  {
    version: "1.6.1",
    date: "2026-11-20",
    changes: {
      new: [
        "Electron gets Version info in Settings → App and dragging Settings from anywhere, as Tauri did in 1.6.0-a",
      ],
      appearance: [
        "Version tag reads \"1.6.1 Tauri\" instead of \"1.6.1-Tauri\"",
      ],
    },
  },
  {
    version: "1.6.0-a",
    date: "2026-11-20",
    flavor: "tauri",
    changes: {
      new: [
        "Added Version info to Settings → App: version, flavor, runtime and Windows version (also from the version tag in the footer)",
      ],
      qol: [
        "Settings drags from anywhere on its card, not just the header",
        "Installer warns that GPUI is experimental before installing it",
      ],
    },
  },
  {
    version: "1.6.0",
    date: "2026-11-19",
    changes: {
      new: [
        "Switch between flavors (Tauri, Electron, GPUI) directly inside Version control while preserving all your settings",
      ],
      fixes: [
        "Fixed clicking Album mode on Tauri opening a Windows screen-share permission prompt",
        "Fixed Tauri occasionally staying hidden on launch until force-closed and reopened",
        "Fixed Tauri's transparent window hitbox staying oversized after collapsing lyrics or switching modes while hovered",
      ],
    },
  },
  {
    version: "1.5.9",
    date: "2026-11-19",
    changes: {
      new: [
        "Rebuilt Playback on Tauri (lightweight native shell using Windows WebView2) and added a native GPUI preview flavor",
        "Reworked the installer with a flavor picker (Tauri, Electron, or GPUI) explaining when to choose each",
      ],
      appearance: [
        "Redesigned all 12 Settings sidebar icons as crisp uniform stroke icons",
        "Bundled the SpicyLyrics lyric font locally so lyrics always render in the exact intended typeface",
      ],
      performance: [
        "Dramatically smaller download and lower memory footprint on the default Tauri build",
      ],
      fixes: [
        "Fixed pure English/Latin lines getting mangled into a romanization sub-line in Both mode",
        "Fixed Japanese counting sequence 一二三四五 reading 四 as \"yon\" instead of \"shi\"",
      ],
    },
  },
  {
    version: "1.5.8",
    date: "2026-11-19",
    changes: {
      fixes: ["Fixed sung lyric lines looking bold right behind the current line"],
    },
  },
  {
    version: "1.5.7",
    date: "2026-11-19",
    changes: {
      new: [
        "Added Show lyrics provider setting: hide the provider part of the source label",
      ],
    },
  },
  {
    version: "1.5.6",
    date: "2026-11-19",
    changes: {
      fixes: [
        "Fixed Spotify lyrics drifting behind the song mid-track",
        "Fixed cut-off descenders (y, g, p) in fonts like Segoe UI",
      ],
    },
  },
  {
    version: "1.5.5",
    date: "2026-11-18",
    changes: {
      appearance: [
        "Moved fullscreen Up Next popup per layout: header in lyrics dominant, under lyrics in split, cover corner with lyrics hidden",
      ],
      fixes: [
        "Fixed What's new blinking when clicked while already open",
      ],
    },
  },
  {
    version: "1.5.4",
    date: "2026-11-18",
    changes: {
      new: [
        "Added Up Next popup in the last 10 seconds of a song (Spotify)",
        "Added Next song setting: Label, Popup, Both or Off",
      ],
      qol: [
        "Reorganized settings into clearer sections: Header, Controls and App added",
        "Changed reset: click a setting's name, then hold",
      ],
      fixes: [
        "Fixed smeared fake bold on fonts installed in one weight",
      ],
    },
  },
  {
    version: "1.5.3",
    date: "2026-11-14",
    changes: {
      new: [
        "Added 3 romanize modes on the あ button: Off, Latin only, Both (romanization under each line, synced)",
        "Added kanji romanization (女の子 → onnanoko) and pinyin for Chinese",
      ],
      qol: [
        "Spaced romaji by word (onegai ii desu ka)",
        "Smoother fade when switching romanization",
        "Added all 3 modes to Romanize at launch",
      ],
      fixes: [
        "Fixed raw kanji left in romanized lines",
      ],
    },
  },
  {
    version: "1.5.2",
    date: "2026-11-11",
    changes: {
      appearance: [
        "A new repeat icon: shorter, so it sits level with the other buttons, and the \"off\" slash is shorter and reaches past the arrows.",
        "Repeat one now shows a solid badge with a 1 in the corner instead of a number inside the arrows.",
      ],
    },
  },
  {
    version: "1.5.1",
    date: "2026-11-09",
    changes: {
      qol: [
        "Keys on the widget: Space plays or pauses, the left and right arrows go to the previous and next song.",
        "Searching the settings also matches a section's name, so \"fullscreen\" lists that whole section.",
        "Ctrl+F in the settings window jumps to the search box.",
      ],
      performance: [
        "Covers for songs playing outside Spotify no longer wait two seconds while Spotify is open.",
      ],
      fixes: [
        "A cover or romanization that could not be fetched (offline, for example) is looked up again, instead of staying missing until a restart.",
        "Lookups for lyrics and covers give up after a few seconds instead of hanging when a service does not answer.",
        "Lyrics with a line timed for several moments (a repeated chorus) show it each time, without a stray timestamp in the text.",
        "The sound bars go back to their idle animation when the audio device goes away, instead of freezing.",
        "Signing in to Spotify a second time within five minutes is no longer cancelled by the first attempt's timeout.",
        "Only Spotify itself can send songs, lyrics and tokens to Playback; a website open in a browser cannot.",
        "The widget keeps running if its link to Windows' media controls fails to start, and tries again.",
      ],
    },
  },
  {
    version: "1.5.0",
    date: "2026-11-06",
    changes: {
      appearance: [
        "The repeat button shows which mode it is in: a slash through it when off, white for repeat all, and a 1 for repeat one song, like in Spotify.",
        "Fullscreen without lyrics looks the same in both layouts, using the split layout's lyrics-off look. Turn lyrics back on and it returns to the layout you picked.",
      ],
      qol: [
        "Shuffle and repeat change the moment you click them, then check with Spotify and go back if it did not take.",
      ],
      fixes: [
        "A word sung in syllables no longer splits across two rows (\"Ron\" on one, \"nie\" on the next).",
      ],
    },
  },
  {
    version: "1.4.9",
    date: "2026-11-01",
    changes: {
      new: [
        "Settings → Fullscreen → Always on top: fullscreen has its own setting, separate from the small widget's (Behavior → Always on top).",
      ],
      fixes: [
        "Fullscreen no longer flashes back to the small widget for a moment when the song changes. The \"Nothing playing\" card no longer blinks between songs in the normal widget either.",
      ],
    },
  },
  {
    version: "1.4.8",
    date: "2026-11-01",
    changes: {
      new: [
        "Romanize now works for many more languages: Arabic, Hebrew, Russian and other Cyrillic, Greek, Thai, Hindi, Bengali, Tamil, Georgian, Armenian and more (using uroman, the universal romanizer by Ulf Hermjakob, USC ISI).",
      ],
      fixes: [
        "Arabic and Hebrew lyrics read right to left: right-aligned, words in the right order, and the highlight fills from right to left like in Spicy Lyrics, vowel marks included.",
        "Scrolled lyrics stay put while paused in the normal widget too, not just in fullscreen: showing the controls on hover no longer snaps them back to the current line.",
      ],
    },
  },
  {
    version: "1.4.7",
    date: "2026-10-31",
    changes: {
      new: [
        "Videos and other apps get a cover too: a YouTube video in your browser shows its own full-size thumbnail, and anything else shows the picture the app gives Windows.",
      ],
      qol: [
        "Music apps fall back to that picture when no cover can be found online.",
      ],
    },
  },
  {
    version: "1.4.6",
    date: "2026-10-31",
    changes: {
      qol: [
        "Lyrics are looked for in a new order: Spicy Lyrics, LRCMux, NetEase, then LrcLib. Clicking the source under the progress bar steps through them in the same order.",
      ],
      fixes: [
        "The dots shown during an instrumental break no longer get a broken outline on hover. Like in Spicy Lyrics, they can't be hovered or clicked.",
        "Genius is gone: it only gave untimed lyrics, which Playback never shows.",
      ],
    },
  },
  {
    version: "1.4.5",
    date: "2026-10-31",
    changes: {
      qol: [
        "Romanized Japanese, Chinese and Korean lyrics space out each syllable (ichi ni san shi go) instead of running them together.",
        "Paused, scrolled lyrics stay where you put them, and jump back to the current line as soon as you press play.",
      ],
    },
  },
  {
    version: "1.4.4",
    date: "2026-10-30",
    changes: {
      new: [
        "Fullscreen mode: the button next to volume, or Ctrl+Alt+F from anywhere (Esc to leave). Cover and lyrics side by side or lyrics up front, with a moving background. The controls fade while the mouse rests. Settings → Fullscreen has the rest.",
        "LRCMux as a lyrics source, with word-timed lyrics for more songs.",
        "Word animation in Settings → Highlight: Playback, or Spicy (letters pop only on long, held words).",
      ],
      appearance: [
        "The progress bar is thicker, and grows more on hover and while dragging.",
      ],
      qol: [
        "Music apps come first: a playing (or paused) Spotify, Cider or Apple Music wins over a video in the browser.",
        "Long titles slide across once per song and again while hovered, at a speed you can set (Settings → Text → Long title speed).",
      ],
      fixes: [
        "Lyrics could stay stuck at the bottom when the next song started.",
        "Scrolling the lyrics no longer snaps back on its own.",
        "A lyric line stayed highlighted after it scrolled out from under the mouse.",
        "The Settings list header no longer covers the rows under it while scrolling.",
      ],
    },
  },
  {
    version: "1.4.3",
    date: "2026-10-30",
    changes: {
      new: [
        "player is now Playback, with a new logo. Your settings, Spicy Lyrics key and saved lyrics come along.",
        "A new installer: pick where Playback goes, whether to set up the Spotify bridge and a desktop shortcut, and watch it download. Hold to cancel.",
      ],
      appearance: [
        "Nothing playing now shows a proper “Nothing playing” card instead of an empty player.",
        "Songs without a cover get black and white glass and the Playback logo instead of a grey disc. Settings and the other windows turn black and white when nothing is playing.",
      ],
      qol: [
        "On a fresh install, Setup comes first and Done opens the widget, instead of both at once.",
        "What's new no longer opens on a fresh install, and after an update it opens beside the widget instead of on top of it.",
        "The Spotify bridge can be left off in the installer and turned on later in Setup.",
      ],
    },
  },
  {
    version: "1.4.2",
    date: "2026-10-30",
    changes: {
      fixes: [
        "Download progress jumped around (0 → 40 → 100 → 0 → 80…) while updating. It now shows how much has downloaded so far, and only goes up.",
      ],
    },
  },
  {
    version: "1.4.1",
    date: "2026-10-30",
    changes: {
      new: [
        "Version control in Settings → Behavior: every version of player with what changed in each. Update or revert to any of them and player restarts on it.",
        "Skip this version in the update window: player stops asking about that version on launch, and asks again when a newer one is out.",
      ],
    },
  },
  {
    version: "1.4.0",
    date: "2026-10-30",
    changes: {
      fixes: [
        "Changing the display scale in Windows while player was open cut the widget off. It now resizes to fit.",
        "After skipping an update, this window showed only the newest version. It now lists every version since the one you had.",
        "Songwriter and producer credits from NetEase (“will.i.am, producer”, “Remix：…”) were sung as lyrics. They now come off the lyrics.",
      ],
    },
  },
  {
    version: "1.3.9",
    date: "2026-10-30",
    changes: {
      fixes: ["Update failed with “no such file or directory … app-update.yml”. Updating from inside player works now."],
    },
  },
  {
    version: "1.3.8",
    date: "2026-10-30",
    changes: {
      qol: ["Nothing new: this version exists to try updating from inside player."],
    },
  },
  {
    version: "1.3.7",
    date: "2026-10-30",
    changes: {
      new: [
        "Updates from GitHub: when a new version is out, player asks on launch (Later / Update). Settings → Behavior → Updates checks and updates any time. Nothing installs without a click.",
      ],
      performance: [
        "Updates download only what changed instead of the whole app, and the installer is now a small file that downloads player while it installs.",
      ],
    },
  },
  {
    version: "1.3.6",
    date: "2026-10-30",
    changes: {
      fixes: [
        "Uninstall in Settings → Behavior only took the bridge out: player itself, its Start menu entry and your saved data stayed. It now removes all of it.",
        "Right-click didn't open Settings while nothing was playing.",
      ],
    },
  },
  {
    version: "1.3.5",
    date: "2026-10-30",
    changes: {
      new: [
        "Uninstall player from Settings → Behavior: click once, then hold to confirm. It removes the app, your settings, Spicy Lyrics key and saved lyrics, and takes the bridge out of Spotify (Spotify restarts once).",
      ],
    },
  },
  {
    version: "1.3.4",
    date: "2026-10-30",
    changes: {
      new: [
        "Your own Spicy Lyrics key for word-by-word lyrics, no Spotify token needed. Get key opens Spicy Lyrics: sign in, create an application (the name and project are filled in for you) and copy the key. player picks it up from the clipboard.",
        "Setup has a Spicy Lyrics key step, and Settings → Behavior lets you get, paste, change or clear the key.",
        "Lyrics from Spicy Lyrics show where they came from under the lyrics, and who made community syncs, with links.",
      ],
      qol: [
        "The Spotify section is gone from Settings; the Spotify token now sits in Behavior, next to the Spicy Lyrics key.",
        "Without a key, or if it stops working, lyrics come through Spotify and the bridge as before.",
      ],
      fixes: ["Saved lyrics are fetched again after 30 days, as Spicy Lyrics' rules ask."],
    },
  },
  {
    version: "1.3.3",
    date: "2026-10-08",
    changes: {
      new: [
        "Setup: a checklist for Spotify, Spicetify and the bridge, with Spicetify's install command to copy and Check again. It opens on the first launch, and later only when something needs you.",
        "On a new PC the first launch sets the bridge up by itself (Spotify restarts once). After that, Setup asks first: Apply now (restarts Spotify).",
      ],
      performance: ["A smaller installer: it carries only what the app runs, and the old development leftovers are gone."],
      qol: [
        "The Spotify companion script is now player-bridge.js. The old player-token.js is removed for you; Spotify needs one restart to load the new one, and Setup offers it.",
        "The changelog waits until Setup is closed, so the two never stack.",
        "The Settings window keeps one size whichever section you open.",
      ],
      fixes: ["A long song title running under the NEXT hint; it now cuts off before it."],
    },
  },
  {
    version: "1.3.2",
    date: "2026-10-07",
    changes: {
      new: [
        "Settings, rebuilt: a sidebar of ten sections, a search box across every setting, the preview pinned at the top, and Reset for one section at a time.",
        "50 new settings across Text, Highlight, Surface, Layout, Album mode, Lyrics and Fun.",
        "Fonts for Japanese, Korean and Chinese lyrics; only fonts you have are offered.",
        "Fun: spinning or floating cover, party background, rainbow and spin speeds.",
      ],
      appearance: [
        "Text: weight, line height, line and letter spacing, italic and title size.",
        "Highlight: strength, glow, sweep direction and edge, and how bright upcoming and sung lines are.",
        "Surface: glass tint, cover blur, colour and brightness, edge highlight and shadow.",
        "Layout: widget width, lyrics height, cover shape, and switches for the cover, artist, times, progress bar, shuffle & repeat and volume.",
        "Album mode: lyric bubble darkness and lyric size.",
        "The changelog is sorted into sections like these.",
      ],
      qol: [
        "Fade the widget while the pointer is away, keep the controls always visible, or open in album mode.",
        "Turn off click-to-jump, line times, instrumental dots, backing vocals or credits; change scroll and follow speed.",
        "The Settings preview shows nearly every look setting, the spinning cover included.",
      ],
      fixes: [
        "The Settings background going black when the song changes; covers now fade into each other.",
        "A gap left in a lyric's hover outline when line times are off.",
        "Settings flickering when the pointer rested on a setting.",
      ],
    },
  },
  {
    version: "1.2.9",
    date: "2026-10-06",
    changes: {
      new: [
        "Fun tab: highlight colour (Pink, Gold, Mint, Sky or Rainbow) and lyric motion (Calm, Normal or Bouncy).",
        "Look settings: centred lyrics, corner roundness, and switches for the Next label, the source label and the album-mode visualizer.",
        "Behavior settings: hide the widget while nothing plays, and song length instead of time left.",
        "Past changelogs: older versions in their own window; What's new shows just the latest.",
      ],
      appearance: [
        "Version numbers read 1.2.9 instead of 1.0.29.",
        "Squarer volume pop-up; the volume percentage uses the same glass.",
        "Every chip and button in Settings, and the Next label, uses SF Pro like the rest (some were Arial).",
        "Settings is wider and in tabs.",
      ],
      qol: [
        "The changelog opens on the first launch of every version (turn it off in Settings → Behavior).",
        "Point at a font, Romanize, Blur, alignment or colour to try it in the preview.",
        "Hold a setting's name for 1 second (was 3) to reset it.",
        "Click the time on the right to switch between time left and the song's length.",
        "Opening the app again brings the running widget forward instead of starting a second one.",
      ],
      performance: ["About half the CPU while playing, with no change in how it looks."],
      fixes: [
        "The changelog window could not be dragged.",
        "Album mode showed \"• • •\" or an empty bubble during instrumental breaks.",
      ],
    },
  },
  {
    version: "1.2.8",
    date: "2026-10-06",
    changes: {
      new: ["This changelog: it opens after each update, and any time from Settings → What's new."],
      qol: ["The Settings preview can show Japanese or Korean lyrics, with a button to see them romanized."],
    },
  },
  {
    version: "1.2.7",
    date: "2026-10-06",
    changes: {
      new: ["Settings has a live preview of the widget, and explains each setting when you point at it."],
      appearance: ["Background goes from 0% (clear) through 72% (the usual glass) to 100% (solid)."],
      qol: ["Hold a setting's name for 3 seconds to reset it. It fills up like a sung syllable while you hold."],
    },
  },
  {
    version: "1.2.6",
    date: "2026-10-06",
    changes: {
      new: ["Background setting for how see-through the widget is."],
      qol: [
        "After you scroll, the lyrics jump back to the current line on their own (3 seconds, changeable in Settings).",
        "Scrolling stops once the end of the lyrics reaches the middle, instead of scrolling to an empty panel.",
      ],
    },
  },
  {
    version: "1.2.5",
    date: "2026-10-06",
    changes: {
      fixes: ["The mouse wheel did nothing when lyrics were open at launch, or after album mode."],
    },
  },
  {
    version: "1.2.4",
    date: "2026-10-06",
    changes: {
      qol: ["Scrolling the lyrics glides instead of jumping."],
      performance: ["The next song's lyrics and cover are loaded ahead of time, so they show the moment it starts."],
    },
  },
  {
    version: "1.2.3",
    date: "2026-10-06",
    changes: { appearance: ["New app icon."] },
  },
  {
    version: "1.2.2",
    date: "2026-10-06",
    changes: {
      appearance: [
        "The volume icon shows the level: an ✕ when muted, then one, two or three waves.",
        "The album-mode visualizer is rounded bars that glide with the music.",
      ],
      qol: ["The あ romanize button is back next to Aa, on songs that have something to romanize."],
    },
  },
  {
    version: "1.2.1",
    date: "2026-10-06",
    changes: {
      appearance: [
        "The volume pop-up takes the song's colours, like Settings, and its bar matches the progress bar.",
        "The volume percentage on hover is bigger.",
        "With nothing playing, the widget shows soft placeholder lines and no lyrics panel.",
      ],
    },
  },
  {
    version: "1.2.0",
    date: "2026-10-05",
    changes: {
      new: [
        "Word-by-word lyrics for Apple Music, browsers and other players, not just Spotify. Spotify briefly opens hidden to look the song up.",
      ],
    },
  },
  {
    version: "1.1.9",
    date: "2026-10-05",
    changes: {
      appearance: ["Redesigned volume pop-up."],
      qol: ["You can no longer scroll the lyrics past their start."],
      fixes: [
        "A crash when closing the widget from the taskbar.",
        "The bottom of the widget getting cut off after minimizing or dragging.",
        "Gaps inside words like \"Tues day\" on the line being sung.",
        "Clicking a lyric ignored the lyric offset.",
      ],
    },
  },
  {
    version: "1.1.8",
    date: "2026-10-05",
    changes: {
      appearance: ["With nothing playing, the widget keeps the player's shape instead of showing a message."],
      qol: ["Songs without lyrics keep the lyrics panel closed, and the Aa button greys out."],
    },
  },
  {
    version: "1.1.7",
    date: "2026-10-05",
    changes: {
      appearance: ["\"Nothing playing\" and \"No lyrics found\" use the same font as the rest of the widget."],
    },
  },
  {
    version: "1.1.6",
    date: "2026-10-05",
    changes: { appearance: ["Undid 1.1.5's look changes."] },
  },
];

/** How far a download is: a percent when its size is known, else the MB so far. */
export const progressText = (s: UpdateState) =>
  s.total ? `${Math.round((s.downloaded / s.total) * 100)}%` : `${(s.downloaded / 1048576).toFixed(1)} MB`;

/** The flavor a revision (1.6.0-a) was built for, when the changelog knows it. */
export const revisionFlavor = (version: string): Flavor | undefined =>
  CHANGELOG.find((e) => e.version === version)?.flavor;

/** A version as shown: a flavor revision with its flavor, "Electron 1.6.1-a". */
export function versionLabel(version: string, flavor = revisionFlavor(version)): string {
  return flavor ? `${FLAVORS[flavor]} ${version}` : version;
}

/** -1, 0 or 1, comparing dotted version numbers part by part. */
export function compareVersions(a: string, b: string): number {
  // a flavor revision after a dash comes after its version: 1.6.0 < 1.6.0-a < 1.6.0-b < 1.6.1
  const [na, ra = ""] = a.split("-");
  const [nb, rb = ""] = b.split("-");
  const pa = na.split(".").map(Number);
  const pb = nb.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d) return Math.sign(d);
  }
  return Math.sign(ra.length - rb.length) || (ra < rb ? -1 : ra > rb ? 1 : 0);
}
