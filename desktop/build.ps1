# 설치 파일 만들기: powershell -ExecutionPolicy Bypass -File desktop\build.ps1
# 처음 한 번은 Inno Setup(공식 GitHub)과 NuGet 패키지를 desktop\.build 에 받는다
param([string]$Version)
$ErrorActionPreference = 'Stop'; [Net.ServicePointManager]::SecurityProtocol = 'Tls12'
$here = $PSScriptRoot; $b = Join-Path $here '.build'; New-Item -ItemType Directory -Force $b | Out-Null
if (-not $Version) { $Version = [regex]::Match([IO.File]::ReadAllText("$here\..\version.js"), '"version":"([\d.]+)"').Groups[1].Value }
if ($Version -notmatch '^\d+\.\d+\.\d+$') { throw "version.js의 버전은 1.2.3 꼴이어야 합니다: $Version" }
$iscc = "$b\inno\ISCC.exe"
if (-not (Test-Path $iscc)) {
  $f = "$b\innosetup-7.1.1-x64.exe"
  Invoke-WebRequest -UseBasicParsing 'https://github.com/jrsoftware/issrc/releases/download/is-7_1_1/innosetup-7.1.1-x64.exe' -OutFile $f
  if ((Get-FileHash $f -Algorithm SHA256).Hash -ne '8a5a6711c3766a6e5fb74f280ba0e3551e719ce94538d901fdbd1f8f9920b3f0') { Remove-Item $f; throw 'Inno Setup 파일이 원본과 다릅니다.' }
  if ((Get-AuthenticodeSignature $f).Status -ne 'Valid') { throw 'Inno Setup 서명이 올바르지 않습니다.' }
  Start-Process $f "/PORTABLE=1 /VERYSILENT /SUPPRESSMSGBOXES /CURRENTUSER /NOICONS /DIR=`"$b\inno`"" -Wait
}
$env:DOTNET_NOLOGO=1; $env:DOTNET_CLI_TELEMETRY_OPTOUT=1; $env:DOTNET_GENERATE_ASPNET_CERTIFICATE="false"
$bin = "$b\bin"; if (Test-Path $bin) { Remove-Item -Recurse -Force $bin }
& dotnet build "$here\SeqSim.csproj" -c Release -o $bin "-p:Version=$Version" "-p:IncludeSourceRevisionInInformationalVersion=false" "-p:BaseIntermediateOutputPath=$b\obj\" --nologo -v q
if ($LASTEXITCODE) { throw '프로그램 빌드 실패' }
& $iscc "/DAppVer=$Version" "/DBinDir=$bin" "/DOutDir=$b\out" /Qp "$here\setup.iss"
if ($LASTEXITCODE) { throw '설치 파일 만들기 실패' }
Get-Item "$b\out\SequenceSim-Setup-$Version.exe" | Select-Object FullName, Length
