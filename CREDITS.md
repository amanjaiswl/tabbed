# Credits

Tabbed uses the following third-party assets and libraries. Thank you to their authors.

## Art

### Microsoft Fluent Emoji (Flat style)
- Files: `public/objects/*.svg` (the cabinet objects; unmodified copies of the "Flat" SVGs)
- Source: https://github.com/microsoft/fluentui-emoji
- Files fetched from `https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/assets/<Name>/Flat/<name>_flat.svg`
- Licence: MIT, Copyright (c) Microsoft Corporation.
- Licence text: https://github.com/microsoft/fluentui-emoji/blob/main/LICENSE
  The MIT licence permits use, copying, modification and distribution provided the copyright
  notice and permission notice are included in all copies or substantial portions of the software.
  The full notice is reproduced below.

```
MIT License

Copyright (c) Microsoft Corporation.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE
```

### Favicon and Mote sprite
- `public/favicon.png` and the in-game Mote sprites are original work made for Tabbed.

## Sound

### ZzFX (Zuper Zmall Zound Zynth)
- All sound effects (UI and creature sounds) are synthesised at runtime with ZzFX recipes in `src/audio/sfx.ts`.
- Author: Frank Force. Source: https://github.com/KilledByAPixel/ZzFX
- Licence: MIT

### Kenney "Interface Sounds" (CC0): not used
- Planned source for UI sounds: https://kenney.nl/assets/interface-sounds (CC0 1.0, public domain dedication).
- The download was not reachable from the build environment, so no Kenney files ship in `public/sfx/`.
  If they are added later, they are CC0 (no attribution required, but credited here with thanks).

## Fonts
- **Inter** by Rasmus Andersson, via `@fontsource/inter`. SIL Open Font License 1.1. https://rsms.me/inter/
- **Fraunces** by Undercase Type (Phaedra Charles, Flavia Zimbardi), via `@fontsource-variable/fraunces`. SIL Open Font License 1.1. https://github.com/undercasetype/Fraunces

## Libraries
- **motion** (Motion One / Framer Motion) by Matt Perry. MIT. https://motion.dev
- **canvas-confetti** by Kiril Vatev. ISC. https://github.com/catdad/canvas-confetti
- **zzfx** by Frank Force. MIT. https://github.com/KilledByAPixel/ZzFX
