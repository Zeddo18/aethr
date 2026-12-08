# Phase 30A — iPhone source-level acceptance guards

Added Vitest checks for the mobile implementation already present in AETHR:

- device-width viewport and `viewport-fit=cover`;
- top, bottom, left and right safe-area handling;
- five-item mobile navigation with an accessible name and current-page state;
- 56px minimum tab height and 48px shared field/button minimum heights;
- 16px form-control text to avoid iOS Safari focus zoom;
- visible keyboard focus and reduced-motion support.

These are source-level regression checks. They do **not** prove rendered behavior on a physical iPhone, VoiceOver, enlarged Dynamic Type, actual keyboard overlap, camera/microphone/GPS permissions, or Add to Home Screen behavior. Record those checks in `IPHONE_QA.md` on a real device before public launch.
