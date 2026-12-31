# IOE Manager (unofficial)

A local app for IOE `tự luyện` rounds: sign in with your IOE account, see every round with its
score and time, and auto-run the 4 tests of your current round.

**Demo with made-up data:** https://messenger-co.github.io/ioe/

It is not made or approved by IOE. Automating tests may break IOE's rules and can get an account
locked or results voided.

## Start

You need Windows with Edge (or Chrome) and [Node.js](https://nodejs.org) 22 or newer. There are
no packages to install.

1. [Download the ZIP](https://github.com/messenger-co/ioe/archive/refs/heads/main.zip) and unzip it.
2. Double-click `start.bat`. It opens http://127.0.0.1:8377.
3. Sign in with your IOE username and password. You should see **SIGNED IN!**
4. In settings (⚙) save your [Groq API key](https://console.groq.com/keys) and press **Test key**.
5. Press **Run this round**.

From a terminal: `node src/server.js --open`.

Do not open the same account anywhere else while it runs.

## Features

- Sign in by username and password; several accounts, with **Start all**
- Your round, rounds done, total score and time, a chart and table of all rounds, CSV export
- Auto-run with a delay per answer; optionally record the result and go on to later rounds
- English and Vietnamese, light and dark, works on narrow windows

## How an answer is chosen

1. Answers IOE already marked correct, saved on your PC.
2. The exam data itself: matching pairs, and rewrite words that fit the blanks in only one way.
3. Groq: Whisper for audio, a picture model for picture blanks, a text model for the rest.
   Letter counts and options are checked before anything is sent.

A test is only started once every question has a valid answer.

## Games

Measured on grade 8, 2026-12-31. IOE can change games at any time.

| game | questions | status |
|---|---|---|
| chim-hai-tao | true/false, choice | format accepted by IOE (round 17) |
| hanh-tinh-tim | sentence rewrite | format accepted by IOE (round 17) |
| ghep-cap | matching | format accepted by IOE (round 17) |
| don-rac-bai-bien | listening blank | format accepted by IOE (round 17) |
| tai-tao-san-ho | listening choice | read from game code, not submitted yet (round 18) |
| chinh-phuc-fansipan | picture blank | read from game code, not submitted yet (round 18) |
| cuon-giay-bi-an | passage with word bank | read from game code, not submitted yet (round 18) |

The optional speaking test is never run. An unknown game or question type stops the run before
the test starts and saves the exam under `.ioe-manager\unknown`.

## Privacy

- Your password is typed into IOE's own sign-in page by the app and kept in memory only. It is
  never written to disk or logged.
- The app listens on 127.0.0.1 only.
- `%USERPROFILE%\.ioe-manager` holds your Groq key (plain text), signed-in browser profiles and
  saved answers. Do not share that folder.
- Exam text, audio links and picture links are sent to Groq when AI is needed.

## Tiếng Việt

Ứng dụng chạy trên máy của bạn để làm vòng tự luyện IOE. Cài Node.js 22+, tải ZIP, giải nén,
nhấp đúp `start.bat`, đăng nhập bằng tài khoản IOE. Mật khẩu chỉ gửi tới trang đăng nhập của IOE
và không được lưu lại. Đây là công cụ không chính thức; dùng công cụ tự động có thể vi phạm quy
định và bị khoá tài khoản.
