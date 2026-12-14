<div dir="rtl">

# Ecom 2026

‏Ecom 2026 هو موقع تاع بيع وشراء، فيه بزاف بيّاعين (vendors) يعرضو السلعة تاعهم. أي واحد يقدر يتفرّج، بصح باش يشري لازم يدير compte ويدخل بيه. يقدر يشري من عدة بيّاعين في commande وحدة، ويخلّص بالكارطة ولا كي توصلو السلعة. سائق (driver) واحد يجمع السلعة ويوصلها، والـ admin يراقب كلش.

المشروع فيه واجهة ويب مبنية بـ **React** و **Vite**. الكود والـ dependencies تاع الواجهة راهم داخل `frontend`.

---

## كلمات لازم تعرفهم

| الكلمة | معناها |
|---|---|
| **Git** | برنامج يحفظ التاريخ تاع الملفات |
| **GitHub** | الموقع وين راهي النسخة المشتركة تاعنا |
| **Repository (repo)** | الدوسي تاع المشروع |
| **Clone** | تهبّط المشروع للـ PC أول مرة |
| **Pull** | تجيب آخر التغييرات تاع صحابك |
| **Branch** | نسخة وحدك تخدم فيها بلا ما تخسّر حاجة |
| **Commit** | تسجّل التغييرات تاعك |
| **Push** | تطلّع الخدمة تاعك لـ GitHub |
| **Pull request** | تطلب من الجماعة يزيدو خدمتك للمشروع |

## التحضير (مرة وحدة برك، في Windows)

1. دير compte في https://github.com، ابعث الـ username تاعك لمول المشروع، ومن بعد اقبل الـ invitation.
2. هبّط **Git** من https://git-scm.com/downloads/win وركّبو. خليك تكليكي **Next** حتى يكمل.
3. هبّط **VS Code** من https://code.visualstudio.com وركّبو.
4. هبّط وثبّت **Node.js (نسخة LTS)** من https://nodejs.org. هذا يثبّت `npm` معاه، و`npm` هو اللي يحمّل dependencies تاع المشروع.
5. حل VS Code، ومن الفوق كليكي **Terminal** ثم **New Terminal**. اكتب هاذو سطر بسطر، بالاسم والـ email تاعك:

</div>

```bash
git config --global user.name "Your Name"
git config --global user.email "you@example.com"
```

<div dir="rtl">

6. سكّر VS Code وعاود حلّو.

## الطريقة 1: بـ VS Code (الساهلة، ننصحوكم بيها)

### تهبّط المشروع (أول مرة برك)

1. اضغط `Ctrl+Shift+P`، اكتب `Git: Clone` واضغط Enter.
2. الصق الرابط `https://github.com/nazimhameurlaine-ui/GL.git`.
3. إذا طلب منك تدخل لـ GitHub، وافق وكمّل في الـ navigateur.
4. خيّر وين تحط الدوسي، ومن بعد كليكي **Open**.
5. من VS Code حل **Terminal** ثم **New Terminal**، واكتب:

</div>

```bash
npm --prefix frontend install
```

<div dir="rtl">

`npm install` تحمّل dependencies وتجهّز المشروع. ديرها أول مرة بعد الـ clone، وعاودها غير إذا تبدّل `package.json` أو `package-lock.json`.

تقدر تشغّل الـ **backend** والواجهة معا بأمر واحد من جذر المشروع:

```bash
./run.sh
```

<div dir="rtl">

في Windows 11 وPowerShell، بعد تثبيت Node.js LTS و[`uv`](https://docs.astral.sh/uv/)، شغّل `.\setup.ps1` مرة وحدة من جذر المشروع. هذا يثبّت dependencies، ويحضّر ملفات `.env`، ويدير migrations وseed. إذا طلب منك، عمّر كلمات المرور الستة `DEMO_*_PASSWORD` في `backend\.env` وعاود setup. من بعد شغّل `.\run.ps1`؛ يفتح الموقع ويشغّل السيرفرين، واضغط `Ctrl+C` باش توقفهم. لازم المنافذ 8000 و5173 يكونو فارغين.

في Linux وmacOS، شغّل `./run.sh` بعد إعداد المشروع. لازم `uv` وNode.js/npm، والمنافذ 8000 و5173 يكونو فارغين.

تقدر كذلك تشغّلهم يدويا حسب التعليمات في [`backend/README.md`](backend/README.md). الواجهة تتصل تلقائيا بالـ API على `http://127.0.0.1:8000`. بيانات المنتجات والطلبات والحسابات تجي من الـ backend؛ الـ panier فقط يبقى محفوظ في navigateur.

### كل مرة تحب تخدم

1. **روح لـ master:** لتحت على اليسار تلقى اسم الـ branch. كليكي عليه وخيّر `master`.
2. **جيب الجديد:** حل **Source Control** بـ `Ctrl+Shift+G`، كليكي `...` ثم **Pull**.
3. **دير branch جديد:** كليكي على `master` لتحت، خيّر **Create new branch**، وسمّيه مثلا `amine-home-page` (بالحروف اللاتينية وبلا فراغات).
4. **شغّل الموقع:** افتح Terminal داخل VS Code وشغّل أوامر الواجهة:

</div>

```bash
npm --prefix frontend run dev
```

<div dir="rtl">

افتح الرابط اللي يبان في Terminal (غالبا `http://localhost:5173`). كي تحب توقف الموقع، اضغط `Ctrl+C`.

5. **اخدم** وسجّل الملفات بـ `Ctrl+S`.
6. **راجع:** في Source Control كليكي على كل ملف باش تشوف واش تبدّل.
7. **Commit:** كليكي `+` حدا الملفات اللي تحبهم، اكتب جملة قصيرة تشرح واش درت، وكليكي **Commit**.
8. **Push:** كليكي **Publish Branch**. إذا زدت commit من بعد، كليكي **Sync Changes**.
9. **Pull request:** روح للمشروع في GitHub، كليكي **Compare & pull request** ثم **Create pull request**. قول للجماعة، وخلي **واحد آخر** يراجع ويكليكي **Merge**.

**نصيحة:** باش تقرا ملف `.md` بشكل مليح في VS Code، اضغط `Ctrl+Shift+V`.

## الطريقة 2: بالـ Terminal

أول مرة برك، هبّط المشروع وثبّت dependencies:

</div>

```bash
git clone https://github.com/nazimhameurlaine-ui/GL.git
cd GL
npm --prefix frontend install
```

<div dir="rtl">

من بعد حل الدوسي في VS Code (**File** ثم **Open Folder**). كل مرة، قبل ما تخدم، جيب التغييرات وافتح branch جديد:

</div>

```bash
git switch master
git pull
git switch -c yourname-what-you-are-doing
```

<div dir="rtl">

باش تشغّل الموقع بعد ما تدخل للـ branch، شغّل:

</div>

```bash
npm --prefix frontend run dev
```

<div dir="rtl">

كي تكمل الخدمة:

</div>

```bash
git status
git add .
git commit -m "Say what you changed"
git push -u origin HEAD
```

<div dir="rtl">

ومن بعد دير الـ pull request في GitHub كيما في الطريقة 1.

## كيفاش تستعمل الـ AI

انسخ هاذ الرسالة، كمّل الفراغ، وابعثها للـ AI مع ملفات التصميم:

> راني نعاون في مشروع جماعي اسمو Ecom 2026، وهاذو ملفات التصميم. نحب نخدم على ______. أنا مبتدئ، فهّمني بالدارجة الجزائرية، خطوة بخطوة، وما تبدّل والو في التصميم بلا ما تقولي.

اقرا واش يعطيك قبل ما تزيدو للمشروع. إذا ما فهمتش، قولو يشرحلك.

## قواعد مهمة

- ما تخدمش ديراكت في `master`.
- ما تحطش mot de passe ولا مفاتيح سرية في المشروع.
- ما تكتبش commande فيها `‎--force` ولا `reset --hard` قبل ما تسقسي.
- إذا خرجلك **Merge conflict** ولا أي erreur، ما تخمّنش. انسخ الرسالة كاملة وابعثها للجماعة ولا للـ AI.

</div>
