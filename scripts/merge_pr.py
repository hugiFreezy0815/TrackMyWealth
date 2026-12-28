#!/usr/bin/env python3
"""Merge a pull request only when every check passed on its current head (#187).

GitHub can enforce required checks only through branch protection or rulesets, which this free
private repository does not have (the API answers 403), and the owner keeps it that way. So this
script is the way to merge: it refuses unless the PR is up to date with its base, every check that
applies to its changes ran and passed on its current head commit, no other check failed, and the
PR has no conflicts. It then squash-merges with --match-head-commit, so a commit pushed after the
check cannot be merged unverified. It never uses --admin.

Which checks apply follows the workflows' own triggers: Semgrep and secret scanning run on every
pull request, Backend CI, the API contract's breaking-change check, Mobile Web CI, Mobile Native CI,
Scripts CI and UX docs CI only when their part of the repository changed (REQUIRED_CHECKS).
scripts/tests/test_merge_pr.py keeps REQUIRED_CHECKS in step with the workflows.

For every check, the newest run that was not skipped decides (latest_by_name): a re-run supersedes
the run it repeats, and a skipped run counts only when the check never ran otherwise on that head.
A PR that changes a workflow judging it by a script from main (SELF_JUDGING_WORKFLOWS) is merged as
usual but named in the output: that workflow file is the PR's own, so review it as closely as the
check it runs.

Usage: scripts/merge_pr.py <pr-number> [--dry-run] [--delete-branch]
Needs the GitHub CLI (gh), logged in with access to the repository.
"""

from __future__ import annotations

import argparse
import json
import subprocess
import sys
from dataclasses import dataclass
from typing import Callable, Dict, List, Optional, Sequence, Tuple

# Native builds and emulator/simulator smoke checks now also gate source changes,
# not only dependency/config changes. Keep the workflow trigger and this list identical.
MOBILE_NATIVE_PATHS = (
    "mobile/src/",
    "mobile/package.json",
    "mobile/package-lock.json",
    "mobile/.npmrc",
    "mobile/app.json",
    "mobile/plugins/**",
    "mobile/scripts/native-smoke.sh",
    "mobile/scripts/gradle-retry.sh",
    ".github/workflows/mobile-native-ci.yml",
)

BACKEND_CI_PATHS = (
    "backend/",
    "docker-compose.yml",
    ".env.example",
    "api/",
    ".github/workflows/backend-ci.yml",
    ".github/actions/docker-hub-mirror/",
)

# Job name -> (workflow it belongs to, the paths whose change makes that workflow run on a pull
# request; None when it runs on every pull request). A check run is named after its job. A path
# ending in "/" covers everything below it.
REQUIRED_CHECKS: Dict[str, Tuple[str, Optional[Tuple[str, ...]]]] = {
    "semgrep": ("Semgrep", None),
    "gitleaks": ("Secret scanning", None),
    # #544: the Backend CI build also checks that Compose forwards the backend's secrets.
    "test": ("Backend CI", BACKEND_CI_PATHS),
    "sql-lint": ("Backend CI", BACKEND_CI_PATHS),
    # #372: oasdiff of main's api/openapi.yaml against the PR's, whenever the code or the contract
    # (or the check itself) changes.
    "api-breaking": (
        "API contract",
        (
            "backend/",
            "api/",
            "scripts/api_breaking.py",
            "scripts/tests/test_api_breaking.py",
            "scripts/tests/fixtures/api/",
            ".github/workflows/api-contract.yml",
        ),
    ),
    # #375: the app's API types are generated from the contract and the problem-code registry, so
    # a change to either runs Mobile Web CI, whose stale check then requires them regenerated.
    # The Investments value status mirrors three backend DTO files (value-status-sync.test.ts, #686).
    "build-web": (
        "Mobile Web CI",
        (
            "mobile/",
            "api/openapi.yaml",
            "api/problem-codes.json",
            "backend/src/main/java/com/trackmywealth/backend/dto/ValueStatus.java",
            "backend/src/main/java/com/trackmywealth/backend/dto/ValueBasisValues.java",
            "backend/src/main/java/com/trackmywealth/backend/dto/DataQualityWarningValues.java",
            ".github/workflows/mobile-web-ci.yml",
            ".github/actions/docker-hub-mirror/",
        ),
    ),
    "android": ("Mobile Native CI", MOBILE_NATIVE_PATHS),
    "ios": ("Mobile Native CI", MOBILE_NATIVE_PATHS),
    "scripts": (
        "Scripts CI",
        (
            "scripts/",
            "backend/",
            "api/",
            "docker-compose.yml",
            "deploy/postgres/",
            ".env.example",
            ".github/workflows/",
            ".github/actions/",
            "mobile/scripts/gradle-retry.sh",
        ),
    ),
    # #378: contrast and amount-format checks of the UX-03 visual foundations.
    "ux-checks": ("UX docs CI", ("docs/ux/", ".github/workflows/ux-docs-ci.yml")),
}

PASSED = {"success", "skipped", "neutral"}

# Workflows that judge a PR with main's copy of their script, so that a PR cannot loosen the check
# on itself. The workflow file is still the PR's under pull_request: a change to it changes what
# judges this very PR, so the merge names it (#372).
SELF_JUDGING_WORKFLOWS = (".github/workflows/api-contract.yml",)

# What a check run looks like when billing or a spending limit stopped GitHub from starting the
# job at all (PRs #180, #182 and #185): it fails within seconds with no steps run.
NOT_STARTED_HINT = (
    "If its log says the job was not started (billing or spending limit), fix that in the"
    " account settings and re-run it - the code was never checked."
)


@dataclass(frozen=True)
class CheckRun:
    id: int
    name: str
    status: str
    conclusion: Optional[str]
    url: str


@dataclass(frozen=True)
class PullRequest:
    number: int
    state: str
    is_draft: bool
    base: str
    head_sha: str
    mergeable: str
    # Commits on the base branch the PR does not contain yet.
    behind_by: int = 0


def required_checks(changed_files: Sequence[str]) -> List[str]:
    """The checks that must report for a PR changing these files, in REQUIRED_CHECKS order."""

    def touches(paths: Tuple[str, ...]) -> bool:
        return any(f == p or (p.endswith("/") and f.startswith(p)) for f in changed_files for p in paths)

    return [name for name, (_, paths) in REQUIRED_CHECKS.items() if paths is None or touches(paths)]


def notices(changed_files: Sequence[str]) -> List[str]:
    """What a reviewer should know before the merge without it blocking the merge."""
    return [
        f"The PR changes {path}, which judges this PR itself; make sure the change was reviewed."
        for path in SELF_JUDGING_WORKFLOWS
        if path in changed_files
    ]


def latest_by_name(check_runs: Sequence[CheckRun]) -> Dict[str, CheckRun]:
    """The newest run of each check: a re-run supersedes the run it repeats. This holds for every
    check, not only the API contract's: a skipped run stands only when the check never ran
    otherwise, so a job skipped for an event that does not concern it (the API contract's check on
    an unrelated label) cannot hide the verdict of a run that did."""

    def rank(run: CheckRun) -> Tuple[bool, int]:
        return (run.conclusion != "skipped", run.id)

    latest: Dict[str, CheckRun] = {}
    for run in check_runs:
        if run.name not in latest or rank(run) > rank(latest[run.name]):
            latest[run.name] = run
    return latest


def problems(
    pr: PullRequest,
    check_runs: Sequence[CheckRun],
    required: Optional[Sequence[str]] = None,
    base: str = "main",
) -> List[str]:
    """Every reason not to merge, empty when the PR may be merged. {required} defaults to every
    check, the strictest choice."""
    if required is None:
        required = list(REQUIRED_CHECKS)
    found: List[str] = []
    if pr.state != "OPEN":
        found.append(f"PR #{pr.number} is {pr.state.lower()}, not open.")
    if pr.is_draft:
        found.append(f"PR #{pr.number} is a draft.")
    if pr.base != base:
        found.append(f"PR #{pr.number} targets {pr.base}, not {base}.")
    if pr.state != "OPEN":
        pass  # whether a closed or merged PR could be merged is moot
    elif pr.mergeable == "CONFLICTING":
        found.append(f"PR #{pr.number} has merge conflicts with {pr.base}.")
    elif pr.mergeable != "MERGEABLE":
        found.append(
            f"GitHub has not worked out yet whether PR #{pr.number} can be merged"
            f" ({pr.mergeable}); try again in a moment."
        )
    elif pr.behind_by > 0:
        # Its checks ran against an older base; what main has gained since was never tested with it.
        found.append(
            f"PR #{pr.number} is {pr.behind_by} commit(s) behind {pr.base}: update it"
            f" (gh pr update-branch {pr.number}) and merge once its checks passed again."
        )

    latest = latest_by_name(check_runs)
    for name in required:
        run = latest.get(name)
        if run is None:
            found.append(f"Required check '{name}' has not reported on {pr.head_sha[:7]}.")
        elif run.status != "completed":
            found.append(f"Required check '{name}' is still {run.status}: {run.url}")
        elif run.conclusion not in PASSED:
            found.append(f"Required check '{name}' {run.conclusion}: {run.url}. {NOT_STARTED_HINT}")
    # A failure outside the required set (e.g. a check of a workflow added later) is still one.
    for name, run in sorted(latest.items()):
        if name in required:
            continue
        if run.status != "completed":
            found.append(f"Check '{name}' is still {run.status}: {run.url}")
        elif run.conclusion not in PASSED:
            found.append(f"Check '{name}' {run.conclusion}: {run.url}")
    return found


Runner = Callable[[List[str]], str]


def run_gh(args: List[str]) -> str:
    result = subprocess.run(["gh", *args], check=True, capture_output=True, text=True)
    return result.stdout


def fetch_pull_request(number: int, gh: Runner = run_gh) -> PullRequest:
    data = json.loads(
        gh(
            [
                "pr",
                "view",
                str(number),
                "--json",
                "number,state,isDraft,baseRefName,headRefOid,mergeable",
            ]
        )
    )
    return PullRequest(
        number=data["number"],
        state=data["state"],
        is_draft=data["isDraft"],
        base=data["baseRefName"],
        head_sha=data["headRefOid"],
        mergeable=data["mergeable"],
        behind_by=fetch_behind_by(data["baseRefName"], data["headRefOid"], gh),
    )


def fetch_behind_by(base: str, head_sha: str, gh: Runner = run_gh) -> int:
    path = f"repos/{{owner}}/{{repo}}/compare/{base}...{head_sha}"
    return int(json.loads(gh(["api", path]))["behind_by"])


def fetch_changed_files(number: int, gh: Runner = run_gh) -> List[str]:
    path = f"repos/{{owner}}/{{repo}}/pulls/{number}/files?per_page=100"
    output = gh(["api", "--paginate", path, "--jq", ".[].filename"])
    return [line for line in output.splitlines() if line]


def fetch_check_runs(sha: str, gh: Runner = run_gh) -> List[CheckRun]:
    path = f"repos/{{owner}}/{{repo}}/commits/{sha}/check-runs?per_page=100"
    data = json.loads(gh(["api", path]))
    if data["total_count"] > len(data["check_runs"]):
        # Never decide on a partial list: an unseen failed run must not be missed.
        raise SystemExit(f"{sha[:7]} has more than 100 check runs; check them by hand.")
    return [
        CheckRun(
            id=run["id"],
            name=run["name"],
            status=run["status"],
            conclusion=run["conclusion"],
            url=run["html_url"],
        )
        for run in data["check_runs"]
    ]


def main(argv: Optional[Sequence[str]] = None, gh: Runner = run_gh) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("pr", type=int, help="pull request number")
    parser.add_argument("--dry-run", action="store_true", help="check only, do not merge")
    parser.add_argument("--delete-branch", action="store_true", help="delete the branch after")
    args = parser.parse_args(argv)

    pr = fetch_pull_request(args.pr, gh)
    changed_files = fetch_changed_files(pr.number, gh)
    required = required_checks(changed_files)
    for notice in notices(changed_files):
        print(f"Note: {notice}", file=sys.stderr)
    reasons = problems(pr, fetch_check_runs(pr.head_sha, gh), required)
    if reasons:
        print(f"Not merging PR #{pr.number}:", file=sys.stderr)
        for reason in reasons:
            print(f"  - {reason}", file=sys.stderr)
        return 1
    print(f"PR #{pr.number}: up to date, every check passed on {pr.head_sha[:7]} ({', '.join(required)}).")
    if args.dry_run:
        return 0
    merge = ["pr", "merge", str(pr.number), "--squash", "--match-head-commit", pr.head_sha]
    if args.delete_branch:
        merge.append("--delete-branch")
    gh(merge)
    print(f"Merged PR #{pr.number}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
