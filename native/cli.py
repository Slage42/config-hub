#!/usr/bin/env python3
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

# allow running as `python native/cli.py` from repo root
sys.path.insert(0, str(Path(__file__).resolve().parent))

from backend import Backend


def jprint(value) -> None:
    print(json.dumps(value, ensure_ascii=False, indent=2))


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog='config-hub', description='Config Hub native CLI')
    sub = p.add_subparsers(dest='cmd', required=False)

    sub.add_parser('groups', help='List groups')
    gadd = sub.add_parser('group-add', help='Create group')
    gadd.add_argument('title')

    sub.add_parser('configs', help='List configs')
    cadd = sub.add_parser('config-add', help='Add config')
    cadd.add_argument('title')
    cadd.add_argument('path')
    cadd.add_argument('--group', default=None)

    cread = sub.add_parser('read', help='Read config content by config id')
    cread.add_argument('id')

    csave = sub.add_parser('save', help='Save config content from stdin or --file')
    csave.add_argument('id')
    csave.add_argument('--file', default=None)

    sub.add_parser('scan', help='Scan preset configs on this machine')

    sget = sub.add_parser('settings', help='Show settings')
    sset = sub.add_parser('set', help='Set setting')
    sset.add_argument('key')
    sset.add_argument('value')

    sub.add_parser('ryoku-theme', help='Show Ryoku palette (read-only)')
    sub.add_parser('gui', help='Launch native GTK GUI')
    sub.add_parser('tui', help='Launch terminal UI (TUI)')

    args = p.parse_args(argv)
    if not args.cmd:
        p.print_help()
        return 0
    b = Backend()

    if args.cmd == 'groups':
        jprint(b.groups_list())
    elif args.cmd == 'group-add':
        jprint(b.groups_create(args.title))
    elif args.cmd == 'configs':
        jprint(b.configs_list())
    elif args.cmd == 'config-add':
        jprint(b.configs_create(args.title, args.path, args.group))
    elif args.cmd == 'read':
        res = b.files_read(args.id)
        if res is None:
            print('', end='')
        else:
            sys.stdout.write(res['content'])
    elif args.cmd == 'save':
        if args.file:
            content = Path(args.file).read_text(encoding='utf-8', errors='replace')
        else:
            content = sys.stdin.read()
        jprint(b.files_save(args.id, content))
    elif args.cmd == 'scan':
        jprint(b.presets_scan())
    elif args.cmd == 'settings':
        jprint(b.settings_get())
    elif args.cmd == 'set':
        jprint(b.settings_set(args.key, args.value))
    elif args.cmd == 'ryoku-theme':
        jprint(b.theme_ryoku())
    elif args.cmd == 'gui':
        from gtk_app import main as gui_main
        return gui_main()
    elif args.cmd == 'tui':
        from tui_app import main as tui_main
        return tui_main()
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
