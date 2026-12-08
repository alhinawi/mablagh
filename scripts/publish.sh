#!/bin/bash
# نشر المستودع على GitHub: مستودع جديد + فرع + pull request + دمج
set -uo pipefail

export GH_TOKEN="$(cat /home/sandbox/.vault/github-classic-token-for-alhinawi-28ea91/password)"
export GIT_TERMINAL_PROMPT=0
API=https://api.github.com
OWNER=alhinawi
REPO=mablagh
BRANCH=build/tafqeet-v1
SRC=/downloads/tafqeet
WORK=/tmp/gh-repo

auth=(-H "Authorization: Bearer $GH_TOKEN" -H "Accept: application/vnd.github+json")

echo "== 1) التوكن بيخص مين"
curl -sS "${auth[@]}" "$API/user" | jq -r '"login=\(.login) name=\(.name)"'

echo "== 2) إنشاء المستودع (أو التأكد إنه موجود)"
code=$(curl -sS -o /tmp/repo-create.json -w '%{http_code}' -X POST "${auth[@]}" \
  "$API/user/repos" \
  -d '{"name":"mablagh","description":"تفقيط — المبلغ بالحروف العربية للشيك والفاتورة","homepage":"https://mablagh.pages.dev","private":false,"has_issues":true,"has_wiki":false,"has_projects":false,"auto_init":true}')
echo "create http=$code"
if [ "$code" != "201" ]; then
  jq -r '.message // .errors' /tmp/repo-create.json 2>/dev/null | head -3
  echo "(بنكمل، يمكن المستودع موجود أصلاً)"
fi
curl -sS "${auth[@]}" "$API/repos/$OWNER/$REPO" | jq -r '"repo=\(.html_url) private=\(.private) default=\(.default_branch)"'

echo "== 3) استنساخ ونقل الملفات"
rm -rf "$WORK"
git clone -q "https://github.com/$OWNER/$REPO.git" "$WORK" || exit 1
cd "$WORK"
git config user.name "Mohamed Alhinawi"
git config user.email "alhinaawi@gmail.com"
git config credential.helper '!f() { echo username=alhinawi; echo "password=$GH_TOKEN"; }; f'

tar -cf - --exclude=node_modules --exclude=.git --exclude=.wrangler -C "$SRC" . | tar -xf - -C "$WORK"

git checkout -q -b "$BRANCH"
git add -A
git -c user.name="Mohamed Alhinawi" -c user.email="alhinaawi@gmail.com" commit -q -m "Build the Arabic amount-in-words tool

Static, offline-first page that writes a number out in Arabic words the way a
cheque or an invoice needs it: hundreds, duals, thousands and millions with
their correct plural forms, the connective و between groups, counted-noun
agreement for the currency, and piasters.

- engine in src/tafqeet.js with a test suite of 140k checks (tests/)
- Tailwind build, self-hosted font, service worker for offline use
- 404 page, social preview, favicon, README"
echo "commit: $(git log -1 --format='%h %an <%ae> | %s')"
echo "co-author lines: $(git log -1 --format='%B' | grep -ci 'co-authored-by' || true)"

echo "== 4) الرفع"
git push -q -u origin "$BRANCH" 2>&1 | tail -3
echo "pushed"

echo "== 5) pull request"
curl -sS -o /tmp/pr.json -w 'pr http=%{http_code}\n' -X POST "${auth[@]}" \
  "$API/repos/$OWNER/$REPO/pulls" \
  -d "{\"title\":\"Build the Arabic amount-in-words tool\",\"head\":\"$BRANCH\",\"base\":\"main\",\"body\":\"The tool writes an amount out in Arabic words for cheques and invoices: hundreds, duals, thousands, millions and billions with the correct plural forms, the counted noun agreed to the number, and piasters.\\n\\n- `src/tafqeet.js` engine, `assets/` built site, `tests/` suite\\n- static, no backend, works offline after the first load\\n- deployed on Cloudflare Pages: https://mablagh.pages.dev\"}"
PR=$(jq -r '.number // empty' /tmp/pr.json)
echo "pr=$PR $(jq -r '.html_url // .message' /tmp/pr.json)"

if [ -n "$PR" ]; then
  echo "== 6) الدمج"
  curl -sS -o /tmp/merge.json -w 'merge http=%{http_code}\n' -X PUT "${auth[@]}" \
    "$API/repos/$OWNER/$REPO/pulls/$PR/merge" \
    -d '{"merge_method":"merge","commit_title":"Merge pull request: Arabic amount-in-words tool"}'
  jq -r '"merged=\(.merged) sha=\(.sha) msg=\(.message // "")"' /tmp/merge.json
  echo "== 7) مسح الفرع"
  curl -sS -o /dev/null -w 'delete branch http=%{http_code}\n' -X DELETE "${auth[@]}" \
    "$API/repos/$OWNER/$REPO/git/refs/heads/$BRANCH"
fi

echo "== 8) حالة الفرع الرئيسي"
curl -sS "${auth[@]}" "$API/repos/$OWNER/$REPO/commits?per_page=5" \
  | jq -r '.[] | "\(.sha[0:7]) \(.commit.author.name) <\(.commit.author.email)> \(.commit.message | split("\n")[0])"'
echo "== 9) ملفات المستودع"
curl -sS "${auth[@]}" "$API/repos/$OWNER/$REPO/git/trees/main?recursive=1" \
  | jq -r '.tree[] | select(.type=="blob") | .path' | head -40
