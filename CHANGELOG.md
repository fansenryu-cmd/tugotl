# 변경 내역 · Changelog

판마다 무엇이 바뀌었는지 적습니다. 배포본은 [Releases](https://github.com/fansenryu-cmd/tugotl/releases)에 있습니다. *English summaries follow the Korean.*

**v2.9.1 (2026-12-28)** — 익명 원고 그림의 숨은 정보, 멈춤을 일으키는 원고, 가져온 학회 양식 검사.
- **익명화(imgmeta.js·convert.js)**: JPEG·PNG의 EXIF·XMP·IPTC·주석·글 청크를 뺀다. 색 프로파일과 회전 값은 남긴다. 원본 자원은 그대로 두고 사본만 바꾼다. 모르는 꼴·깨진 파일은 손대지 않는다.
- **원고 읽기(parse.js·objects.js·docxobj.js·errata.js)**: 문단 길이 상한을 모든 형식에 적용, 닫히지 않은 주석·CDATA가 많은 파일 거부, 확장자와 상관없이 HWPX 압축 검사, 그림 복사 합계 상한, 제곱 시간이 걸리던 정규식·검색 정리.
- **가져온 학회 양식(app.js)**: 바탕틀 역할 지정의 번호·이름·서식을 검사한다.
- **문의 양식**: 그 밖의 문의 양식을 더하고 빈 이슈는 막는다.
- *English:* strips hidden metadata from JPEG/PNG when anonymising, refuses inputs that could freeze the browser, validates imported template roles.

**v2.9.0 (2026-12-22)** — 일괄 변환, 익명화에 남던 저자·소속, 칸 수가 다른 Word 표.
- **일괄 변환(batch.js·app.js)**: 원고 두 편 이상을 한꺼번에 놓으면 목록이 열리고 한 번에 같은 학회 양식으로 바꾼다(50편·합계 400 MB까지). 원고마다 쪽수·매수와 ‘손볼 곳’(빠진 것·옮기지 못한 것·분량 초과·구조 문제)·‘확인할 곳’(정오표·주의)을 표로 보이고, 한 편이 실패해도 나머지는 계속한다. ‘열기’로 한 편 화면에서 역할을 고치고 돌아오면 목록에 반영. 모두 저장은 ZIP(HWP·HWPX·Word, 붉은 표시 없이도) + 결과표 CSV. 익명 원고는 파일 이름이 목록 번호이고 결과표를 묶음에 넣지 않는다.
- **변환 순서(convert.js)**: 화면에 있던 한 편 변환 순서를 떼어 한 편·일괄이 함께 쓴다(결과는 그대로).
- **저자·소속 제외(anon.js·app.js)**: 별표 없는 소속 줄은 기관·학과·직위 꼴이 뚜렷할 때만 빼고(‘대학 교육의 위기와 문학’ 같은 줄은 남긴다), 참고문헌 뒤 영문 제목부의 저자 줄도 뺀다. 제목 아래의 영문 이름처럼 확실하지 않은 줄은 남기고 알린다. 뺀 줄은 결과 위에 모두 보인다. 제목일 수 있어 남긴 줄, 앞부분·Abstract 아래의 짧은 줄, 본문·각주·표에서 규칙으로 찾은 소속·전자우편·같은 이름(두 글자 이름은 짧은 줄과 인용 첫머리만)은 결과 위에 보이고 저장 전에 묻는다. 로그에는 수만 적는다. 그림에 숨은 설명(원본 그림 파일 이름)도 뺀다.
- **Word 표(docxobj.js)**: `gridBefore`·`gridAfter`나 짧은 줄 때문에 비는 자리를 테두리 없는 빈 칸으로 채운다. 어느 줄도 쓰지 않는 오른쪽 격자 열은 뺀다.
- **저장 전 구조 점검(app.js)**: 만든 HWPX를 hwpxlint로 점검해 오류가 있으면 화면·‘과정’ 탭에 알리고 저장 전에 묻는다.
- **직접 고친 역할(app.js)**: 원고에 붙여 두어 학회를 바꿔도 남는다(‘역할 다시 인식’을 누르면 지워짐). 추가한 학회를 고치면 앞서 만든 결과는 다시 변환해야 저장된다. ‘적용’을 잇달아 누를 때 나던 오류를 고쳤다.
- 공개 전 독립 감사 두 차례 반영. 새 시험 batch_convert_test(42개)·anon_table_test(96개).
- *Batch conversion: drop several manuscripts, convert them all to one journal's format, see what needs fixing in a table, and save everything as a ZIP. Anonymising now also removes affiliation lines without an asterisk and English author lines after the references, and warns before saving about names or affiliations left behind; uneven Word tables are padded with borderless cells; structural problems are reported before saving.*

**v2.8.3 (2026-12-22)** — Word 원고의 수식·개체 유실 알림.
- **수식·개체(parse.js)**: `m:oMath`·`m:oMathPara`·`w:object`를 세어 `objectsLost`와 경고에 넣고 그 자리에 ‘[수식]’·‘[개체]’ 표시를 남긴다(본문·표 칸·각주·미주). 변경 추적으로 지운 수식은 세지 않는다. 수식만 있는 문단은 본문으로 본다(structure.js).
- **경고 표시(app.js)**: 원고를 읽으며 만든 경고(`parsed.warnings`)가 화면 어디에도 나오지 않던 것을 원고 구조 칸 위·‘과정’ 탭·변환 로그에 보이고, 옮기지 못한 것이 있으면 결과 위와 상태 줄에도 알린다.
- 새 시험 word_loss_test(15개).
- *Equations and embedded objects in Word files are now marked in place and reported; notices from reading a manuscript are shown.*

**v2.8.2 (2026-12-22)** — 학회 정보의 개인 연락처 제거(변환 기능은 그대로).
- 학회 데이터와 메일 요지 문서, 저장소에 둔 옛 배포본(release/)의 입금 계좌 2건·휴대전화 번호 4건을 ‘학회 공지 참조’로 바꿨다.
- 새 검사 tools/pii_check.mjs: 저장소 글 파일과 빌드 결과물에 계좌·휴대전화 번호 꼴이 있으면 빌드를 멈춘다(값은 찍지 않고 파일·줄만).
- *Removed bank-account and mobile numbers from journal data; the build now fails if such patterns appear.*

**v2.8.1 (2026-12-21)** — 정오표 연도 읽기 결함.
- **제목 뒤 연도(errata.js keyOf)**: `yearAfter` 정규식의 `\b` 두 개가 백스페이스 글자(U+0008)로 들어가 있어 v1.2부터 한 번도 맞지 않았다. 구조로 읽히는 국문 서지(parseCitation)는 연도를 따로 읽어 괜찮았지만, 서양 서지와 구조가 안 잡힌 낫표 서지는 연도가 비어 동명 문헌 구분·서재 기록 연도 대조가 꺼져 있었다.
- **같은 제목·다른 연도 알림**: 각주가 참고문헌의 같은 제목(유사도 0.9 이상) 항목과 연도·저자만 어긋나 짝을 못 찾으면 “참고문헌의 같은 제목 항목과 연도 다름(참고문헌 YYYY)” 또는 “저자 다름”.
- 서재가 12-21부터 서양 제목을 낫표 없이 내보내는 꼴(`Raymond Williams, Marxism and Literature, …, 1977.`·논문은 “ ”) 확인. seojae_link_test 31개. 실제 원고 10편×5곳 비교에서 판정이 바뀐 곳 1곳(각주 2023 ↔ 참고문헌 2022).

**v2.8.0 (2026-12-20)** — 서재(연구 카드·각주 문장 앱)와 연계.
- **서재 문헌 목록으로 정오표 대조(errata.js·app.js)**: `parseLibrary`가 서재의 `{"format":"seojae-references","version":1,"items":[{"text":"…"}]}`(또는 글·{text} 배열)를 읽는다 — 5 MB·5,000건 상한, 8자 미만·제어 문자 정리, 다른 형식은 거부. `buildErrata(blocks, journal, { library })`: 원고 참고문헌에 없는 인용이 서재 기록에 있으면 “참고문헌에 없음 — 서재 기록에 있음(참고문헌에 넣을 항목): …”, 참고문헌 항목이 서재 기록과 연도·저자가 어긋나면 “서재 기록과 연도 다름(서재 2021)”, 제목 글자만 다르면(부제를 뺀 꼴은 빼고) “제목 글자가 서재 기록과 다름”. 정오표 탭에 ‘서재 문헌 목록 — 불러오기·지우기’(이 기기 안에서만, 저장하지 않음), 목록을 바꾸면 다시 적용 표시, 적용 경쟁 키에 목록 포함.
- **각주 규칙 내보내기(tools/footnote_rules.mjs·build.mjs)**: 빌드 때 `dist/tugotl_footnote_rules.json` — 학회마다 pageUnit(학회 데이터 그대로)·pageUnitResolved(keep이면 각주 예시에서 읽은 단위, 못 읽으면 null)·쪽수 범위 기호 세 가지·marks.paper/book(설명 글의 맨 앞이나 예시에서 찾은 실제 낫표 쌍, 한양 반각 겹낫표는 hangulPua)·원래 설명 글·예시·규칙. journals.js의 marks는 사람이 읽는 설명 글이라 첫 글자가 낫표가 아닌 학회가 많다(300곳 중 실제 낫표로 시작하는 곳 약 130곳).
- 새 시험 seojae_link_test(23개).

**v2.7.3 (2026-12-16)** — 실제 투고 원고를 한국언어문화로 바꿔 본 결과에서 나온 결함(학회 8곳 공통).
- **저자 각주 표지(parse.js·engine.js)**: 원고가 저자 줄 맨 앞 각주 컨트롤 자리를 흰 글자(#FFFFFF)로 칠해 본문 번호 ‘1)’을 숨기고 ‘*’로 표시한 경우, 결과는 문단 전체가 한 글자 모양이 되어 ‘1)홍길동*’로 보였다. 각주 컨트롤이 든 런의 글자색을 읽어 숨김을 표시하고(hidden), 결과에서도 컨트롤만 흰 글자 런에 담는다. 바탕틀 예시색을 검정으로 바꾸는 규칙과 따로 처리하고, 바탕틀 글자를 검정으로 바꾼 변형을 다시 흰 글자로 만들 수 있게 변형 표에서도 찾는다.
- **목차 중복(objects.js)**: 목차 표 판정을 표의 ‘첫 칸 첫 문단’ 대신 ‘글이 있는 첫 칸의 첫 문단’으로. 첫 칸이 빈 3×3 상자 가운데에 ‘＜목    차＞’를 둔 원고에서 표도 남고 목차도 또 만들어지던 것(원고 6편 중 5편).
- **정오표 붉은 표시(app.js·engine.js)**: 결과에 붉은 글자 수(참고문헌·각주)를 stats.red로 내고, 결과 화면 위에 “붉은 글자 N곳 — 정오표 표시가 저장 파일에도 남습니다. 투고 전 검정으로”와 ‘붉은 표시 없이 저장’ 단추, 저장 ▾ 메뉴에 ‘붉은 표시 없이 저장(HWP)·Word(DOCX)로’. 붉은 글자가 있는 결과를 처음 저장할 때 한 번 확인을 묻고, 저장 알림에 포함 여부를 적는다. 붉은 표시 없는 사본은 같은 입력에서 표시만 빼고 다시 만든다.
- **줄 나눔(engine.js)**: 바탕틀 없는 규정형·일반 양식은 빈 문서의 문단 모양(한글 단위 ‘어절’, breakNonLatinWord="BREAK_WORD")을 써서 참고문헌·영문초록 줄의 글자 사이가 크게 벌어졌다. 한글 새 문서 기본(한글 단위 ‘글자’, KEEP_WORD)으로 맞추고 영문(단어 단위)은 그대로. 학회 서식이 breakHangul: 'word'를 주면 어절. 바탕틀 학회는 바탕틀 값을 따른다. 한글 2024로 PDF를 떠서 벌어짐이 없어진 것을 확인.
- **영문초록 서지 줄 굵은 기울임**: 결과에도 굵은 기울임이 남아 있음을 한글 2024 PDF로 확인 — 한글이 같은 모양의 이웃 런을 한 런으로 합쳐 저장해 convert.mjs가 런 단위 대조에서 ‘강조 유실’로 잘못 센 것. 같은 강조의 산출 런 안에 들어 있으면 보존으로 치도록 대조를 고침.
- 새 시험 v273_test(16개)와 로컬 전용 manuscript_regress(원고 9편 × 학회 8곳, 256개 — 원고는 저장소에 넣지 않음).

**v2.7.2 (2026-12-14)** — 세 팀 소스 검수(Opus·Gemini·GPT) 반영: 익명화 누락, 입력 방어, 결과 손상, 정오표 검색 링크, 적용 경쟁, 빌드 안전장치.
- **심사용 익명화(app.js·hwpx2docx.js)**: 저자·소속 제외를 켜면 기본 저장 이름은 `심사용원고_학회.hwp`, Word 문서 속성 제목은 비움, 변환 로그에는 원고 파일 이름과 뺀 문단의 글(앞 14자) 대신 뺀 문단 수만. 각주·감사의 글·그림 속 이름과 원고 파일 자체의 문서 정보는 직접 확인하라는 안내를 로그·도움말에.
- **입력 방어(parse.js·pngflat.js·docxobj.js·structure.js)**: zip 항목은 중앙 디렉터리의 선언 크기 대신 실제로 풀린 바이트를 세며 읽고(항목 상한, 원고 전체 320 MB, 그림 합계 256 MB) HWPX는 그림(BinData)까지 셈. DOCX 그림은 정규화한 파일 경로마다 한 번만 풂(‘../media/…’ 경로도 읽음). PNG 합성은 IDAT를 정확한 길이까지만 풀고 IHDR 길이·폭/높이 0·짧은 tRNS·필터 번호를 검사. DOCX 전처리 정규식이 짝 없는 `<`에서 제곱 시간이 걸리던 것과 닫는 태그 없는 요소 반복을 막음(훑은 태그 수 상한). Word 표 격자 값(gridBefore·gridSpan·gridCol·trHeight·tcW)을 정수·상한으로 읽고 칸 속 표 깊이 8까지, 백분율 너비는 twip으로 읽지 않음. 텍스트 원고의 같은 각주 반복 참조는 정의를 한 번만 읽고 펼친 글 합계 1,200만 자 상한, 각주 표지 이름 64자. 쪽수 치환의 강조 위치 맞추기가 긴 숫자열에서 제곱 메모리를 쓰지 않음.
- **결과 손상(hwpx2docx.js·engine.js·objects.js·docxobj.js·xmlchar.js)**: Word 저장의 XML을 바이트로 넣어 JSZip 16K 경계에서 보조평면 글자의 대리 쌍이 갈리지 않게. 원고 글에 `@KEEP0@`·`@@COLPR@@` 같은 글자가 있으면 바뀌거나 2단 학회 변환이 멈추던 것 — 단 정의 자리는 글에 나올 수 없는 태그 꼴, 문단 모양 번호는 태그 안에서만 바꿈. 표 안 글의 `paraPrIDRef="3"` 같은 XML 예시도 그대로. 위 칸 없는(또는 열·너비가 어긋난) 세로 합치기 이어진 칸은 버리지 않고 새 칸으로, 기호 글자·미주만 든 이어진 칸 내용도 위 칸으로, 뺀 줄의 지정 높이는 남은 줄로. 범위 밖 문자 참조(`&#x110000;`)는 원고 전체를 멈추지 않고 U+FFFD로, XML 금지 글자(제어 문자·U+FFFE/FFFF·짝 없는 대리 문자)는 본문·각주·칸·문서 속성에서 뺌.
- **정오표 검색 링크(errata.js·app.js)**: 검색어는 그 항목의 제목만(각주 원문 80자를 보내지 않음), 제목을 못 뽑으면 링크 없음. 누르기 전에 “이 검색어가 ○○로 갑니다” 확인, `rel="noopener noreferrer"`. 앱·소개 페이지·README·사용 안내의 ‘전송 없음’ 문구에 검색 링크 예외를 적음.
- **적용 경쟁(app.js)**: 작업 번호로 적용 중에 원고·학회·설정·역할이 바뀌면 늦게 끝난 결과를 버림, 원고를 읽는 사이 다른 원고를 올려도 먼저 읽던 결과는 버림. 저장 이름은 결과를 만든 입력으로.
- **빌드 안전장치(build.mjs·mail_schedule.mjs)**: 인라인 `<script>`에 넣기 전 `</script`·`<!--`를 JS에서 같은 뜻의 꼴로 바꾸고 바꾼 뒤 문법 검사(TUGOTL_IMG 포함), 바탕틀·서식 파일 이름 속성 이스케이프, `투고틀.sha256`에 `tugotl.html` 줄도. 학회 메일 마감 쓰기에서 호수·비고의 제어 문자와 `< >`를 지움.
- 새 시험 hardening_test(29개). verify_matrix 300/300(구조 오류·경고 0), pipeline 46건 구조 오류 0, hwpx_lint 33/33, example_rule 74/74, fixture_roles 900/900, preview_brackets 111/111, fidelity 3건.

**v2.7.1 (2026-12-08)** — 한글 호환 점검에서 나온 결함 3건 고침과 결과 구조 점검기.
- **(치명) 한글 2022에서 안 열리던 결과**: Word(DOCX) 원고의 표에서 위 칸을 세로로 합쳐 한 줄이 통째로 덮이면 칸 없는 `<hp:tr>`이 결과에 들어가 한글 2022가 파일 전체를 열지 못했음. 이제 그런 줄은 빼고 남은 칸의 줄 주소·세로 합치기를 다시 셈(docxobj.js).
- **반투명 PNG**: 한글은 투명도가 있는 PNG의 투명한 곳을 검게 그림. 원고를 읽을 때(HWP·HWPX·DOCX) PNG를 흰 바탕과 합성해 불투명하게 바꿈 — 팔레트+tRNS, 회색·RGB의 알파(8·16비트), tRNS 색 키. 비월 PNG·4천만 화소 넘는 그림은 그대로 둠(pngflat.js).
- **줄인 표의 높이**: 넓은 표를 판면에 맞춰 줄일 때 너비만 줄던 것을 높이(표·칸)도 같은 비율로 줄임, 칸 높이는 6 mm 아래로 줄이지 않음. 글이 넘치는 칸은 내용에 맞춰 늘어남(objects.js).
- **결과 구조 점검기(hwpxlint.js)**: 칸 없는 줄, rowCnt와 실제 줄 수 불일치, 칸 주소·합치기가 표 밖으로 나가거나 겹치는 것, 칸이 비는 자리를 오류로, 판면보다 넓은 표·칸보다 넓은 표 속 표·6 mm 미만 칸을 경고로 잡음. verify_matrix·pipeline_test에 붙이고 새 시험 hwpx_lint_test(33개)를 둠.
- verify_matrix 300/300 통과(구조 오류·경고 0), pipeline 46건 구조 오류 0, hwpx_lint 33/33, example_rule 74/74, fixture_roles 900/900, preview_brackets 111/111, fidelity 3건.

**v2.7 (2026-11-23)** — 『KFDC규제과학회지』 추가(299곳 → 300곳).
- **새 학회(분야 ‘사회과학·정책’)**: 『KFDC규제과학회지』((사)한국에프디시규제과학회, 옛 이름 『FDC 법제연구』, KCI 등재 — KCI 포털 학술지 정보로 확인). 의약품·화장품·의료기기·건강기능식품 규제과학.
- **규정 수치형**: 공개된 투고 양식(hwp/hwpx/docx)이 없어 바탕틀 없이 집필규정(2024.7.1 개정)의 본문 신명조 10.5, 각주 신명조 9·줄간격 140만 일반 양식(A4, 여백 30 mm)에 덮어씀. 용지·여백·본문 줄간격·제목 크기는 규정에 없어 짐작하지 않음.
- **규정이 둘**: 국문 집필규정(2024.7.1)과 영문 옛 판(2015.11.5)이 다른 곳(초록 언어, 참고문헌 꼴, 이메일 투고)은 notes에 둘 다 적고 국문 최신판을 따름.
- **게재본과 다른 곳**: 게재 논문(2019·2024)은 A4 2단, 첫 쪽에 국문 초록·주요어, 끝에 영문 Abstract — 변환기는 규정대로 표지 다음 영문초록, 1단. 게재본 실측값은 notes에 참고로만.
- **번호 인용(Vancouver)**: 본문 위첨자 1)과 인용 순서 참고문헌 번호, 각주 번호 a), b), c)는 원고에서 직접 맞춰야 함. 저작권양도동의서는 규정 PDF 안에만 있어 내장하지 않음. 일정은 발간 횟수·발간월(6월 30일, 12월 31일)만.

**v2.6 (2026-11-17)** — 행정·정책 20곳, 미술·디자인 18곳 추가(261곳 → 299곳), 바탕틀의 단 바꿈 재현과 언어별 글꼴 번호.
- **행정·정책 20곳(분야 ‘사회과학·정책’, 모두 KCI 등재)**: 『한국행정학보』(한국행정학회), 『한국정책학회보』(한국정책학회), 『한국조직학회보』(한국조직학회), 『도시행정학보』(한국도시행정학회), 『한국지방자치연구』(대한지방자치학회), 『한국거버넌스학회보』, 『한국비교정부학보』, 『한국자치행정학보』, 『한국지방재정논집』, 『한국공안행정학회보』, 『정책분석평가학회보』, 『지방행정연구』(한국지방행정연구원), 『한국지방자치학회보』, 『한국공공관리학보』, 『정부학연구』(고려대학교 정부학연구소), 『한국행정연구』(한국행정연구원), 『한국인사행정학회보』, 『지방정부연구』, 『한국정책과학학회보』, 『현대사회와 행정』. 공식 양식 HWP가 공개된 5곳(한국행정학보·한국정책학회보·한국조직학회보·도시행정학보·한국지방자치연구)은 견본화한 바탕틀, 15곳은 규정 수치(format). 규정에 없는 역할 크기·정렬만 KCI 게재 논문 실측으로 채운 곳은 학회 정보의 참고(notes)에 [견본]으로 표시(논문 원문은 저장소에 넣지 않음).
- **미술·디자인 18곳(분야 ‘미술·디자인’, 모두 KCI 등재)**: 『디자인학연구』(한국디자인학회), 『디자인융복합연구』, 『브랜드디자인학연구』, 『산업디자인학연구』(한국인더스트리얼디자인학회), 『상품문화디자인학연구』, 『일러스트레이션 포럼』, 『조형디자인연구』(한국조형디자인협회), 『조형미디어학』(한국일러스아트학회), 『커뮤니케이션디자인학연구』, 『한국가구학회지』, 『한국공간디자인학회논문집』, 『한국과학예술포럼』, 『한국디자인문화학회지』, 『한국색채학회논문집』, 『한국실내디자인학회논문집』, 『한국화예디자인학 연구』, 『Design Research』(한국디자인리서치학회), 『Journal of Integrated Design Research』(인제대학교 디자인연구소). 16곳은 학회 양식·샘플 HWP를 견본화한 바탕틀 — 실제 논문 글·실명·메일은 견본 문구로, 예시 그림(작품·화면 사진)은 회색 ‘그림’ 자리표로 바꾸고, 메모·하이퍼링크 필드(작성자 계정 이름, 예시 주소)도 지움. 『산업디자인학연구』(공식 양식이 Word뿐)와 『한국디자인문화학회지』(양식 없음)는 규정 수치.
- **바탕틀의 단 바꿈 재현(엔진)**: 바탕틀이 앞부분 1단·본문 2단처럼 단 정의를 바꾸면 결과에도 같은 묶음 경계(앞부분·목차·초록·본문·참고문헌)에서 바꿈. 예전에는 첫 문단의 단 정의 하나로 문서 전체를 짜, 앞 1단·본문 2단 양식은 전부 1단, 첫 문단부터 2단인 양식은 제목까지 2단이 됐음. 새 디자인 학회 10곳(색채·실내디자인·일러스트레이션 포럼·조형미디어학·상품문화디자인·과학예술포럼·디자인리서치·커뮤니케이션디자인·브랜드디자인·공간디자인)이 양식대로 2단으로 나옴. 바탕틀 없는 규정 서식은 `format.columns`(단 수·간격 mm·시작 묶음·구분선)로 단을 정함 — 『한국디자인문화학회지』는 규정대로 목차부터 2단(간격 10 mm).
- **언어별 글꼴 번호(엔진)**: 규정 서식 역할의 글꼴을 언어(한글·영문·한자 …)마다 그 목록의 번호로 넣음. 바탕틀의 언어별 글꼴 목록 순서가 다르면 영문 글자가 이웃 글꼴(예: 영문초록이 HY중고딕)로 나오던 결함을 고침(도시행정학보·한국지방자치연구 초안에서 발견). 한글·영문 글꼴을 따로 쓰는 『영어학』·『음성음운형태론연구』·『담화와 인지』·『ESP Review』는 고친 뒤에도 영문이 Times New Roman임을 다시 확인.
- **작은 엔진 고침 두 가지**: 여러 구역 바탕틀에서 첫 문단의 표(표지 표)가 빈 채로 결과 맨 앞에 남던 것을 고침(둘째 구역부터의 컨트롤을 첫 구역 번호로 지우려다 멈추던 탓 — 상품문화디자인학연구·디자인리서치에서 발견). journals.js `labels`로 정한 표지 문구는 24자까지 씀(‘참고문헌 (References)’처럼 두 언어 표지, 예전 16자).
- **일정은 발간 횟수만**: 새 38곳은 발간 횟수·발간월만 넣고 투고 마감 날짜는 넣지 않음(호마다 학회 공지 확인). 공개 자료에서 발간 횟수를 찾지 못한 4곳(한국정책학회보·한국조직학회보·도시행정학보·한국색채학회논문집)은 비워 둠.
- **서식 내장(빈 양식)**: 한국색채학회 논문투고 신청서, 한국디자인리서치학회 연구윤리 준수 서약서, 한국가구학회 논문투고 신청서·저작재산권 양도 확인서, 한국디자인문화학회 연구윤리규정 서약서·저작물이용동의서, 한국조형디자인협회 이의신청서.
- **남은 한계**: 『디자인융복합연구』 1쪽 목차의 2단은 재현하지 않음(본문은 1단), 『브랜드디자인학연구』는 2쪽 첫머리가 아니라 목차부터 2단, 『한국실내디자인학회논문집』·『한국공간디자인학회논문집』 등의 머리 표(표지 표)는 다시 만들지 않음, Word(DOCX) 저장은 1단.
- verify_matrix 299/299 통과, pipeline 46건, example_rule 74/74, fixture_roles 897/897, preview_brackets 5127/5127(학회 299곳 전부). 새 38곳은 원고 8편(개인 원고 5·지어낸 원고 3)으로 304건 변환해 모두 다시 열림.

**v2.5 (2026-11-17)** — 사회과학·미술디자인 학회 3곳 추가(258곳 → 261곳).
- **새 학회(분야 ‘사회과학·정책’·‘미술·디자인’ 신설)**: 『규제연구』(한국규제학회, KCI 등재), 『한국도자학연구』(한국도자학회, KCI 등재), 『기초조형학연구』(한국기초조형학회, KCI 등재). 학회 공식 규정·양식만으로 수집.
- **『기초조형학연구』**: 학회 누리집의 논문 샘플(Thesis_sample(2024_07).hwp)을 견본화해 바탕틀로 씀 — 견본화 뒤 남은 안내 메모 문단(빨간·회색 안내, 끝의 도판목록 안내)을 지우고 절·항 제목 번호를 되살림. APA 7판 내주(각주 지양), 참고문헌 ‘References’·쪽 범위 –(en dash), 본문 왼쪽 여백 101.8pt 판면. 학술지논문 수정보고서 내장, 참고문헌 증빙자료 제출 가이드(2026년 9월부터 필수)는 예시 그림에 개인 실명이 있어 내장하지 않고 학회 누리집 링크만, 논문 작성 가이드라인(2023.2.28) 원본은 docs/첨부. 1·2쪽(제목·차례·요약·Abstract)은 양식에서 표 안이라 규정·양식 수치로만 맞춤. 양식과 웹 규정이 다른 곳(여백, 자간, 빈 줄, 참고문헌 글꼴)은 양식을 따름.
- **『규제연구』**: 공식 양식 HWP가 없어 바탕틀 없이 규정 수치(A4, 글자 11, 줄간 200)만 덮어씀(여백·글꼴은 일반 양식). 본문 저자(연도) 인용 체계. 게재 논문의 APA식 표기·장절 번호가 규정 예시와 다른 점은 학회 정보의 참고(notes)에 적음.
- **『한국도자학연구』**: 공식 양식은 회원 로그인 뒤에만 받을 수 있어 바탕틀 없이 논문투고규정 7 ‘글자모양과 문단모양’ 표(2026.4.29 시행) 값으로 서식을 만듦(200×277 mm, 휴먼명조·휴먼고딕, 장평 95). 규정에 없는 머리말·꼬리말 거리는 지어내지 않고 일반 양식 값을 씀. 본문 들여쓰기는 규정 문구 ‘3. 75cm’가 해석되지 않아 게재 논문 실측 ≈9pt.
- verify_matrix 261/261 통과.

**v2.4.3 (2026-11-15)** — 결과 미리보기에서 반각 겹낫표가 겹화살괄호로 보이던 결함 고침.
- **미리보기 겹낫표**: 원고의 한글 전용 반각 겹낫표 󰡔󰡕(U+F0854·U+F0855, 사설 영역)가 결과 미리보기에서 겹화살괄호 《》로 그려지던 것을 『』로 바로잡음(본문·참고문헌·각주, 학회·글꼴·브라우저와 무관). rhwp 0.8.7이 쪽을 그릴 때 사설 영역 글자를 바꾸는 표에서 두 글자를 《》에 잘못 잇는 탓으로, 새 `src/preview.js`가 같은 쪽의 렌더 트리에서 원래 글자가 반각 겹낫표인 자리만 찾아 미리보기 SVG의 그 글자만 바꿈. 원고에 원래 있던 《》, 글자 자리·쪽 나눔은 그대로이고, 자리를 맞추지 못한 줄은 손대지 않음. 바탕틀 미리보기에도 같게 적용.
- **저장 파일은 그대로**: 저장한 HWP·HWPX에는 원래도 반각 겹낫표가 그대로 들어 있었고(한글에서 열면 정상), 이번 수정도 저장 경로는 건드리지 않음.
- **시험 보강**: `tools/preview_brackets_test.mjs` 추가 — 지어낸 원고(본문·참고문헌·각주에 반각 겹낫표, 비교용 《》)를 학회 서식으로 변환해 미리보기에 반각 겹낫표 자리의 《》가 남지 않는지, 원래 《》는 그대로인지, 바뀐 것이 그 글자뿐인지, 저장한 HWP·HWPX의 반각 겹낫표가 그대로인지 봄. 기본 6곳, 258곳 전부(`--journals`)도 통과.

**v2.4.2 (2026-11-10)** — 예문 번호 규칙 바로잡기, 한글 글꼴 따로 3곳, 규정 주소 링크.
- **예문 번호 규칙 고침**: v2.4에서 넣은 규칙이 진짜 ‘(n)’ 항 제목을 본문으로 내리던 세 경우를 막음 — 긴 ‘(2)’ 제목이 본문으로 잡혀 (1)·(3)이 건너뛴 번호로 보이던 것, 절마다 하나씩인 ‘(1)’·‘(2)’, ‘(1) AI: 개념과 쓰임’·‘(2) [갈래 1] 얼개 짜기’처럼 쌍점·대괄호가 든 제목. 한편 ‘(2) John left.’처럼 표시 없이 문장만 있는 영문 예문도 예문 꼴 줄이 둘 이상이면 본문으로 둠. 판정은 줄 모양, 장·절을 넘어 이어지는 번호, 한 절 안의 예문 줄 수 세 가지로 함.
- **한글·영문 글꼴 따로 3곳**: 음성음운형태론연구·담화와 인지·ESP Review — 규정대로 한글·한자는 바탕체, 영문은 Times New Roman(v2.4.1의 `format.fontHangul`).
- **규정 원문·안내 주소**: 학회 정보의 출처 가운데 주소가 든 것은 설명이 붙어 있어도 주소를 링크로 보여 줌(47곳 → 208곳).
- **시험 보강**: 지어낸 원고 3편(예문이 있는 국문·영문 언어학 논문, ‘(1)·(2)’ 항 제목을 쓰는 교육학 논문)과 기대 판정을 `tests/fixtures/`에 두고, 전수 시험표(`tools/verify_matrix.mjs`)가 258곳 × 8편으로 돌며 기대 판정도 함께 봄. `tools/example_rule_test.mjs`(줄 꼴 74가지)·`tools/fixture_roles_test.mjs`(774가지) 추가.

**v2.4.1 (2026-11-09)** — 한국영어학회(영어학) 집중 점검.
- **한글·영문 글꼴 따로**: 규정 서식에 한글 글꼴을 따로 적는 `format.fontHangul`을 더함. 『영어학』은 규정대로 한글·한자는 한컴바탕, 영문은 Times New Roman(HWP·HWPX·Word 모두).
- **재현 점검**: 『영어학』 게재 논문 11편(국문 7·영문 4)을 한국영어학회 양식으로 변환해 표 57개·그림 97개·각주를 원고와 대조(모두 일치). 기록은 [docs/audit/journal_expansion_2026-11-09.md](docs/audit/journal_expansion_2026-11-09.md).

**v2.4 (2026-11-09)** — 영어학·영어영문학 30곳 추가(228곳 → 258곳), 언어학 원고 인식.
- **새 학회(분야 ‘영어학·영어영문학’ 신설)**: 영어학(한국영어학회), 영어학연구(한국영어학학회), 현대문법연구, 생성문법연구, 언어과학, 언어과학연구, 언어연구(한국현대언어학회), 언어학(대한언어학회), 언어(한국언어학회), 음성음운형태론연구, 언어와 정보, 형태론, 영어영문학(한국영어영문학회), 신영어영문학, 새한영어영문학, 영어영문학21, 영어영문학연구(대한영어영문학회·한국중앙영어영문학회), 영어영문학(미래영어영문학회), 현대영어영문학, 영미어문학, 현대영미어문학, 융합영어영문학, 언어학(사단법인 한국언어학회), 담화와 인지, 응용언어학, Journal of Pan-Pacific Association of Applied Linguistics, 언어연구(Linguistic Research, 경희대), ESP Review, 언어와 정보 사회. 학회 공식 규정·양식만으로 수집하고(바탕틀 21곳), Sonnet·Haiku가 따로 원문과 대조한 뒤 지적을 반영.
- **예문 번호**: 언어학 논문의 ‘(1) a. …’·‘(3) A: …’ 같은 예문 줄을 ‘(n)’ 항 제목으로 잡던 것을 고침(예문 꼴이거나, 번호가 장·절을 넘어 1부터 다시 시작하지 않고 이어지면 본문).
- **제목 없는 영문 초록**: 제목·저자 다음 ‘Abstract’ 제목 없이 영문 초록과 Keywords 줄이 오는 원고에서 초록을 본문으로 잡던 것을 고침(국문 ‘주제어 줄 앞 초록’과 같은 규칙).
- **재현 점검**: KCI 원문 논문 5편을 OCR로 옮긴 원고를 새 30곳 양식으로 변환(150회)해 본문·각주·표(칸 글·칸 합치기)·그림(같은 파일)을 대조. 기록은 [docs/audit/journal_expansion_2026-11-09.md](docs/audit/journal_expansion_2026-11-09.md).

**v2.3 (2026-11-08)** — 중국학보 추가(이슈 #1 요청, 227곳 → 228곳).
- **새 학회**: 『中國學報』(중국학보, 한국중국학회, KCI 등재) — 사용자 요청([이슈 #1](https://github.com/fansenryu-cmd/tugotl/issues/1))으로 넣은 국어국문 밖(중국 어문사철) 첫 학회. JAMS 제118집 공지 첨부 ‘투고 및 작성 규정(106집부터)’·‘투고논문 작성 샘플’을 따름. 샘플 HWP를 견본화해 바탕틀로 쓰고(목차 ‘目 次’, 참고문헌 ‘參考文獻’, 국문초록·Abstract는 논문 끝), 각주 쪽수는 p./pp. 붙여 쓰기와 ～(pp.11～22). 저작권 이양 동의서 내장. 분야 거르기는 ‘비교·세계문학’.
- 작성규정 표와 샘플 양식이 다른 곳(글꼴, 인용문 크기·여백, 본문 들여쓰기, 범위 기호)은 샘플 양식을 따르고 학회 정보의 참고(notes)에 둘 다 적음.

**v2.2 (2026-11-04)** — 유아교육·보육 학회 19곳 추가(208곳 → 227곳), 재현 점검으로 찾은 고침.
- **새 학회**: 유아교육연구, International Journal of Early Childhood Education, 유아교육학논집, 열린유아교육연구, 미래유아교육학회지, 생태유아교육연구, 구성주의유아교육연구, 영유아교육과정연구, 영유아교육·보육연구, 영유아교육: 이론과 실천, 한국유아교육연구, 유아특수교육연구, 육아지원연구, 아동교육, 어린이미디어연구, 유아교육·보육복지연구, 육아정책연구, 한국영유아보육학, 한국보육지원학회지. 분야 거르기 ‘유아교육·보육’ 신설(어린이문학교육연구 포함 20곳).
- **장·절 단계**: ‘Ⅰ.’ 장 아래 ‘1.’ 절을 쓰는 원고에서 ‘1.’을 장으로 잡던 것을 고침(Ⅰ.→장, 1.→절, 1)→항, (1)→목). ‘그림 2를 통해 …’ 같은 본문 문장을 그림 제목으로 잡지 않음.
- **표·그림 제목 쪽 나눔**: 표 위 제목(‘N=625’ 같은 짧은 줄 포함)과 그림 아래 제목을 ‘다음 문단과 함께’로 묶어 제목만 쪽 끝에 남지 않게 함.
- **분량 한도**: 학회 단위대로 비교(매·쪽·자·단어). 전에는 ‘25쪽 이내’도 ‘25매’로 보였음. 국문초록이 없는 학술지는 체크리스트에서 국문초록을 묻지 않음.
- **재현 점검**: KCI 원문 논문 5편(유아교육연구·육아지원연구·생태유아교육연구)을 OCR로 옮긴 원고를 19곳 양식으로 변환해 본문·각주·표(칸 글·칸 합치기)·그림(같은 파일)을 대조. 기록은 [docs/audit/journal_expansion_2026-11-04.md](docs/audit/journal_expansion_2026-11-04.md).

**v2.1 (2026-11-01)** — 학회 18곳 추가(190곳 → 208곳).
- **국어교육 11곳**: 국어교육, 국어교육연구(국어교육학회·서울대), 국어교육학연구, 새국어교육, 한국초등국어교육, 독서연구, 작문연구, 문법 교육, 우리말교육현장연구, 리터러시 연구. **한문교육 2곳**: 漢文敎育論集, 한자한문응용연구.
- **드라마(방송) 4곳**: 한국방송학보, 방송과 커뮤니케이션, 방송문화연구, 미디어, 젠더 & 문화 — TV 드라마 연구가 실리는 학술지. **불교문예연구** 1곳.
- 분야 거르기 이름을 ‘국어·문학교육·아동문학’, ‘대중문화·영상·드라마’로 넓힘. 문예창작·대중서사·애니메이션·만화·웹툰·드라마 전문지는 이미 모두 들어 있음을 KCI 분류 목록과 맞대어 확인.
- 학회 공식 규정만으로 수집하고 Sonnet·Haiku가 따로 원문과 대조한 뒤 엇갈린 항목은 원문을 다시 확인해 반영. 기록은 [docs/audit/journal_expansion_2026-11-01.md](docs/audit/journal_expansion_2026-11-01.md).

**v2.0 (2026-10-25)** — 각주 구분선 바로잡기, Word(DOCX) 저장, 학회별 구분선 규정.
- **각주 구분선**: 바탕틀 없이 만드는 156곳에서 본문과 각주 사이 선이 빠지던 문제와, 모든 산출물에서 구분선이 단 너비로 늘어나고 선 위 여백이 사라지던 문제(rhwp의 HWP 각주 모양 레코드 저장 배치)를 고침. 190곳 전수 확인, 한글 2024로 그려 확인.
- **학회별 구분선**: 학회 양식 HWP에서 읽은 길이·굵기·색(단 너비 전체 4곳, 로컬리티 인문학 회색 1/3, 한국학 4.5 cm).
- **Word(DOCX)로 저장**: 한글 산출물과 같은 서식의 Word 문서. Word 16으로 190곳 전수 열기·각주 수 확인, 이음 오피스 렌더러로 교차 확인.
- **안내 문서 정리**: README는 한국어 핵심 안내 뒤에 영어 안내를 두는 짧은 문서로 바꾸고, 자세한 내용은 [docs/사용안내.md](docs/사용안내.md)·[docs/학회목록.md](docs/학회목록.md)·[docs/개발.md](docs/개발.md)·이 파일로 옮김.
- **검토한 외부 도구**: 이음 오피스(IeumOffice, Apache-2.0)는 Word 산출물 교차 확인에 썼고, kordoc(MIT)은 수정 대조표·심사용 익명 파일 같은 다음 기능의 참고로 검토. 자세한 내용은 [docs/v2.0_설계.md](docs/v2.0_설계.md).

**v1.4 (2026-10-21)** — 학회 108곳 추가(82곳 → 190곳), 분야 거르기, 표·그림, 휴대폰, 화면 그림, 한영 안내, 감사 반영.
- **학회 확장**: KCI 문학·고전문학·한문학·구비민속·문화연구·대중문화·영상·문화콘텐츠·한국학 분야 등재지·등재후보지 108곳 추가(등재 179 · 등재후보 11). 학회 공식 규정만으로 수집하고, Sonnet 5.5·Haiku 5.5 에이전트가 108곳 전부를 원문과 따로 대조한 뒤 엇갈린 항목은 원문을 다시 확인해 반영. 기록은 [docs/audit/journal_expansion_2026-10-20.md](docs/audit/journal_expansion_2026-10-20.md).
- **표·그림**: 한글·Word 원고의 표·그림을 옮김(칸 안·캡션 각주 포함). 목차를 표로 짠 원고는 목차를 다시 만들지 않음.
- **휴대폰**: 서랍형 메뉴·아래쪽 버튼 막대·구조/결과 전환, 홈 화면 설치·오프라인.
- **화면 그림 6종**과 **한영 안내**(README·소개 페이지·앱 도움말 영어 절, 영문 주소 tugotl.html), 사용량 배지.
- **분야 거르기**: 학회 선택 칸 위에서 국어국문학 종합·현대문학·고전문학·구비민속·문학교육·비교문학·문화연구·대중문화·문화콘텐츠로 목록을 좁힘.
- **감사 반영**(코드 감사 + 학회 25곳 규정 원문 대조, [review13_code](docs/audit/review13_code.md)·[review13_data](docs/audit/review13_data.md)): 한글 내어쓰기를 한글 방식으로 써서 참고문헌·각주 둘째 줄이 두 배로 들어가던 문제, 문단 위·아래 간격이 절반으로 들어가던 단위 오류, 참고문헌 뒤 영문 제목·저자가 참고문헌으로 잡히던 문제, 규정에 없는 각주·제목이 본문 모양으로 나오던 문제, DOCX 글상자 속 표·중복 그림·빈 표, 같은 자리의 각주·표 순서를 고침. 학회 데이터 보충(탐라문화 양식 수치, 대중음악·트랜스- 각주, 표지·주제어 머리말 등).

**v1.3 (2026-10-15)** — 화면 정리, 학회 양식 정제, 역할 인식 3회차.
- 학회 선택 목록을 등재지·등재후보지 순, 학술지 이름 가나다순으로. 자료 수집용 내부 분류(양식 파일·규정 수치·일반 서식)는 화면에서 뺌.
- 학회가 공개한 논문 양식 34개 모두 견본 논문 글자·실명·이메일을 지우고 서식만 남김.
- **화면 그림 6종**: 빈 화면·처음 사용 안내·투고 일정 머리·변환 완료·휴대폰 첫 화면·소개 페이지 첫 화면(Codex 그림 생성, `assets/prompts.json`·`tools/gen_assets.mjs`).
- **휴대폰에서 작업**: 서랍형 메뉴, 아래쪽 버튼 막대, 구조·결과 전환, 터치 크기 44px, 공유 시트 저장, 홈 화면 설치·오프라인(manifest·서비스 워커, 웹 배포본만). gh-pages 배포는 `node tools/publish_pages.mjs`로.
- **표·그림을 옮김**(지금까지는 개수만 알리고 버렸음). 한글 원고: 표·그림·도형 개체와 그 글자·문단 모양·테두리·그림 파일을 학회 문서로 옮겨 심음, 그림·표 번호의 ‘새 번호’ 지정 유지. Word 원고: 표(합친 칸·음영·테두리, 칸 속 표)와 그림(인라인·떠 있는 그림·옛 VML 그림)을 한글 표·그림으로 만듦. 칸 안 각주는 제자리에서 본문 각주와 번호를 이어 매기고, 캡션 안 각주는 표·그림 바로 뒤로 옮김. 판면보다 넓은 표·그림은 폭을 줄임. 새 역할 ‘표·그림’, ‘표·그림 주석(자료·주)’.
- 첫 구역이 표 하나로 된 2구역 양식에서 산출물이 비던 엔진 결함 수정.
- 각주: 제목·저자를 표로 짠 원고에서 표 칸 안의 ‘*’ 소속·사사 각주가 빠지던 문제 수정(이제 표와 함께 칸 안 제자리로 옮김). ‘*’ 뒤 묶음 빈칸을 그대로 옮김. 학회 양식 29개×6곳 대조에서 ‘*’·‘**’·‘※’ 각주와 새 번호(1부터 다시)가 모두 원고와 같게 나옴.
- 역할 인식(외부 말뭉치 3회차): 영문초록 속 한글 줄, 제목 없는 영문초록, 긴 초록, 목차 속·끝의 ‘참고문헌·Abstract’, 점선·그림 목차, 초록 문장 조각, 참고문헌 소분류, 한자 ‘參考文獻’, 글자 사이를 띄운 저자 이름.
- 오류 표: 옛 한글 문서의 겹낫표(󰡔󰡕, 보조평면 글자)가 든 참고문헌·각주에서 검색 링크를 만들다 ‘URI malformed’로 변환이 멈추던 결함 수정(사용자 제보).
- 배포 주소 첫 화면을 소개 페이지로(방문 수 집계), 내려받기는 GitHub Releases의 tugotl.html(내려받기 수 집계).

**v1.2 (2026-10-14)** — 학회 30곳 추가(52곳 → 82곳)와 학회별 쪽수·체재 규칙 확장.
- 학회 추가(52곳 → 60곳): 만화웹툰연구(바탕틀), 픽션과 논픽션, 이상리뷰, 콘텐츠와산업, 한국출판학연구, 스토리콘텐츠, 문화와 내러티브, 콘텐츠문화연구. 애니메이션연구 규정 대조 반영.
- 새 규칙: 주제어를 본문 뒤·참고문헌 앞에 두는 체재, p./pp. 뒤 한 칸 띄움(‘pp. 1-5’).
- 학회 추가(60곳 → 82곳): 각 학회 JAMS·홈페이지 공개 규정을 모아 22곳 추가(한국언어문학, 우리어문연구, 한민족어문학, 어문론집, 국제한인문학연구, 한성어문학, 이화어문논집, 겨레어문학, 어문논총, 문학교육학, 문학과 종교, 문학과환경, 근대서지, 한국아동문학연구, 동화와 번역, 문학과 영상, 영상문화, 드라마연구, 영화연구, 문화산업연구, 다문화콘텐츠연구, 만화애니메이션연구). 학회가 공개한 양식 13개를 바탕틀로 쓰되, 견본 논문의 글자·실명·이메일은 정제 도구(tools/sanitize_template.mjs)로 견본 문구로 바꾸고 서식만 남김.
- 새 규칙: 국외 문헌 쪽 범위의 전각 하이픈(‘pp. 7－8’), 국외 문헌만 p. 뒤 한 칸, 국외 문헌도 국문과 같은 단위(‘20~37면’).
- 역할 인식(외부 말뭉치 2회차): 점선 목차·표 차례, 통계 숫자 줄, 쪽 아래 각주 줄, 참고문헌 소분류, 초록 속 소속 표기, 초록 제목 없는 초록, 목차 속 경계 제목.
- 충실도: 쪽수 교정이 숫자 안 강조·각주 위치를 옮기지 않도록 글자·경계 대응을 단계마다 합성, 같은 문헌의 앞 쪽수 칸을 언어 판정에서 제외, Keywords 이어짐과 영문 서술문 구분, 점선 목차보다 인용 서식 우선(ASTRA 10~12차, 12차 99점).

**v1.1 (2026-10-14)** — 공개 뒤 Opus·Sonnet 충실도 감사 8차와 ASTRA 감사 5차를 거쳐 반영한 수정입니다. 조치표는 `docs/audit/response_round3_fidelity.md`에 있습니다.
- 보존: 긴 원고에서 보조평면 글자(겹낫표 PUA 등)가 깨지던 문제, 각주 안 줄바꿈·강조·번호(사사 각주, 새 번호 지정)·표 안 각주, DOCX 미주·기호·하이픈·사용자 지정 표시 각주, DOCX 이름공간 접두사가 다른 문서와 깨진 문서의 처리.
- 구조: 체재에 없는 묶음(목차·국문초록·투고일)의 위치, 주제어·초록·참고문헌 표지 인식 확대와 본문 줄 오인 방지, 영문 논문, 인용문 사이 빈 줄, 두 줄 제목·소속 줄.
- 표지 문구: 주제어 머리말에 바탕틀 안내 글자가 섞이던 문제, 머리말과 값의 글자 모양 분리.
- 서지: APA·Chicago 변환이 각주 문단·앞 공백을 유지하고 빈 저자·연월일·권호 항목은 건드리지 않음, 정오표를 변환 앞에서 대조, 낫표 안에서 문헌을 나누지 않음.
- TXT·MD: 별표 강조 경계(저자 이름 뒤 별표 보존, 한 글자, `\*`, `***`), 강조 안 각주, 각주 정의 이어짐·중복 경고.
- 기능: 바탕틀 없는 사용자 학회, 가져오기 병합과 저장 실패 원복, 규정값 서식·일정 검증, 지난 마감 숨김, 입력 상한, 옮기지 않는 서식(강조점·취소선·아래첨자) 경고.
- 쪽수 범위 기호: 학회마다 각주·참고문헌 예시의 기호(~·～·∼·-)가 달라, 48곳은 규정 예시(예시가 없는 곳은 게재 논문에서 주로 쓰는 기호)대로 각주·참고문헌의 쪽수 범위를 맞춥니다. 국문 문헌과 국외 문헌(pp.)을 따로 정한 학회도 있습니다. 본문의 숫자는 바꾸지 않습니다.
- 화면 스킨 7종 — 기본은 다크 스튜디오. 종이·서지, 모노크롬, 네이비·크림, 타이포 편집, 보라(슬랙식, 이전 기본), 바이올렛을 왼쪽 아래 색 점으로 전환(브라우저에만 기억).

**v1.0 (2026-10-13)** — 공개 저장소 첫 판. 내장 학회 52곳.

---

## English

*v2.7 (2026-11-23):* adds *Regulatory Research on Food, Drug & Cosmetic* (KFDC규제과학회지, formerly FDC 법제연구; Korean Society of Food, Drug and Cosmetic Regulatory Sciences; KCI-accredited) under social science & policy — 300 journals in total. The society publishes no template, so manuscripts are laid out from its 2024 writing rules (body Sinmyeongjo 10.5 pt, footnotes 9 pt at 140%) over the generic A4 layout. Where the older English guideline differs (abstract languages, reference style, e-mail submission), the notes record both and the current Korean rules are followed. Published issues are two-column with a Korean abstract first; the converter follows the rules (English abstract after the title page, single column). Vancouver numeric citations (superscript 1), references numbered in citation order, footnote marks a), b), c)) must be set in the manuscript.

*v2.6 (2026-11-17):* 38 KCI-accredited journals — 20 in public administration and policy (among them the *Korean Public Administration Review*, *The Korea Local Administration Review*, *Journal of Local Government Studies* and *The Korean Journal of Public Administration*) and 18 in art and design (among them *Archives of Design Research*, *Journal of Korea Society of Color Studies*, *Journal of the Korean Institute of Interior Design* and *Korea Science & Art Forum*) — 299 journals in total. Twenty-one use the society’s own template or sample manuscript, sanitized: the text of real papers, names, e-mail addresses, memo authors and example pictures are replaced by placeholders or removed. The other seventeen are laid out from their published numbers, a few filling roles the rules do not state from measurements of published papers (which are not stored in the repository). Two engine fixes: when a template changes its column layout — one-column front matter and a two-column body, for example — the output now changes at the same place, instead of using the first paragraph’s column setting for the whole document; and fonts set by a journal’s rules are now written per script, so Latin and other-language text no longer picks up a neighbouring font when the template lists its fonts in a different order for each script (the four journals that deliberately pair 바탕체 or 한컴바탕 with Times New Roman were rechecked). Journals without a template can now ask for columns with `format.columns`. Two smaller fixes: an emptied cover table no longer stays at the top of the output for templates with several sections, and journal labels set in `labels` may now be up to 24 characters long (for bilingual headings such as ‘참고문헌 (References)’). Schedules for the new journals give the publication frequency only, with no deadlines. Six blank forms from five societies are bundled. Still not reproduced: the two-column table of contents on the first page of *Design Convergence Study*, column changes in Word (DOCX) export, and cover pages that the templates lay out as tables.

*v2.5 (2026-11-17):* three KCI-accredited journals outside Korean and English studies, with two new field filters (social science & policy; art & design) — 261 journals in total. *Journal of Basic Design & Art* (기초조형학연구) uses the society’s sample manuscript, sanitized and stripped of its guidance notes, as its template, and bundles the revision report form; the reference-evidence guide (required from September 2026) is linked on the society’s site rather than bundled, because its sample images show a private individual’s name. *Journal of Regulation Studies* (규제연구) has no official template and *Korean Journal of Ceramic Studies* (한국도자학연구) gives its template only to logged-in members, so both are laid out from their published numbers; values the rules do not state (margins for the first, header and footer distances for the second) fall back to the generic layout rather than being guessed. Where rules, template and published papers disagree, each journal’s notes record all of them.

*v2.4.3 (2026-11-15):* the result preview drew the Hangul-only half-width double corner brackets 󰡔󰡕 (private-use U+F0854/U+F0855) as double angle brackets 《》 in body text, references and footnotes, because the rhwp 0.8.7 renderer maps those two code points to the wrong characters. The preview now redraws only those positions as 『』, leaving original 《》, glyph positions and page breaks untouched. Saved HWP and HWPX files were never affected. New test: `tools/preview_brackets_test.mjs`.

*v2.3 (2026-11-08):* *The Journal of Chinese Studies* (中國學報, Korean Society of Chinese Studies), requested in issue #1 — the first journal outside Korean language and literature (228 in total). Its sample manuscript is the template; footnotes use p./pp. with the ～ range mark, and the copyright transfer form is bundled. Where the society’s rule table and its sample file disagree (fonts, block-quote size and margins, body indent, range mark), the sample file is followed and both are recorded in the journal notes.

*v2.2 (2026-11-04):* 19 early childhood education and care journals (227 in total) with a new field filter. Fixes found while testing five OCR'd KCI papers: section levels under Roman-numeral chapters (Ⅰ. → 1. → 1)), table and figure captions kept on the same page as the object, and length limits compared in each journal's own unit (sheets, pages, characters or words).

*v2.1 (2026-11-01):* 18 more journals (208 in total): 11 in Korean-language education, 2 in classical Chinese (hanmun) education, 4 broadcasting journals that publish TV-drama research, and one on Buddhist literature, each collected from the society’s official rules and cross-checked twice.

*v2.0 in English:* the footnote separator is fixed (it was missing in 156 template-less journals, and every output had a separator-length bug from the HWP writer that made Hangul draw a full-width line with no gap above), separator rules are read from journal templates, and a new Word (DOCX) export mirrors the Hangul output (page set-up, fonts, spacing, footnotes, tables, pictures). Checked on all 190 journals with Hangul 2024 and Word 16, and cross-checked with IeumOffice. The README is now a short Korean guide followed by an English one, with details in separate documents.

*v1.4 in English:* 108 more KCI journals in literature, classics, Sino-Korean literature, folklore, culture studies, film and cultural content (190 in total: 179 accredited, 11 candidate), each collected from the society’s official rules and cross-checked against the source by two independent model passes. Tables and figures are now carried over (including footnotes inside cells and captions). A phone layout with home-screen install and offline use, six illustrations, English guidance in the README, landing page and in-app help, usage badges, and a field filter for the journal list. A code audit and a source-by-source check of 25 journals led to fixes: hanging indents are now written the way Hangul draws them (the second line no longer moves twice as far), paragraph spacing is no longer halved, English titles after the references are recognised, missing footnote/heading rules fall back to proportional defaults instead of body text, and several DOCX table/picture edge cases are handled.
