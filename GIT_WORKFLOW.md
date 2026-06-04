# Git Workflow Guide — Ad Copy Editor

## The Core Idea: `main` is Sacred

Think of `main` as the live, working version of your app — the one your teammates pull and run. You never work directly on `main`. Instead, you create a branch, which is like a personal copy of the codebase where you can make changes freely without affecting anyone else. When your work is done and tested, you merge it back into `main`.

---

## What a Branch Is

A branch is just a parallel version of your code. You can create as many as you want, break things, experiment, and delete them with no consequences to `main`. The moment you create a branch, it's an exact copy of wherever you branched from. From that point on, changes on your branch and changes on `main` are completely independent of each other.

---

## The Workflow for Every Future Update

Whenever you want to build something new or fix something, the process is always the same four steps.

First, make sure you're starting from the latest version of main before creating your branch.

```bash
git checkout main
git pull
```

Second, create a new branch named after what you're building. Keep it short and use hyphens.

```bash
git checkout -b fix-sitelinks-extraction
```

Third, make your changes, then commit them as you go.

```bash
git add .
git commit -m "Fix sitelinks extraction from ROAR API response"
```

Fourth, push the branch to GitHub and open a Pull Request (PR) — a formal request to merge your branch into `main`.

```bash
git push origin fix-sitelinks-extraction
gh pr create --title "Fix sitelinks extraction" --body "Pulls sitelinks from correct API path"
```

Once the PR is merged into `main`, you tag it as a new release (e.g. `v1.3.1` for a fix, `v1.4.0` for a new feature) following the same process used to create the initial releases.

---

## How to Name Branches

A good branch name tells you exactly what's being worked on at a glance. A common convention is to prefix with the type of work:

| Type | Example Branch Name |
|---|---|
| New feature | `feature/matchcraft-sitelinks` |
| Bug fix | `fix/sitelinks-extraction` |
| Small tweak | `chore/update-context-doc` |

---

## Upcoming Work as Branches

Based on the current roadmap in CONTEXT.md, here is how the next tasks map to branches:

`fix/sitelinks-extraction` — fix the empty sitelinks/callouts returned from the ROAR API response

`fix/account-name-test-connection` — return the real account name instead of "Account #connected"

`test/matchcraft-end-to-end` — test the full Account → Order → Segment flow with a real Account ID

`feature/windows-docker-test` — verify Docker works correctly on a Windows machine

Each one stays isolated, gets its own Pull Request, and becomes its own release when merged into `main`.

---

## The Golden Rule

One branch = one thing. Never mix a bug fix and a new feature on the same branch. If something goes wrong, you want to be able to roll back just that one change without affecting everything else.

---

## Quick Reference: Commands Cheat Sheet

| Task | Command |
|---|---|
| Switch to main | `git checkout main` |
| Pull latest changes | `git pull` |
| Create a new branch | `git checkout -b branch-name` |
| See what branch you're on | `git branch` |
| Stage all changes | `git add .` |
| Commit with a message | `git commit -m "your message"` |
| Push branch to GitHub | `git push origin branch-name` |
| Open a Pull Request | `gh pr create --title "..." --body "..."` |
| Create a release tag | `git tag -a v1.4.0 -m "v1.4.0: Feature name"` |
| Push tags to GitHub | `git push origin --tags` |
| Create a GitHub release | `gh release create v1.4.0 --title "..." --notes "..."` |
