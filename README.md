# 투고틀 (tugotl) v2.9.1

**KCI 학술지 투고용 논문 양식 변환기** · [English below](#english)

[![Downloads](https://img.shields.io/github/downloads/fansenryu-cmd/tugotl/total?label=%EB%82%B4%EB%A0%A4%EB%B0%9B%EA%B8%B0%20downloads&color=e8b14a)](https://github.com/fansenryu-cmd/tugotl/releases)
[![Latest release](https://img.shields.io/github/v/release/fansenryu-cmd/tugotl?label=%EC%B5%9C%EC%8B%A0%20release&color=2a2a2a)](https://github.com/fansenryu-cmd/tugotl/releases/latest)
[![Visits](https://hits.sh/fansenryu-cmd.github.io/tugotl.svg?label=%EB%B0%A9%EB%AC%B8%20visits&color=e8b14a&labelColor=2a2a2a)](https://fansenryu-cmd.github.io/tugotl/)
[![License](https://img.shields.io/github/license/fansenryu-cmd/tugotl?label=license)](LICENSE)

## 한국어

**AI의 개입 없이, 오로지 프로그램 규칙만으로, 내 PC 안에서 작동하며, 논문 정보를 어디에도 저장·전송하지 않는 논문 서지·양식 변환기입니다.**

원고(HWP·HWPX·DOCX·TXT·MD)를 올리고 학회지를 고르면 그 학회의 양식과 규정에 맞춘 한글 파일을 만듭니다. HWPX나 Word(DOCX)로도 저장할 수 있습니다. 글꼴·크기·줄 간격·여백·용지·각주 서식은 학회 양식을 그대로 따르고, 원고의 문장은 바꾸지 않습니다. 내장 학회는 300곳입니다(KCI 등재지 288곳, 등재후보지 12곳).

### 바로 쓰기

1. **[tugotl.html 내려받기](https://github.com/fansenryu-cmd/tugotl/releases/latest/download/tugotl.html)**(약 30 MB) 또는 **[웹에서 바로 열기](https://fansenryu-cmd.github.io/tugotl/)**.
2. Chrome이나 Edge로 엽니다. 설치도 인터넷도 필요 없습니다.
3. **투고처 선택** → 원고 놓기 → **적용** → 미리보기 확인 → **저장**.

휴대폰에서는 웹 주소를 연 뒤 ‘홈 화면에 추가’하면 앱처럼 쓰고, 한 번 연 뒤에는 인터넷 없이도 열립니다.

### 주요 기능

- **학회 양식 그대로:** 학회가 배포한 양식 HWP 또는 규정 수치로 서식을 입힙니다. 체재 순서, 초록·주제어 위치, 목차, 각주 구분선까지 맞춥니다.
- **각주·참고문헌 표기:** 쪽·면·p./pp., 쪽수 범위 기호(~·-), 낫표를 학회 예시대로 맞춥니다. 끌 수도 있습니다.
- **정오표와 투고 전 확인:** 각주 인용과 참고문헌을 대조해 어긋난 곳을 붉게 표시하고(서재 앱의 문헌 목록을 불러오면 그 기록과도 대조), 분량과 체크리스트를 보여 줍니다.
- **표·그림:** 원고의 표·그림과 그 안의 각주를 옮깁니다.
- **저장 형식:** HWP, HWPX, Word(DOCX). Word 파일도 한글 산출물과 같은 서식으로 만듭니다.
- **학회 정보:** 투고 시스템 주소, 마감, 심사료·게재료, 분량, 제출 서류와 내장 서식. 분야로 학회 목록을 좁힐 수 있습니다.

자세한 사용법은 [사용 안내](docs/사용안내.md), 전체 학회는 [학회 목록](docs/학회목록.md)에 있습니다.

### 개인정보

원고는 브라우저 메모리에서만 처리되고, 서버·외부 전송·AI 호출이 없습니다. 정오표의 검색 링크(Google Scholar·RISS·KCI)는 사용자가 누를 때만, 확인을 거쳐 그 항목의 제목만 검색 서비스로 보냅니다. 사용량은 배포본 내려받기 수와 소개 페이지 방문 수만 셉니다.

### 최근 변경 — v2.9.1 (2026-12-28)

- **심사용 원고의 사진 정보:** 저자·소속을 뺄 때 JPEG·PNG 그림에 숨은 촬영 날짜·위치·작성자 정보도 지웁니다
- **안전 점검:** 브라우저를 멈추게 할 수 있는 망가진 원고는 까닭을 알리고 열지 않으며, 밖에서 받은 학회 양식을 더 꼼꼼히 확인합니다

v2.9.0 (2026-12-22)의 변경:

- **일괄 변환:** 같은 학회에 낼 원고를 한꺼번에 놓으면(50편까지) 모두 그 양식으로 바꾸고, 원고마다 손볼 까닭을 표로 보여 준 뒤 압축 파일 하나로 저장합니다
- **심사용 원고:** 이름 아래 소속 줄과 참고문헌 뒤 영문 저자 줄도 꼴이 뚜렷하면 함께 빼고, 무엇을 뺐고 어디가 남은 것 같은지 저장 전에 보여 줍니다
- **Word 표·저장 전 점검:** 줄마다 칸 수가 다른 표의 빈 자리를 채우고, 한글에서 열리지 않을 수 있는 결과는 저장 전에 알립니다
- **고친 역할 유지:** 직접 고친 문단 역할이 학회를 바꿔도 남습니다

판마다 쓰는 사람 눈높이로 적은 글은 [패치노트](docs/패치노트.md)에 있습니다.

v2.8.3 (2026-12-22)의 변경:

- **Word 원고의 수식·개체 알림:** 옮기지 못하는 수식과 엑셀 개체가 말없이 사라지던 것을 고쳤습니다. 그 자리에 ‘[수식]’·‘[개체]’ 표시를 남기고(본문·표 칸·각주), 몇 개를 못 옮겼는지 화면에 알립니다
- **원고 읽기 경고를 화면에:** 미주를 각주로 옮긴 일, 옮기지 않은 장식 글자 등 원고를 읽으며 만든 안내가 원고 구조 칸 맨 위와 ‘과정’ 탭에 보입니다

v2.8.2 (2026-12-22)의 변경:

- **학회 정보의 개인 연락처 제거:** 학회 안내 글에 들어 있던 입금 계좌 2건과 휴대전화 번호 4건을 ‘학회 공지 참조’로 바꿨습니다. 변환 기능은 그대로입니다

v2.8.1 (2026-12-21)의 변경:

- **정오표 연도 읽기 결함:** 낫표 안 제목 뒤의 연도를 찾는 식에 깨진 글자가 들어 있어, 서양 문헌과 구조로 안 읽히는 국문 문헌의 연도를 v1.2부터 읽지 못했습니다. 이제 같은 제목이라도 연도가 다르면 다른 문헌으로 보고, 서재 기록과의 연도 차이도 알립니다
- **같은 제목·다른 연도 알림:** 각주가 참고문헌의 같은 제목 항목과 연도·저자만 달라 짝을 못 찾으면 ‘참고문헌에 없음’ 대신 “참고문헌의 같은 제목 항목과 연도 다름(참고문헌 2022)”처럼 그 차이를 보여 줍니다

v2.8.0 (2026-12-20)에서는 서재 문헌 목록으로 정오표를 대조하고 각주 규칙 파일(`tugotl_footnote_rules.json`)을 함께 내보내게 했고, v2.7.3 (2026-12-16)에서는 저자 각주 표지 숨김·목차 중복·정오표 붉은 표시 안내·규정형 줄 나눔을 고쳤고, v2.7.2 (2026-12-14)에서는 세 팀 소스 검수에서 나온 익명화 누락·입력 방어·결과 손상·정오표 검색 링크를 고쳤고, v2.7.1 (2026-12-08)에서는 Word 표의 빈 줄 때문에 한글 2022에서 결과가 안 열리던 결함과 반투명 PNG·줄인 표 높이를 고쳤고, v2.7 (2026-11-23)에서는 『KFDC규제과학회지』를 넣어 300곳이 됐고(규정 수치형, Vancouver 번호 인용), v2.6 (2026-11-17)에서는 행정·정책 20곳과 미술·디자인 18곳을 넣고 바탕틀의 단 바꿈(1단 → 2단)과 언어별 글꼴을 바로잡았고, v2.5 (2026-11-17)에서는 『규제연구』·『한국도자학연구』·『기초조형학연구』를 넣고 분야 거르기 ‘사회과학·정책’·‘미술·디자인’을 만들었고, v2.4.3 (2026-11-15)에서는 결과 미리보기에서 반각 겹낫표(󰡔󰡕)가 겹화살괄호(《》)로 보이던 것을 고쳤고, v2.4.2 (2026-11-10)에서는 항 제목을 언어학 예문으로 잘못 보던 규칙을 바로잡고 규정 주소를 링크로 보여 주며, v2.4.1 (2026-11-09)에서는 『영어학』을 집중 점검했고, v2.4 (2026-11-09)에서는 영어학·영어영문학 30곳을 넣었습니다(분야 거르기 ‘영어학·영어영문학’ 신설). v2.3 (2026-11-08)에서는 사용자 요청([이슈 #1](https://github.com/fansenryu-cmd/tugotl/issues/1))으로 『中國學報』(중국학보, 한국중국학회)를 넣었고, v2.2 (2026-11-04)에서는 유아교육·보육 학회 19곳을 넣고(분야 거르기 ‘유아교육·보육’ 신설) 장·절 제목 단계와 표·그림 제목 쪽 나눔을 고쳤으며, v2.1 (2026-11-01)에서는 국어교육·한문교육·방송(드라마)·불교문예 학회 18곳을 넣었고, v2.0 (2026-10-25)에서는 각주 구분선을 바로잡고(학회 양식의 선 길이·굵기·색) 한글 산출물과 같은 서식의 Word(DOCX) 저장을 넣었습니다.

전체 내역은 [CHANGELOG.md](CHANGELOG.md), v2.0의 조사·검증 기록은 [docs/v2.0_설계.md](docs/v2.0_설계.md)에 있습니다.

### 더 보기

| 문서 | 내용 |
|---|---|
| [docs/패치노트.md](docs/패치노트.md) | 판마다 새 기능과 고친 오류(쓰는 사람용) |
| [docs/사용안내.md](docs/사용안내.md) | 화면 흐름, 설정, 정오표, 휴대폰, 표·그림, 개인정보 |
| [docs/학회목록.md](docs/학회목록.md) | 내장 학회 300곳 전체 목록 |
| [docs/개발.md](docs/개발.md) | 변환 원리, 빌드·검증 도구, 코드 구조, 학회 추가 방법 |
| [docs/글꼴안내.md](docs/글꼴안내.md) | 학회별 필요 글꼴 |
| [CHANGELOG.md](CHANGELOG.md) | 판별 변경 내역 |
| [docs/audit/](docs/audit/) | 감사·검증 보고서 |

### 라이선스와 출처

소스 코드는 [MIT](LICENSE)입니다(© 2026 이융희). 배포본에 들어 있는 제3자 소프트웨어는 다음과 같습니다.

| 소프트웨어 | 쓰임 | 라이선스 | 권리자 |
|---|---|---|---|
| [rhwp](https://github.com/edwardkim/rhwp) 0.8.7 | HWP 읽기·쓰기 엔진 | MIT | Edward Kim |
| [JSZip](https://github.com/Stuk/jszip) 3.10.1 | DOCX·HWPX 묶음 | MIT(MIT/GPL 중 선택) | Stuart Knightley 외 |
| [pako](https://github.com/nodeca/pako) 1.0.11 | 압축 | MIT | Vitaly Puzrin, Andrei Tuputcyn |
| [cfb](https://github.com/SheetJS/js-cfb) 1.2.2 | HWP 복합 파일 | Apache-2.0 | SheetJS LLC |

학회 양식·서식·규정 원본은 각 학회의 저작물로, 투고 편의를 위해 수록했으며 요청하면 제거합니다. 적용 범위는 [LICENSE-SCOPE.md](LICENSE-SCOPE.md), 고지 전문은 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)에 있습니다. 투고 전에는 학회 공지와 산출 파일을 반드시 직접 확인하십시오(보증 없음).

**감사의 말.** 브라우저 안에서 HWP를 다루게 해 준 Edward Kim의 rhwp, 규정과 양식을 공개한 각 학회 편집위원회, 착상을 준 drjunoh 님(ece.drjunoh.chatgpt.site)께 감사드립니다. 검증과 참고에는 [이음 오피스](https://github.com/pblsketch/openoffice)(pblsketch, Apache-2.0, Mainfunc의 GenOffice 기반)와 [kordoc](https://github.com/chrisryugj/kordoc)(chrisryugj, MIT)을 썼고, 둘 다 배포본에는 들어 있지 않습니다. 코드와 문서는 AI 코딩 도구(Claude, Anthropic)의 도움을 받아 썼으며, 설계·검증·최종 확인은 저자가 했습니다. 변환기 자체는 AI를 쓰지 않습니다.

### 의견·문의

써 보신 의견이 다음 판을 만듭니다. 아래 양식 중 맞는 것을 골라 남겨 주세요.

- **[양식이 틀렸어요](https://github.com/fansenryu-cmd/tugotl/issues/new?template=1-format-error.yml)** — 변환 결과가 학회 규정과 다를 때
- **[학회지를 추가해 주세요](https://github.com/fansenryu-cmd/tugotl/issues/new?template=2-add-journal.yml)** — 목록에 없거나 규정·양식이 바뀐 학회지
- **[사용 후기·제안](https://github.com/fansenryu-cmd/tugotl/issues/new?template=3-feedback.yml)** — 좋았던 점, 불편한 점, 바라는 기능

**의견 게시판(Issues)은 누구나 볼 수 있습니다. 원고 파일이나 원고 문장은 올리지 마세요.** 원고가 있어야 설명되는 문제는 이융희 · jojanggun@naver.com 으로 따로 보내 주세요. 메일로 받은 원고는 인식 규칙을 고치는 데만 쓰고 공개하지 않습니다.

---

## English

**tugotl** (투고틀, “submission frame”) reformats a scholarly manuscript to the house style of a Korean academic journal listed in the **KCI** (Korea Citation Index). It is for anyone submitting to Korean humanities journals, including researchers outside Korea who do not work in Hangul (HWP), the word processor most Korean journals require.

- **Input:** HWP, HWPX, DOCX, TXT or MD. **Output:** HWP, HWPX or Word (DOCX), laid out in the journal’s own template or published specifications.
- **Rules only, no AI.** The text of your paper is never rewritten. Only citation details in footnotes and references (page units, page-range marks, title brackets) are normalised to the journal’s rules, and each can be switched off.
- **Private by design.** Everything runs in your browser from a single offline HTML file. Nothing is uploaded.
- **300 built-in journals** (288 KCI-accredited, 12 candidate) with submission links, deadlines, fees, length limits and required forms.

**Quick start:** download **[tugotl.html](https://github.com/fansenryu-cmd/tugotl/releases/latest/download/tugotl.html)** (about 30 MB) and open it in Chrome or Edge, or use it online at **https://fansenryu-cmd.github.io/tugotl/**. Pick the journal, drop your manuscript, press **적용 (Apply)**, check the preview, and press **저장 (Save)**. The interface is in Korean; the in-app help has an English section.

**What’s new in v2.9.1 (2026-12-28):** Hidden metadata in JPEG and PNG pictures is removed when anonymising, and damaged files that could freeze the browser are refused with a reason. **v2.9.0:** Batch conversion: drop up to 50 manuscripts, convert them all to one journal’s format, see what needs fixing in a table, and save everything as a ZIP. When anonymising, affiliation and English author lines are now removed when clearly recognised, and possible leftovers are flagged before saving. Uneven Word tables are padded, and roles corrected by hand survive a change of journal. **v2.8.3:** Equations and embedded objects in Word manuscripts no longer vanish silently: a “[수식]” (equation) or “[개체]” (object) marker is left in place and the count is shown, along with other notices from reading the manuscript. **v2.8.2 (2026-12-22):** Removed bank-account and mobile numbers from the journal information (see each society’s own notice); conversion is unchanged. **v2.8.1 (2026-12-21):** Fixed a long-standing errata bug: a stray control character in a regular expression meant the year after a title was never read for Western-language and loosely structured Korean entries, so same-title entries with different years were not told apart. Footnotes that match a reference title but differ in year or author now say so instead of “not in references”. **v2.8.0 (2026-12-20):** Errata checking can use a reference list exported from the companion research-card app (Seojae): citations missing from the manuscript’s reference list are looked up there, and reference entries whose year, author or title spelling differ from it are flagged — the list is read on this device only. Each build also writes `tugotl_footnote_rules.json`, the footnote rules of all 300 journals in machine-readable fields, for other apps; it is attached to the release. v2.7.3 (2026-12-16): An author line whose footnote number was hidden in white (marked with ‘*’ instead) no longer shows the number in the result; a table-of-contents box whose first cell is empty is recognised, so no second contents list is generated; red errata marks are counted on the result screen and before saving, with a new “save without red marks” option; rule-based (template-less) journals now break Korean lines by character, as Hangul does by default, so reference and abstract lines no longer stretch. v2.7.2 (2026-12-14): Fixes from a three-team source review. With author and affiliation removal on, the saved file name, the Word document title and the conversion log no longer carry the manuscript’s file name or the removed lines. Errata search links send only the item’s title, after a confirmation that says where it goes, and items without a recognisable title get no link. Crafted or damaged manuscripts (zip entries that lie about their size, unbalanced tags, absurd table grids, a long footnote referenced thousands of times, oversized PNG data) are refused instead of freezing the tab. Word export no longer risks breaking supplementary-plane characters, manuscript text that looks like the converter’s internal markers is left alone, orphaned vertically merged cells keep their text, and a conversion overtaken by a change of manuscript, journal or settings is discarded. v2.7.1 (2026-12-08): fixes from a Hangul compatibility review. When a merged cell in a Word (DOCX) table covered a whole row, the output carried an empty table row and Hangul 2022 refused to open the file; such rows are now dropped and the cells renumbered. Translucent PNG pictures, which Hangul draws with black where they are transparent, are flattened onto white when the manuscript is read, and tables shrunk to the text width now shrink in height too (not below 6 mm). The tests now check the structure of every saved HWPX table. v2.7 (2026-11-23): *Regulatory Research on Food, Drug & Cosmetic* (KFDC규제과학회지, formerly FDC 법제연구; KCI-accredited) under social science & policy — 300 journals in total. The society publishes no template, so it is laid out from its 2024 writing rules (body Sinmyeongjo 10.5 pt, footnotes 9 pt at 140%); published issues are two-column with a Korean abstract first, but the converter follows the rules. Vancouver numeric citations must be set in the manuscript. v2.6 (2026-11-17): 38 KCI-accredited journals — 20 in public administration and policy and 18 in art and design — 299 journals in total. Twenty-one use the society’s own template or sample manuscript, sanitized of real papers’ text, names, e-mail addresses and example pictures; the other seventeen are laid out from their published numbers. When a template switches from one-column front matter to a two-column body, the output now switches at the same place (Word export stays one-column), and journals without a template can set columns from their rules. Latin and other-language text in rule-based roles no longer picks up a neighbouring font when the template lists fonts in a different order for each script. Schedules for the new journals give the publication frequency only, with no deadlines; six blank forms are bundled. v2.5 (2026-11-17): three KCI-accredited journals outside Korean and English studies — *Journal of Regulation Studies*, *Korean Journal of Ceramic Studies* and *Journal of Basic Design & Art* — with two new field filters (social science & policy; art & design). v2.4.3 (2026-11-15): the result preview no longer shows the Hangul-only half-width double corner brackets (󰡔󰡕, private-use code points) as double angle brackets (《》) in body text, references and footnotes; the saved HWP and HWPX files were never affected and are unchanged. v2.4.2 (2026-11-10): the rule for numbered linguistic examples no longer turns real “(1) …” subsection headings (ones with a colon or brackets, or only one per section) into body text; *Studies in Phonetics, Phonology and Morphology*, *Discourse and Cognition* and *ESP Review* now use 바탕체 for Hangul and Hanja and Times New Roman for Latin text as their rules require; and the journal panel links the rule and guideline pages for 208 journals. v2.4.1 (2026-11-09): for the *Korean Journal of English Language and Linguistics* the Hangul and Hanja text now uses 한컴바탕 and Latin text Times New Roman as its rules require, checked against 11 published papers. v2.4 (2026-11-09): 30 KCI-accredited journals in English linguistics and English language and literature, with a new filter — 258 journals in total. Linguistics manuscripts are read better: numbered examples such as “(1) a. …” are no longer taken for section headings, and an English abstract without an ‘Abstract’ heading before the Keywords line is recognised as the abstract. v2.3 (2026-11-08) added *The Journal of Chinese Studies* (中國學報) at a user’s request ([issue #1](https://github.com/fansenryu-cmd/tugotl/issues/1)). v2.2 (2026-11-04) added 19 early childhood education and care journals and fixed section levels under Roman-numeral chapters, captions left alone at the bottom of a page, and page-based length limits. v2.1 (2026-11-01) added 18 journals in Korean-language education, classical Chinese education, broadcasting (TV drama) and Buddhist literature; v2.0 (2026-10-25) fixed the footnote separator and added Word (DOCX) export. See [CHANGELOG.md](CHANGELOG.md) and [docs/v2.0_설계.md](docs/v2.0_설계.md).

**More:** [usage guide](docs/사용안내.md#english--using-tugotl) · [journal list](docs/학회목록.md) · [development](docs/개발.md#english--development) · [changelog](CHANGELOG.md).

**License and credits.** The source code is MIT-licensed (© 2026 Yunghee Lee / 이융희). Bundled: rhwp, JSZip and pako (MIT) and cfb by SheetJS (Apache-2.0); see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Journal templates, forms and regulations belong to the societies and will be removed on request. Thanks to Edward Kim for rhwp, to the societies for publishing their rules, and to drjunoh for the original idea. IeumOffice (pblsketch, Apache-2.0) and kordoc (chrisryugj, MIT) were used for checking and reference and are not bundled. The code was written with the help of an AI coding tool (Claude, Anthropic); the converter itself uses no AI. **No warranty:** always check the journal’s current notice and the saved file before submitting.

**Feedback:** report [wrong formatting](https://github.com/fansenryu-cmd/tugotl/issues/new?template=1-format-error.yml), [request a journal](https://github.com/fansenryu-cmd/tugotl/issues/new?template=2-add-journal.yml), or [share your experience](https://github.com/fansenryu-cmd/tugotl/issues/new?template=3-feedback.yml), in Korean or English. **Issues are public: never attach your manuscript or paste its text.** If a problem can only be shown with the manuscript, e-mail Yunghee Lee (이융희) at jojanggun@naver.com; it will be used only to fix the rules and will not be published. Pull requests are welcome.
