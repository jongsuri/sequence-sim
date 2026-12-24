; 설치 파일 만들기. build.ps1이 버전과 경로를 넘긴다
#define AppTitle "시퀀스 배선 시험판"
[Setup]
AppId={{6F0B6B5E-3D0B-4C57-9B7E-5E5A5C1D7A41}
AppName={#AppTitle}
AppVersion={#AppVer}
AppVerName={#AppTitle} {#AppVer}
AppPublisher=jongsuri
VersionInfoVersion={#AppVer}
DefaultDirName={localappdata}\Programs\SeqSim
DisableProgramGroupPage=yes
DisableDirPage=auto
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
OutputDir={#OutDir}
OutputBaseFilename=SequenceSim-Setup-{#AppVer}
SetupIconFile=app.ico
UninstallDisplayIcon={app}\SeqSim.exe
UninstallDisplayName={#AppTitle}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
CloseApplications=force
RestartApplications=no
MinVersion=10.0.17763
[Languages]
Name: "ko"; MessagesFile: "compiler:Languages\Korean.isl"
[Tasks]
Name: "desktopicon"; Description: "바탕 화면에 아이콘 만들기"
[InstallDelete]
Type: filesandordirs; Name: "{app}\web"
[Files]
Source: "{#BinDir}\*"; DestDir: "{app}"; Excludes: "*.pdb,*.xml"; Flags: ignoreversion recursesubdirs
Source: "..\index.html"; DestDir: "{app}\web"; Flags: ignoreversion
Source: "..\*.js"; DestDir: "{app}\web"; Flags: ignoreversion
Source: "..\*.css"; DestDir: "{app}\web"; Flags: ignoreversion
Source: "..\real\*"; DestDir: "{app}\web\real"; Flags: ignoreversion recursesubdirs
[Icons]
Name: "{autoprograms}\{#AppTitle}"; Filename: "{app}\SeqSim.exe"
Name: "{autodesktop}\{#AppTitle}"; Filename: "{app}\SeqSim.exe"; Tasks: desktopicon
[Run]
Filename: "{app}\SeqSim.exe"; Description: "{#AppTitle} 켜기"; Flags: nowait postinstall skipifsilent
Filename: "{app}\SeqSim.exe"; Flags: nowait; Check: IsUpdate
[Code]
function IsUpdate: Boolean;
begin
  Result := ExpandConstant('{param:UPDATE|0}') = '1';
end;
{ 업데이트는 프로그램이 스스로 닫힌 뒤에 파일을 바꾼다 }
function PrepareToInstall(var NeedsRestart: Boolean): String;
var i: Integer;
begin
  Result := '';
  for i := 1 to 60 do begin
    if not CheckForMutexes('SeqSim.SingleInstance') then Break;
    if (i = 1) and not WizardSilent then
      MsgBox('켜져 있는 {#AppTitle}을 닫은 뒤 확인을 누르세요.', mbInformation, MB_OK);
    Sleep(250);
  end;
  if CheckForMutexes('SeqSim.SingleInstance') then
    Result := '프로그램이 아직 켜져 있습니다. 닫은 뒤 다시 시도하세요.';
end;
procedure CurUninstallStepChanged(Step: TUninstallStep);
begin
  if (Step = usPostUninstall) and not UninstallSilent then
    if MsgBox('저장 보관함의 회로와 설정도 지울까요?'#13#10'아니요를 누르면 다시 설치했을 때 그대로 쓸 수 있습니다.', mbConfirmation, MB_YESNO or MB_DEFBUTTON2) = IDYES then
      DelTree(ExpandConstant('{localappdata}\SeqSim'), True, True, True);
end;
