r"""
sync_ext.py - copy Sphinx extensions from RTD_TESTING into the other projects.

For every project under PC_RTD_GITHUB_resources that has an _ext folder, each
extension folder that also exists in RTD_TESTING\docs\_ext is updated to match
the RTD_TESTING copy.
  * Extensions a project doesn't already have are left out (it would need
    conf.py changes too) - see LIST_MISSING.
  * Files only the project has are never deleted.
  * If a project's copy is NEWER than RTD_TESTING's (edited there), what
    happens is set by NEWER_FILES below.
  * Every file that is overwritten is backed up first to
    _ext_backups\<date-time>\<project>\... so nothing is lost.

Just run it - double-click, or "python sync_ext.py" from
PC_RTD_GITHUB_resources. It lists what would change, then asks before copying.

The settings below can also be given on the command line:
    python sync_ext.py --dry-run                  list only, change nothing
    python sync_ext.py --only cloze graphing      just these extensions
    python sync_ext.py --project PC-python Rosary just these projects
    python sync_ext.py --newer skip               ask / skip / yes
    python sync_ext.py --yes                      don't ask before copying
    python sync_ext.py --list-missing             which projects lack what
"""

import argparse
import filecmp
import os
import shutil
import sys
from datetime import datetime
from pathlib import Path

# ---------------------------------------------------------------- settings
# The folder this script is in, if it holds RTD_TESTING; otherwise this path
DEFAULT_ROOT = Path(r"C:\Users\gmccarthy\Documents\PC_RTD_GITHUB_resources")

# Only sync these extensions, e.g. ["imagesequence", "circuit"].
# Leave empty [] to sync every extension.
ONLY = []

# Only sync into these projects, e.g. ["PC-python", "Rosary"].
# Leave empty [] for every project.
PROJECTS = []

# What to do when a project's copy of a file is newer than RTD_TESTING's
# (it may have been edited there):
#   "ask"  - list them and ask whether to overwrite them too
#   "skip" - never overwrite them
#   "yes"  - always overwrite them
NEWER_FILES = "ask"

# Back up files before overwriting them (into _ext_backups)
BACKUP = True

# Also list which projects don't have each extension (nothing is added)
LIST_MISSING = False

# Folders never searched or copied
SKIP_DIRS = {".git", ".hg", ".svn", "_build", "build", "__pycache__",
             "node_modules", ".venv", "venv", "env", ".tox", ".idea",
             ".vscode", "site-packages", ".ipynb_checkpoints", "_ext_backups"}
SKIP_FILES = {".DS_Store", "Thumbs.db", "desktop.ini"}
SKIP_SUFFIXES = {".pyc", ".pyo"}

# Clock differences smaller than this (seconds) don't count as "newer"
MTIME_SLACK = 2.0
# -------------------------------------------------------------------------

HERE = Path(__file__).resolve().parent
ROOT = HERE if (HERE / "RTD_TESTING").is_dir() else DEFAULT_ROOT
SOURCE = ROOT / "RTD_TESTING" / "docs" / "_ext"
BACKUP_DIR = ROOT / "_ext_backups"

try:                                   # odd characters in file names
    sys.stdout.reconfigure(errors="replace")
except (AttributeError, ValueError):
    pass


def find_ext_folders(projects):
    """Every _ext folder under ROOT except the source one. Skipped folders
    are never entered, so big .git / node_modules trees don't slow it down."""
    found = []
    wanted = {p.lower() for p in projects}
    for top, dirs, _files in os.walk(ROOT):
        top_path = Path(top)
        if top_path == ROOT and wanted:
            dirs[:] = [d for d in dirs if d.lower() in wanted]
        dirs[:] = sorted((d for d in dirs if d not in SKIP_DIRS), key=str.lower)
        if "_ext" in dirs:
            ext = top_path / "_ext"
            if ext.resolve() != SOURCE.resolve():
                found.append(ext)
            dirs.remove("_ext")        # don't look inside an _ext folder
    return found


def ext_files(folder):
    """All files in an extension folder, skipping caches."""
    for f in sorted(folder.rglob("*")):
        if (not f.is_file() or f.name in SKIP_FILES
                or f.suffix.lower() in SKIP_SUFFIXES):
            continue
        if any(part in SKIP_DIRS for part in f.relative_to(folder).parts):
            continue
        yield f


def ask(question):
    while True:
        try:
            answer = input(f"{question} (y/n): ").strip().lower()
        except EOFError:
            return False
        if answer in ("y", "yes"):
            return True
        if answer in ("n", "no"):
            return False


def stamp(path):
    return datetime.fromtimestamp(path.stat().st_mtime).strftime("%d %b %Y %H:%M")


def build_plan(source_exts, targets):
    """Work out what would change, print it, and return the lists."""
    copies, newer = [], []          # lists of (src, dst)
    same = 0
    for target_ext in targets:
        shared = sorted(n for n in source_exts if (target_ext / n).is_dir())
        if not shared:
            continue
        header_done = False
        for name in shared:
            src_dir, dst_dir = source_exts[name], target_ext / name
            lines = []
            src_rel = set()
            for src in ext_files(src_dir):
                rel = src.relative_to(src_dir)
                src_rel.add(rel)
                dst = dst_dir / rel
                if not dst.exists():
                    copies.append((src, dst))
                    lines.append(f"   NEW    {rel}")
                elif filecmp.cmp(src, dst, shallow=False):
                    same += 1
                elif dst.stat().st_mtime > src.stat().st_mtime + MTIME_SLACK:
                    newer.append((src, dst))
                    lines.append(f"   NEWER  {rel}  (project: {stamp(dst)}, "
                                 f"RTD_TESTING: {stamp(src)})")
                else:
                    copies.append((src, dst))
                    lines.append(f"   UPD    {rel}")
            for extra in ext_files(dst_dir):
                if extra.relative_to(dst_dir) not in src_rel:
                    lines.append(f"   ONLY IN PROJECT  "
                                 f"{extra.relative_to(dst_dir)}  (left alone)")
            if lines:
                if not header_done:
                    print(f"\n== {target_ext.relative_to(ROOT)}")
                    header_done = True
                print(f"  {name}")
                print("\n".join(lines))
    return copies, newer, same


def copy_files(copies, backup):
    backup_root = BACKUP_DIR / datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
    backed_up = 0
    for src, dst in copies:
        if backup and dst.exists():
            saved = backup_root / dst.relative_to(ROOT)
            saved.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(dst, saved)
            backed_up += 1
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)        # keeps the date, so it matches next time
    return backup_root if backed_up else None


def parse_args():
    parser = argparse.ArgumentParser(
        description="Copy Sphinx extensions from RTD_TESTING to the other projects.")
    parser.add_argument("--only", nargs="+", metavar="EXT", default=ONLY,
                        help="only these extensions")
    parser.add_argument("--project", nargs="+", metavar="NAME", default=PROJECTS,
                        help="only these projects")
    parser.add_argument("--newer", choices=("ask", "skip", "yes"), default=NEWER_FILES,
                        help="what to do with files that are newer in a project")
    parser.add_argument("--dry-run", action="store_true", help="list only, change nothing")
    parser.add_argument("--yes", "-y", action="store_true", help="don't ask before copying")
    parser.add_argument("--no-backup", action="store_true", help="don't back up files")
    parser.add_argument("--list-missing", action="store_true", default=LIST_MISSING,
                        help="list which projects don't have each extension")
    return parser.parse_args()


def main():
    args = parse_args()
    if not SOURCE.is_dir():
        print(f"Source folder not found: {SOURCE}")
        return

    source_exts = {p.name: p for p in SOURCE.iterdir()
                   if p.is_dir() and p.name not in SKIP_DIRS}
    if args.only:
        missing = [n for n in args.only if n not in source_exts]
        if missing:
            print("Not in RTD_TESTING: " + ", ".join(missing))
            return
        source_exts = {n: source_exts[n] for n in args.only}

    targets = find_ext_folders(args.project)
    print(f"Source: {SOURCE}")
    print(f"Projects with an _ext folder: {len(targets)}")
    if not targets:
        print("No other _ext folders found.")
        return

    copies, newer, same = build_plan(source_exts, targets)

    if args.list_missing:
        print("\nExtensions a project doesn't have (not added):")
        for name in sorted(source_exts):
            lacking = [str(t.relative_to(ROOT).parts[0]) for t in targets
                       if not (t / name).is_dir()]
            if lacking:
                print(f"   {name}: {', '.join(lacking)}")

    print(f"\nTo copy: {len(copies)}   Project copy newer: {len(newer)}   "
          f"Already the same: {same}")

    if args.dry_run:
        print("Dry run - nothing was changed.")
        return

    if newer:
        if args.newer == "yes":
            copies += newer
        elif args.newer == "ask":
            if ask(f"Overwrite the {len(newer)} NEWER project file(s) too?"
                   + (" (they are backed up)" if not args.no_backup else "")):
                copies += newer

    if not copies:
        print("Nothing to copy.")
        return

    if not args.yes and not ask(f"Copy {len(copies)} file(s) now?"):
        print("Cancelled. Nothing was changed.")
        return

    backup_root = copy_files(copies, not args.no_backup)
    print(f"Done. {len(copies)} file(s) copied.")
    if backup_root:
        print(f"Old versions backed up in {backup_root.relative_to(ROOT)}")
    print("Rebuild each project's docs to see the changes.")


def started_by_double_click():
    """True on Windows when the script has its own console window (it was
    double-clicked), so the window should stay open at the end."""
    if os.name != "nt":
        return False
    try:
        import ctypes
        processes = (ctypes.c_uint * 2)()
        return ctypes.windll.kernel32.GetConsoleProcessList(processes, 2) <= 1
    except Exception:
        return False


if __name__ == "__main__":
    try:
        main()
    finally:
        if started_by_double_click():
            input("\nPress Enter to close...")
