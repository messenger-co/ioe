# IOE Manager (unofficial)

A local app for IOE `tự luyện` rounds: add one or many IOE accounts, press Start, and it runs
the 4 tests of each account's current round through IOE's own API, with a live progress screen.

**Download page:** https://messenger-co.github.io/ioe/

It is not made or approved by IOE. Automating tests may break IOE's rules and can get an account
locked or results voided.

## Start

Step by step with videos (Vietnamese and English): https://messenger-co.github.io/ioe/guide.html

You need Windows with Edge (or Chrome) and [Node.js](https://nodejs.org) 22 or newer. There are
no packages to install.

1. [Download the ZIP](https://github.com/messenger-co/ioe/archive/refs/heads/main.zip) and unzip it.
2. Double-click `start.bat`. It opens http://127.0.0.1:8377.
3. In settings (⚙) save your [Groq API key](https://console.groq.com/keys) and press **Test keys**.
4. Press **+ Add**, enter an IOE username and password (or many, one `username|password` per line).
5. Press **Start**.

From a terminal: `node src/server.js --open`.

IOE allows one login per account: signing in elsewhere ends the app's session, and the other way
round. Do not run one account in two places.

## Features

- Several accounts: start, stop or remove them one by one or all selected, with status filters
- Live view of the 4 tests of the tracked account, and a system log
- A test that is not passed is played once more; IOE allows redoing a test until the round is recorded
- Optional: record the result when the 4 tests are passed and go on to later rounds
- Seconds per test can be set for each question type; several Groq keys can share the load (Groq counts limits per account, so keys of one account add nothing)
- Every round with score, time and date, a chart and CSV export
- English and Vietnamese, light and dark

## How it works

Sign-in goes through IOE's own sign-in page in a browser window kept off screen; if IOE asks for
something (a phone check, for example) the window is shown. After that each test is done with the
same requests the website and the games send: open the exam, start, answer, finish, record.

While a sign-in or run is going, the app asks Windows to keep the computer and screen on, so an
idle standby cannot cut a test in half. Closing the lid or pressing the power button still sleeps.

## How an answer is chosen

1. Answers IOE already marked correct, saved on your PC.
2. The exam data itself: matching pairs, and missing words that fit the gaps in only one way.
3. Groq: Whisper for audio, a picture model for picture blanks, a text model for the rest.
   Letter counts and options are checked before anything is sent.

When the text model is at its Groq limit for more than 20 seconds, `openai/gpt-oss-20b` answers
instead and the log says so. It is a smaller model and can miss more.

A test is only started once every question has a valid answer.

## Games

Measured on grades 6 to 8, 2026-12-31. IOE can change games at any time.

| game | questions | status |
|---|---|---|
| chim-hai-tao | true/false, choice | accepted by IOE |
| chinh-phuc-fansipan (listening) | listening true/false | accepted by IOE |
| hanh-tinh-tim | sentence rewrite | accepted by IOE |
| ghep-cap | matching, also with pictures | accepted by IOE |
| don-rac-bai-bien | listening | accepted by IOE |
| tham-hiem-dai-duong | passage, partial words | accepted by IOE |
| bach-tuoc-thu-ngoc | sentence order | accepted by IOE |
| tai-tao-san-ho | listening choice | accepted by IOE |
| chinh-phuc-fansipan | picture blank | accepted by IOE |
| cuon-giay-bi-an | passage with word bank | accepted by IOE |
| thuy-thu | passage with word bank | accepted by IOE |
| le-nghinh-ong | listening true/false | read from game code |
| ltv | listening true/false | accepted by IOE |
| luyen-nghe-cung-caradoc | listening passage, choice | accepted by IOE |
| thanh-pho-xanh | listening choice | accepted by IOE |
| chien-binh-heo-hong | passage with word bank | accepted by IOE |
| chien-binh-heo-hong | sentences sharing a word list | accepted by IOE |
| lau-dai-tren-may | passage, choice per gap | accepted by IOE |
| an-khe-tra-vang | reading passage, choice | accepted by IOE |
| nghe-ghep-cap | listening matching, also with pictures | pictures accepted by IOE |

The optional speaking test is never run. A game that is not in this table stops the run before
that test starts and saves the exam under `.ioe-manager\unknown`.

## Privacy

- A password is typed into IOE's own sign-in page by the app. If you tick "save password" it is
  stored encrypted with Windows (DPAPI), readable only by your Windows user. Otherwise it stays in
  memory. It is never logged.
- The app listens on 127.0.0.1 only.
- `%USERPROFILE%\.ioe-manager` holds your Groq keys (plain text), signed-in browser profiles and
  saved answers. Do not share that folder.
- Exam text, audio links and picture links are sent to Groq when AI is needed.

## Tiếng Việt

Ứng dụng chạy trên máy của bạn để làm vòng tự luyện IOE cho một hoặc nhiều tài khoản. Cài
Node.js 22+, tải ZIP, giải nén, nhấp đúp `start.bat`, thêm khoá Groq trong cài đặt, bấm
**+ Thêm** để đăng nhập, rồi bấm **Chạy**. Đây là công cụ không chính thức; dùng công cụ tự động
có thể vi phạm quy định và bị khoá tài khoản.
