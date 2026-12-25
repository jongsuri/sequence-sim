# 시퀀스 배선 시험판

전기 시퀀스 배선 연습과 흡수식 냉온수기(1,2호기, 4호기), 터보냉동기 학습용 프로그램입니다.

## 설치

[Releases](https://github.com/jongsuri/sequence-sim/releases/latest)에서 `SequenceSim-Setup-버전.exe`를 받아 실행합니다. 관리자 권한은 필요 없습니다.
바탕 화면과 시작 메뉴에 아이콘이 생깁니다. Windows 10 1809 이상 64비트에서 동작합니다.

## 업데이트

새 버전이 올라오면 화면 아래에 알림이 뜹니다. `도움말 → 업데이트 확인`에서 업데이트 받기를 누르면 설치 파일을 받아 스스로 설치하고 다시 켜집니다.
저장한 회로와 설정은 `%LOCALAPPDATA%\SeqSim`에 있어 그대로 남습니다.

공개 저장소라 GitHub 로그인 없이 업데이트됩니다. 인터넷 연결만 있으면 됩니다.

## 새 버전 올리기

1. `version.js`의 버전(1.2.3 꼴), 날짜, 바뀐 내용을 고칩니다.
2. `main`에 커밋하고 푸시합니다.
3. `powershell -ExecutionPolicy Bypass -File desktop\release.ps1`을 실행합니다. 설치 파일을 만들어 GitHub Releases에 올립니다. .NET SDK와 GitHub CLI가 필요합니다.

설치 파일만 만들려면 `desktop\build.ps1`을 실행합니다. 결과는 `desktop\.build\out`에 생깁니다.

## 개발할 때 켜기

`실행.bat`은 설치하지 않고 브라우저 창으로 켭니다. Python 3이 필요하고, 업데이트는 git으로 `main`을 받습니다. 파일, PDF, 그림 저장은 설치한 프로그램에서만 됩니다.

## 구성

- `index.html`, `*.js`, `*.css`, `real/`: 화면. 터보냉동기는 `turbo*.js`, 흡수식은 `chiller*.js`, 조작판넬은 `panel.js`
- `parts*.js`: 부품. `lessons*.js`: 연습 회로. 새 부품은 `parts3.js`의 `def`, 새 회로는 `lessons3.js`의 `L3`로 넣습니다.
- `desktop/`: 설치용 창(WebView2), 업데이트, 설치 파일 스크립트

## 가정한 값

4호기와 터보냉동기의 능력, 유량, 전류는 현장 명판 값입니다. 4호기 흡수액펌프 2의 배관 위치와 일부 정지 방식, 터보냉동기의 부분부하 특성과 리액터 가속 시간, 냉각탑 팬 온도는 가정이며 화면에 표시되어 있습니다.
제조사 매뉴얼과 도면 원본은 이 저장소에 넣지 않습니다.
