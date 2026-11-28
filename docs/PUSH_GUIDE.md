# GitHub-এ push — এক ক্লিক

`.bundle` ফাইলটা আসলে git-এর মেশিন-রিডেবল প্যাকেট — মানুষের পড়ার/ক্লিক করার জিনিস নয়, তাই Notepad-এ খুললে ওই আজব অক্ষর দেখায়। ওটা বাদ দিয়েছি; এখন **একটা ফোল্ডার** পাবেন, ভিতরে সব ফাইল + দুটো পুশ-স্ক্রিপ্ট।


## ০. যদি `WSL (11 - Relay) ERROR: CreateProcessCommon: execvpe(/bin/bash) failed` আসে
এই error-এর মানে: আপনার PC-তে **WSL (Linux subsystem) ইনস্টল নেই**, কিন্তু `PUSH.cmd`-এর পুরোনো ভার্সন bash খুঁজছিল — তাই `/bin/bash` পায়নি।
**সমাধান: `SNIGDHO.zip`-টা আবার নামান** — নতুন `PUSH.cmd` এখন **শুধু Windows `cmd`** দিয়ে চলে, bash/WSL একেবারেই লাগে না। `wsl --install` করার দরকার নেই।
(চাইলে Windows-এ Git ইনস্টল করার সময় দেওয়া **Git Bash** খুলেও `bash PUSH.sh` চালাতে পারেন — ওটা WSL নয়।)

## ১. ZIP নামান
Arena-র ফাইল লিস্ট থেকে **`SNIGDHO.zip`** (1.9 MB, 436 ফাইল) নামান → Extract করুন → ভিতরে `SNIGDHO` ফোল্ডার।

## ২. একটাই ক্লিক
| আপনার OS | কী করবেন |
| --- | --- |
| Windows | `SNIGDHO` ফোল্ডারের ভিতরে গিয়ে **`PUSH.cmd`**-এ ডাবল ক্লিক |
| macOS / Linux | টার্মিনাল খুলে: `cd SNIGDHO` তারপর `bash PUSH.sh` |

স্ক্রিপ্টটা নিজেই করে নেবে: git repo তৈরি → `.env` ফাইল বাদ (secret commit হবে না) → commit → remote সেট → push। শুধু **GitHub username** আর **token** চাইবে।

> ⚠️ zip-এ ফাইল রাখার সময় executable bit হারায়, তাই macOS/Linux-এ `bash PUSH.sh` লিখে চালাবেন (`./PUSH.sh` নয়)।

## ২.৫ Token কোথায় পাবেন — ছবিসহ পথ

সরাসরি লিংক (লগইন করা অবস্থায় খুলবে):

**Classic token (সবচেয়ে সহজ, এটাই recommend করছি):**
```
https://github.com/settings/tokens/new?scopes=repo&description=snigdho-push
```
লিংকটা খুললে টিকার সব আগেই দেওয়া থাকবে — শুধু নিচ পর্যন্ত scroll করে **Generate token** চাপুন।

লিংক কাজ না করলে হাতে হাতে:
1. github.com-এ লগইন (অবশ্যই **dev-marufbillah** অ্যাকাউন্ট দিয়ে)
2. ডানদিকের প্রোফাইল ছবি → **Settings**
3. বাঁ দিকের মেনু একদম নিচে → **Developer settings**
4. **Personal access tokens** → **Tokens (classic)**
5. **Generate new token** → **Generate new token (classic)**
6. Note: `snigdho-push` · Expiration: **30 days**
7. Scope তালিকায় শুধু **`repo`** ✅ (বাকি কিছু নয়)
8. নিচে **Generate token**
9. উপরে `ghp_…` দিয়ে শুরু হওয়া টোকেন দেখাবে → **কপি আইকনে ক্লিক করুন**

> ⚠️ টোকেনটা **একবারই** দেখা যায়। পেজ ছেড়ে গেলে আর দেখা যাবে না — তখন নতুন বানাতে হবে। কপি করে সাথে সাথে `PUSH.cmd`-এ পেস্ট করুন।
> ⚠️ কাউকে screenshot/চ্যাটে পাঠাবেন না; হয়ে গেলে Settings → Tokens → **Delete/Revoke**।

**Fine-grained token** (চাইলে, আরও সীমিত权限):
`https://github.com/settings/personal-access-tokens/new` → Repository access: *Only select repositories* → **snigdho** → Permissions → Repository permissions → **Contents: Read and write** → Generate।

**Token ছাড়া উপায় চাইলে:** repo → Settings → **Deploy keys** → Add deploy key → আমার দেওয়া public key paste → *Allow write access* ✅। বলুন, আমি key বানিয়ে দিচ্ছি।

## ৩. Token লাগবে কেন
GitHub ২০২১ থেকে password দিয়ে push বন্ধ করেছে, তাই **Personal Access Token** দরকার — মনে রাখার মতো কিছু নেই, ৪০ সেকেন্ডের কাজ:

1. github.com → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)**
2. **Generate new token (classic)** → Note: `snigdho` → Expiration: 30 days
3. Scope-এ শুধু **`repo`** টিক দিন → **Generate token**
4. টোকেন কপি করুন → স্ক্রিপ্ট যখন `Password for 'https://…'` জিজ্ঞেস করে, পেস্ট করে Enter (স্ক্রিনে দেখা যাবে না, এটাই স্বাভাবিক)

## ৪. সফল হলে
```
✔ commit হলো: 5dc646d  (262 ফাইল)
✔ remote: https://github.com/dev-marufbillah/snigdho.git
✔ PUSH সম্পন্ন 🎉
```
github.com/dev-marufbillah/snigdho রিফ্রেশ করে ফাইলগুলো দেখতে পাবেন।

**তারপর Arena-তে লিখুন: `push done`** — আমি Vercel-এ project বানিয়ে deploy করব।

## ৫. Push আটকে গেলে

| মেসেজ | কারণ | সমাধান |
| --- | --- | --- |
| `Authentication failed` | password দিয়েছেন, token নয় | token আবার দিন (scope: `repo`) |
| `Repository not found` | URL/owner ভুল, বা token-এ ওই repo-র access নেই | token বানানোর সময় *Only select repositories → snigdho* বাছুন |
| `non-fast-forward` | repo খালি নয় | `git push --force -u origin main` |
| `src refspec main does not match any` | branch নাম আলাদা | `git branch -M main` |
| `git is not installed` | Windows-এ Git নেই | git-scm.com/downloads → ইনস্টল → নতুন করে ডাবল ক্লিক |
| `WSL … execvpe(/bin/bash) failed` | পুরোনো `PUSH.cmd`, bash খুঁজছিল | নতুন zip-এর `PUSH.cmd` ব্যবহার করুন — WSL/bash লাগে না |

## ৬. নামানোর দরকার নেই, চাইলে টার্মিনালে
Arena-র terminal-এ আমার কাছে repo আগেই commit করা আছে (`snigdho/` ফোল্ডারে, ২টি commit, 262 ফাইল)। কেউ টোকেন দিলে আমি এক কমান্ডে push করে দিতে পারি — bundle বা zip কিছুই লাগবে না।
