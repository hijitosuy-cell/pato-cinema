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
  http.Open "GET", "http://localhost:4321/pantalla", False
  http.Send
  If Err.Number = 0 Then If InStr(http.responseText, """portero"":2") > 0 Then viejo = False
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
' desde el portero: "tv" abre directo Pato TV y "completa" en pantalla completa
url = "http://localhost:4321"
extra = ""
If WScript.Arguments.Count > 0 Then If WScript.Arguments(0) = "tv" Then url = url & "/?lleno=1#/tv"
If WScript.Arguments.Count > 1 Then If WScript.Arguments(1) = "completa" Then extra = " --start-fullscreen"
chrome = sh.ExpandEnvironmentStrings("%ProgramFiles%") & "\Google\Chrome\Application\chrome.exe"
If fso.FileExists(chrome) Then
  sh.Run """" & chrome & """" & Perfil() & " --app=" & url & " --start-maximized" & extra, 1, False
Else
  sh.Run "cmd /c start msedge --app=" & url & " --start-maximized" & extra, 0, False
End If

' Chrome guarda la videoteca, los favoritos y el celular vinculado en cada usuario por separado.
' Se abre siempre con el mismo: el que tiene la videoteca (queda anotado en .perfil-chrome).
Function Perfil()
  Perfil = ""
  On Error Resume Next
  base = sh.ExpandEnvironmentStrings("%LOCALAPPDATA%") & "\Google\Chrome\User Data"
  nota = dir & "\.perfil-chrome"
  If fso.FileExists(nota) Then
    elegido = Trim(fso.OpenTextFile(nota, 1).ReadLine)
    If elegido <> "" And fso.FolderExists(base & "\" & elegido) Then
      Perfil = " --profile-directory=""" & elegido & """"
      Exit Function
    End If
  End If
  mayor = 0 : elegido = ""
  For Each c In fso.GetFolder(base).SubFolders
    d = c.Path & "\IndexedDB\http_localhost_4321.indexeddb.leveldb"
    If fso.FolderExists(d) Then
      t = 0
      t = fso.GetFolder(d).Size
      If t > mayor Then
        mayor = t
        elegido = c.Name
      End If
    End If
  Next
  If elegido <> "" Then Perfil = " --profile-directory=""" & elegido & """"
  If mayor > 100000 Then
    Set f = fso.CreateTextFile(nota, True)
    f.WriteLine elegido
    f.Close
  End If
End Function
