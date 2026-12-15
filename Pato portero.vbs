' Deja esperando al «portero»: prende y apaga Pato TV desde el control del celular. Arranca solo con Windows.
Set sh = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = dir
For Each p In GetObject("winmgmts:\\.\root\cimv2").ExecQuery("SELECT * FROM Win32_Process WHERE Name='node.exe' AND CommandLine LIKE '%portero.mjs%'")
  WScript.Quit
Next
sh.Run "cmd /c node scripts\portero.mjs > """ & sh.ExpandEnvironmentStrings("%TEMP%") & "\pato-portero.log"" 2>&1", 0, False
