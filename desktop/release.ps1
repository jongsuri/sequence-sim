# 새 버전을 GitHub Releases에 올린다. 먼저 version.js를 고치고 main에 푸시한다
$ErrorActionPreference = 'Stop'; $root = Split-Path $PSScriptRoot; Set-Location $root
if (git status --porcelain) { throw '커밋하지 않은 변경이 있습니다.' }
git fetch -q origin main
if ((git rev-parse HEAD) -ne (git rev-parse origin/main)) { throw 'main에 푸시한 상태에서 실행하세요.' }
$v = ([regex]::Match([IO.File]::ReadAllText("$root\version.js"), '\{.*\}').Value | ConvertFrom-Json)
$setup = (& "$PSScriptRoot\build.ps1" | Where-Object { $_.FullName -like '*.exe' }).FullName
$notes = Join-Path $env:TEMP 'seqsim-notes.md'
[IO.File]::WriteAllText($notes, (($v.notes | ForEach-Object { "- $_" }) -join "`n"), (New-Object Text.UTF8Encoding $false))
gh release create "v$($v.version)" $setup --repo jongsuri/sequence-sim --target main --title "$($v.version)" --notes-file $notes
if ($LASTEXITCODE) { throw '올리기 실패' }
