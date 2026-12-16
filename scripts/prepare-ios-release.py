"""Reserve an iOS build number on main for one GitHub Actions run."""

import os
import re
import subprocess
import sys
from pathlib import Path


PROJECT = Path("ios/App/App.xcodeproj/project.pbxproj")
REMOTE_MAIN = "refs/remotes/origin/main"
VERSION = re.compile(r"[0-9]+\.[0-9]+\.[0-9]+")
BUILD = re.compile(r"[0-9]+")
SETTING = re.compile(
    r"(?m)(^[ \t]*(MARKETING_VERSION|CURRENT_PROJECT_VERSION)[ \t]*=[ \t]*)"
    r"([^;\r\n]*?)([ \t]*;)"
)


def git(*args):
    return subprocess.check_output(["git", *args], encoding="utf-8").strip()


def read_settings(project):
    versions = set()
    builds = set()
    for match in SETTING.finditer(project):
        values = versions if match[2] == "MARKETING_VERSION" else builds
        value = match[3]
        values.add(value[1:-1] if value.startswith('"') and value.endswith('"') else value)
    if len(versions) != 1 or len(builds) != 1:
        raise ValueError("The Xcode configurations must have matching versions and build numbers.")
    current_version, current_build = versions.pop(), builds.pop()
    if not VERSION.fullmatch(current_version) or not BUILD.fullmatch(current_build):
        raise ValueError("The Xcode project must use a three-part version and an integer build number.")
    return current_version, int(current_build)


def reserve_build(version, run_id):
    if not VERSION.fullmatch(version):
        raise ValueError("Enter the version in major.minor.patch format, for example 1.1.2.")
    if not BUILD.fullmatch(run_id):
        raise ValueError("GITHUB_RUN_ID must be numeric.")

    trailer = f"iOS-Release-Run: {run_id}"
    git("config", "user.name", "github-actions[bot]")
    git("config", "user.email", "41898282+github-actions[bot]@users.noreply.github.com")
    for _ in range(3):
        git("fetch", "--no-tags", "origin", f"refs/heads/main:{REMOTE_MAIN}")
        base = git("rev-parse", REMOTE_MAIN)
        previous = git("log", "-1", "--format=%H", f"--grep=^{trailer}$", base)
        if previous:
            old_version, build = read_settings(git("show", f"{previous}:{PROJECT.as_posix()}"))
            if old_version != version:
                raise ValueError("This workflow run has already reserved a different version.")
            return previous, build

        git("switch", "--detach", base)
        project = PROJECT.read_bytes().decode("utf-8")
        _, current_build = read_settings(project)
        build = current_build + 1
        values = {"MARKETING_VERSION": version, "CURRENT_PROJECT_VERSION": str(build)}

        def set_version(match):
            value = values[match[2]]
            if match[3].startswith('"'):
                value = f'"{value}"'
            return f"{match[1]}{value}{match[4]}"

        updated = SETTING.sub(set_version, project)
        PROJECT.write_bytes(updated.encode("utf-8"))
        git("add", "--", PROJECT.as_posix())
        git("commit", "-m", f"Reserve iOS {version} ({build}) [skip ci]", "-m", trailer)
        commit = git("rev-parse", "HEAD")
        result = subprocess.run(["git", "push", "origin", f"{commit}:refs/heads/main"])
        if result.returncode == 0:
            return commit, build
        current_main = git("ls-remote", "--refs", "origin", "refs/heads/main").split()
        if not current_main or current_main[0] == base:
            raise ValueError("The release commit could not be pushed to main.")
        print("main changed before the push. Checking its latest build number.", flush=True)

    raise ValueError("main kept changing. Retry the workflow to reserve a build number.")


def main():
    version = sys.argv[1]
    commit, build = reserve_build(version, os.environ["GITHUB_RUN_ID"])
    with Path(os.environ["GITHUB_OUTPUT"]).open("a", encoding="utf-8") as output:
        print(f"commit={commit}\nbuild={build}", file=output)
    print(f"Preparing iOS {version} ({build}) at {commit}.")


if __name__ == "__main__":
    try:
        main()
    except (ValueError, subprocess.CalledProcessError) as error:
        sys.exit(str(error))
