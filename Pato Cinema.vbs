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
