Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir
running = False
On Error Resume Next
Set http = CreateObject("MSXML2.ServerXMLHTTP")
http.setTimeouts 500, 500, 500, 500
http.Open "GET", "http://localhost:4321/manifest.webmanifest", False
http.Send
If Err.Number = 0 Then If http.Status = 200 Then running = True
On Error GoTo 0
If Not fso.FileExists(dir & "\dist\index.html") Then sh.Run "cmd /c npm install && npm run build", 0, True
' si quedo prendido el servidor de una version anterior, se cierra para abrir el nuevo
If running Then
  viejo = True
  On Error Resume Next
  http.Open "GET", "http://localhost:4321/audio", False
  http.Send
  If Err.Number = 0 Then If InStr(http.responseText, """copia""") > 0 Then viejo = False
  Err.Clear
  If viejo Then
    For Each p In GetObject("winmgmts:\\.\root\cimv2").ExecQuery("SELECT * FROM Win32_Process WHERE Name='node.exe' AND CommandLine LIKE '%server.mjs 4321%'")
      p.Terminate
    Next
    running = False
    WScript.Sleep 700
  End If
  On Error GoTo 0
End If
If Not running Then
  sh.Run "cmd /c node scripts\server.mjs 4321", 0, False
  WScript.Sleep 1500
End If
chrome = sh.ExpandEnvironmentStrings("%ProgramFiles%") & "\Google\Chrome\Application\chrome.exe"
If fso.FileExists(chrome) Then
  sh.Run """" & chrome & """ --app=http://localhost:4321 --start-maximized", 1, False
Else
  sh.Run "cmd /c start msedge --app=http://localhost:4321 --start-maximized", 0, False
End If
