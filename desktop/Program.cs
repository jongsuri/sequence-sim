// 시퀀스 배선 시험판의 창. 화면은 web 폴더의 HTML이고, 여기서는 창, 파일 저장, 업데이트만 맡는다.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace SeqSim
{
    static class Program
    {
        public const string Title = "시퀀스 배선 시험판", MutexName = "SeqSim.SingleInstance";
        public static readonly string AppDir = AppDomain.CurrentDomain.BaseDirectory;
        // 저장 회로와 설정이 있는 곳. 시험할 때만 SEQSIM_DATA로 바꾼다
        public static readonly string DataDir = Environment.GetEnvironmentVariable("SEQSIM_DATA") is string d && d.Length > 0
            ? d : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "SeqSim");

        [STAThread]
        static void Main()
        {
            using (var one = new Mutex(true, MutexName, out bool first))
            {
                if (!first) { ShowRunning(); return; }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Directory.CreateDirectory(DataDir);
                Application.Run(new MainForm());
            }
        }

        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
        [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int c);
        [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
        static void ShowRunning()
        {
            int me = Process.GetCurrentProcess().Id;
            var p = Process.GetProcessesByName("SeqSim").FirstOrDefault(x => x.Id != me && x.MainWindowHandle != IntPtr.Zero);
            if (p == null) return;
            if (IsIconic(p.MainWindowHandle)) ShowWindow(p.MainWindowHandle, 9);
            SetForegroundWindow(p.MainWindowHandle);
        }
    }

    class Settings
    {
        static readonly string File0 = Path.Combine(Program.DataDir, "settings.json");
        public string Version { get; set; }
        public int[] Bounds { get; set; }
        public bool Maximized { get; set; } = true;
        public Dictionary<string, string> Manual { get; set; } = new Dictionary<string, string>();
        public static Settings Load()
        {
            try { return new JavaScriptSerializer().Deserialize<Settings>(File.ReadAllText(File0)) ?? new Settings(); }
            catch { return new Settings(); }
        }
        public void Save() { try { File.WriteAllText(File0, new JavaScriptSerializer().Serialize(this)); } catch { } }
    }

    class MainForm : Form
    {
        const string Host = "seqsim.example", Origin = "https://" + Host;
        readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill };
        readonly Settings set = Settings.Load();
        readonly HashSet<string> okPaths = new HashSet<string>(StringComparer.OrdinalIgnoreCase); // 사용자가 창에서 고른 파일만 바로 덮어쓴다
        readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = 200 * 1024 * 1024 };
        CoreWebView2Environment env;
        PdfForm pdf;

        // 화면에서 부르는 window.desk
        const string Bridge = @"(()=>{if(location.origin!=='https://seqsim.example'||window.desk)return;let n=0;const W=new Map,c=(k,a)=>new Promise((r,j)=>{W.set(++n,[r,j]);chrome.webview.postMessage(JSON.stringify({id:n,k,a:a||{}}))});
chrome.webview.addEventListener('message',e=>{const m=e.data;if(m.ev==='progress')return window.desk.onprogress?.(m.v);const p=W.get(m.id);if(!p)return;W.delete(m.id);m.err?p[1](new Error(m.err)):p[0](m.ok)});
window.desk={save:a=>c('save',a),open:()=>c('open'),pdf:a=>c('pdf',a),shot:a=>c('shot',a),page:(p,unit)=>c('page',{p,unit:unit||'u12'}),check:()=>c('check'),update:()=>c('update')}})()";

        public MainForm()
        {
            Text = Program.Title;
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            BackColor = Color.FromArgb(21, 25, 28);
            MinimumSize = new Size(420, 480);
            var wa = Screen.PrimaryScreen.WorkingArea;
            StartPosition = FormStartPosition.Manual;
            Bounds = new Rectangle(wa.X + wa.Width / 12, wa.Y + wa.Height / 12, wa.Width * 5 / 6, wa.Height * 5 / 6);
            if (set.Bounds?.Length == 4)
            {
                var b = new Rectangle(set.Bounds[0], set.Bounds[1], set.Bounds[2], set.Bounds[3]);
                if (Screen.AllScreens.Any(s => { var r = Rectangle.Intersect(s.WorkingArea, b); return r.Width > 200 && r.Height > 200; })) Bounds = b;
            }
            if (set.Maximized) WindowState = FormWindowState.Maximized;
            Controls.Add(web);
            Load += async (s, e) => await Start();
            FormClosing += (s, e) =>
            {
                var b = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                set.Bounds = new[] { b.X, b.Y, b.Width, b.Height };
                set.Maximized = WindowState == FormWindowState.Maximized;
                set.Save();
            };
        }

        async Task Start()
        {
            try
            {
                env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.DataDir, "WebView2"));
                await web.EnsureCoreWebView2Async(env);
            }
            catch (WebView2RuntimeNotFoundException)
            {
                if (MessageBox.Show(this, "화면을 여는 데 필요한 Microsoft Edge WebView2가 이 PC에 없습니다.\nMicrosoft 받기 페이지를 열까요?", Program.Title, MessageBoxButtons.YesNo, MessageBoxIcon.Information) == DialogResult.Yes)
                    OpenOut("https://developer.microsoft.com/microsoft-edge/webview2/");
                Close(); return;
            }
            catch (Exception ex) { MessageBox.Show(this, "화면을 열지 못했습니다.\n" + ex.Message, Program.Title, MessageBoxButtons.OK, MessageBoxIcon.Error); Close(); return; }
            var c = web.CoreWebView2;
            // 창을 내리면 부저 소리도 멈춘다
            Resize += (a, b) => c.IsMuted = WindowState == FormWindowState.Minimized;
            var s = c.Settings;
            s.AreDevToolsEnabled = false; s.AreBrowserAcceleratorKeysEnabled = false; s.IsStatusBarEnabled = false; s.IsZoomControlEnabled = false;
            s.IsGeneralAutofillEnabled = false; s.IsPasswordAutosaveEnabled = false; s.AreHostObjectsAllowed = false;
            // 새 버전으로 바뀌면 예전 화면 파일이 남지 않게 캐시만 비운다. 저장한 회로는 그대로다
            if (set.Version != Application.ProductVersion)
            {
                await c.Profile.ClearBrowsingDataAsync(CoreWebView2BrowsingDataKinds.DiskCache);
                set.Version = Application.ProductVersion; set.Save();
            }
            c.SetVirtualHostNameToFolderMapping(Host, Path.Combine(Program.AppDir, "web"), CoreWebView2HostResourceAccessKind.Deny);
            await c.AddScriptToExecuteOnDocumentCreatedAsync(Bridge);
            c.WebMessageReceived += OnMessage;
            c.NewWindowRequested += (o, e) => { e.Handled = true; OpenOut(e.Uri); };
            c.NavigationStarting += (o, e) => { if (!Ours(e.Uri)) { e.Cancel = true; OpenOut(e.Uri); } };
            c.PermissionRequested += (o, e) => { if (e.PermissionKind != CoreWebView2PermissionKind.ClipboardRead) e.State = CoreWebView2PermissionState.Deny; };
            c.ProcessFailed += (o, e) => { if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) BeginInvoke((Action)(() => c.Reload())); };
            c.Navigate(Origin + "/index.html");
        }

        static bool Ours(string u) => Uri.TryCreate(u, UriKind.Absolute, out var x) && x.Scheme == "https" && x.Host == Host;
        static void OpenOut(string u)
        {
            if (Uri.TryCreate(u, UriKind.Absolute, out var x) && (x.Scheme == "https" || x.Scheme == "http"))
                try { Process.Start(new ProcessStartInfo(x.AbsoluteUri) { UseShellExecute = true }); } catch { }
        }

        void Reply(object o) { if (!IsDisposed && web.CoreWebView2 != null) web.CoreWebView2.PostWebMessageAsJson(json.Serialize(o)); }

        async void OnMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            if (!Ours(e.Source)) return;
            object id = null;
            try
            {
                var m = json.Deserialize<Dictionary<string, object>>(e.TryGetWebMessageAsString());
                id = m["id"];
                var a = m["a"] as Dictionary<string, object> ?? new Dictionary<string, object>();
                Reply(new { id, ok = await Do((string)m["k"], a) });
            }
            catch (Exception ex) { if (id != null) Reply(new { id, err = ex.Message }); }
        }

        static string Str(Dictionary<string, object> a, string k) => a.TryGetValue(k, out var v) && v != null ? Convert.ToString(v) : "";
        static string Safe(string n) { foreach (var ch in Path.GetInvalidFileNameChars()) n = n.Replace(ch, '_'); return n.Trim(); }

        string Ask(string name, string filter, string ext)
        {
            using (var d = new SaveFileDialog { FileName = Safe(name), Filter = filter, DefaultExt = ext, AddExtension = true, OverwritePrompt = true })
                return d.ShowDialog(this) == DialogResult.OK ? d.FileName : null;
        }

        async Task<object> Do(string k, Dictionary<string, object> a)
        {
            switch (k)
            {
                case "save":
                {
                    var p = Str(a, "path");
                    if (!okPaths.Contains(p)) p = Ask(Str(a, "name"), "시퀀스 회로 (*.seq)|*.seq|모든 파일|*.*", "seq");
                    if (p == null) return null;
                    File.WriteAllText(p, Str(a, "text"), new UTF8Encoding(false));
                    okPaths.Add(p);
                    return new { path = p, name = Path.GetFileName(p) };
                }
                case "open":
                    using (var d = new OpenFileDialog { Filter = "시퀀스 회로 (*.seq)|*.seq|모든 파일|*.*" })
                    {
                        if (d.ShowDialog(this) != DialogResult.OK) return null;
                        if (new FileInfo(d.FileName).Length > 20 * 1024 * 1024) throw new Exception("파일이 너무 큽니다.");
                        okPaths.Add(d.FileName);
                        return new { path = d.FileName, name = Path.GetFileName(d.FileName), text = File.ReadAllText(d.FileName) };
                    }
                case "pdf":
                {
                    var p = Ask(Str(a, "name"), "PDF (*.pdf)|*.pdf", "pdf");
                    if (p == null) return null;
                    await Pdf(Str(a, "html"), p);
                    return new { name = Path.GetFileName(p) };
                }
                case "shot": return await Shot(Str(a, "name"), a["rect"] as Dictionary<string, object>);
                case "page": return Manual(Convert.ToInt32(a["p"]), Str(a, "unit"));
                case "check": return await Updater.Check();
                case "update":
                    var err = await Updater.Download(v => { if (IsHandleCreated) BeginInvoke((Action)(() => Reply(new { ev = "progress", v }))); });
                    if (err != null) return new { error = err };
                    BeginInvoke((Action)Close);
                    return new { restart = true };
                default: throw new Exception("모르는 요청입니다.");
            }
        }

        async Task Pdf(string html, string path)
        {
            var tmp = Path.Combine(Program.DataDir, "print.html");
            File.WriteAllText(tmp, html, new UTF8Encoding(true));
            using (var w = new WebView2 { Bounds = new Rectangle(-4000, 0, 800, 1100) })
            {
                Controls.Add(w);
                await w.EnsureCoreWebView2Async(env);
                w.CoreWebView2.Settings.IsScriptEnabled = false;
                var done = new TaskCompletionSource<bool>();
                w.CoreWebView2.NavigationCompleted += (s, e) => done.TrySetResult(e.IsSuccess);
                w.CoreWebView2.Navigate(new Uri(tmp).AbsoluteUri);
                if (!await done.Task) throw new Exception("PDF를 만들지 못했습니다.");
                var ps = env.CreatePrintSettings();
                ps.PageWidth = 8.27; ps.PageHeight = 11.69; ps.ShouldPrintBackgrounds = true; ps.ShouldPrintHeaderAndFooter = false;
                if (!await w.CoreWebView2.PrintToPdfAsync(path, ps)) throw new Exception("PDF를 저장하지 못했습니다.");
                Controls.Remove(w);
            }
            try { File.Delete(tmp); } catch { }
        }

        async Task<object> Shot(string name, Dictionary<string, object> r)
        {
            using (var ms = new MemoryStream())
            {
                await web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, ms);
                var iw = Convert.ToDouble(await web.CoreWebView2.ExecuteScriptAsync("innerWidth"), System.Globalization.CultureInfo.InvariantCulture);
                ms.Position = 0;
                using (var img = new Bitmap(ms))
                {
                    var z = img.Width / iw;
                    Func<string, int> v = k => (int)Math.Round(Convert.ToDouble(r[k]) * z);
                    var rc = Rectangle.Intersect(new Rectangle(v("x"), v("y"), v("width"), v("height")), new Rectangle(0, 0, img.Width, img.Height));
                    if (rc.Width < 1 || rc.Height < 1) throw new Exception("저장할 그림이 화면에 없습니다.");
                    var p = Ask(name, "그림 (*.png)|*.png", "png");
                    if (p == null) return null;
                    using (var c = img.Clone(rc, PixelFormat.Format24bppRgb)) c.Save(p, ImageFormat.Png);
                    return new { name = Path.GetFileName(p) };
                }
            }
        }

        // 매뉴얼 PDF는 프로그램에 들어 있지 않다. 처음 한 번 골라 두면 그 쪽을 바로 연다. p가 0이면 다시 고른다
        object Manual(int p, string unit)
        {
            set.Manual.TryGetValue(unit, out var f);
            if (p == 0 || f == null || !File.Exists(f))
            {
                using (var d = new OpenFileDialog { Title = (unit == "u4" ? "흡수식 4호기" : "흡수식 1,2호기") + " 매뉴얼 PDF를 고르세요", Filter = "PDF (*.pdf)|*.pdf" })
                {
                    if (d.ShowDialog(this) != DialogResult.OK) return null;
                    set.Manual[unit] = f = d.FileName; set.Save();
                }
            }
            if (pdf == null || pdf.IsDisposed) { pdf = new PdfForm(env) { Icon = Icon }; pdf.Show(); }
            pdf.Go(f, Math.Max(1, p));
            return true;
        }
    }

    class PdfForm : Form
    {
        readonly WebView2 w = new WebView2 { Dock = DockStyle.Fill };
        readonly Task ready;
        public PdfForm(CoreWebView2Environment env)
        {
            Text = "매뉴얼 원문"; Size = new Size(900, 1000); StartPosition = FormStartPosition.CenterScreen; Controls.Add(w);
            ready = w.EnsureCoreWebView2Async(env);
        }
        public async void Go(string file, int page)
        {
            try
            {
                await ready;
                Text = Path.GetFileName(file) + ", " + page + "쪽";
                // 같은 파일은 쪽만 바꿔서는 움직이지 않아 주소를 매번 다르게 한다
                w.CoreWebView2.Navigate(new Uri(file).AbsoluteUri + "?t=" + DateTime.Now.Ticks + "#page=" + page);
                if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
                Activate();
            }
            catch (Exception ex) { MessageBox.Show(this, "PDF를 열지 못했습니다.\n" + ex.Message, Program.Title); }
        }
    }
}
