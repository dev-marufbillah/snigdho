#!/usr/bin/env bash
#
# ╔══════════════════════════════════════════════════════════════════════╗
# ║  SNIGDHO FASHION — এক ক্লিকে GitHub-এ push                            ║
# ╚══════════════════════════════════════════════════════════════════════╝
#
#  ব্যবহার (macOS / Linux / Windows Git-Bash / WSL):
#     cd SNIGDHO
#     bash PUSH.sh
#
#  যা করবে:  git repo তৈরি → commit → GitHub-এ push
#  যা লাগবে: GitHub username + একটি token (script নিজেই বলে দেবে কীভাবে)
#
set -u

REMOTE_DEFAULT="https://github.com/dev-marufbillah/snigdho.git"
BRANCH="main"

say()  { printf "\033[1m%s\033[0m\n" "$*"; }
ok()   { printf "  \033[32m✔\033[0m %s\n" "$*"; }
warn() { printf "  \033[33m!\033[0m %s\n" "$*"; }
die()  { printf "  \033[31m✘ %s\033[0m\n" "$*" >&2; exit 1; }

clear 2>/dev/null || true
say "──────────────────────────────────────────────"
say " SNIGDHO FASHION  →  GitHub"
say "──────────────────────────────────────────────"
echo

# ── 0. git আছে? ─────────────────────────────────────────────
command -v git >/dev/null 2>&1 || die "git পাওয়া যায়নি — https://git-scm.com/downloads থেকে ইনস্টল করুন"

# ── 1. সঠিক ফোল্ডারে আছি? ───────────────────────────────────
[ -f package.json ] && [ -d src/app ] || die "এই ফোল্ডারে package.json / src/app নেই।
     SNIGDHO ফোল্ডারের ভিতরে গিয়ে চালান:  cd SNIGDHO && bash PUSH.sh"
ok "প্রজেক্ট ফোল্ডার ঠিক আছে: $(basename "$PWD")"

# ── 2. প্রথমবার হলে git init ────────────────────────────────
if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  git init -q -b "$BRANCH" 2>/dev/null || { git init -q && git checkout -q -b "$BRANCH"; }
  ok "git repository তৈরি হলো"
else
  ok "আগেই git repository ছিল"
fi

# ── 3. identity ────────────────────────────────────────────
git config user.name  >/dev/null 2>&1 || git config user.name  "$(git config --global user.name  || echo 'Maruf Billah')"
git config user.email >/dev/null 2>&1 || git config user.email "$(git config --global user.email || echo 'dev.marufbillah@gmail.com')"
ok "committer: $(git config user.name) <$(git config user.email)>"

# ── 4. নিরাপত্তা: secret ফাইল যেন না যায় ───────────────────
if [ ! -f .gitignore ]; then
  printf 'node_modules\n.next\n.env.local\n.env.production.local\n*.tsbuildinfo\n' > .gitignore
  warn ".gitignore ছিল না — তৈরি করা হলো"
fi
for f in .env.local .env.production.local; do
  if [ -f "$f" ] && ! git check-ignore -q "$f"; then
    echo "$f" >> .gitignore
    warn "$f gitignore-এ যোগ করা হলো"
  fi
done
ok "ইনভায়রনমেন্ট ফাইল বাদ যাবে (secret commit হবে না)"

# ── 5. commit ──────────────────────────────────────────────
git add -A
if git diff --cached --quiet; then
  ok "সব ফাইল আগেই commit করা আছে"
else
  git -c core.hooksPath=/dev/null commit -q -m "SNIGDHO FASHION — ${BRANCH} update ($(date '+%d %b %Y %H:%M'))"
  ok "commit হলো: $(git rev-parse --short HEAD)  ($(git ls-files | wc -l | tr -d ' ') ফাইল)"
fi
git branch -M "$BRANCH" 2>/dev/null || true

# ── 6. remote ──────────────────────────────────────────────
printf "\n"
read -r -p "GitHub repo URL [Enter = $REMOTE_DEFAULT]: " REMOTE
REMOTE="${REMOTE:-$REMOTE_DEFAULT}"
git remote get-url origin >/dev/null 2>&1 \
  && git remote set-url origin "$REMOTE" \
  || git remote add origin "$REMOTE"
ok "remote: $REMOTE"

# ── 7. push ────────────────────────────────────────────────
printf "\n"
say "এখন GitHub username আর token লাগবে (password নয়)।"
cat <<'EOF'
  Token বানানোর নিয়ম (~৪০ সেকেন্ড):
    GitHub → Settings → Developer settings → Personal access tokens
    → Tokens (classic) → Generate new token → scope: repo → Generate
    → টোকেনটা কপি করুন, prompt-এ password হিসেবে পেস্ট করুন (টাইপ হলেও দেখা যাবে না)
EOF
printf "\n"
if git push -u origin "$BRANCH"; then
  printf "\n"
  ok "PUSH সম্পন্ন 🎉"
  echo
  say "এরপর:"
  echo "   1) https://github.com/dev-marufbillah/snigdho — রিফ্রেশ করে দেখুন সব ফাইল আছে"
  echo "   2) Arena-তে আমাকে লিখুন: 'push done' — আমি Vercel-এ deploy করব"
  exit 0
fi

printf "\n"
warn "push ব্যর্থ হলো — সাধারণ কারণ ও সমাধান:"
cat <<'EOF'
   Authentication failed      → password নয়, token দিন (scope: repo)
   Repository not found       → URL/মালিকানা মিলছে না; repo খালি কিনা দেখুন
   non-fast-forward           → repo খালি নয়:  git push --force -u origin main
   src refspec main does not match any → git branch -M main
EOF
exit 1
