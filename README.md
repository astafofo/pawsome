# Pawsome

A gentle pocket pet: name a pixel kitten, care for it, choose a room, and unlock small accessories through shared moments.

**Live demo:** https://astafofo.github.io/pawsome/

## Features

- Six original pixel kitten designs, four rooms, animated expressions and tail, and a name field.
- Feed, play, pet, groom, and sleep actions with happiness and energy indicators.
- Dress-up drawer with accessories unlocked through play; no paid or timed rewards.
- Progress saves in local browser storage, with JSON export and import for backups.
- No away-time decay, punishment, or permanent pet loss.

## Technology

HTML, CSS, vanilla JavaScript, and Canvas 2D. Silkscreen and Jersey 10 are optional free Google Fonts. No build process or packages are required.

## Usage

Open `index.html` in a modern browser or serve this folder as static files. Use the care controls to spend a little time together, the arrows to change rooms, and **Dress** to browse the wardrobe. Export a save file before moving to another browser or device.

## GitHub Pages

Create a public repository and upload the contents of this folder to its `main` branch. In repository **Settings → Pages**, choose **Deploy from a branch**, select `main` and `/ (root)`, then save.

## Limitations

Pet progress is stored only in this browser's local storage and does not sync between devices. Private browsing settings, clearing site data, or changing browsers may remove it; use the JSON save controls for a portable backup. Optional fonts require internet access; the pet and its care interactions work without them.

## License

MIT License. See [`LICENSE`](LICENSE). Original source and pixel artwork are copyright (c) 2026 Astafofo.
