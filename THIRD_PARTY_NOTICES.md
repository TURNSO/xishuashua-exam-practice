# Third-party notices

The original Xishuashua application code is copyright © 2026 TURNSO and licensed under GPL-3.0-only. Third-party components keep their original licenses.

| Component | Use | License / notice |
| --- | --- | --- |
| JSZip 3.x | Read DOCX document XML in the browser | MIT (chosen from its MIT / GPLv3 dual license). Copyright Stuart Knightley, David Duponchel, Franz Buchinger, António Afonso. Full notices in `public/JSZip-LICENSE.markdown` and the bundled library header. |
| AndroidX AppCompat / WebKit and their transitive dependencies | Android WebView host and compatibility | Apache-2.0 and associated upstream notices. Resolved by Gradle from Google/Maven repositories. |
| Gradle Wrapper | Reproducible Android build | Apache-2.0. Upstream notices preserved in `android/gradlew` and `android/gradlew.bat`; see `licenses/Gradle-LICENSE.txt`. |
| Node.js / Android SDK / JDK / Android Gradle Plugin | External build/runtime tools | Installed separately; their licenses are not changed by this project. They are not redistributed in the source archive. |
| Playwright / Chrome / Edge | Optional browser tests | Installed separately. The application runs without these test dependencies. |

The public repository contains a small original demonstration bank by TURNSO. Imported personal documents, study progress, API keys, and the local Mayuan question banks are excluded from the public source export. The GPL grant covers project code and the original demo; it does not relicense content uploaded by users or third parties.
