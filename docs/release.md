# Lexicon release contract

| Target | Filename | Runner |
|---|---|---|
| Windows x64 NSIS | Lexicon-Windows-x64-Setup.exe | windows-latest |
| macOS Apple Silicon | Lexicon-macOS-arm64.dmg | macos-15 |
| macOS Intel | Lexicon-macOS-x64.dmg | macos-15-intel |
| Linux x64 AppImage | Lexicon-Linux-x64.AppImage | ubuntu-latest |
| Linux x64 Debian | Lexicon-Linux-x64.deb | ubuntu-latest |
| SHA-256 manifest | SHA256SUMS.txt | release aggregation job |

Rules: manual `workflow_dispatch` builds artifacts only; only matching `v*` tags publish. Tag must equal `package.json` version (1.0.0). No overwrite/force-push/silent tag replacement. Stable links: `https://github.com/purysho/Lexicon/releases/latest/download/<filename>` — these 404 by design before the first tagged release.

Bump checklist: bump `package.json` version, service worker cache name in `public/sw.js` (`lexicon-v<version>`), README/app status note after verified release, CHANGELOG.

Verification after tagging:
```bash
for f in Lexicon-Windows-x64-Setup.exe Lexicon-macOS-arm64.dmg Lexicon-macOS-x64.dmg Lexicon-Linux-x64.AppImage Lexicon-Linux-x64.deb SHA256SUMS.txt; do
  curl -sI -L -o /dev/null -w "$f -> %{http_code}\n" "https://github.com/purysho/Lexicon/releases/latest/download/$f"
done
```
Then download each asset and `sha256sum -c SHA256SUMS.txt`.
