// GitHub Releases에서 새 설치 파일을 찾아 받고, 지문(SHA-256)을 확인한 뒤 조용히 설치한다.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;

namespace SeqSim
{
    static class Updater
    {
        const string Repo = "jongsuri/sequence-sim";
        static readonly HttpClient http = Make();
        static string token, asset, digest, ver;
        static long size;

        static HttpClient Make()
        {
            var h = new HttpClient(new HttpClientHandler { AllowAutoRedirect = false }) { Timeout = TimeSpan.FromSeconds(30) };
            h.DefaultRequestHeaders.UserAgent.ParseAdd("SeqSim-Updater");
            return h;
        }
        static HttpRequestMessage Req(string url, string accept, bool auth)
        {
            var r = new HttpRequestMessage(HttpMethod.Get, url);
            r.Headers.Accept.ParseAdd(accept);
            if (auth && token != null) r.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
            return r;
        }

        public static async Task<object> Check()
        {
            try
            {
                var url = "https://api.github.com/repos/" + Repo + "/releases/latest";
                var r = await http.SendAsync(Req(url, "application/vnd.github+json", true));
                if (r.StatusCode == HttpStatusCode.NotFound || r.StatusCode == HttpStatusCode.Unauthorized)
                {
                    // 비공개 저장소: 이 PC에 이미 되어 있는 GitHub 로그인을 쓴다. 로그인 정보는 저장하지 않는다
                    token = await Task.Run((Func<string>)FindLogin);
                    if (token == null) return new { error = "이 PC에 GitHub 로그인이 없어 새 버전을 확인할 수 없습니다. 저장소가 비공개라 로그인이 필요합니다." };
                    r = await http.SendAsync(Req(url, "application/vnd.github+json", true));
                    if (r.StatusCode == HttpStatusCode.NotFound) return new { error = "이 GitHub 계정으로는 저장소를 볼 수 없거나, 아직 올라온 설치 파일이 없습니다." };
                }
                if (!r.IsSuccessStatusCode) return new { error = "GitHub에서 답을 받지 못했습니다 (" + (int)r.StatusCode + "). 잠시 뒤 다시 확인하세요." };
                var j = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(await r.Content.ReadAsStringAsync());
                ver = Convert.ToString(j["tag_name"]).TrimStart('v');
                if (!Version.TryParse(ver, out var nv)) return new { error = "새 버전 번호를 읽지 못했습니다." };
                var cur = Version.Parse(Regex.Match(Application.ProductVersion, @"^\d+(\.\d+){1,3}").Value);
                if (N(nv) <= N(cur)) return Dict("new", false);
                asset = null;
                foreach (Dictionary<string, object> a in (System.Collections.ArrayList)j["assets"])
                    if (Convert.ToString(a["name"]) == "SequenceSim-Setup-" + ver + ".exe")
                    {
                        asset = Convert.ToString(a["url"]); size = Convert.ToInt64(a["size"]);
                        digest = a.TryGetValue("digest", out var d) ? Convert.ToString(d) : "";
                    }
                if (asset == null || !asset.StartsWith("https://api.github.com/repos/" + Repo + "/releases/assets/")) return new { error = "새 버전 " + ver + "에 설치 파일이 아직 없습니다." };
                var o = Dict("new", true);
                o["version"] = ver;
                o["date"] = Convert.ToString(j["published_at"]).Split('T')[0];
                o["notes"] = Regex.Split(Convert.ToString(j["body"]) ?? "", "\r?\n").Where(l => l.StartsWith("- ")).Select(l => l.Substring(2).Trim()).ToArray();
                return o;
            }
            catch (Exception e) when (e is HttpRequestException || e is TaskCanceledException) { return new { error = "인터넷에 연결되지 않아 새 버전을 확인할 수 없습니다." }; }
        }
        static Dictionary<string, object> Dict(string k, object v) => new Dictionary<string, object> { [k] = v };
        static Version N(Version v) => new Version(v.Major, v.Minor, Math.Max(0, v.Build), Math.Max(0, v.Revision));

        public static async Task<string> Download(Action<int> progress)
        {
            if (asset == null) return "새 버전을 먼저 확인하세요.";
            if (!Regex.IsMatch(digest, "^sha256:[0-9a-f]{64}$")) return "설치 파일의 지문이 없어 받지 않았습니다.";
            var dir = Path.Combine(Program.DataDir, "update");
            try
            {
                if (Directory.Exists(dir)) Directory.Delete(dir, true);
                Directory.CreateDirectory(dir);
                var f = Path.Combine(dir, "SequenceSim-Setup-" + ver + ".exe");
                var req = Req(asset, "application/octet-stream", true);
                HttpResponseMessage r = null;
                for (int hop = 0; hop < 4; hop++)
                {
                    r = await http.SendAsync(req, HttpCompletionOption.ResponseHeadersRead);
                    int c = (int)r.StatusCode;
                    if (c < 300 || c > 399) break;
                    var u = r.Headers.Location;
                    // 파일 저장소로 넘어갈 때 로그인 정보는 보내지 않는다
                    if (u == null || u.Scheme != "https" || !(u.Host == "github.com" || u.Host.EndsWith(".githubusercontent.com"))) return "모르는 주소로 연결되어 받지 않았습니다.";
                    req = Req(u.AbsoluteUri, "application/octet-stream", false);
                }
                if (!r.IsSuccessStatusCode) return "설치 파일을 받지 못했습니다 (" + (int)r.StatusCode + ").";
                string hash;
                using (var sha = SHA256.Create())
                using (var i = await r.Content.ReadAsStreamAsync())
                using (var o = File.Create(f))
                {
                    var b = new byte[81920]; long got = 0; int n, last = -1;
                    while ((n = await i.ReadAsync(b, 0, b.Length)) > 0)
                    {
                        await o.WriteAsync(b, 0, n); sha.TransformBlock(b, 0, n, null, 0); got += n;
                        if (got > size) return "받은 파일 크기가 맞지 않습니다.";
                        int p = (int)(got * 100 / Math.Max(1, size)); if (p != last) progress(last = p);
                    }
                    sha.TransformFinalBlock(b, 0, 0);
                    hash = "sha256:" + BitConverter.ToString(sha.Hash).Replace("-", "").ToLowerInvariant();
                }
                if (hash != digest) { File.Delete(f); return "받은 파일이 원본과 달라 설치하지 않았습니다. 다시 받아 보세요."; }
                Process.Start(new ProcessStartInfo(f, "/SILENT /SUPPRESSMSGBOXES /NORESTART /UPDATE=1 /DIR=\"" + Program.AppDir.TrimEnd('\\') + "\"") { UseShellExecute = false });
                return null;
            }
            catch (Exception e) { return "업데이트를 받지 못했습니다. " + e.Message; }
        }

        // 이 PC의 GitHub 로그인: GitHub CLI, 없으면 git에 저장된 로그인
        static string FindLogin()
        {
            var gh = Find("gh.exe", @"GitHub CLI\gh.exe");
            var t = gh == null ? null : Run(gh, "auth token --hostname github.com", null)?.Trim();
            if (!string.IsNullOrEmpty(t)) return t;
            var git = Find("git.exe", @"Git\cmd\git.exe");
            if (git == null) return null;
            var m = Regex.Match(Run(git, "credential fill", "protocol=https\nhost=github.com\n\n") ?? "", @"^password=(\S+)", RegexOptions.Multiline);
            return m.Success ? m.Groups[1].Value : null;
        }
        static string Find(string exe, string sub)
        {
            var p = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), sub);
            if (File.Exists(p)) return p;
            foreach (var d in (Environment.GetEnvironmentVariable("PATH") ?? "").Split(';'))
                try { if (Path.IsPathRooted(d.Trim()) && File.Exists(p = Path.Combine(d.Trim(), exe))) return p; } catch (ArgumentException) { }
            return null;
        }
        static string Run(string exe, string args, string input)
        {
            try
            {
                var i = new ProcessStartInfo(exe, args) { UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true, RedirectStandardError = true, RedirectStandardInput = true, WorkingDirectory = Environment.SystemDirectory };
                i.EnvironmentVariables["GCM_INTERACTIVE"] = "Never"; i.EnvironmentVariables["GIT_TERMINAL_PROMPT"] = "0";
                using (var p = Process.Start(i))
                {
                    p.ErrorDataReceived += (s, e) => { }; p.BeginErrorReadLine();
                    if (input != null) p.StandardInput.Write(input);
                    p.StandardInput.Close();
                    var o = p.StandardOutput.ReadToEndAsync();
                    if (!p.WaitForExit(15000)) { p.Kill(); return null; }
                    return p.ExitCode == 0 ? o.Result : null;
                }
            }
            catch { return null; }
        }
    }
}
