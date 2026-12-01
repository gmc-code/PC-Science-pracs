"""sync_extensions.py - copy Sphinx extension changes from RTD_TESTING to every
other Read the Docs project in PC_RTD_GITHUB_resources.

Put this file in PC_RTD_GITHUB_resources and run it from there:

    python sync_extensions.py                 preview, then ask before copying
    python sync_extensions.py --yes           copy without asking
    python sync_extensions.py --dry-run       preview only, change nothing
    python sync_extensions.py --only cloze graphing      just these extensions
    python sync_extensions.py --project PC-python        just this project
    python sync_extensions.py --force         also overwrite files that were
                                              changed in the other project

How it works
  * The source is RTD_TESTING\\docs\\_ext.
  * Every other folder called _ext under PC_RTD_GITHUB_resources is a target
    (build, .git and virtual environment folders are skipped).
  * An extension is only updated in a project that already has it - nothing
    is added to a project you have not set up (you would need conf.py too).
    Use --list-missing to see which projects don't have an extension.
  * Only files that are different are copied. Files that exist only in the
    other project are left alone.
  * If the copy in the other project is NEWER than the RTD_TESTING copy (you
    edited it there), it is not overwritten - it is listed as a conflict so
    you can copy that change back to RTD_TESTING first. --force overwrites.
  * Every file that is overwritten is first backed up to
    _ext_backups\\<date-time>\\<project>\\... so nothing is lost.
"""

import argparse
import filecmp
import shutil
import sys
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE_EXT = ROOT / "RTD_TESTING" / "docs" / "_ext"
BACKUP_DIR = ROOT / "_ext_backups"

# folders that are never searched for _ext or copied
SKIP_DIRS = {
    ".git", ".hg", ".svn", "_build", "build", "html", "venv", ".venv", "env",
    "node_modules", "__pycache__", "site-packages", ".idea", ".vscode",
    "_ext_backups", ".ipynb_checkpoints",
}
SKIP_SUFFIXES = {".pyc", ".pyo"}
SKIP_NAMES = {".DS_Store", "Thumbs.db", "desktop.ini"}

# seconds of clock difference treated as "the same time"
MTIME_SLACK = 2.0


# Windows consoles can choke on unusual characters in file names
try:
    sys.stdout.reconfigure(errors="replace")
except (AttributeError, ValueError):
    pass


def wanted(path):
    return (path.name not in SKIP_NAMES and path.suffix.lower() not in SKIP_SUFFIXES
            and not any(part in SKIP_DIRS for part in path.parts))


def find_targets(project_filter):
    """Every _ext folder under ROOT except the source one."""
    targets = []

    def walk(folder):
        try:
            entries = sorted(folder.iterdir(), key=lambda p: p.name.lower())
        except (PermissionError, OSError):
            return
        for entry in entries:
            if not entry.is_dir() or entry.is_symlink() or entry.name in SKIP_DIRS:
                continue
            if entry.name == "_ext":
                if entry.resolve() != SOURCE_EXT.resolve():
                    targets.append(entry)
                continue                      # don't look inside an _ext folder
            walk(entry)

    walk(ROOT)
    if project_filter:
        wanted_projects = {name.lower() for name in project_filter}
        targets = [t for t in targets
                   if t.relative_to(ROOT).parts[0].lower() in wanted_projects]
    return targets


def extension_files(ext_folder):
    """Files inside one extension folder, as paths relative to it."""
    return sorted(p.relative_to(ext_folder) for p in ext_folder.rglob("*")
                  if p.is_file() and wanted(p.relative_to(ext_folder)))


def plan_changes(source_extensions, targets, force):
    """Work out what would be copied. Returns (copies, conflicts, extras)."""
    copies, conflicts, extras = [], [], []
    for target_ext in targets:
        for name in source_extensions:
            source_folder = SOURCE_EXT / name
            target_folder = target_ext / name
            if not target_folder.is_dir():
                continue
            source_files = extension_files(source_folder)
            for rel in source_files:
                src, dst = source_folder / rel, target_folder / rel
                if not dst.exists():
                    copies.append((src, dst, "new"))
                    continue
                if filecmp.cmp(src, dst, shallow=False):
                    continue
                if dst.stat().st_mtime > src.stat().st_mtime + MTIME_SLACK and not force:
                    conflicts.append((src, dst))
                else:
                    copies.append((src, dst, "update"))
            source_set = set(source_files)
            for rel in extension_files(target_folder):
                if rel not in source_set:
                    extras.append(target_folder / rel)
    return copies, conflicts, extras


def show(path):
    return str(path.relative_to(ROOT))


def stamp(path):
    return datetime.fromtimestamp(path.stat().st_mtime).strftime("%d %b %Y %H:%M")


def apply_changes(copies):
    backup_root = BACKUP_DIR / datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
    backed_up = 0
    for src, dst, kind in copies:
        if kind == "update":
            backup = backup_root / dst.relative_to(ROOT)
            backup.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(dst, backup)
            backed_up += 1
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dst)        # keeps the date, so it matches next time
    return backup_root if backed_up else None


def main():
    parser = argparse.ArgumentParser(
        description="Copy Sphinx extension changes from RTD_TESTING to the other projects.")
    parser.add_argument("--only", nargs="+", metavar="EXT",
                        help="only these extensions, e.g. --only cloze graphing")
    parser.add_argument("--project", nargs="+", metavar="NAME",
                        help="only these projects, e.g. --project PC-python Rosary")
    parser.add_argument("--dry-run", action="store_true", help="preview only, change nothing")
    parser.add_argument("--yes", "-y", action="store_true", help="copy without asking")
    parser.add_argument("--force", action="store_true",
                        help="also overwrite files that are newer in the other project")
    parser.add_argument("--list-missing", action="store_true",
                        help="also list which projects don't have each extension")
    args = parser.parse_args()

    if not SOURCE_EXT.is_dir():
        print(f"Can't find the source folder: {SOURCE_EXT}")
        print("Put this script in PC_RTD_GITHUB_resources and run it from there.")
        return 1

    source_extensions = sorted(p.name for p in SOURCE_EXT.iterdir()
                               if p.is_dir() and p.name not in SKIP_DIRS)
    if args.only:
        unknown = [n for n in args.only if n not in source_extensions]
        if unknown:
            print("Not found in RTD_TESTING\\docs\\_ext: " + ", ".join(unknown))
        source_extensions = [n for n in source_extensions if n in args.only]
        if not source_extensions:
            return 1

    targets = find_targets(args.project)
    print(f"Source:  {show(SOURCE_EXT)}  ({len(source_extensions)} extensions)")
    print(f"Targets: {len(targets)} other _ext folder(s)")
    for t in targets:
        installed = [n for n in source_extensions if (t / n).is_dir()]
        print(f"  {show(t)}  - {len(installed)} shared extension(s)")
    print()

    copies, conflicts, extras = plan_changes(source_extensions, targets, args.force)

    if copies:
        print(f"Files to copy ({len(copies)}):")
        current = None
        for src, dst, kind in copies:
            project = dst.relative_to(ROOT).parts[0]
            if project != current:
                print(f"  [{project}]")
                current = project
            label = "NEW   " if kind == "new" else "UPDATE"
            print(f"    {label} {dst.relative_to(ROOT / project)}")
        print()
    else:
        print("Everything is already up to date.\n")

    if conflicts:
        print(f"Not copied - changed in the other project after RTD_TESTING ({len(conflicts)}):")
        for src, dst in conflicts:
            print(f"    {show(dst)}")
            print(f"        there: {stamp(dst)}   RTD_TESTING: {stamp(src)}")
        print("  Copy those changes into RTD_TESTING first, or run again with --force"
              " to overwrite them (they are backed up).\n")

    if extras:
        print(f"Files only in the other projects (left alone) ({len(extras)}):")
        for path in extras:
            print(f"    {show(path)}")
        print()

    if args.list_missing:
        print("Extensions not installed in these projects (not added):")
        for name in source_extensions:
            missing = [t.relative_to(ROOT).parts[0] for t in targets if not (t / name).is_dir()]
            if missing:
                print(f"    {name}: {', '.join(missing)}")
        print()

    if not copies or args.dry_run:
        if args.dry_run and copies:
            print("Dry run - nothing was changed.")
        return 0

    if not args.yes:
        try:
            answer = input(f"Copy {len(copies)} file(s) now? [y/N] ").strip().lower()
        except EOFError:
            answer = ""
        if answer not in ("y", "yes"):
            print("Nothing was changed.")
            return 0

    backup_root = apply_changes(copies)
    print(f"Done - {len(copies)} file(s) copied.")
    if backup_root:
        print(f"Old versions backed up in {show(backup_root)}")
    print("Rebuild each project's docs to see the changes.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
