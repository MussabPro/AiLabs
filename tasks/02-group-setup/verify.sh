#!/usr/bin/env bash
# AI Lab setup check. Works in Git Bash (Windows) and Terminal (macOS/Linux).
# Usage: bash verify.sh "YOUR-ROLL-NUMBER" "Your Full Name"

if [ "$#" -lt 2 ] || [ "$1" = "YOUR-ROLL-NUMBER" ]; then
  echo 'Usage: bash verify.sh "YOUR-ROLL-NUMBER" "Your Full Name"'
  exit 1
fi
roll=$1
shift
name="$*"
failed=0

line() { printf '%-11s: %s\n' "$1" "$2"; }
fail() { line "$1" "MISSING - $2"; failed=$((failed + 1)); }

case "$(uname -s)" in
  MINGW*|MSYS*) system="Windows (Git Bash)" ;;
  Darwin*)      system="macOS" ;;
  *)            system="$(uname -s)" ;;
esac

echo "========== AI LAB SETUP CHECK =========="
line "Roll Number" "$roll"
line "Name" "$name"
line "User" "$(whoami)"
line "Computer" "$(hostname)"
line "Date" "$(date '+%Y-%m-%d %H:%M:%S')"
line "System" "$system"
echo "----------------------------------------"

if v=$(git --version 2>/dev/null); then line "Git" "$v"; else fail "Git" "install Git"; fi

py=""
for cmd in python3 python py; do
  v=$("$cmd" --version 2>&1)
  case "$v" in "Python 3"*) py=$v; break ;; esac
done
if [ -n "$py" ]; then line "Python" "$py"; else fail "Python" "install Python 3 and add it to PATH"; fi

if [ "$TERM_PROGRAM" = "vscode" ]; then
  line "VS Code" "${TERM_PROGRAM_VERSION:-found} (terminal inside VS Code)"
else
  fail "VS Code" "run this in the terminal inside VS Code"
fi

v=$(git config --global user.name 2>/dev/null)
if [ -n "$v" ]; then line "Git name" "$v"; else fail "Git name" 'git config --global user.name "Your Name"'; fi
v=$(git config --global user.email 2>/dev/null)
if [ -n "$v" ]; then line "Git email" "$v"; else fail "Git email" 'git config --global user.email "you@example.com"'; fi

echo "----------------------------------------"
if [ "$failed" -eq 0 ]; then
  echo "RESULT: ALL CHECKS PASSED"
else
  echo "RESULT: $failed CHECK(S) FAILED - fix and run again"
fi
echo "========================================"
exit "$failed"
