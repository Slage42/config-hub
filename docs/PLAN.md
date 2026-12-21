# Config Hub — Development Plan (MVP)

> Created after user approval of the draft plan.
> Next step after this file is approved here: **Step 1 — project scaffold**.

---

## 1. Decisions from clarifying answers

1. **Editor / autotiling: option B** — panes are real terminal sessions (vim / nano / nvim / helix) embedded in the app via xterm.js + node-pty; app performs its own tiling. Internal CodeMirror editor is out as default, but may be used later for read-only/embedded fallback. Autotiling = in-app automatic tiling of panes.
2. **File model:** in-place editing, files are source of truth, backups kept by app; symlinks supported (write to resolved real path, never replace symlink with regular file).
3. **System configs:** approved for MVP (grub etc.) — privileged writes via `pkexec`, fallback via `sudo` in terminal.
4. **Discovery:** presets + manual add.
5. **Scope:** approved — local app, no accounts/cloud; UI default language **English**, optional **Russian**.

---

## 2. Stack (final)

- **Desktop shell:** Electron + electron-vite (+ electron-builder for AppImage/deb/rpm).
- **Frontend:** React + TypeScript, Tailwind CSS + shadcn/ui, lucide-react.
- **State:** Zustand.
- **DB:** SQLite via better-sqlite3, migrations, repositories.
- **Editor/terminal:** xterm.js + @xterm/addon-fit + node-pty; terminal editors from allowlist (vim, nvim, nano, helix).
- **Drag & drop:** dnd-kit.
- **Validation:** Zod at IPC boundary.
- **Tests:** Vitest (unit) + Playwright (Electron smoke, later).

Why Electron: node `fs`/`child_process`/`pty` native and predictable; good AI-generation readiness; deb/AppImage packaging straightforward. Tradeoff: larger binary (~100 MB). Tauri remains an option only if later the team prefers a lighter shell, but NOT for MVP due to PTY complexity.

---

## 3. Project structure (final)

```
config-hub/
├─ electron.vite.config.ts
├─ electron-builder.yml
├─ package.json
├─ docs/PLAN.md
├─ src/
│  ├─ shared/{types,ipc,schemas}.ts
│  ├─ main/
│  │  ├─ index.ts
│  │  ├─ window.ts
│  │  ├─ ipc/{groups,configs,presets,settings,workspace,backups,terminal}.ts
│  │  ├─ db/{connection,migrate}.ts
│  │  ├─ db/repositories/{groups,configs,settings,workspace,backups}.repo.ts
│  │  ├─ services/{file,backup,preset,pty,privilege}-service.ts
│  │  └─ presets/{index,window-managers,terminals,shells,system}.ts
│  ├─ preload/index.ts
│  └─ renderer/src/
│     ├─ App.tsx, main.tsx
│     ├─ components/{layout,catalog,workspace,terminal,settings}/
│     ├─ stores/{catalog,workspace,settings}.ts
│     ├─ lib/{api,auto-layout,paths}.ts
│     └─ styles/globals.css
├─ tests/{unit,e2e}/
```

---

## 4. Data model (final)

- **Group**: `id, title, systemKey?, icon?, sortOrder, timestamps`
- **Config**: `id, groupId, title, path (UNIQUE), editorMode: inherit|internal|terminal, terminalEditor?, sortOrder, lastOpenedAt, timestamps`
- **Setting**: `key, valueJson`
- **Workspace**: `id="main", panesJson: [{paneId, configId, mode, editor?}], activePaneId?, maximizedPaneId?, updatedAt`
- **Backup**: `id, configId?, sourcePath, backupPath, reason, createdAt, size, sha256`

Rules:
- Files on disk = source of truth; DB stores metadata only.
- `requiresRoot` / `missing` computed at runtime, not stored.
- Path unique; delete from app index never deletes real files.
- Backups: made before saves/terminal edits, retention setting; dir mode `0700`.
- Presets static: `{key, group, paths[], distro?, requiresRoot?}`.

---

## 5. Roadmap (8 steps, final)

1. **Scaffold + UI shell** — result: app launches, shell renders.
2. **SQLite + typed IPC + settings** — result: groups/settings persist.
3. **Catalog CRUD + presets + dnd-kit** — result: add/rename/reorder configs; preset scan works.
4. **Terminal panes + PTY** — result: vim/nano embedded; file edits saved via PTY.
5. **Safe file I/O + backups** — result: save, backup, symlink-safe writes, external-change detection.
6. **Auto-tiling workspace** — result: multiple panes auto-tiled, persist, dirty guard, maximize.
7. **System/root configs** — result: privileged write via pkexec + sudo fallback; backups.
8. **Cross-distro hardening + packaging** — result: AppImage/deb build, QA on Arch/Debian/Fedora.

Proposed final order (tight, no rework): 1 scaffold → 2 settings → 3 catalog → 4 terminal+PTY → 5 safe I/O → 6 auto-tiling → 7 system/root → 8 packaging/QA. (Earlier draft had terminal before safe I/O; final version swaps for correctness: you need PTY to edit, and safe I/O must wrap terminal-launched writes.)

---

## 6. Key pitfalls (final)

1. **Electron security + native modules** — no fs in renderer, typed preload API with configId, contextIsolation, nodeIntegration off, Zod validation, rebuild `node-pty` + `better-sqlite3`, `asarUnpack`.
2. **File writes / symlinks / sudo** — resolve realpath, atomic write, preserve mode, mtime conflict check, backups, `pkexec` via stdin (no shell), never run whole app as root.
3. **Tiling + PTY state** — single Zustand store, serializable panes, xterm fit on resize, kill PTY on unmount, dirty guard, persist layout not content.

Plus cross-distro pitfalls: no hardcoding paths, `os-release` only hints, detect tools via PATH, build native modules on older-glibc base, no Arch-only core assumptions.

---

## 7. Cross-distro targets

Arch (primary), Debian/Ubuntu, Fedora. AppImage + deb + optional rpm. Build releases in older-glibc container (Debian 12 / ubuntu-22.04).

---

## 8. Confirmation record

- Editor: B ✅
- In-place + backups, symlinks ✅
- System configs: planned for MVP ✅
- Presets + manual add ✅
- Scope/distro/lang approved ✅ (UI EN default, RU optional)

---

**Next action:** confirm here that we start **Шаг 1 — project scaffold**. No source code has been written yet; after the go-ahead, the first step begins.
