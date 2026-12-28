# VaultFiles — React Native Android File Manager

Modern dark charcoal & blue Android file manager built with React Native (Expo SDK 52 + TypeScript) and a native Kotlin `StorageBridge` module for real Internal/SD Card storage management.

## Features
- **Internal Storage & External SD Card** volume detection with live total/used/free storage bars
- **Categories with dynamic stats**: Videos, Images, Audio, Documents, Archives, APKs
- **Full File Operations**: Browse, Breadcrumbs, Live Search, Multi-select & Select All, Copy, Move, Paste, Rename, Create Folder
- **Recycle Bin with default-checked Delete Popup**: Tick to move to `.VaultTrash` (restore or delete forever later), untick to permanently delete immediately
- **Built-in Media Players**: Full-screen Video Player, Audio Player (with playlist & seek), Swipeable Image Gallery Viewer
- **Thumbnails & File-Type Icons**: Real image & video thumbnails + distinct color-coded icons for PDF, TXT, Word, Excel, PowerPoint, ZIP, APK, Code, Audio, Video
- **UI Customization**: List/Grid toggle, Icon Size (Small/Medium/Large), Sort (Name/Date/Size/Type, Asc/Desc), Show Hidden Files
- **Accurate Back Navigation**: Hardware & header Back button returns step-by-step through every visited folder, selection state, search bar, and modal

## Build APK Automatically via Termux + GitHub Actions

```bash
# 1. Install tools in Termux (if not installed)
pkg update && pkg install unzip git gh -y

# 2. Unzip the downloaded archive
mkdir -p ~/vaultfiles && cd ~/vaultfiles
unzip ~/storage/downloads/vaultfiles-file-manager.zip -d .

# 3. Initialize Git & push to a new GitHub repo
git init
git add .
git commit -m "Initial commit: VaultFiles file manager"
gh repo create vaultfiles-manager --public --source=. --remote=origin --push
```

After pushing:
1. Open your GitHub repository → **Actions** tab.
2. Wait for **Build Android APK** to finish (~8–12 minutes on first run).
3. Download `VaultFiles-Release-APK` from the workflow **Artifacts** or from **Releases**.
